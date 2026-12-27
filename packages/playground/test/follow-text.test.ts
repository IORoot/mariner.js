import { expect, test } from "vitest";
import type { Edit, MarinerMap } from "mariner-js";
import { parse, ParseError } from "mariner-js/parsing";
import { clearedLevel } from "../src/clear-level.ts";
import { createFollowText } from "../src/follow-text.ts";
import { joined } from "../src/join-moves.ts";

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
    draw(map, text) {
      shown = { map, text };
    },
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
  for (let i = 0; i < 5; i++) expect(following.edit(right("c"))).not.toBe("behind");
  // A renamed Node is followed, and a Link whose id says what it joins.
  following.edit({ type: "rename", id: "c", to: "d" });
  following.edit(right("c"));
  following.edit({ type: "restyle", id: "a>c", label: "late" });
  for (let i = 0; i < 8; i++) await finish();
  expect(xOf("d")).toBe(from + 6);
  expect(text()).toContain('a --> d : "late"');
  expect(following.edit(right("d"))).toBe("made");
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
  expect(following.edit(right("c"))).toBe("behind");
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
  // Unplaced Nodes keep their places by memory alone.
  type("server a\nserver c\na --> c");
  await finish();
  const spread = "server a\nserver z\nserver c\na --> z\nz --> c";
  type(spread);
  await finish();

  void following.relayout();
  // Edits wait for it, but a spot on the ground isn't the same place once everything has moved.
  following.edit(right("a"));
  following.edit({ type: "add", entity: "server", at: { x: 9, y: 9 } });
  following.edit({ type: "label", id: "a", label: "first" });
  await finish();
  expect(lost).toEqual([2]);
  expect(text()).toBe(spread.replace("server a", 'server a "first"'));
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

test("what waits is matched to the edit it follows, though the text has been the same before", async () => {
  const { following, finish, lost, text, type } = await setUp("server a\nserver b\nserver c\na --> b\nb --> c");
  following.edit({ type: "rename", id: "c", to: "d" });
  await finish();
  const renamed = text();
  type(renamed.replace("a --> b", "b --> a\na --> b"));
  await finish();
  // Undo.
  type(renamed);
  expect(following.edit({ type: "restyle", id: "a>b", label: "wrong" })).toBe("behind");
  await finish();
  expect(text()).toBe(renamed);

  type("server a\nserver b\na --> b\na --> b");
  await finish();
  following.edit({ type: "delete", kind: "link", id: "a>b" });
  await finish();
  // The Link that is left has the id of the one deleted.
  void following.relayout();
  following.edit({ type: "delete", kind: "link", id: "a>b" });
  await finish();
  expect(text()).toBe("server a\nserver b");
  expect(lost).toEqual([]);
});

test("an Icon or Link that waits is still the one meant when one before it goes, or is left out", async () => {
  const icons = ["aws", "cloud", "docker"].map((name) => `icon: ${name} on top`).join(", ");
  const { following, finish, lost, text } = await setUp(`server a [${icons}]\nserver b\na --> b\na --> b\na --> b`);
  following.edit({ type: "icon", id: "a", index: 0 });
  following.edit({ type: "icon", id: "a", index: 1 });
  await finish();
  expect(lost).toEqual([1]);
  expect(text()).toContain("server a [icon: cloud on top, icon: docker on top]");

  following.edit({ type: "delete", kind: "link", id: "a>b" });
  following.edit({ type: "restyle", id: "a>b#3", label: "last" });
  await finish();
  expect(text()).toMatch(/a --> b\na --> b : "last"$/);
  await finish();
  following.edit({ type: "link", from: "a", to: "b", operator: "-->" });
  following.edit({ type: "restyle", id: "a>b", label: "first" });
  await finish();
  expect(text()).toMatch(/a --> b : "first"\na --> b : "last"\na --> b$/);
  expect(lost).toEqual([1]);
});

test("moves of the same Nodes that wait are made as one, but only where one at a time would end the same", async () => {
  /** Where `id` ends up, and in how many layouts. */
  const moved = async (source: string, id: string, times: number, atOnce: boolean) => {
    const { following, finish, asked, shown, text, lost } = await setUp(source);
    const before = asked.length;
    for (let i = 0; i < times; i++) {
      following.edit(right(id));
      if (!atOnce) await finish();
    }
    while (shown()!.text !== text()) await finish();
    expect(lost).toEqual([]);
    return { text: text(), layouts: asked.length - before };
  };
  const clear = "server a [at: 2,0]\nserver b [at: 40,0]";
  expect((await moved(clear, "a", 12, true)).layouts).toBe(2);
  for (const [source, id] of [
    [clear, "a"],
    // Something would stop it on the way.
    ["server a [at: 2,0]\nserver b [at: 12,0]", "a"],
    // On its way a Platform takes along what it comes under, be it an Object, a Platform or a Loose end.
    ["region p [size: 10x10, at: 0,0]\nserver z [at: 0,90]\nserver b [at: 14,2]", "p"],
    ["region p [size: 10x10, at: 0,0]\nserver z [at: 0,90]\nregion q [size: 4x4, at: 13,2]", "p"],
    ["region p [size: 10x10, at: 0,0]\nserver z [at: 0,90]\nserver a [at: 0,30]\na --> 13,5", "p"],
    // Onto a Platform, and off the one it is on.
    ["region p [size: 10x10, at: 0,0] {\n  server a [at: 2,2]\n}\nregion q [size: 20x10, at: 11,0]", "a"],
  ] as const) {
    expect((await moved(source, id, 12, true)).text).toBe((await moved(source, id, 12, false)).text);
  }
});

test("moves that come back to where they began are not joined into none", () => {
  const map = { version: 1, nodes: [], links: [] } as const;
  const back: Edit = { type: "move", id: "a", dx: -1, dy: 0 };
  expect(joined([right("a"), back], map).count).toBe(1);
  expect(joined([right("a"), back, back], map)).toEqual({ edit: back, count: 3 });
});

test("moves on a second Level are joined only if nothing there is in the way", async () => {
  const map = await parse(`level "A" {
  server a [at: 0,0]
}
level "B" {
  server b [at: 0,0]
  server c [at: 12,0]
}`);
  const onB = { ...right("b"), where: { level: 1, layer: 0 } };
  expect(joined([onB, onB], map).count).toBe(2);
  expect(joined(Array(16).fill(onB), map).count).toBeLessThan(16);
});

test("what is put on a Platform that is itself being changed is left out", async () => {
  const source = `region p [size: 30x30, at: 0,0] {
  server in [at: 2,2]
}
region q [size: 30x30, at: 60,0]
server out [at: 0,50]`;
  const onto: Edit[] = [
    { type: "add", entity: "server", parent: "p", at: { x: 15, y: 15 } },
    { type: "move", id: "out", dx: 15, dy: -35 },
    { type: "duplicate", id: "in" },
    { type: "link", operator: "-->", from: "out", to: { x: 15, y: 15 } },
  ];
  for (const change of [
    { type: "move", id: "p", dx: 0, dy: 100 },
    { type: "resize", id: "p", side: "right", by: -15 },
    { type: "rotate", id: "p", by: 90 },
    { type: "delete", kind: "node", id: "p" },
  ] as const) {
    for (const edit of onto) {
      const { following, finish, lost, text } = await setUp(source);
      following.edit(change);
      const changed = text();
      following.edit(edit);
      await finish();
      expect([change.type, edit.type, lost, text()]).toEqual([change.type, edit.type, [1], changed]);
    }
  }

  // Bare ground that a Platform comes to is no longer what was meant either. The other Platform is as it was.
  const { following, finish, lost, text } = await setUp(source);
  following.edit({ type: "move", id: "p", dx: 0, dy: 100 });
  following.edit({ type: "add", entity: "server", at: { x: 15, y: 115 } });
  following.edit({ type: "add", entity: "server", parent: "q", at: { x: 75, y: 15 } });
  following.edit({ type: "add", entity: "server", parent: "q", at: { x: 65, y: 5 } });
  await finish();
  await finish();
  await finish();
  expect(lost).toEqual([1]);
  expect(text()).toContain("server server1 [at: 15,15]");
  expect(text()).toContain("server server2 [at: 5,5]");
});

test("edits are made in the order they were given, though a layout ends before the next is begun", async () => {
  const { following, finish, text, type, change } = await setUp(SOURCE);
  type(`${SOURCE}\nserver d`);
  void following.relayout();
  // Undo, which is laid out a moment later.
  change(SOURCE);
  following.edit({ type: "label", id: "a", label: "first" });
  await finish();
  following.edit({ type: "label", id: "a", label: "second" });
  void following.refresh();
  for (let i = 0; i < 3; i++) await finish();
  expect(text()).toContain('server a "second"');
});

test("an edit made while the same text is laid out again is made at once, unless everything may move", async () => {
  const { following, finish, xOf, lost } = await setUp(SOURCE);
  const from = xOf("c")!;
  // Another Renderer was picked.
  void following.refresh();
  expect(following.edit(right("c"))).toBe("made");
  await finish();
  expect(xOf("c")).toBe(from + 1);

  // Every Node is placed by now, so a Re-layout moves none: the spot is the same.
  void following.relayout();
  expect(following.edit(right("c"))).toBe("waits");
  await finish();
  await finish();
  expect(xOf("c")).toBe(from + 2);
  expect(lost).toEqual([]);

  // Corners are of the Route on screen, which is about to be found again.
  following.edit(right("c"));
  expect(following.edit({ type: "reshape", id: "a>c", via: [{ x: 1, y: 1 }] })).toBe("behind");
});

test("clearing a Level leaves no line behind on any of its Layers, and the other Levels as they were", async () => {
  const other = `level "B" {
  server c
}`;
  const source = `level "A" {
  server a
  server b
  a --- b
  layer "One" {
    a --> b
  }
  layer "Two" {
    b --> a
  }
}
${other}`;
  const cleared = await clearedLevel(source, await parse(source), { level: 0, layer: 1 });
  expect(cleared).toBe(`level "A" {
  layer "One" {
  }
  layer "Two" {
  }
}
${other}`);
});
