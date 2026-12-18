import { describe, expect, it } from "vitest";
import { type Edit, editSource, parse, registerEntities } from "../src/index.ts";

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

/** Makes `edit` to the laid-out `source`; gives back the new text. */
const edited = async (source: string, edit: Edit) => editSource(source, await parse(source), edit);

describe("adding", () => {
  it("inserts a statement in the right container, with an unused id", async () => {
    const source = `vpc v {
    server server1   %% first
}

server1 --> v
`;
    const add = (parent?: string) => edited(source, { type: "add", entity: "server", ...(parent && { parent }) });

    expect(await add()).toBe(source.replace("}\n", "}\nserver server2\n"));
    expect(await add("v")).toBe(source.replace("first\n", "first\n    server server2\n"));
    // A leaf gets braces, ahead of its comment.
    expect(await add("server1")).toBe(source.replace("server server1   %% first", "server server1 {   %% first\n      server server2\n    }"));
    expect(await edited("", { type: "add", entity: "cache", at: { x: -2, y: 3 } })).toBe("cache cache1 [at: -2,3]\n");
    expect(await edited("cache c", { type: "add", entity: "cache" })).toBe("cache c\ncache cache1");
  });

  it("writes `at` so that the node lands where it was dropped", async () => {
    const source = "vpc v {\n  server a [at: 1,1]\n}\nserver b [at: 20,0]\n";
    const before = await parse(source);
    for (const parent of ["v", "b"]) {
      const { x, y } = before.nodes.find((n) => n.id === parent)!.position;
      const at = { x: x + 8, y: y + 2 };
      const after = await parse(editSource(source, before, { type: "add", entity: "cache", parent, at }), { previous: before });
      expect(after.nodes.find((n) => n.id === "cache1")).toMatchObject({ parent, position: at });
    }
  });
});

describe("linking", () => {
  it("writes a link of the chosen type after the others", async () => {
    const source = "server a\nserver b\n\na --> b : x  %% first\n\n%% end\n";
    expect(await edited(source, { type: "link", from: "b", to: "a", operator: "-.->" })).toBe(
      source.replace("%% first\n", "%% first\nb -.-> a\n"),
    );
    expect(await edited("server a\nserver b", { type: "link", from: "a", to: "b", operator: "==>" })).toBe(
      "server a\nserver b\na ==> b",
    );
  });
});

describe("deleting", () => {
  const source = `%% the estate
vpc v {
  server a [at: 0,0]   %% going
  server b [right-of: a, color: red]
  cache c [below: b]
}
database db

a --> b
b --> db : 1
b --> db : 2   %% second
db --> c
`;

  it("removes a node with its links, pinning what was placed beside it", async () => {
    const next = await edited(source, { type: "delete", kind: "node", id: "a" });
    const { position } = (await parse(source)).nodes.find((n) => n.id === "b")!;
    expect(position).toMatchObject({ x: expect.any(Number) });
    expect(next).toBe(
      source
        .replace("  server a [at: 0,0]   %% going\n", "")
        .replace("right-of: a", "at: 6,0")
        .replace("a --> b\n", ""),
    );
  });

  it("removes a container with its contents, keeping unrelated links written inside it", async () => {
    const nested = "server x\nserver y\nvpc v {\n  server a\n  x --> y\n  a --> x\n}\ny --> a\n";
    expect(await edited(nested, { type: "delete", kind: "node", id: "v" })).toBe("server x\nserver y\nx --> y\n");
    expect(await edited(source, { type: "delete", kind: "node", id: "v" })).toBe("%% the estate\ndatabase db\n\n");
  });

  it("removes just the chosen link", async () => {
    expect(await edited(source, { type: "delete", kind: "link", id: "b>db#2" })).toBe(
      source.replace("b --> db : 2   %% second\n", ""),
    );
  });
});

describe("saving the view", () => {
  const save = (source: string, collapsed: string[], camera = { panX: 1.23456, panY: -3, zoom: 1.5, yaw: -90 }) =>
    edited(source, { type: "save-view", camera, collapsed });
  const camera = "camera: 1.23,-3,1.5,-90";

  it("writes the camera into the header, leaving its other settings alone", async () => {
    const body = "server a   %% first\n";
    for (const [header, saved] of [
      ["", `%%{ ${camera} }%%\n`],
      ["%%{ theme: gameboy }%% %% look\n", `%%{ theme: gameboy, ${camera} }%% %% look\n`],
      ["%%{ camera: 0, 0, 2, 45 , theme: gameboy }%%\n", `%%{ ${camera} , theme: gameboy }%%\n`],
      ["%%{}%%\n", `%%{ ${camera} }%%\n`],
    ]) {
      expect(await save(header + body, [])).toBe(saved + body);
    }
    const map = await parse(await save(body, []));
    expect(map.header?.camera).toEqual({ panX: 1.23, panY: -3, zoom: 1.5, yaw: -90 });
  });

  it("writes `[collapsed]` on what is collapsed and takes it off the rest", async () => {
    const source = `%%{ ${camera} }%%
vpc a "A" {
  server s
}
vpc b [collapsed] {
  server t
}
vpc c [color: red, collapsed] {
  server u [collapsed]
}
vpc d [at: 30,0] {
  server v
}
`;
    const next = await save(source, ["a", "d", "u"]);
    expect(next).toBe(
      source
        .replace('vpc a "A" {', 'vpc a "A" [collapsed] {')
        .replace("vpc b [collapsed] {", "vpc b {")
        .replace("color: red, collapsed", "color: red")
        .replace("at: 30,0", "at: 30,0, collapsed"),
    );
    expect((await parse(next)).nodes.filter((n) => n.collapsed).map((n) => n.id)).toEqual(["a", "u", "d"]);
  });
});
