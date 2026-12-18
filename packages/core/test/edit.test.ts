import { describe, expect, it } from "vitest";
import { type Edit, editSource, parse, previousFor, registerEntities } from "../src/index.ts";

const entity = { size: { width: 4, depth: 4, height: 3 }, colourRoles: ["body", "light"] };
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

    expect(await b(1, 0)).toBe(written("right-of: a, gap: 5"));
    expect(await b(0, 1)).toBe(written("right-of: a, nudge: 0,1"));
    expect(await b(-2, -1)).toBe(written("right-of: a, gap: 2, nudge: 0,-1"));
    // A nudge changes, and goes when it comes to nothing.
    expect(await drag(written("right-of: a, nudge: 0,1"), "b", 0, 1)).toBe(written("right-of: a, nudge: 0,2"));
    expect(await drag(written("right-of: a, nudge: 0,1"), "b", 0, -1)).toBe(source);
    expect(await drag(source, "c", -1, -1)).toBe(source.replace("gap: 3, color: red", "gap: 2, color: red, nudge: -1,0"));

    // Clearly away: past the anchor, far off, or out of line with it.
    for (const [dx, dy] of [[-5, 0], [20, 0], [0, 4]] as const) {
      expect(await b(dx, dy)).toBe(written(`at: ${8 + dx},${dy}`));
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

describe("editing properties", () => {
  /** Makes the edits to node `a` in turn, parsing afresh before each. */
  const after = async (source: string, ...edits: Record<string, unknown>[]) => {
    for (const edit of edits) source = editSource(source, await parse(source), { id: "a", ...edit } as Edit);
    return source;
  };
  const read = async (source: string) => (await parse(source)).nodes[0]!;

  it("writes the label", async () => {
    const source = "server a [color: red]  %% main\n";
    const labelled = await after(source, { type: "label", label: "Web, front" });
    expect(labelled).toBe('server a "Web, front" [color: red]  %% main\n');
    expect((await read(labelled)).label).toBe("Web, front");
    expect(await after(labelled, { type: "label", label: "API" })).toBe(labelled.replace("Web, front", "API"));
    expect(await after(labelled, { type: "label", label: "" })).toBe(source);
    await expect(after(source, { type: "label", label: 'say "hi"' })).rejects.toThrow("quotes");
  });

  it("writes a colour for each role", async () => {
    const source = 'server a "A" [at: 1,2]  %% main\n';
    const color = (role: string, color: string) => ({ type: "color", role, color });
    const coloured = await after(source, color("body", "#f00"), color("light", "green"));
    expect(coloured).toBe(source.replace("at: 1,2", "at: 1,2, color.body: #f00, color.light: green"));
    expect((await read(coloured)).colors).toEqual({ body: "#f00", light: "green" });
    // What is written is changed, and `color` is the first role.
    expect(await after("server a [color: red]", color("body", "blue"))).toBe("server a [color: blue]");
    expect(await after(coloured, color("body", ""), color("light", ""))).toBe(source);
    expect(await after("server a [color: red]", color("body", ""))).toBe("server a");
    await expect(after(source, color("body", "not a colour"))).rejects.toThrow("Invalid color");
    await expect(after(source, color("roof", "red"))).rejects.toThrow('no colour role "roof"');
  });

  it("adds, changes and takes away icons", async () => {
    const source = 'server a "A"  %% main\n';
    const icon = (index: number | undefined, source?: string, on = "top") => ({
      type: "icon",
      ...(index !== undefined && { index }),
      ...(source !== undefined && { icon: { source, on } }),
    });
    const two = await after(source, icon(undefined, "nginx", "front"), icon(undefined, "./db.svg"));
    expect(two).toBe(source.replace('"A"', '"A" [icon: nginx on front, icon: ./db.svg on top]'));
    const crisp = await after(two, { type: "flag", flag: "crisp", set: true });
    expect((await read(crisp)).icons).toEqual([
      { source: "nginx", on: "front", crisp: true },
      { source: "./db.svg", on: "top", crisp: true },
    ]);
    expect(await after(crisp, { type: "flag", flag: "crisp", set: false })).toBe(two);
    expect(await after(two, icon(1, "redis", "left"))).toBe(two.replace("./db.svg on top", "redis on left"));
    expect(await after(two, icon(0))).toBe(source.replace('"A"', '"A" [icon: ./db.svg on top]'));
    // `crisp` goes with the last icon.
    expect(await after(two, icon(1), icon(0))).toBe(source);
    expect(await after(crisp, icon(0), icon(0))).toBe(source);
    await expect(after(source, icon(undefined, "a]b"))).rejects.toThrow("as an icon");
    await expect(after(source, icon(undefined, "nginx", "roof"))).rejects.toThrow('no icon slot "roof"');
  });
});

describe("collapsing", () => {
  it("writes `[collapsed]` and takes it away again", async () => {
    const source = "vpc v [walls] {   %% the network\n  server a\n}\n";
    const flag = (text: string, set: boolean) => edited(text, { type: "flag", id: "v", flag: "collapsed", set });
    const collapsed = await flag(source, true);
    expect(collapsed).toBe(source.replace("[walls]", "[walls, collapsed]"));
    expect((await parse(collapsed)).nodes[0]!.collapsed).toBe(true);
    expect(await flag(collapsed, false)).toBe(source);
  });
});

describe("renaming", () => {
  const source = `%% web is the front end
vpc web-vpc {
  server web "web" [color: red]   %% web
  server api [right-of: web]
}
database db
web-->db : web
db <--> web [color: blue]
api --> db
`;
  const rename = async (id: string, to: string) => editSource(source, await parse(source), { type: "rename", id, to });

  it("changes the id and everything that refers to it, leaving the rest", async () => {
    expect(await rename("web", "front")).toBe(
      source
        .replace('server web "web"', 'server front "web"')
        .replace("right-of: web", "right-of: front")
        .replace("web-->db", "front-->db")
        .replace("db <--> web", "db <--> front"),
    );
    expect(await rename("web-vpc", "main")).toBe(source.replace("vpc web-vpc", "vpc main"));
    expect(await rename("web", "web")).toBe(source);
  });

  it("rejects an id that is taken or can't be written", async () => {
    await expect(rename("web", "db")).rejects.toThrow('There is already a node "db"');
    for (const to of ["", "two words", "1st", "a--b", "a-"]) await expect(rename("web", to)).rejects.toThrow("Invalid id");
  });

  it("leaves the node where it was", async () => {
    const before = await parse(source);
    const edit = { type: "rename", id: "web-vpc", to: "main" } as const;
    const after = await parse(editSource(source, before, edit), { previous: previousFor(before, edit) });
    expect(after.nodes.map((n) => n.position)).toEqual(before.nodes.map((n) => n.position));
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
        .replace("right-of: a", "at: 8,0")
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
