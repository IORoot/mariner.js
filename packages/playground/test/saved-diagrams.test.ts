import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { diagramsInFile, fileName } from "../src/diagram-files.ts";
import { createOpenDiagram, PAUSE_MS, recover } from "../src/open-diagram.ts";
import {
  createDiagrams,
  diagramNamed,
  diagramToOpen,
  showsWelcome,
  type DiagramStorage,
  type SavedDiagram,
} from "../src/saved-diagrams.ts";

const memory = (): DiagramStorage => {
  const kept = new Map<string, SavedDiagram>();
  return {
    all: async () => [...kept.values()],
    get: async (id) => kept.get(id),
    add: async (diagram) => void kept.set(diagram.id, diagram),
    delete: async (id) => void kept.delete(id),
    async update(id, change) {
      const was = kept.get(id);
      if (was) kept.set(id, change(was));
      return kept.get(id);
    },
  };
};

/** Each call is a moment later than the last. */
const clock = () => {
  let at = 0;
  return () => ++at;
};

test("diagrams are listed newest edit first, and only Source and renderer changes move that", async () => {
  const diagrams = createDiagrams(memory(), clock());
  const first = await diagrams.create({ name: "First", source: "server a", renderer: "" });
  const second = await diagrams.create({ name: "Second", source: "server b", renderer: "" });
  const names = async () => (await diagrams.list()).map(({ name }) => name);
  await expect(names()).resolves.toEqual(["Second", "First"]);

  await diagrams.save(first.id, { picture: new Blob(["png"]) });
  await diagrams.save(first.id, { source: "server a", renderer: "" });
  await expect(names()).resolves.toEqual(["Second", "First"]);

  await diagrams.save(first.id, { renderer: "minimal" });
  await expect(names()).resolves.toEqual(["First", "Second"]);
  await diagrams.save(second.id, { source: "server c [" });
  await expect(names()).resolves.toEqual(["Second", "First"]);

  await expect(diagrams.get(first.id)).resolves.toMatchObject({ source: "server a", renderer: "minimal", made: 1 });
  await expect(diagrams.save("gone", { source: "" })).resolves.toBeUndefined();
});

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const webStorage = () => {
  const kept = new Map<string, string>();
  return {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  };
};

const opened = (storage = memory(), left = webStorage()) => {
  const diagrams = createDiagrams(storage, clock());
  const problems: unknown[] = [];
  /** The open one's id, as a tab would note it for a reload. */
  const noted: (string | undefined)[] = [];
  /** The Sources laid out for a picture. */
  const pictured: string[] = [];
  const open = createOpenDiagram(diagrams, {
    unsaved: left,
    changed: () => void noted.push(open.current().id),
    failed: (error) => problems.push(error),
    async picture(source, _, wanted) {
      // As the playground waits for the diagram on screen to be drawn.
      if (source.includes("slow")) await new Promise((drawn) => setTimeout(drawn, 2 * PAUSE_MS));
      if (!wanted() || source.includes("broken")) return undefined;
      pictured.push(source);
      return new Blob([source]);
    },
  });
  const saved = async () => {
    await vi.runAllTimersAsync();
    return Promise.all(
      (await diagrams.list()).map(async ({ name, source, renderer, picture }) => ({
        name,
        source,
        renderer,
        picture: await picture?.text(),
      })),
    );
  };
  return { diagrams, open, saved, problems, noted, pictured };
};

test("an opened diagram is saved only once changed, after a pause, with a picture", async () => {
  const { diagrams, open, saved, pictured } = opened();
  open.show({ name: "Nomad", source: "server a", renderer: "" });
  open.change("server a", "");
  open.flush();
  await expect(saved()).resolves.toEqual([]);

  open.change("server ab", "");
  await vi.advanceTimersByTimeAsync(PAUSE_MS - 1);
  await expect(diagrams.list()).resolves.toEqual([]);
  await vi.advanceTimersByTimeAsync(1);
  await expect(saved()).resolves.toEqual([{ name: "Nomad", source: "server ab", renderer: "", picture: "server ab" }]);

  // A Source that can't be drawn is saved too, and keeps the last picture.
  open.change("broken [", "minimal");
  await expect(saved()).resolves.toEqual([
    { name: "Nomad", source: "broken [", renderer: "minimal", picture: "server ab" },
  ]);

  // One that changes while its picture waits is not laid out for it: the change has its own coming.
  open.change("slow a", "");
  await vi.advanceTimersByTimeAsync(PAUSE_MS);
  open.change("slow ab", "");
  await expect(saved()).resolves.toMatchObject([{ source: "slow ab", picture: "slow ab" }]);
  expect(pictured).toEqual(["server ab", "slow ab"]);
});

test("switching saves the last diagram at once, into itself", async () => {
  const { diagrams, open, saved } = opened();
  open.show({ name: "One", source: "", renderer: "" });
  open.change("server one", "");
  open.show({ name: "Two", source: "", renderer: "" });
  await vi.advanceTimersByTimeAsync(0);
  const [one] = await diagrams.list();
  expect(one).toMatchObject({ name: "One", source: "server one" });
  expect(open.current().id).toBeUndefined();

  open.change("server two", "");
  open.show(one!);
  open.change("server one, again", "");
  // Changed back before the pause ends: nothing to save.
  open.change("server one", "");
  await expect(saved()).resolves.toMatchObject([
    { name: "Two", source: "server two" },
    { name: "One", source: "server one" },
  ]);
  expect(open.current()).toMatchObject({ id: one!.id, name: "One" });
});

test("a failed save is reported, and tried again at the next change", async () => {
  const storage = memory();
  let full = true;
  const { open, saved, problems } = opened({
    ...storage,
    add: (diagram) => (full ? Promise.reject(new Error("full")) : storage.add(diagram)),
  });
  open.show({ name: "Untitled", source: "", renderer: "" });
  open.change("server a", "");
  await expect(saved()).resolves.toEqual([]);
  expect(problems).toHaveLength(1);

  full = false;
  open.flush();
  await expect(saved()).resolves.toMatchObject([{ source: "server a" }]);
});

test("a diagram whose save failed reopens as it was left, and once saved no older text remains", async () => {
  const storage = memory();
  const left = webStorage();
  let full = false;
  const { diagrams, open, saved } = opened(
    { ...storage, update: (id, change) => (full ? Promise.reject(new Error("full")) : storage.update(id, change)) },
    left,
  );
  const one = await diagrams.create({ name: "One", source: "server a", renderer: "" });
  open.show(one);
  full = true;
  open.change("server ab", "");
  open.show({ name: "Two", source: "", renderer: "" });
  await saved();

  // Picked again from what is stored, which is behind.
  expect(open.show(one)).toMatchObject({ id: one.id, source: "server ab" });
  full = false;
  open.change("server abc", "");
  await saved();
  expect(diagramsInFile("all.md", (await open.backup())!.markdown)).toMatchObject([{ source: "server abc" }]);
  open.leave();
  await recover(diagrams, left);
  await expect(saved()).resolves.toMatchObject([{ source: "server abc" }]);
});

test("on load: the reloaded tab's diagram, then a share link, then the last edited, then the demo", () => {
  const saved = (id: string, source: string): SavedDiagram => ({
    id,
    name: id,
    source,
    renderer: "",
    made: 1,
    edited: 1,
  });
  const list = [saved("newest", "server a"), saved("copy", "server b"), saved("older", "server b")];
  const demo = { name: "Untitled", source: "server demo", renderer: "" };
  const open = (from: Parameters<typeof diagramToOpen>[0], among = list) => diagramToOpen(from, among, demo);

  expect(open({ tab: { id: "older", name: "older" }, shared: { source: "server z" } })).toBe(list[2]);
  expect(open({ tab: { id: "deleted", name: "Gone" }, shared: { source: "server b" } })).toBe(list[1]);
  expect(open({ shared: { source: "server b\r\n" } }, [saved("lines", "server b\n")])).toMatchObject({ id: "lines" });
  expect(open({ shared: { source: "server z" } })).toEqual({ name: "Untitled", source: "server z", renderer: "" });
  // A template not yet changed keeps its name through a reload.
  expect(open({ tab: { name: "Nomad" }, shared: { source: "server z" } })).toMatchObject({ name: "Nomad" });
  // And is not taken for a saved one with the same text, which typing would then overwrite.
  expect(open({ tab: { name: "Nomad" }, shared: { source: "server b" } })).toEqual({
    name: "Nomad",
    source: "server b",
    renderer: "",
  });
  // What a link says of the name and Renderer is used, and a saved one has to agree with it.
  const link = { source: "server b", name: "older", renderer: "" };
  expect(open({ shared: link })).toBe(list[2]);
  expect(open({ shared: { ...link, name: "Mine" } })).toEqual({ ...link, name: "Mine" });
  expect(open({ shared: { ...link, renderer: "minimal" } })).toEqual({ ...link, renderer: "minimal" });
  expect(open({ tab: { name: "Nomad" }, shared: link })).toEqual(link);
  // A name too long for a link is cut in it, and is still that diagram's.
  const long = { ...saved("long", "server b"), name: "n".repeat(300) };
  expect(open({ shared: { ...link, name: "n".repeat(100) } }, [long])).toBe(long);
  expect(open({})).toBe(list[0]);
  expect(open({}, [])).toBe(demo);
});

test("the welcome modal is over a load that asked for no diagram in particular", () => {
  const load = (search = "", hash = "", tab?: { name: string }) => showsWelcome({ search, hash }, tab);

  expect(load()).toBe(true);
  expect(load("?utm_source=docs", "#top")).toBe(true);
  // A share link, readable or not.
  expect(load("", "#text=damaged")).toBe(false);
  expect(load("?nodes=300")).toBe(false);
  expect(load("?updates=http://localhost:8080/events")).toBe(false);
  // A reload.
  expect(load("", "", { name: "Nomad" })).toBe(false);
});

test("what a closing page had no time to write is written on the next load, once", async () => {
  const storage = memory();
  const left = webStorage();
  // Nothing answers once the page is going.
  const never = () => new Promise<never>(() => {});
  const { open, noted } = opened({ ...storage, add: never }, left);
  open.show({ name: "Nomad", source: "server a", renderer: "" });
  open.change("server ab", "minimal");
  open.leave();
  // Before any write has been made, a reload has to know which diagram it had.
  expect(noted.at(-1)).toEqual(expect.any(String));

  const diagrams = createDiagrams(storage, clock());
  await recover(diagrams, left);
  await recover(diagrams, left);
  await expect(diagrams.list()).resolves.toMatchObject([
    { id: open.current().id, name: "Nomad", source: "server ab", renderer: "minimal" },
  ]);
});

test("nothing is left behind once it is written, or if nothing changed", async () => {
  const left = webStorage();
  const { open, saved } = opened(memory(), left);
  open.show({ name: "Untitled", source: "server a", renderer: "" });
  open.leave();
  expect(open.current().id).toBeUndefined();
  open.change("server ab", "");
  // Put away rather than closed: the write goes through after all.
  open.leave();
  await saved();
  const storage = memory();
  await recover(createDiagrams(storage), left);
  await expect(storage.all()).resolves.toEqual([]);
});

test("any diagram can be renamed, which is not an edit, and the open one keeps its new name", async () => {
  const { diagrams, open, saved } = opened();
  const other = await diagrams.create({ name: "Other", source: "server o", renderer: "" });
  open.show({ name: "Untitled", source: "server a", renderer: "" });
  open.change("server ab", "");
  // Before it has been written the first time.
  await open.rename(open.current().id!, " Edge ");
  await open.rename(other.id, "Core");
  await open.rename(other.id, "  ");
  expect(open.current().name).toBe("Edge");
  await expect(saved()).resolves.toMatchObject([{ name: "Edge" }, { name: "Core" }]);
  await expect(diagrams.get(other.id)).resolves.toMatchObject({ name: "Core", edited: other.edited });
});

test("a duplicate is a separate copy, and the open one is copied as it is on screen", async () => {
  const { diagrams, open, saved } = opened();
  const other = await diagrams.create({ name: "Core", source: "server o", renderer: "minimal" });
  await diagrams.save(other.id, { picture: new Blob(["drawn"]) });
  await open.duplicate(other.id);
  await expect(saved()).resolves.toEqual([
    { name: "Core copy", source: "server o", renderer: "minimal", picture: "drawn" },
    { name: "Core", source: "server o", renderer: "minimal", picture: "drawn" },
  ]);

  // The open one, with a change not yet written; later changes leave the copy alone.
  open.show(other);
  open.change("server oo", "minimal");
  await open.duplicate(other.id);
  open.change("server ooo", "minimal");
  await expect(saved()).resolves.toMatchObject([
    { name: "Core", source: "server ooo" },
    { name: "Core copy", source: "server oo", picture: "server oo" },
    { name: "Core copy", source: "server o" },
  ]);
});

test("deleting removes a diagram for good, and says what to open in the open one's place", async () => {
  const { diagrams, open, saved } = opened();
  const demo = { name: "Untitled", source: "server demo", renderer: "" };
  open.show({ name: "One", source: "", renderer: "" });
  open.change("server one", "");
  await saved();
  const [one] = await diagrams.list();
  const older = await diagrams.create({ name: "Older", source: "server older", renderer: "" });
  const newer = await diagrams.create({ name: "Newer", source: "server newer", renderer: "" });

  // Left with a write still to make, which must not bring it back.
  open.show(older);
  open.change("server older, again", "");
  open.show(newer);
  await expect(open.delete(older.id, demo)).resolves.toBeUndefined();

  open.show(one!);
  open.change("server one, again", "");
  await expect(open.delete(one!.id, demo)).resolves.toMatchObject({ id: newer.id });
  open.flush();
  open.leave();
  await expect(saved()).resolves.toMatchObject([{ name: "Newer" }]);

  open.show(newer);
  await expect(open.delete(newer.id, demo)).resolves.toBe(demo);
  await expect(saved()).resolves.toEqual([]);
});

test("deleting takes what a closed page left too, and a delete that fails loses nothing", async () => {
  const storage = memory();
  const left = webStorage();
  let broken = true;
  const { diagrams, open, saved, problems } = opened(
    { ...storage, delete: (id) => (broken ? Promise.reject(new Error("broken")) : storage.delete(id)) },
    left,
  );
  const demo = { name: "Untitled", source: "server demo", renderer: "" };
  const one = await diagrams.create({ name: "One", source: "server one", renderer: "" });
  open.show(one);
  open.change("server one, again", "");
  await expect(open.delete(one.id, demo)).resolves.toBeUndefined();
  expect(problems).toHaveLength(1);
  await expect(saved()).resolves.toMatchObject([{ source: "server one, again" }]);
  expect(open.current().id).toBe(one.id);

  broken = false;
  open.change("server one, once more", "");
  // The page is put away, leaving the change, and then the diagram is deleted.
  open.leave();
  await open.delete(one.id, demo);
  await recover(diagrams, left);
  await expect(saved()).resolves.toEqual([]);
});

test("a .mariner file is one diagram named after it, errors and all, and is saved at once", async () => {
  const { open, saved } = opened();
  const found = diagramsInFile("Edge v1.2.mariner", "\uFEFFserver a\r\nbroken [\r\n");
  await expect(open.keep(found)).resolves.toMatchObject({ id: expect.any(String), name: "Edge v1.2" });
  await expect(saved()).resolves.toMatchObject([{ name: "Edge v1.2", source: "server a\nbroken [\n", renderer: "" }]);
  expect(() => diagramsInFile("photo.png", "server a")).toThrow("photo.png");
});

test("imports that can't be saved are all kept, for this page and the next", async () => {
  const storage = memory();
  const full = () => Promise.reject(new Error("full"));
  const left = webStorage();
  const { diagrams, open } = opened({ ...storage, add: full }, left);
  const found = diagramsInFile("two.md", "# One\n```mariner\nserver a\n```\n# Two\n```mariner\nserver b\n```\n");
  const first = await open.keep(found);
  expect(open.show(first)).toMatchObject({ name: "One", source: "server a" });

  // Switching away loses neither: both are listed, to go back to, and downloadable.
  open.show({ name: "Other", source: "", renderer: "" });
  await expect(open.list()).resolves.toMatchObject([{ name: "One" }, { name: "Two", source: "server b" }]);
  expect(diagramsInFile("all.md", (await open.backup())!.markdown)).toEqual(found);

  await recover(createDiagrams(storage, clock()), left);
  await expect(diagrams.list()).resolves.toHaveLength(2);
});

test("each mariner or inframap block of a Markdown file is a diagram, named by the heading above it", () => {
  const file = [
    "Intro",
    "```mariner",
    "server a",
    "```",
    "## The edge",
    "```sh",
    "# not a heading",
    "```",
    "- in a list:",
    "",
    "    ~~~inframap title",
    "    server b",
    "      label",
    "    ~~~",
    "````md",
    "```mariner",
    "server quoted",
    "```",
    "````",
    "# Unclosed",
    "```mariner",
    "server c [",
  ].join("\r\n");
  expect(diagramsInFile("notes.MD", file).map(({ name, source }) => [name, source])).toEqual([
    ["notes", "server a"],
    ["The edge", "server b\n  label"],
    ["Unclosed", "server c ["],
  ]);
  expect(() => diagramsInFile("readme.md", "# Title\n```sh\nls\n```\n")).toThrow("no mariner block");
});

test("All diagrams, exported, imports back with the same names and Sources, as they are on screen", async () => {
  const storage = memory();
  let full = false;
  const { diagrams, open } = opened({
    ...storage,
    update: (id, change) => (full ? Promise.reject(new Error("full")) : storage.update(id, change)),
  });
  await expect(open.backup()).resolves.toBeUndefined();

  const sources = ["", "server a\n", 'server b "```\n```mariner\n  ````\n"', "broken [\n\n"];
  for (const [index, source] of sources.entries())
    await diagrams.create({ name: `# ${index} #`, source, renderer: "minimal" });
  const list = await diagrams.list();
  const names = list.map(({ name, source }) => ({ name, source }));
  const read = async () =>
    diagramsInFile("backup.md", (await open.backup())!.markdown).map(({ name, source }) => ({ name, source }));
  await expect(read()).resolves.toEqual(names);
  await expect(open.backup()).resolves.toMatchObject({ count: 4 });

  // Typed a moment ago, and not saved yet.
  open.show(list[0]!);
  open.change("server typed", "");
  await expect(read()).resolves.toEqual([{ name: "# 3 #", source: "server typed" }, ...names.slice(1)]);

  // Even where it can't be saved.
  full = true;
  open.change("server unsaveable", "");
  await expect(read()).resolves.toContainEqual({ name: "# 3 #", source: "server unsaveable" });
});

test("a file is named after its diagram, without what file systems refuse", () => {
  expect(fileName("Shop: web/API v1.2 é", "png")).toBe("Shop- web-API v1.2 é.png");
  expect(fileName('a\\b*c?d"e<f>g|h\ti\u0000', "mariner")).toBe("a-b-c-d-e-f-g-h-i-.mariner");
  // Not one that is hidden, or has no name at all.
  expect(fileName(" ..env ", "png")).toBe("env.png");
  expect(fileName("..", "png")).toBe("diagram.png");
});

test("a label opens the saved diagram of its name, the last edited of several, else a new one from the template", () => {
  const saved = (id: string, name: string) => ({ id, name, source: "", renderer: "" });
  const templates = [{ name: "Shop code", source: "server a" }];
  const list = [saved("new", "Shop Code "), saved("old", "Shop code"), saved("other", "Stack")];
  expect(diagramNamed("shop code", list, templates)?.id).toBe("new");
  expect(diagramNamed("Shop code", list.slice(2), templates)).toEqual({
    name: "Shop code",
    source: "server a",
    renderer: "",
  });
  expect(diagramNamed("Shop", list, templates)).toBeUndefined();
});
