import { expect, test } from "vitest";
import type { Edit, MarinerMap } from "mariner-js";
import { parse, ParseError } from "mariner-js/parsing";
import { createFollowText } from "../src/follow-text.ts";

/** An editor and a view with nothing to see, and layouts that finish only when told to. */
const setUp = async (source: string) => {
  let text = source;
  let shown: { map: MarinerMap; text: string } | undefined;
  /** The layout under way: as in the playground, newer text ends the one before. */
  let layout: {
    source: string;
    previous?: MarinerMap | undefined;
    end(map?: MarinerMap): void;
    fail(e: unknown): void;
  };
  const asked: { source: string; fresh: boolean }[] = [];
  const lost: number[] = [];
  const failures: unknown[] = [];
  const following = createFollowText({
    text: () => text,
    shown: () => shown,
    parse(source, previous) {
      layout?.end();
      asked.push({ source, fresh: !previous });
      return new Promise((end, fail) => (layout = { source, previous, end, fail }));
    },
    draw: (map, text) => void (shown = { map, text }),
    failed: (error) => failures.push(error),
    write(next) {
      change(next);
      void following.refresh();
    },
    lost: (count) => lost.push(count),
  });
  const change = (next: string) => {
    text = next;
    following.changed();
  };
  /** What promises already settled lead to. */
  const settled = () => new Promise((done) => setTimeout(done));
  const finish = async () => {
    const { source, previous, end, fail } = layout;
    await parse(source, previous ? { previous } : {}).then(end, fail);
    await settled();
  };
  const xOf = (id: string) => shown!.map.nodes.find((node) => node.id === id)?.position.x;
  void following.refresh();
  await finish();
  return {
    following,
    asked,
    lost,
    failures,
    finish,
    settled,
    xOf,
    text: () => text,
    shown: () => shown,
    crash: async (error: unknown) => (layout.fail(error), settled()),
    /** Typed, and the pause after it over. */
    type(next: string) {
      change(next);
      void following.refresh();
    },
    change,
    open(next: string) {
      following.clear();
      shown = undefined;
      text = next;
      void following.refresh();
    },
  };
};

const SOURCE = "server a\nserver b\nserver c\na --> b\na --> b\na --> c";
const right = (id: string): Edit => ({ type: "move", id, dx: 1, dy: 0 });

test("edits made in the view during a layout wait for it, and each is made once, in order", async () => {
  const { following, finish, xOf, lost, text } = await setUp(SOURCE);
  const from = xOf("c")!;
  for (let i = 0; i < 5; i++) expect(following.edit(right("c"))).toBe(true);
  // A renamed Node is followed, and a Link whose id says what it joins.
  following.edit({ type: "rename", id: "c", to: "d" });
  following.edit(right("c"));
  following.edit({ type: "restyle", id: "a>c", label: "late" });
  for (let i = 0; i < 8; i++) await finish();
  expect(xOf("d")).toBe(from + 6);
  expect(text()).toContain('a --> d : "late"');
  expect(following.edit(right("d"))).toBe(true);
  expect(lost).toEqual([]);
});

test("an edit that can't wait is told of: the text has moved on some other way, or what it is of has gone", async () => {
  const { following, finish, xOf, lost, text, type, crash, failures } = await setUp(SOURCE);
  const from = xOf("c")!;
  const before = text();
  for (let i = 0; i < 3; i++) following.edit(right("c"));
  // Undo.
  type(before);
  expect(lost).toEqual([2]);
  await finish();
  expect(xOf("c")).toBe(from);
  type(`${before}\nserver e`);
  expect(following.edit(right("c"))).toBe(false);
  await finish();

  following.edit({ type: "delete", kind: "node", id: "c" });
  following.edit(right("c"));
  // Asked for twice, it is done.
  following.edit({ type: "delete", kind: "node", id: "c" });
  await finish();
  expect(lost).toEqual([2, 1]);

  // The second of two like Links takes the first one's id, so the id is no longer to be trusted.
  following.edit({ type: "delete", kind: "link", id: "a>b" });
  following.edit({ type: "restyle", id: "a>b", label: "wrong" });
  await finish();
  expect(lost).toEqual([2, 1, 1]);
  expect(text()).not.toContain("wrong");

  following.edit(right("a"));
  following.edit(right("a"));
  await crash(new Error("The layout stopped"));
  expect(failures).toHaveLength(1);
  expect(lost).toEqual([2, 1, 1, 1]);
});

test("a renamed Node stays where it was, however the text changes before it is drawn", async () => {
  const { following, finish, xOf, type, text } = await setUp("server a\nserver b\nserver c\na --> b");
  // Unplaced Nodes keep their places by memory alone.
  type("server a\nserver c\na --> c");
  await finish();
  type("server a\nserver z\nserver c\na --> z\nz --> c");
  await finish();
  const from = xOf("c");
  const old = text();
  following.edit({ type: "rename", id: "c", to: "d" });
  type(`${text()} : "one"`);
  type(`${text()}\nserver e`);
  await finish();
  const fresh = (await parse(text())).nodes.find(({ id }) => id === "d")!.position.x;
  expect(fresh).not.toBe(from);
  expect(xOf("d")).toBe(from);

  // Undone and typed on before any of it is drawn, it is the old id that is known.
  following.edit({ type: "rename", id: "d", to: "f" });
  type(old);
  type(`${old}\nserver g`);
  await finish();
  expect(xOf("c")).toBe(from);
});

test("a Re-layout stays one until it is drawn, whatever is asked for or typed meanwhile", async () => {
  const { following, finish, asked, lost, type, crash, text } = await setUp(SOURCE);
  const last = () => asked.at(-1)!.fresh;
  void following.relayout();
  // Another Renderer was picked.
  void following.refresh();
  expect(last()).toBe(true);
  type("server a\nserv");
  await crash(new ParseError("no", 2, 1));
  type(`${SOURCE}\nserver d`);
  expect(last()).toBe(true);
  await finish();

  void following.relayout();
  // Edits wait for it, but a spot on the ground isn't the same place once everything has moved.
  following.edit(right("a"));
  following.edit({ type: "add", entity: "server", at: { x: 9, y: 9 } });
  await finish();
  expect(lost).toEqual([1]);
  expect(text()).toContain("server a [at:");
  await finish();
  type(SOURCE);
  expect(last()).toBe(false);
  await finish();

  // One that can't be made isn't tried again at each edit.
  void following.relayout();
  await crash(new Error("Out of memory"));
  type(`${SOURCE}\nserver e`);
  expect(last()).toBe(false);
});

test("settling is over only once the text there is then is drawn, or can't be", async () => {
  const { following, finish, change, crash, settled, shown, text } = await setUp("server a");
  let answer: string | undefined | null = null;
  const settle = () => void following.settle().then((problem) => (answer = problem));
  change("server b");
  settle();
  await settled();
  change("server c");
  await finish();
  expect(answer).toBeNull();
  await finish();
  expect(answer).toBeUndefined();
  expect(shown()!.text).toBe(text());

  change("sevrer d");
  settle();
  await settled();
  await crash(new Error("Unknown"));
  expect(answer).toBe("Unknown");
});
