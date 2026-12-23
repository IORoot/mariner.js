import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  createDiagrams,
  createOpenDiagram,
  diagramToOpen,
  recover,
  showsWelcome,
  type DiagramStorage,
  PAUSE_MS,
  type SavedDiagram,
} from "../src/saved-diagrams.ts";

const memory = (): DiagramStorage => {
  const kept = new Map<string, SavedDiagram>();
  return {
    all: async () => [...kept.values()],
    get: async (id) => kept.get(id),
    add: async (diagram) => void kept.set(diagram.id, diagram),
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

  await diagrams.save(first.id, { renderer: "sketch" });
  await expect(names()).resolves.toEqual(["First", "Second"]);
  await diagrams.save(second.id, { source: "server c [" });
  await expect(names()).resolves.toEqual(["Second", "First"]);

  await expect(diagrams.get(first.id)).resolves.toMatchObject({ source: "server a", renderer: "sketch", made: 1 });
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
  const open = createOpenDiagram(diagrams, {
    left,
    changed() {},
    failed: (error) => problems.push(error),
    picture: async (source) => (source.includes("broken") ? undefined : new Blob([source])),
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
  return { diagrams, open, saved, problems };
};

test("an opened diagram is saved only once changed, after a pause, with a picture", async () => {
  const { diagrams, open, saved } = opened();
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
  open.change("broken [", "sketch");
  await expect(saved()).resolves.toEqual([
    { name: "Nomad", source: "broken [", renderer: "sketch", picture: "server ab" },
  ]);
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

  expect(open({ tab: { id: "older", name: "older" }, shared: "server z" })).toBe(list[2]);
  expect(open({ tab: { id: "deleted", name: "Gone" }, shared: "server b" })).toBe(list[1]);
  expect(open({ shared: "server b\r\n" }, [saved("lines", "server b\n")])).toMatchObject({ id: "lines" });
  expect(open({ shared: "server z" })).toEqual({ name: "Untitled", source: "server z", renderer: "" });
  // A template not yet changed keeps its name through a reload.
  expect(open({ tab: { name: "Nomad" }, shared: "server z" })).toMatchObject({ name: "Nomad" });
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
  const { open } = opened({ ...storage, add: never }, left);
  open.show({ name: "Nomad", source: "server a", renderer: "" });
  open.change("server ab", "sketch");
  open.leave();

  const diagrams = createDiagrams(storage, clock());
  await recover(diagrams, left);
  await recover(diagrams, left);
  await expect(diagrams.list()).resolves.toMatchObject([
    { id: open.current().id, name: "Nomad", source: "server ab", renderer: "sketch" },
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
