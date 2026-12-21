import { describe, expect, it } from "vitest";
import {
  type Edit,
  editSource,
  EditError,
  ParseError,
  parse,
  pinConnectionIds,
  previousFor,
  sourceSpans,
  registerEntities,
  moveStretch,
  bump,
  moveCorner,
  removeCorner,
  refit,
  unfit,
  unitNearest,
} from "../src/index.ts";

const entity = { size: { width: 4, depth: 4, height: 3 }, colourRoles: ["body", "light"] };
registerEntities({ types: Object.fromEntries(["server", "database", "cache", "queue"].map((name) => [name, entity])) });
registerEntities({ types: { vpc: { ...entity, platform: true } } });

/** Drags a node in the laid-out `source`; gives back the new text. */
const drag = async (source: string, id: string, dx: number, dy: number) =>
  editSource(source, await parse(source), { type: "move", id, dx, dy });

const nodeIn = async (text: string, id: string) => (await parse(text)).nodes.find((n) => n.id === id)!;

describe("dragging", () => {
  it("writes where everything is, so that only what was dragged moves", async () => {
    const source = `%% the edge
server web "Web"   [color: red, at: 0, 0]  %% pinned
server api [right-of: web]
server db [below: web, gap: 6]
`;
    const before = await parse(source);
    const next = await drag(source, "web", -6, 0);
    expect(next).toBe(
      source
        .replace("at: 0, 0", "at: -6,0")
        .replace("right-of: web", "at: 8,0")
        .replace("below: web, gap: 6", "at: 0,10"),
    );
    // From the text alone, with nothing remembered.
    const after = await parse(next);
    expect(after.nodes.map((n) => n.position)).toEqual([
      { ...before.nodes[0]!.position, x: -6 },
      ...before.nodes.slice(1).map((n) => n.position),
    ]);
    expect(await drag(source, "web", 0, 0)).toBe(source);
  });

  it("slides a dropped object off another one", async () => {
    const next = await drag("server a [at: 0,0]\nserver b [at: 20,0]\n", "b", -19, 0);
    expect((await nodeIn(next, "b")).position).toMatchObject({ x: 5, y: 0 });
  });

  it("puts an object in every platform it stands on, its home holding most of it", async () => {
    const source = `vpc v [at: 0,0, size: 12x12] {
  server a [at: 2,2]
}
vpc w [at: 16,0, size: 12x12]
`;
    const inside = await drag(source, "a", 17, 0);
    expect(inside).toBe(
      "vpc v [at: 0,0, size: 12x12] {\n}\nvpc w [at: 16,0, size: 12x12] {\n  server a [at: 3,2]\n}\n",
    );
    const out = await drag(source, "a", 0, 20);
    expect(await nodeIn(out, "a")).toMatchObject({ position: { x: 2, y: 22 } });
    expect((await nodeIn(out, "a")).parent).toBeUndefined();

    // A platform dragged half under the object shares it, and carries only what is its own.
    const shared = await drag(source, "w", -12, 0);
    expect(shared).toContain("server a [at: 2,2, also-in: w]");
    expect((await nodeIn(shared, "a")).alsoIn).toEqual(["w"]);
    expect(await drag(shared, "w", 12, 0)).toBe(source.replace("size: 12x12]\n", "size: 12x12]\n"));
    const carried = await drag(shared, "v", 0, 30);
    expect(await nodeIn(carried, "a")).toMatchObject({ parent: "v", position: { x: 2, y: 32 } });
    expect((await nodeIn(carried, "a")).alsoIn).toBeUndefined();

    // Deleting its home leaves it on the other platform.
    const deleted = await edited(shared, { type: "delete", kind: "node", id: "v" });
    expect(await nodeIn(deleted, "a")).toMatchObject({ parent: "w", position: { x: 2, y: 2 } });
  });
});

describe("editing properties", () => {
  /** Makes the edits to node `a` in turn, parsing afresh before each. */
  const after = async (source: string, ...edits: Record<string, unknown>[]) => {
    for (const edit of edits) source = editSource(source, await parse(source), { id: "a", ...edit } as Edit);
    return source;
  };
  const read = async (source: string) => (await parse(source)).nodes[0]!;

  it("changes an entity type without changing its text properties or position", async () => {
    registerEntities({ types: { laptop: { ...entity, size: { width: 8, depth: 5, height: 2 } } } });
    const source = 'server a "A" [color: red]  %% main\n';
    const before = await parse(source);
    const edit = { type: "entity-type", id: "a", entity: "laptop" } as const;
    const next = editSource(source, before, edit);
    expect(next).toBe('laptop a "A" [color: red]  %% main\n');
    expect(await parse(next, { previous: previousFor(before, edit) })).toMatchObject({
      nodes: [{ type: "laptop", position: before.nodes[0]!.position }],
    });
    expect(() => editSource(source, before, { ...edit, entity: "unknown" })).toThrow("Unknown entity type");
  });

  it("writes the label", async () => {
    const source = "server a [color: red]  %% main\n";
    const labelled = await after(source, { type: "label", label: "Web, front" });
    expect(labelled).toBe('server a "Web, front" [color: red]  %% main\n');
    expect((await read(labelled)).label).toBe("Web, front");
    expect(await after(labelled, { type: "label", label: "API" })).toBe(labelled.replace("Web, front", "API"));
    expect(await after(labelled, { type: "label", label: "" })).toBe(source);
    await expect(after(source, { type: "label", label: 'say "hi"' })).rejects.toThrow("quotes");
  });

  it("sets how a label looks and where it leads, on a node or a line", async () => {
    const source = 'server a "A"  %% main\nserver b\na --> b : go\n';
    const set = (kind: "node" | "link", id: string, key: "size" | "href" | "background", value: string) => ({
      type: "look" as const,
      kind,
      id,
      key,
      value,
    });
    const next = await after(
      source,
      set("node", "a", "size", "16"),
      set("node", "a", "href", "https://example.com/a?b=1"),
      {
        type: "label",
        label: "**A**\nsecond",
      },
    );
    expect((await read(next)).label).toBe("**A**\nsecond");
    expect((await read(next)).look).toEqual({ size: 16, href: "https://example.com/a?b=1" });
    const linked = await edited(source, set("link", "1", "background", "#fff"));
    expect(linked).toContain("a --> b : go [text-bg: #fff]");
    expect(await edited(linked, set("link", "1", "background", ""))).toBe(source);
    await expect(after(source, set("node", "a", "href", "javascript:alert(1)"))).rejects.toThrow("address");
    await expect(after(source, set("node", "a", "href", "\u0001javascript:alert(1)"))).rejects.toThrow("address");
    // Lists of numbers, which mustn't swallow what follows them.
    const boxed = await read(
      "%%{ text-padding: 4,8, renderer: sketch }%%\nserver a [text-position: left, text-offset: -4,12, text-size: 12]\n",
    );
    expect(boxed.look).toEqual({ position: "left", offset: [-4, 12], size: 12 });
  });

  it("fades an object by its own attribute and a line by its colour", async () => {
    const source = "server a\nserver b\na --> b\n";
    const faded = await edited(source, { type: "opacity", id: "a", opacity: 0.5 });
    expect(faded).toContain("server a [opacity: 0.5]");
    expect(await edited(faded, { type: "reset-style", id: "a" })).toBe(source);
    expect(await edited(source, { type: "restyle", id: "1", color: "#ff000080" })).toContain(
      "a --> b [color: #ff000080]",
    );
    const moving = await edited(source, { type: "restyle", id: "1", trafficColor: "#00ff00", trafficOpacity: 0.5 });
    expect(moving).toContain("a --> b [traffic-color: #00ff00, traffic-opacity: 0.5]");
    expect(await edited(moving, { type: "restyle", id: "1", trafficColor: "", trafficOpacity: "" })).toBe(source);
  });

  it("sets how all labels look in the header, and clears their own styles", async () => {
    // Only what is asked changes: the odd spacing stays.
    const spaced = "%%{renderer:sketch,  text-padding: 4,8 }%%\nserver a\n";
    expect(await edited(spaced, { type: "label-defaults", key: "padding", value: "2" })).toBe(
      spaced.replace("4,8", "2"),
    );
    expect(await edited(spaced, { type: "label-defaults", value: "" })).toBe("%%{renderer:sketch }%%\nserver a\n");
    const source = "%%{ renderer: sketch }%%\nserver a [text-size: 9, href: /a]\nserver b\na --> b [text-bg: #fff]\n";
    const all = await edited(source, { type: "label-defaults", key: "background", value: "#00000080" });
    expect(all).toContain("%%{ renderer: sketch, text-bg: #00000080 }%%");
    expect(await edited(all, { type: "label-defaults", value: "" })).toBe(source);
    expect(await edited(source, { type: "clear-label-styles" })).toBe(
      "%%{ renderer: sketch }%%\nserver a [href: /a]\nserver b\na --> b\n",
    );
  });

  it("writes a colour for each role", async () => {
    const source = 'server a "A" [at: 1,2]  %% main\n';
    const color = (role: string, color: string) => ({ type: "color", role, color });
    const coloured = await after(source, color("body", "#f00"), color("light", "green"));
    expect(coloured).toBe(source.replace("at: 1,2", "at: 1,2, color.body: #f00, color.light: green"));
    // What is written is changed, and `color` is the first role.
    expect(await after("server a [color: red]", color("body", "blue"))).toBe("server a [color: blue]");
    expect(await after(coloured, color("body", ""), color("light", ""))).toBe(source);
    expect(await after("server a [color: red]", color("body", ""))).toBe("server a");
    // Without a role, every colour goes and the rest stays.
    expect(await after(coloured, { type: "reset-style" })).toBe(source);
    await expect(after(source, color("body", "not a colour"))).rejects.toThrow("Invalid color");
    // Several nodes at once; what is written is changed, and what is not is added.
    const paint = { type: "paint", ids: ["a", "v"], colors: { body: "#f00", light: "green" } } as const;
    expect(
      await after("server a [color: red, at: 0,0]\nserver b [color: red]\n", { type: "paint", ids: ["a", "b"] }),
    ).toBe("server a [at: 0,0]\nserver b\n");
    expect(await after("server a [color: red]\nvpc v {\n  server b\n}\n", paint)).toBe(
      "server a [color: #f00, color.light: green]\nvpc v [color.body: #f00, color.light: green] {\n  server b\n}\n",
    );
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
    const source = "vpc v [z: 1] {   %% the network\n  server a\n}\n";
    const flag = (text: string, set: boolean) => edited(text, { type: "flag", id: "v", flag: "collapsed", set });
    const collapsed = await flag(source, true);
    expect(collapsed).toBe(source.replace("[z: 1]", "[z: 1, collapsed]"));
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
    // A branch of a line keeps its id when the node the line starts from is renamed.
    const forked = `${source}1@1 --> api\n`;
    const renamed = await editSource(forked, await parse(forked), { type: "rename", id: "web", to: "front" });
    expect((await parse(renamed)).links.map(({ id }) => id)).toEqual(["1", "2", "3", "1.1"]);
  });

  it("rejects an id that is taken or can't be written", async () => {
    await expect(rename("web", "db")).rejects.toThrow('There is already a node "db"');
    for (const to of ["", "two words", "1st", "a--b", "a-"])
      await expect(rename("web", to)).rejects.toThrow("Invalid id");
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
  it("copies an object two units to its right, with its label and look", async () => {
    const source = 'server web "Web" [at: 1,1, color: red]\nserver db [right-of: web, gap: 6]\n';
    expect(await edited(source, { type: "duplicate", id: "web" })).toBe(
      'server web "Web" [at: 1,1, color: red]\nserver server1 "Web" [at: 7,1, color: red]\nserver db [at: 11,1]\n',
    );
  });

  it("adds a statement with an unused id to the platform it lands on", async () => {
    const source = `vpc v [at: 0,0, size: 20x12] {
    server server1 [at: 2,2]   %% first
}

server1 --> v
`;
    const add = (at?: { x: number; y: number }, parent?: string) =>
      edited(source, { type: "add", entity: "server", ...(at && { at }), ...(parent && { parent }) });

    expect(await add({ x: 12, y: 3 })).toBe(source.replace("first\n", "first\n    server server2 [at: 12,3]\n"));
    expect(await add({ x: 30, y: 0 })).toBe(source.replace("}\n", "}\nserver server2 [at: 30,0]\n"));
    // Over another object: beside it. Told only the platform: somewhere clear on it.
    for (const next of [await add({ x: 2, y: 2 }), await add(undefined, "v")]) {
      expect(await nodeIn(next, "server2")).toMatchObject({ parent: "v" });
      expect((await nodeIn(next, "server2")).position).not.toEqual((await nodeIn(next, "server1")).position);
    }
    expect(await edited("", { type: "add", entity: "cache", at: { x: -2, y: 3 } })).toBe("cache cache1 [at: -2,3]\n");
  });
});

describe("lines", () => {
  it("writes a link of the chosen type after the others, and a branch from a unit along a line", async () => {
    const source = "server a\nserver b\n\na --> b : x  %% first\n\n%% end\n";
    expect(await edited(source, { type: "link", from: "b", to: "a", operator: "-.->" })).toBe(
      source.replace("%% first\n", "%% first\nb -.-> a [id: 2]\n"),
    );

    // A branch is written as `line@units`, and reads back as a leg of that line. It copies its parent's style
    // when made, and restyling it afterwards changes only it.
    const forked = "server a [at: 0,0]\nserver b [at: 12,0]\nserver c [at: 12,8]\na -.-> b [color: red]\n";
    // A press on the line snaps to the unit nearest the pointer: the third unit of this one is at (7, 2).
    const [trunk] = (await parse(forked)).links;
    expect(unitNearest(trunk!.path, ({ x, y }) => ({ x, y }), { x: 7.4, y: 2.3 })).toBe(3);
    const branched = await edited(forked, { type: "link", from: "1@3", to: "c", operator: "-->" });
    // The id is written when the connection is made, so later text can't renumber it.
    expect(branched).toBe(`${forked}1@3 -.-> c [color: red, id: 1.1]\n`);
    const { links } = await parse(branched);
    expect(links[1]).toMatchObject({ id: "1.1", from: "1", fromUnits: 3, to: "c", style: "dashed" });
    // Typed in ahead of it, a new branch takes the next free id, and the one made here keeps its own.
    const typed = branched.replace("1@3 -.-> c", "1@1 --> c\n1@3 -.-> c");
    expect((await parse(typed)).links.map(({ id }) => id)).toEqual(["1", "1.2", "1.1"]);
    const restyled = await edited(branched, { type: "restyle", id: "1.1", label: "leg", color: "blue" });
    expect(restyled).toBe(`${forked}1@3 -.-> c : "leg" [color: blue, id: 1.1]\n`);
    expect((await parse(restyled)).links[0]).toEqual(links[0]);
    // The other way round: a connection from a node that ends on a unit of a line is a merge.
    const merged = await edited(forked, { type: "link", from: "c", to: "1@3", operator: "-->" });
    expect(merged).toBe(`${forked}c --> 1@3 [id: 2]\n`);
    expect((await parse(merged)).links[1]).toMatchObject({ id: "2", from: "c", to: "1", toUnits: 3 });
  });

  it("moves a branch's start or a merge's end along its line, and reshapes a merge without detaching it", async () => {
    const text =
      "server a [at: 0,0]\nserver b [at: 12,0]\nserver c [at: 12,8]\na --> b [id: 1]\n1@3 --> c [id: 1.1]\nc --> 1@3 [id: 2]\n";
    expect(await edited(text, { type: "reshape", id: "1.1", from: "1@5" })).toBe(text.replace("1@3 -->", "1@5 -->"));
    expect(await edited(text, { type: "reshape", id: "2", to: "1@4" })).toBe(text.replace("1@3 [id", "1@4 [id"));
    expect(await edited(text, { type: "reshape", id: "2", via: [{ x: 14, y: 4 }] })).toBe(
      text.replace("[id: 2]", "[id: 2, via: 14,4]"),
    );
  });

  it("pins the ids a hand-typed diagram gives its connections, so a branch inserted above keeps them", async () => {
    const typed =
      "server a [at: 0,0]\nserver b [at: 12,0]\nserver c [at: 12,8]\nserver d [at: 20,8]\na --> b\n1@3 --> c\n";
    const pinned = pinConnectionIds(typed);
    expect(pinned).toBe(
      typed.replace("a --> b\n", "a --> b [id: 1]\n").replace("1@3 --> c\n", "1@3 --> c [id: 1.1]\n"),
    );
    const inserted = pinned.replace("1@3 --> c", "1@2 --> d\n1@3 --> c");
    expect((await parse(inserted)).links.map(({ id }) => id)).toEqual(["1", "1.2", "1.1"]);
  });

  const source = `vpc v [at: 0,0, size: 40x30] {
  server a [at: 4,4]
  server b [at: 24,4]
}
`;
  const pathOf = async (text: string) => (await parse(text)).links[0]!.path.map(({ x, y }) => [x, y]);

  it("draws from a side to another or to a loose end, and reshapes it", async () => {
    const drawn = await edited(source, {
      type: "link",
      from: "a",
      fromSide: "bottom",
      to: "b",
      toSide: "bottom",
      operator: "-->",
    });
    expect(drawn).toBe(`${source}a --> b [from: bottom, to: bottom, id: 1]\n`);
    expect(
      await edited(source, { type: "link", from: "a", fromSide: "right", to: { x: -3, y: 20 }, operator: "-->" }),
    ).toBe(`${source}a --> -3,20 [from: right, id: 1]\n`);

    const id = "1";
    const via = [
      { x: 6, y: 16 },
      { x: 26, y: 16 },
    ];
    const shaped = await edited(drawn, { type: "reshape", id, via });
    expect(shaped).toBe(`${source}a --> b [from: bottom, to: bottom, id: 1, via: 6,16 26,16]\n`);
    expect(await pathOf(shaped)).toEqual([
      [6, 8],
      [6, 16],
      [26, 16],
      [26, 8],
    ]);
    // No corners hands it back to automatic.
    expect(await edited(shaped, { type: "reshape", id, via: [] })).toBe(drawn);

    // A leg from a unit along the line leaves the line where it now runs, and a line re-routed
    // shorter than that unit is an error.
    const trunk = `${source}a --> b [from: bottom, to: bottom, via: 6,16 26,16]\n1@30 --> b\n`;
    const after = await parse(trunk.replace("6,16 26,16", "6,20 26,20"));
    // Thirty steps along the new route: up 12, then 18 across.
    expect(after.links[1]!.path[0]).toEqual({ x: 24, y: 20, z: 1 });
    const short = await edited(trunk, { type: "reshape", id, via: [] })
      .then((text) => parse(text))
      .catch((thrown: unknown) => thrown);
    expect(short).toBeInstanceOf(ParseError);
    expect(short).toMatchObject({ message: expect.stringContaining("past the end") });

    // A new attribute goes after the ones there.
    expect(await edited(shaped, { type: "restyle", id, operator: "==>", label: "up", color: "red" })).toBe(
      shaped.replace("a --> b [", 'a ==> b : "up" [').replace("26,16]", "26,16, color: red]"),
    );
  });

  it("changes only the part of a line an edit concerns", async () => {
    const line = (rest: string) => `${source}${rest}\n`;
    const text = line(
      "a   -->   b :  go  [  via: 6,16  26,16 ,traffic: comet,  color:   red ,from:bottom 2 ]  %% keep",
    );
    const id = "1";
    // The value changes in place.
    expect(await edited(text, { type: "restyle", id, color: "blue" })).toBe(text.replace("red", "blue"));
    expect(await edited(text, { type: "restyle", id, traffic: "pulses" })).toBe(text.replace("comet", "pulses"));
    expect(await edited(text, { type: "restyle", id, label: "up" })).toBe(text.replace("go", '"up"'));
    expect(await edited(text, { type: "restyle", id, operator: "==>" })).toBe(text.replace("-->", "==>"));
    expect(
      await edited(text, {
        type: "reshape",
        id,
        via: [
          { x: 7, y: 16 },
          { x: 26, y: 16 },
        ],
      }),
    ).toBe(text.replace("6,16  26", "7,16 26"));
    // A new one goes last, a removed one takes its comma, and the rest stays as typed.
    expect(await edited(text, { type: "look", kind: "link", id, key: "size", value: "12" })).toBe(
      text.replace(" ]", ", text-size: 12 ]"),
    );
    expect(await edited(text, { type: "restyle", id, color: "" })).toBe(text.replace(",  color:   red", ""));
    expect(await edited(text, { type: "restyle", id, label: "" })).toBe(text.replace(" :  go", ""));
    // The last attribute takes the brackets with it, and the first one its comma.
    const one = line("a --> b [color: red]  %% keep");
    expect(await edited(one, { type: "restyle", id, color: "" })).toBe(line("a --> b  %% keep"));
    expect(await edited(one, { type: "restyle", id, label: "x", traffic: "comet" })).toBe(
      line('a --> b : "x" [color: red, traffic: comet]  %% keep'),
    );
  });

  it("keeps corners where they are unless both ends travel", async () => {
    const shaped = `${source}a --> b [from: bottom, to: bottom, via: 6,16 26,16]\nb --> 30,20 [from: bottom]\n`;
    const one = await drag(shaped, "a", 2, 0);
    expect(one).toContain("via: 6,16 26,16");
    // The first stretch turns once to reach them.
    expect(await pathOf(one)).toEqual([
      [8, 8],
      [8, 16],
      [26, 16],
      [26, 8],
    ]);
    const both = await drag(shaped, "v", 10, 5);
    expect(both).toContain("via: 16,21 36,21");
    // The loose end is on the platform.
    expect(both).toContain("b --> 40,25");
  });

  it("takes corners out, and moves and adds them in right angles", () => {
    const path = [
      { x: 0, y: 0 },
      { x: 0, y: 8 },
      { x: 20, y: 8 },
      { x: 20, y: 0 },
    ];
    expect(moveStretch(path, 1, 2)).toEqual([path[0], { x: 0, y: 10 }, { x: 20, y: 10 }, path[3]]);
    // An end stays put, with a short leg to the moved stretch.
    expect(moveStretch(path, 0, 3)).toEqual([
      path[0],
      { x: 0, y: 2 },
      { x: 3, y: 2 },
      { x: 3, y: 8 },
      path[2],
      path[3],
    ]);
    const bumped = bump(path, 1, 4);
    expect(bumped.slice(2, 6)).toEqual([
      { x: 8, y: 8 },
      { x: 8, y: 12 },
      { x: 12, y: 12 },
      { x: 12, y: 8 },
    ]);
    expect(removeCorner(bumped, 3)).toEqual(path);
    // An end that can slide goes along instead.
    const reach = { x: [0, 8] as const, y: [0, 0] as const };
    expect(moveStretch(path, 0, 3, { from: reach })).toEqual([{ x: 3, y: 0 }, { x: 3, y: 8 }, path[2], path[3]]);
    expect(moveCorner(path, 1, { x: 4, y: 12 }, { from: reach })).toEqual([
      { x: 4, y: 0 },
      { x: 4, y: 12 },
      { x: 20, y: 12 },
      path[3],
    ]);
  });

  it("keeps where along a side an end was put", async () => {
    const shape = { fromSide: "bottom", fromAt: 1, toSide: "bottom", toAt: 3, via: [{ x: 15, y: 16 }] } as const;
    const placed = await edited(`${source}a --> b\n`, { type: "reshape", id: "1", ...shape });
    expect(placed).toContain("a --> b [from: bottom 1, to: bottom 3, via: 15,16]");
    expect(await pathOf(placed)).toEqual([
      [5, 8],
      [5, 16],
      [27, 16],
      [27, 8],
    ]);
  });

  it("shows a style's footprint about the same middle, and takes line ends back to the text's terms", async () => {
    const map = await parse(`${source}a --> b [from: bottom 1, to: bottom 3, via: 5,16 27,16]\n`);
    const fitted = refit(map, (type) => (type === "server" ? { width: 6, depth: 4 } : undefined));
    const a = fitted.nodes.find((node) => node.id === "a")!;
    expect([a.position.x, a.size.width]).toEqual([3, 6]);
    expect(fitted.links[0]!.path[0]).toMatchObject({ x: 4 });
    // 2 along the wider object is as far along as 1 along the written one.
    expect(unfit({ id: "1", fromSide: "bottom", fromAt: 2 }, map, fitted).fromAt).toBe(1);
  });

  it("resizes an object by units about its middle, keeping its proportions", async () => {
    const bigger = await edited(source, { type: "scale", id: "a", by: 2 });
    const [a] = (await parse(bigger)).nodes.filter((node) => node.id === "a");
    const [was] = (await parse(source)).nodes.filter((node) => node.id === "a");
    expect(a!.size.width).toBe(was!.size.width + 2);
    expect(a!.position.x).toBe(was!.position.x - 1);
    expect(bigger).toContain("size:");
    // Back to its type's size, it says nothing about it.
    expect(await edited(bigger, { type: "scale", id: "a", by: -2 })).not.toContain("size: 4x4");
  });
});

describe("deleting", () => {
  const source = `%% the estate
vpc v [at: 0,0, size: 30x20] {
  server a [at: 2,2]   %% going
  server b [right-of: a, color: red]
}
database db [at: 40,0]

a --> b
b --> db : 1
b --> db : 2   %% second
`;

  it("removes a node with its links, leaving the rest where they were", async () => {
    const next = await edited(source, { type: "delete", kind: "node", id: "a" });
    expect(next).toBe(
      source
        .replace("  server a [at: 2,2]   %% going\n", "")
        .replace("right-of: a", "at: 10,2")
        .replace("a --> b\n", "")
        // The two links left keep the ids 2 and 3 they had, though they are now the first and second.
        .replace("b --> db : 1\n", "b --> db : 1 [id: 2]\n")
        .replace("b --> db : 2   %% second\n", "b --> db : 2 [id: 3]   %% second\n"),
    );
  });

  it("removes a platform with its contents, keeping unrelated links written inside it", async () => {
    const nested =
      "server x [at: 0,0]\nserver y [at: 8,0]\nvpc v [at: 0,8, size: 12x12] {\n  server a [at: 2,2]\n  x --> y\n  a --> x\n}\ny --> a\n";
    expect(await edited(nested, { type: "delete", kind: "node", id: "v" })).toBe(
      "server x [at: 0,0]\nserver y [at: 8,0]\nx --> y\n",
    );
  });

  it("moves and removes several selected nodes at once", async () => {
    const source = "server a [at: 0,0]\nserver b [at: 8,0]\nserver c [at: 16,0]\na --> b\n";
    expect(await edited(source, { type: "move", id: "a", also: ["b"], dx: 0, dy: 10 })).toBe(
      "server a [at: 0,10]\nserver b [at: 8,10]\nserver c [at: 16,0]\na --> b\n",
    );
    expect(await edited(source, { type: "delete", kind: "node", id: "a", also: ["b"] })).toBe("server c [at: 16,0]\n");
    // A platform and what stands on it, both selected.
    const nested = "vpc v [at: 0,0, size: 12x12] {\n  server a [at: 2,2]\n}\nserver x [at: 20,0]\n";
    expect(await edited(nested, { type: "delete", kind: "node", id: "v", also: ["a"] })).toBe("server x [at: 20,0]\n");
  });

  it("removes mixed nodes and links, each link once, by the ids they had before", async () => {
    // `1` also goes with `a`; removing `2` first must not change `3`.
    const also = ["2", "3", "1"];
    expect(await edited(source, { type: "delete", kind: "node", id: "a", also })).toBe(
      source
        .replace("  server a [at: 2,2]   %% going\n", "")
        .replace("right-of: a", "at: 10,2")
        .replace("a --> b\nb --> db : 1\nb --> db : 2   %% second\n", ""),
    );
    // A link may come first, with nodes after it.
    expect(await edited(source, { type: "delete", kind: "link", id: "2", also: ["db"] })).toBe(
      source
        .replace("database db [at: 40,0]\n", "")
        .replace("right-of: a", "at: 10,2")
        .replace("b --> db : 1\nb --> db : 2   %% second\n", ""),
    );
  });

  it("removes just the chosen link, keeping what branched or merged on it as loose ends", async () => {
    expect(await edited(source, { type: "delete", kind: "link", id: "3" })).toBe(
      source.replace("b --> db : 2   %% second\n", ""),
    );
    // A leg keeps its route from where it left the line, under its own id; a leg of that leg keeps its id too.
    // A merge keeps its route up to where it met the line.
    const forked =
      "server a [at: 0,0]\nserver b [at: 12,0]\nserver c [at: 12,8]\nserver d [at: 20,8]\na --> b\n1@3 --> c\n1.1@2 --> d\nc --> 1@5\n";
    const left = await edited(forked, { type: "delete", kind: "link", id: "1" });
    expect(left).toBe(
      "server a [at: 0,0]\nserver b [at: 12,0]\nserver c [at: 12,8]\nserver d [at: 20,8]\n7,2 --> c [id: 1.1]\n1.1@2 --> d\nc --> 9,2\n",
    );
    const { links } = await parse(left);
    expect(links.map((link) => link.id)).toEqual(["1.1", "1.1.1", "2"]);
    expect(links[0]).toMatchObject({ fromPoint: { x: 7, y: 2 }, to: "c" });
    expect(links[0]!.from).toBeUndefined();
    expect(links[2]).toMatchObject({ from: "c", toPoint: { x: 9, y: 2 } });
    // `2@1` counts the roots, so removing root 1 would make it name a different line: that delete is refused,
    // while removing the branch it names goes ahead.
    const counted =
      "server a [at: 0,0]\nserver b [at: 12,0]\nserver c [at: 0,8]\nserver d [at: 12,8]\na --> b\nc --> d\n2@1 --> d\n";
    await expect(edited(counted, { type: "delete", kind: "link", id: "1" })).rejects.toThrow(EditError);
    expect(await edited(counted, { type: "delete", kind: "link", id: "2.1" })).toBe(counted.replace("2@1 --> d\n", ""));
    // Roots 1, 2, 3: removing 2 leaves 1 and 3 as they were, and a root added after takes the next number.
    const three =
      "server a [at: 0,0]\nserver b [at: 12,0]\nserver c [at: 0,8]\nserver d [at: 12,8]\nserver e [at: 0,16]\nserver f [at: 12,16]\na --> b\nc --> d\ne --> f\n";
    const gap = await edited(three, { type: "delete", kind: "link", id: "2" });
    expect(gap).toBe(three.replace("c --> d\n", "").replace("e --> f\n", "e --> f [id: 3]\n"));
    const grown = await edited(gap, { type: "link", from: "f", to: "e", operator: "-->" });
    expect((await parse(grown)).links.map((link) => link.id)).toEqual(["1", "3", "4"]);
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
      ["%%{ renderer: gameboy }%% %% look\n", `%%{ renderer: gameboy, ${camera} }%% %% look\n`],
      ["%%{ camera: 0, 0, 2, 45 , renderer: gameboy }%%\n", `%%{ ${camera} , renderer: gameboy }%%\n`],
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

it("turns a platform with its contents, through the text", async () => {
  const source = `vpc v [at: 0,0] {
  server a [at: 4,4]
  server b [at: 12,4]
}
`;
  const turned = await edited(source, { type: "rotate", id: "v", by: 90 });
  const [before, after] = [await parse(source), await parse(turned)];
  const of = (id: string) => after.nodes.find((n) => n.id === id)!;
  const { width, depth } = before.nodes[0]!.size;
  expect(of("v").size).toMatchObject({ width: depth, depth: width });
  // Side by side along x has become one behind the other.
  expect(of("b").position.x).toBe(of("a").position.x);
  expect(of("b").position.y).toBeGreaterThan(of("a").position.y);
  expect(of("a").rotate).toBe(90);
  // Written in the platform's own, unturned, terms.
  expect(turned).toContain(`size: ${width}x${depth}, rotate: 90`);
  expect(turned).toContain("server a [at: 4,4]");
  // A drag inside it too.
  expect(await drag(turned, "a", 0, 2)).toContain("server a [at: 6,4]");
});

it("drags every side of a platform, stopping at what it meets", async () => {
  const source = `vpc v [at: 0,0, size: 20x20] {
  server a [at: 8,8]
}
`;
  const resize = (side: "left" | "top" | "right" | "bottom", by: number) =>
    edited(source, { type: "resize", id: "v", side, by });
  for (const [side, position, size] of [
    ["left", { x: 7, y: 0 }, { width: 13, depth: 20 }],
    ["top", { x: 0, y: 7 }, { width: 20, depth: 13 }],
    ["right", { x: 0, y: 0 }, { width: 13, depth: 20 }],
    ["bottom", { x: 0, y: 0 }, { width: 20, depth: 13 }],
  ] as const) {
    const next = await resize(side, -99);
    expect([side, await nodeIn(next, "v")]).toMatchObject([side, { position, size }]);
    // What is on it stays where it is.
    expect((await nodeIn(next, "a")).position).toMatchObject({ x: 8, y: 8 });
  }
  expect((await nodeIn(await resize("left", 5), "v")).size).toMatchObject({ width: 25 });
});

it("finds where the selected element is written", async () => {
  const source = `vpc v {
  server a [color: red]  %% web
  server b
}
a --> b
`;
  const map = await parse(source);
  const written = (kind: "node" | "link", id: string) => {
    const [span] = sourceSpans(source, map, { kind, id });
    return span && source.slice(span.start, span.end);
  };
  expect(written("node", "a")).toBe("server a [color: red]  %% web");
  expect(written("node", "v")).toBe(source.slice(0, source.indexOf("\na -->")));
  expect(written("link", map.links[0]!.id)).toBe("a --> b");
  expect(written("node", "gone")).toBeUndefined();
});
