import { describe, expect, it } from "vitest";
import { editSource, parse, registerEntities } from "../src/index.ts";

const entity = { size: { width: 4, depth: 4, height: 3 }, colourRoles: ["body"] };
registerEntities({ types: Object.fromEntries(["server", "database", "cache", "queue", "vpc"].map((name) => [name, entity])) });

/** Drags a node in the laid-out `source`; gives back the new text. */
const drag = async (source: string, id: string, dx: number, dy: number) =>
  editSource(source, await parse(source), { type: "move", id, dx, dy });

describe("dragging", () => {
  it("writes `at`, keeping formatting and comments", async () => {
    const source = `%% the edge
server web "Web"   [ color: red, at: 2, 3 ]  %% pinned
database db   %% the store
cache c [color: blue]
queue q [nudge: 1,1, color: blue]
`;
    expect(await drag(source, "web", 4, -1)).toBe(source.replace("at: 2, 3", "at: 6, 2"));

    const at = (await parse(source)).nodes.find((n) => n.id === "db")!.position;
    expect(await drag(source, "db", 1, 2)).toBe(source.replace("database db", `database db [at: ${at.x + 1},${at.y + 2}]`));
    expect(await drag(source, "c", 1, 0)).toMatch(/cache c \[color: blue, at: -?\d+,-?\d+\]\n/);
    expect(await drag(source, "q", 1, 0)).toMatch(/queue q \[at: -?\d+,-?\d+, color: blue\]\n/);
    expect(await drag(source, "web", 0, 0)).toBe(source);
  });

  it("keeps relative placement while the drag fits it, changing only gap and nudge", async () => {
    const source = `server a [at: 0,0]
server b [right-of: a]   %% next to a
server c [below: a, gap: 3, color: red]
`;
    const b = (dx: number, dy: number) => drag(source, "b", dx, dy);
    const written = (attributes: string) => source.replace("right-of: a", attributes);

    expect(await b(1, 0)).toBe(written("right-of: a, gap: 3"));
    expect(await b(0, 1)).toBe(written("right-of: a, nudge: 0,1"));
    expect(await b(-2, -1)).toBe(written("right-of: a, gap: 0, nudge: 0,-1"));
    // A nudge changes, and goes when it comes to nothing.
    expect(await drag(written("right-of: a, nudge: 0,1"), "b", 0, 1)).toBe(written("right-of: a, nudge: 0,2"));
    expect(await drag(written("right-of: a, nudge: 0,1"), "b", 0, -1)).toBe(source);
    expect(await drag(source, "c", -1, -1)).toBe(source.replace("gap: 3, color: red", "gap: 2, color: red, nudge: -1,0"));

    // Clearly away: past the anchor, far off, or out of line with it.
    for (const [dx, dy] of [[-3, 0], [20, 0], [0, 4]] as const) {
      expect(await b(dx, dy)).toBe(written(`at: ${6 + dx},${dy}`));
    }
    expect(await drag(source, "c", 9, 0)).toBe(source.replace("below: a, gap: 3", "at: 9,7"));
  });

  it("puts the node where it was dropped, along with what is placed beside it", async () => {
    for (const source of [
      "server a [at: 0,0]\nserver b [right-of: a]\nserver c [below: b]\na --> c",
      // The left-of node reaches past the corner that `at` counts from.
      "vpc v {\n  server a [at: 1,1]\n  server b [left-of: a]\n  server c\n}",
    ]) {
      const before = await parse(source);
      for (const id of ["a", "b", "c"]) {
        const after = await parse(editSource(source, before, { type: "move", id, dx: 1, dy: 1 }), { previous: before });
        const was = before.nodes.find((n) => n.id === id)!.position;
        expect([id, after.nodes.find((n) => n.id === id)!.position]).toEqual([id, { ...was, x: was.x + 1, y: was.y + 1 }]);
      }
      // Parsing the same text again moves nothing.
      expect((await parse(source, { previous: before })).nodes).toEqual(before.nodes);
    }
  });
});
