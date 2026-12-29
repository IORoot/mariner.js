import { describe, expect, it } from "vitest";
import {
  type Edit,
  arrangement,
  carried,
  editSource,
  type MarinerMap,
  parse,
  parseTimings,
  previousFor,
  sourceSpans,
  registerEntities,
  moveStretch,
  bump,
  moveCorner,
  removeCorner,
  createLiveStore,
  refit,
  unfit,
} from "../src/index.ts";

const entity = { size: { width: 4, depth: 4, height: 3 }, colourRoles: ["body", "light"] };
registerEntities({ types: Object.fromEntries(["server", "database", "cache", "queue"].map((name) => [name, entity])) });
registerEntities({ types: { vpc: { ...entity, platform: true } } });
registerEntities({ types: { text: { size: { width: 16, depth: 6, height: 1 }, colourRoles: [], words: "Text" } } });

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

  it("refuses a move that would write a position past 2000, and leaves the Source as it was", async () => {
    const source = "server a [at: 2000,0]\n";
    expect(await drag(source, "a", 1, 0)).toBe(source);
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

    // Dragged over an object on the next line, the last: with a line break after it or not.
    for (const end of ["", "\n"]) {
      const over = await drag(`vpc p [at: 0,0]\nserver b [at: 20,0]${end}`, "p", 20, 0);
      expect(over).toBe(`vpc p [at: 20,0, size: 4x4] {\n  server b [at: 0,0]\n}${end}`);
    }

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
    const linked = await edited(source, set("link", "a>b", "background", "#fff"));
    expect(linked).toContain("a --> b : go [text-bg: #fff]");
    expect(await edited(linked, set("link", "a>b", "background", ""))).toBe(source);
    await expect(after(source, set("node", "a", "href", "javascript:alert(1)"))).rejects.toThrow("address");
    await expect(after(source, set("node", "a", "href", "\u0001javascript:alert(1)"))).rejects.toThrow("address");
    // Lists of numbers, which mustn't swallow what follows them.
    const boxed = await read(
      "%%{ text-padding: 4,8, renderer: minimal }%%\nserver a [text-position: left, text-offset: -4,12, text-size: 12]\n",
    );
    expect(boxed.look).toEqual({ position: "left", offset: [-4, 12], size: 12 });
  });

  it("fades an object by its own attribute and a line by its colour", async () => {
    const source = "server a\nserver b\na --> b\n";
    const faded = await edited(source, { type: "opacity", id: "a", opacity: 0.5 });
    expect(faded).toContain("server a [opacity: 0.5]");
    expect(await edited(faded, { type: "reset-style", id: "a" })).toBe(source);
    expect(await edited(source, { type: "restyle", id: "a>b", color: "#ff000080" })).toContain(
      "a --> b [color: #ff000080]",
    );
    const moving = await edited(source, { type: "restyle", id: "a>b", trafficColor: "#00ff00", trafficOpacity: 0.5 });
    expect(moving).toContain("a --> b [traffic-color: #00ff00, traffic-opacity: 0.5]");
    expect(await edited(moving, { type: "restyle", id: "a>b", trafficColor: "", trafficOpacity: "" })).toBe(source);
  });

  it("sets how all labels look in the header, and clears their own styles", async () => {
    // Only what is asked changes: the odd spacing stays.
    const spaced = "%%{renderer:minimal,  text-padding: 4,8 }%%\nserver a\n";
    expect(await edited(spaced, { type: "label-defaults", key: "padding", value: "2" })).toBe(
      spaced.replace("4,8", "2"),
    );
    expect(await edited(spaced, { type: "label-defaults", value: "" })).toBe("%%{renderer:minimal }%%\nserver a\n");
    const source = "%%{ renderer: minimal }%%\nserver a [text-size: 9, href: /a]\nserver b\na --> b [text-bg: #fff]\n";
    const all = await edited(source, { type: "label-defaults", key: "background", value: "#00000080" });
    expect(all).toContain("%%{ renderer: minimal, text-bg: #00000080 }%%");
    expect(await edited(all, { type: "label-defaults", value: "" })).toBe(source);
    expect(await edited(source, { type: "clear-label-styles" })).toBe(
      "%%{ renderer: minimal }%%\nserver a [href: /a]\nserver b\na --> b\n",
    );
  });

  it("switches top labels for the diagram in the header, and for one platform on its line", async () => {
    const source = "%%{ renderer: minimal }%%\nvpc v\n";
    const off = await edited(source, { type: "top-label-default", on: false });
    expect(off).toBe("%%{ renderer: minimal, top-label: off }%%\nvpc v\n");
    const one = await edited(off, { type: "top-label", id: "v", on: true });
    expect(one).toContain("vpc v [top-label: on]");
    const { header, nodes } = await parse(one);
    expect([header?.topLabel, nodes[0]!.topLabel]).toEqual([false, true]);
    expect(await edited(one, { type: "top-label", id: "v", on: false })).toContain("vpc v [top-label: off]");
    expect(await edited(one, { type: "top-label", id: "v" })).toBe(off);
    expect(await edited(off, { type: "top-label-default", on: true })).toBe(source);
    // Its name before 0.9, which is read, and goes once the setting is changed.
    const old = "%%{ deboss: off, deboss-size: 3 }%%\nvpc v [color: red, deboss: on, deboss-align: left]\n";
    const { header: was, nodes: named } = await parse(old);
    expect(was).toMatchObject({ topLabel: false, topLabelSize: 3 });
    expect(named[0]).toMatchObject({ topLabel: true, topLabelAlign: "left" });
    const sized = await edited(old, { type: "top-label-default-style", key: "top-label-size", value: "4" });
    expect(await edited(sized, { type: "top-label", id: "v", on: false })).toBe(
      "%%{ deboss: off, top-label-size: 4 }%%\nvpc v [color: red, top-label: off, deboss-align: left]\n",
    );
    await expect(parse("%%{ deboss: on, top-label: on }%%")).rejects.toThrow('Duplicate header setting "top-label"');
    await expect(parse("vpc v [top-label: maybe]")).rejects.toThrow('Expected "top-label: on or off"');
  });

  it("sets the top label letter size in the header, and takes it away when emptied", async () => {
    const source = "%%{ renderer: minimal }%%\nvpc v\n";
    const sized = await edited(source, { type: "top-label-default-style", key: "top-label-size", value: "3.5" });
    expect(sized).toBe("%%{ renderer: minimal, top-label-size: 3.5 }%%\nvpc v\n");
    expect((await parse(sized)).header?.topLabelSize).toBe(3.5);
    expect(await edited(sized, { type: "top-label-default-style", key: "top-label-size", value: "" })).toBe(source);
    for (const value of ["0", "-1", "big"]) {
      await expect(edited(source, { type: "top-label-default-style", key: "top-label-size", value })).rejects.toThrow(
        '"top-label-size" takes a number',
      );
      await expect(parse(`%%{ top-label-size: ${value} }%%`)).rejects.toThrow('"top-label-size" takes a number');
    }

    // Alignment and colour go the same way, and a Platform's own are read beside the diagram's.
    const own = "%%{ top-label-align: center, top-label-color: #ff8800 }%%\nvpc v [top-label-align: left]\n";
    const { header, nodes } = await parse(own);
    expect([header?.topLabelAlign, header?.topLabelColor, nodes[0]!.topLabelAlign]).toEqual([
      "center",
      "#ff8800",
      "left",
    ]);
    const coloured = await edited(own, { type: "top-label-style", id: "v", key: "top-label-color", value: "red" });
    expect(coloured).toContain("vpc v [top-label-align: left, top-label-color: red]");
    await expect(parse("vpc v [top-label-align: top]")).rejects.toThrow(
      '"top-label-align" takes left, center or right',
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
  });

  it("rejects an id that is taken or can't be written", async () => {
    await expect(rename("web", "db")).rejects.toThrow('There is already a node "db"');
    for (const to of ["", "two words", "1st", "a--b", "a-"])
      await expect(rename("web", to)).rejects.toThrow("Invalid id");
  });

  it("writes a link's id, and refuses one that is taken or can't be written", async () => {
    expect(await rename("web>db", "uplink")).toBe(source.replace("web-->db : web", "web-->db : web [id: uplink]"));
    await expect(rename("web>db", "db")).rejects.toThrow('There is already a node "db"');
    await expect(rename("web>db", "two words")).rejects.toThrow("Invalid id");
    const named = await rename("web>db", "uplink");
    const again = async (id: string, to: string) => editSource(named, await parse(named), { type: "rename", id, to });
    expect(await again("uplink", "wan")).toContain("[id: wan]");
    await expect(again("web", "uplink")).rejects.toThrow('There is already a connection "uplink"');
  });

  it("leaves the node where it was", async () => {
    const before = await parse(source);
    const edit = { type: "rename", id: "web-vpc", to: "main" } as const;
    const after = await parse(editSource(source, before, edit), { previous: previousFor(before, edit) });
    expect(after.nodes.map((n) => n.position)).toEqual(before.nodes.map((n) => n.position));
    expect(after.links.map((link) => link.path)).toEqual(before.links.map((link) => link.path));
    expect(parseTimings(after)!.statesSearched).toBe(0);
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

  it("copies a connection two units away, attached ends too, keeping its style, label and look", async () => {
    const source = "1,1 ==> 6,4 : go [id: connection1, color: red]\n";
    expect(await edited(source, { type: "duplicate", id: "connection1" })).toBe(
      `${source}3,1 ==> 8,4 : go [id: connection2, color: red]\n`,
    );
    const attached = "server web [at: 1,1]\nserver db [at: 9,1]\nweb --> db : go [id: connection1]\n";
    expect(await edited(attached, { type: "duplicate", id: "connection1" })).toBe(
      `${attached.trimEnd()}\nweb --> db : go [id: connection2, from: right 4, to: left 4]\n`,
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

  it("adds text with sample words, which can be changed for others of several lines", async () => {
    const added = await edited("server a\n", { type: "add", entity: "text", at: { x: 10, y: 0 } });
    expect(added).toContain('text text1 "Text" [at: 10,0]');

    const label = "# Don't forget\n<b style='color: red'>back up</b>, nightly";
    const written = await edited(added, { type: "label", id: "text1", label });
    expect(written).toContain(`text text1 "${label.replaceAll("\n", "\\n")}" [at: 10,0]`);
    expect((await nodeIn(written, "text1")).label).toBe(label);
  });
});

describe("adding to an object that holds others", () => {
  it("puts the first one inside, wherever on it that was dropped, and only for such a type", async () => {
    registerEntities({
      types: { mysql: { size: { width: 4, depth: 4, height: 6 }, holds: true, colourRoles: ["body"] } },
    });
    const drop = (type: string) =>
      edited(`${type} m [at: 0,0]\n`, { type: "add", entity: "database", parent: "m", at: { x: 1, y: 1 } });
    const inside = await drop("mysql");
    expect(await nodeIn(inside, "database1")).toMatchObject({ parent: "m" });
    // It is hardly larger than the first, so it grows for the next, wherever that is dropped.
    for (const at of [undefined, { x: 2, y: 2 }]) {
      const next = await edited(inside, { type: "add", entity: "database", parent: "m", ...(at && { at }) });
      expect(await nodeIn(next, "database2")).toMatchObject({ parent: "m" });
    }
    expect((await nodeIn(await drop("server"), "database1")).parent).toBeUndefined();

    // Emptied, by deleting or dragging out, it is its own size again.
    for (const edit of [
      { type: "delete", kind: "node", id: "database1" },
      { type: "move", id: "database1", dx: 60, dy: 0 },
    ] as const)
      expect((await nodeIn(await edited(inside, edit), "m")).size).toMatchObject({ width: 4, depth: 4 });
  });
});

describe("lines", () => {
  it("writes a link of the chosen type after the others", async () => {
    const source = "server a\nserver b\n\na --> b : x  %% first\n\n%% end\n";
    expect(await edited(source, { type: "link", from: "b", to: "a", operator: "-.->" })).toBe(
      source.replace("%% first\n", "%% first\nb -.-> a\n"),
    );
  });

  const source = `vpc v [at: 0,0, size: 40x30] {
  server a [at: 4,4]
  server b [at: 24,4]
}
`;
  const pathOf = async (text: string) => (await parse(text)).links[0]!.path.map(({ x, y }) => [x, y]);

  it("draws a line between two ground points, named by the next free connection number", async () => {
    const drawn = { type: "link", from: { x: 1, y: 1 }, to: { x: 6, y: 4 }, operator: "-->" } as const;
    expect(await edited("", drawn)).toBe("1,1 --> 6,4 [id: connection1]\n");
    const taken = "1,2 --> 3,3 [id: connection1]\n";
    expect(await edited(taken, drawn)).toBe(`${taken}1,1 --> 6,4 [id: connection2]\n`);
  });

  it("moves a ground end, attaches it to a node side, and takes it back to the ground", async () => {
    const grounded = "1,1 --> 6,4 [id: connection1]\n";
    expect(await edited(grounded, { type: "reshape", id: "connection1", from: { x: 2, y: 2 } })).toBe(
      "2,2 --> 6,4 [id: connection1]\n",
    );
    const attached = await edited(`server b\n${grounded}`, {
      type: "reshape",
      id: "connection1",
      from: "b",
      fromSide: "left",
    });
    expect(attached).toBe("server b [at: 2,2]\nb --> 6,4 [id: connection1, from: left]\n");
    expect(await edited(attached, { type: "reshape", id: "connection1", from: { x: 3, y: 5 } })).toBe(
      "server b [at: 2,2]\n3,5 --> 6,4 [id: connection1]\n",
    );
  });

  it("draws from a side to another or to a loose end, and reshapes it", async () => {
    const drawn = await edited(source, {
      type: "link",
      from: "a",
      fromSide: "bottom",
      to: "b",
      toSide: "bottom",
      operator: "-->",
    });
    expect(drawn).toBe(`${source}a --> b [from: bottom, to: bottom]\n`);
    expect(
      await edited(source, { type: "link", from: "a", fromSide: "right", to: { x: -3, y: 20 }, operator: "-->" }),
    ).toBe(`${source}a --> -3,20 [from: right]\n`);

    const id = "a>b";
    const via = [
      { x: 6, y: 16 },
      { x: 26, y: 16 },
    ];
    const shaped = await edited(drawn, { type: "reshape", id, via });
    expect(shaped).toBe(`${source}a --> b [from: bottom, to: bottom, via: 6,16 26,16]\n`);
    expect(await pathOf(shaped)).toEqual([
      [6, 8],
      [6, 16],
      [26, 16],
      [26, 8],
    ]);
    // No corners hands it back to automatic.
    expect(await edited(shaped, { type: "reshape", id, via: [] })).toBe(drawn);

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
    const id = "a>b";
    // The value changes in place.
    expect(await edited(text, { type: "restyle", id, color: "blue" })).toBe(text.replace("red", "blue"));
    expect(await edited(text, { type: "restyle", id, traffic: "pulses" })).toBe(text.replace("comet", "pulses"));
    // A kind the text names is read into the Map: pixels is one of them.
    expect((await parse(text.replace("comet", "pixels"))).links[0]!.traffic).toBe("pixels");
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

  it("writes each line property as its own attribute, and changing one leaves the others", async () => {
    const id = "a>b";
    let text = await edited(`${source}a --> b\n`, { type: "restyle", id, arrowheads: "both" });
    expect(text).toContain("a --> b [arrowheads: both]");
    text = await edited(text, { type: "restyle", id, arrowSize: 2.1, line: "dashed" });
    expect(text).toContain("a --> b [arrowheads: both, arrowSize: 2.1, line: dashed]");
    expect(await edited(text, { type: "restyle", id, thickness: 0.4 })).toContain(
      "a --> b [arrowheads: both, arrowSize: 2.1, line: dashed, thickness: 0.4]",
    );
    expect(await edited(text, { type: "restyle", id, arrowheads: "" })).toContain(
      "a --> b [arrowSize: 2.1, line: dashed]",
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
    const placed = await edited(`${source}a --> b\n`, { type: "reshape", id: "a>b", ...shape });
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
    expect(unfit({ id: "a>b", fromSide: "bottom", fromAt: 2 }, map, fitted).fromAt).toBe(1);
  });

  it("routes nothing for a footprint used lately, whatever else about the Map has changed", async () => {
    const text = `${source}a --> b\nb --> 30,40\n`;
    const map = await parse(text);
    const drawn = (from: MarinerMap, width: number, depth: number) => {
      const fitted = refit(from, () => ({ width, depth }));
      return { paths: fitted.links.map((link) => link.path), searched: parseTimings(fitted)!.statesSearched };
    };
    const first = drawn(map, 6, 4);
    expect(first.searched).toBeGreaterThan(0);
    expect(drawn(map, 4, 6).searched).toBeGreaterThan(0);
    // Back to the renderer before, with a value arriving.
    const live = createLiveStore();
    live.apply({ a: { up: false }, "a>b": { "bw-up": { value: 90, unit: "%" } } });
    expect(live.applyTo(map).links[0]!.bandwidth).toBeDefined();
    expect(drawn(live.applyTo(map), 6, 4)).toEqual({ paths: first.paths, searched: 0 });
    // Other lines between the same nodes, or a node elsewhere, are routed.
    const fewer = await parse(`${source}a --> b\n`, { previous: map });
    expect(drawn(fewer, 6, 4).paths).toHaveLength(1);
    const moved = editSource(text, map, { type: "move", id: "a", dx: 0, dy: 3 });
    expect(drawn(await parse(moved, { previous: map }), 6, 4).searched).toBeGreaterThan(0);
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

  it("removes a node but keeps its links, their ends on the ground where it stood", async () => {
    const next = await edited(source, { type: "delete", kind: "node", id: "a" });
    expect(next).toBe(
      source
        .replace("  server a [at: 2,2]   %% going\n", "")
        .replace("right-of: a", "at: 10,2")
        .replace("a --> b\n", "6,4 --> b\n"),
    );
    // An end attached to a side goes back to the ground on that side, and keeps the rest of its line.
    const attached = "server a [at: 0,0]\nserver b [at: 10,0]\na --> b [from: right, color: red]\n";
    expect(await edited(attached, { type: "delete", kind: "node", id: "a" })).toBe(
      "server b [at: 10,0]\n4,2 --> b [color: red]\n",
    );
  });

  it("puts each kept end on the side of the node its line met, from or to, or the side facing the other end", async () => {
    // A server is 4 by 4 here: a node at 10,10 has its sides at 10,12 / 12,10 / 14,12 / 12,14.
    const sides =
      "server a [at: 10,10]\nserver w [at: 0,0]\nserver n [at: 20,0]\nserver e [at: 30,10]\nserver s [at: 10,20]\nserver q [at: 0,14]\n" +
      "a --> w [from: left]\na --> n [from: top]\na --> e [from: right]\ns --> a [to: bottom]\nq --> a\n";
    // The last end has no side written: the line meets a from the left, as it is routed to q.
    expect(await edited(sides, { type: "delete", kind: "node", id: "a" })).toBe(
      "server w [at: 0,0]\nserver n [at: 20,0]\nserver e [at: 30,10]\nserver s [at: 10,20]\nserver q [at: 0,14]\n" +
        "10,12 --> w\n12,10 --> n\n14,12 --> e\ns --> 12,14\nq --> 10,12\n",
    );
  });

  it("removes a platform with its contents, keeping unrelated links written inside it", async () => {
    const nested =
      "server x [at: 0,0]\nserver y [at: 8,0]\nvpc v [at: 0,8, size: 12x12] {\n  server a [at: 2,2]\n  x --> y\n  a --> x\n}\ny --> a\n";
    expect(await edited(nested, { type: "delete", kind: "node", id: "v" })).toBe(
      "server x [at: 0,0]\nserver y [at: 8,0]\nx --> y\n4,10 --> x\ny --> 4,10\n",
    );
  });

  it("moves and removes several selected nodes at once", async () => {
    const source = "server a [at: 0,0]\nserver b [at: 8,0]\nserver c [at: 16,0]\na --> b\n";
    expect(await edited(source, { type: "move", id: "a", also: ["b"], dx: 0, dy: 10 })).toBe(
      "server a [at: 0,10]\nserver b [at: 8,10]\nserver c [at: 16,0]\na --> b\n",
    );
    expect(await edited(source, { type: "delete", kind: "node", id: "a", also: ["b"] })).toBe(
      "server c [at: 16,0]\n4,2 --> 8,2\n",
    );
    // A platform and what stands on it, both selected.
    const nested = "vpc v [at: 0,0, size: 12x12] {\n  server a [at: 2,2]\n}\nserver x [at: 20,0]\n";
    expect(await edited(nested, { type: "delete", kind: "node", id: "v", also: ["a"] })).toBe("server x [at: 20,0]\n");
  });

  it("removes mixed nodes and links, each link once, by the ids they had before", async () => {
    // `a>b` also goes with `a`; removing `b>db` first would rename `b>db#2`.
    const also = ["b>db", "b>db#2", "a>b"];
    expect(await edited(source, { type: "delete", kind: "node", id: "a", also })).toBe(
      source
        .replace("  server a [at: 2,2]   %% going\n", "")
        .replace("right-of: a", "at: 10,2")
        .replace("a --> b\nb --> db : 1\nb --> db : 2   %% second\n", ""),
    );
    // A link may come first, with nodes after it. The unselected `b>db#2` stays, its end on the ground.
    expect(await edited(source, { type: "delete", kind: "link", id: "b>db", also: ["db"] })).toBe(
      source
        .replace("database db [at: 40,0]\n", "")
        .replace("right-of: a", "at: 10,2")
        .replace("b --> db : 1\n", "")
        .replace("b --> db : 2", "b --> 40,2 : 2"),
    );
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
      ["%%{ renderer: minimal }%% %% look\n", `%%{ renderer: minimal, ${camera} }%% %% look\n`],
      ["%%{ camera: 0, 0, 2, 45 , renderer: minimal }%%\n", `%%{ ${camera} , renderer: minimal }%%\n`],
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

it("drags one side of text alone, turned and on a platform, from 2 to 64 units and clear of the next object", async () => {
  const placed = "at: 10,10, size: 12x8, rotate: 90";
  const source = `vpc v [at: 0,0, size: 40x40] {
  text t "Hi" [${placed}]
}
server s [at: 60,12]
`;
  // A quarter turn puts the 12 from top to bottom, and the 8 from left to right.
  for (const [side, by, written] of [
    ["right", 3, "at: 10,10, size: 12x11, rotate: 90"],
    ["left", 3, "at: 7,10, size: 12x11, rotate: 90"],
    ["bottom", 99, "at: 10,10, size: 64x8, rotate: 90"],
    ["top", -99, "at: 10,20, size: 2x8, rotate: 90"],
    ["right", 99, "at: 10,10, size: 12x49, rotate: 90"],
  ] as const)
    expect(await edited(source, { type: "resize", id: "t", side, by })).toBe(source.replace(placed, written));
  // So with a flat shape, which stays as high.
  registerEntities({
    types: { sheet: { size: { width: 14, depth: 8, height: 2 }, colourRoles: ["body"], flat: () => ({ parts: [] }) } },
  });
  const wider = await edited("sheet f [at: 0,0]\n", { type: "resize", id: "f", side: "right", by: 9 });
  expect((await nodeIn(wider, "f")).size).toEqual({ width: 23, depth: 8, height: 2 });
  // Any other object keeps its proportions.
  expect(await edited(source, { type: "resize", id: "s", side: "right", by: 3 })).toBe(source);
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

const LEVELS = `%% header comment
level "One" {
  server a "A"
  server b "B"
  a --> b
  layer "Net" {
    b --> a
  }
  layer "Sec" {
  }
}

level "Two" {
  server c "C"
  server d "D"
  c --> d [id: wan]
}
`;

describe("editSource on Levels and Layers", () => {
  const edit = async (level: number, layer: number, made: Edit, source = LEVELS) =>
    editSource(source, await parse(source), { ...made, where: { level, layer } });
  const changed = (from: string, to: string) => LEVELS.replace(from, to);
  const link: Edit = { type: "link", from: "a", operator: "-->", to: "b" };

  it("draws a new link into the Layer it was made on, though shared links come first", async () => {
    expect(await edit(0, 1, link)).toBe(changed('layer "Sec" {\n', 'layer "Sec" {\n    a --> b\n'));
    expect(await edit(0, 0, link)).toBe(changed("    b --> a\n", "    b --> a\n    a --> b\n"));
  });

  it("takes an edit that names no Layer as made on the first", async () => {
    expect(editSource(LEVELS, await parse(LEVELS), link)).toBe(await edit(0, 0, link));
  });

  it("changes only the line of an edited link", async () => {
    expect(await edit(0, 0, { type: "restyle", id: "b>a", label: "back" })).toBe(
      changed("b --> a", 'b --> a : "back"'),
    );
    expect(await edit(1, 0, { type: "restyle", id: "wan", label: "far" })).toBe(
      changed("c --> d [id: wan]", 'c --> d : "far" [id: wan]'),
    );
  });

  it("renames a Node on every Layer of its Level", async () => {
    expect(await edit(0, 1, { type: "rename", id: "a", to: "z" })).toBe(
      changed('server a "A"', 'server z "A"').replace("a --> b", "z --> b").replace("b --> a", "b --> z"),
    );
  });

  it("takes a deleted Node's links on every Layer to the ground, and leaves other Levels alone", async () => {
    const source = await edit(0, 1, { type: "delete", kind: "node", id: "a" });
    expect(source).not.toMatch(/server a|\ba -->|--> a\b/);
    expect(source).toMatch(/layer "Net" \{\n {4}b --> -?\d+,-?\d+\n {2}\}\n {2}layer "Sec" \{\n/);
    expect(source.slice(source.indexOf('level "Two" {'))).toBe(LEVELS.slice(LEVELS.indexOf('level "Two" {')));
    await expect(parse(source)).resolves.toHaveProperty("levels.length", 2);
  });

  it("deletes a link from its own Layer only", async () => {
    const source = LEVELS.replace('layer "Sec" {\n', 'layer "Sec" {\n    b --> a\n');
    expect(await edit(0, 1, { type: "delete", kind: "link", id: "b>a" }, source)).toBe(LEVELS);
  });

  it("adds a Node to its Level, numbered apart from the other Levels'", async () => {
    const source = 'level "One" {\n  server server1\n  layer "Net" {\n  }\n}\nlevel "Two" {\n  layer "Net" {\n  }\n}\n';
    const made = await edit(1, 0, { type: "add", entity: "server" }, source);
    expect(made).toMatch(/level "Two" \{\n {2}server server2 \[at: [^\]]+\]\n {2}layer "Net" \{\n {2}\}\n\}\n$/);
    expect(made.startsWith('level "One" {\n  server server1\n  layer "Net" {\n  }\n}\n')).toBe(true);
  });

  it.each([
    ["no Layers", "\n", ""],
    ["Layers", "\n", '  layer "Net" {\n  }\n'],
    ["no Layers", "\r\n", ""],
    ["Layers", "\r\n", '  layer "Net" {\n  }\n'],
  ])("indents an added Node like its siblings, with %s and %j", async (_, newline, layers) => {
    const source = `level "One" {\n  server a\n${layers}}\n`.replaceAll("\n", newline);
    const made = await edit(0, 0, { type: "add", entity: "server" }, source);
    expect(made.split(newline)[2]).toMatch(/^ {2}server server1 \[at: [^\]]+\]$/);
  });

  it("numbers a copy apart from the other Levels'", async () => {
    const source = 'level "One" {\n  server server1\n}\nlevel "Two" {\n  server server2\n}\n';
    expect(await edit(0, 0, { type: "duplicate", id: "server1" }, source)).toContain("server server3");
  });

  it("numbers a new ground line apart from the other Layers'", async () => {
    const source = 'level "One" {\n  layer "Net" {\n    0,0 --> 4,0 [id: connection1]\n  }\n  layer "Sec" {\n  }\n}\n';
    const made = await edit(0, 1, { type: "link", from: { x: 0, y: 2 }, operator: "-->", to: { x: 4, y: 2 } }, source);
    expect(made).toBe(source.replace('layer "Sec" {\n', 'layer "Sec" {\n    0,2 --> 4,2 [id: connection2]\n'));
  });

  it("moves a Node's line under its Level, and the corners of its lines on every Layer", async () => {
    const source =
      'level "One" {\n  server a [at: 0,0]\n  server b [at: 8,8]\n  layer "Net" {\n    a --> a [via: 0,6 6,6]\n  }\n  layer "Sec" {\n  }\n}\n';
    const made = await edit(0, 1, { type: "move", id: "a", dx: -20, dy: 0 }, source);
    expect(made).toContain("server a [at: -20,0]");
    expect(made).toContain("a --> a [via: -20,6 -14,6]");
  });

  it("renames to a number that only an unnamed ground line has", async () => {
    const source = 'level "One" {\n  server a\n}\nlevel "Two" {\n  0,0 --> 4,0\n}\n';
    expect(await edit(0, 0, { type: "rename", id: "a", to: "connection1" }, source)).toContain("server connection1");
  });

  it.each([
    ["a Node of another Level", "c"],
    ["a link of another Level", "wan"],
  ])("refuses a rename to the id of %s", async (_, to) => {
    await expect(edit(0, 0, { type: "rename", id: "a", to })).rejects.toThrow(`The id "${to}" is already used`);
  });

  it("refuses an edit on a Layer there isn't", async () => {
    await expect(edit(0, 5, link)).rejects.toThrow("no such Level and Layer");
  });

  it("can delete every linked Node of one Level and then of another", async () => {
    let source =
      'level "A" {\n  server a\n  server b\n  a --> b\n}\nlevel "B" {\n  server c\n  server d\n  c --> d\n}\n';
    for (const [level, id] of [
      [0, "a"],
      [0, "b"],
      [1, "c"],
      [1, "d"],
    ] as const)
      source = await edit(level, 0, { type: "delete", kind: "node", id }, source);
    expect(source).not.toMatch(/server/);
    await expect(parse(source)).resolves.toHaveProperty("levels.length", 2);
  });

  it("can delete the Nodes of a link that two Layers both name", async () => {
    let source =
      'level "A" {\n  server a\n  server b\n  server c\n  layer "N" {\n    a --> b [id: wan]\n  }\n  layer "S" {\n    a --> c\n    c --> b\n    a --> b [id: wan]\n  }\n}\n';
    for (const id of ["a", "b"]) source = await edit(0, 0, { type: "delete", kind: "node", id }, source);
    await expect(parse(source)).resolves.toHaveProperty("levels.length", 1);
  });

  it("saves the view's closed Platforms on every Level, and clears label styles on every Layer", async () => {
    const source =
      'level "A" {\n  server a {\n    server b\n  }\n}\nlevel "B" {\n  server c {\n    server d\n  }\n  layer "N" {\n    c --> c [text-size: 20]\n  }\n  layer "S" {\n    d --> d [text-size: 20]\n  }\n}\n';
    const camera = { panX: 0, panY: 0, zoom: 1, yaw: 0 };
    const saved = await edit(0, 0, { type: "save-view", camera, collapsed: ["a", "c"] }, source);
    expect(saved).toContain("server a [collapsed] {");
    expect(saved).toContain("server c [collapsed] {");
    expect(await edit(0, 0, { type: "clear-label-styles" }, source)).toBe(source.replaceAll(" [text-size: 20]", ""));
  });

  it("keeps CRLF line endings", async () => {
    const source = LEVELS.replaceAll("\n", "\r\n");
    expect(await edit(0, 1, link, source)).toBe(
      source.replace('layer "Sec" {\r\n', 'layer "Sec" {\r\n    a --> b\r\n'),
    );
  });

  it("leaves renamed Nodes where they were", async () => {
    const before = await parse(LEVELS);
    const rename: Edit = { type: "rename", id: "a", to: "z" };
    const next = await parse(editSource(LEVELS, before, rename), { previous: previousFor(before, rename) });
    expect(next.nodes.map((n) => n.position)).toEqual(before.nodes.map((n) => n.position));
  });

  it("marks the lines of what is selected on its Layer", async () => {
    const source =
      'level "A" {\n  server a\n  server b\n  layer "N" {\n    a --> b [id: w]\n  }\n  layer "S" {\n    a --> b : "s" [id: w]\n  }\n}\n';
    const map = await parse(source);
    const marked = (ref: Parameters<typeof sourceSpans>[2], layer: number) =>
      sourceSpans(source, map, ref, { level: 0, layer }).map(({ start, end }) => source.slice(start, end));
    expect(marked({ kind: "link", id: "w" }, 1)).toEqual(['a --> b : "s" [id: w]']);
    expect(marked({ kind: "link", id: "w" }, 0)).toEqual(["a --> b [id: w]"]);
    expect(marked({ kind: "node", id: "b" }, 1)).toEqual(["server b"]);
  });

  it("carries a waiting edit over one made before it, on its own Layer", async () => {
    const source =
      'level "A" {\n  server a\n  server b\n  layer "N" {\n    a --> b\n  }\n  layer "S" {\n    a --> b\n  }\n}\n';
    const before = await parse(source);
    const by: Edit = { type: "delete", kind: "link", id: "a>b", where: { level: 0, layer: 0 } };
    const after = await parse(editSource(source, before, by), { previous: before });
    const later: Edit = { type: "restyle", id: "a>b", label: "x", where: { level: 0, layer: 1 } };
    expect(carried(later, { before, after, by, fresh: false })).toEqual(later);
    const gone: Edit = { type: "delete", kind: "link", id: "a>b", where: { level: 0, layer: 1 } };
    expect(carried(gone, { before, after, by, fresh: false })).toEqual({ ...gone, also: [] });
  });
});

describe("arranging", () => {
  const arrange = async (source: string, options: Parameters<typeof arrangement>[1]) => {
    const map = await parse(source);
    const edit = await arrangement(map, options);
    return edit && editSource(source, map, edit);
  };
  const places = async (source: string) =>
    Object.fromEntries(
      (await parse(source)).nodes.map(({ id, position: { x, y }, size }) => [id, [x, y, size.width, size.depth]]),
    );

  it("replaces places set by hand, and frees the Links of what moved", async () => {
    const source = `server a [at: 0,0]
server b [at: 3,40]
server c [at: 50,9]
a --> b : hello [color: red, from: left, via: -9,2 -9,42]
b --> c
`;
    const across = await arrange(source, { method: "horizontal" });
    const { a, b, c } = await places(across!);
    expect(a![0]! < b![0]! && b![0]! < c![0]!).toBe(true);
    expect(across).toContain("a --> b : hello [color: red]\n");
    const down = await places((await arrange(source, { method: "tree" }))!);
    expect(down["a"]![1]! < down["b"]![1]! && down["b"]![1]! < down["c"]![1]!).toBe(true);
  });

  it("changes only the gaps, and back again", async () => {
    // Two rows beside something tall, with one gap twice the others.
    const source = `server a [at: 0,0]
server b [at: 8,0]
server c [at: 20,0]
server d [at: 0,8]
server e [at: 8,8]
text tall [at: 28,-4, size: 6x20]
a --> e [from: bottom, to: left]
`;
    const wide = (await arrange(source, { method: "keep", spacing: 12 }))!;
    const at = await places(wide);
    const gap = (one: string, two: string, axis: 0 | 1) => at[two]![axis]! - at[one]![axis]! - at[one]![axis + 2]!;
    expect([gap("a", "b", 0), gap("b", "c", 0), gap("a", "d", 1), gap("c", "tall", 0)]).toEqual([12, 24, 12, 12]);
    expect([at["b"]![1], at["c"]![1], at["e"]![0]]).toEqual([at["a"]![1], at["a"]![1], at["b"]![0]]);
    expect(wide).toContain("[from: bottom, to: left]");
    // Again is no change, and the first spacing is the first layout.
    expect(await arrange(wide, { method: "keep", spacing: 12 })).toBe(wide);
    const back = await places((await arrange(wide, { method: "keep", spacing: 4 }))!);
    const from = (all: typeof at) => Object.values(all).map(([x, y]) => [x! - all["a"]![0]!, y! - all["a"]![1]!]);
    expect(from(back)).toEqual(from(await places(source)));
  });

  it("moves only what is selected, and a neighbour the Platform grows into", async () => {
    const source = `vpc net [at: 0,0, size: 14x14] {
  server a [at: 4,4]
  server b [at: 4,9]
  server still [at: 9,4]
}
vpc next [at: 16,0, size: 12x12] {
  server d [at: 4,4]
}
server far [at: 0,60]
a --> b
`;
    const before = await places(source);
    const after = await places((await arrange(source, { method: "horizontal", ids: ["a", "b"] }))!);
    expect(after["still"]).toEqual(before["still"]);
    expect(after["far"]).toEqual(before["far"]);
    expect(after["net"]!.slice(0, 2)).toEqual([0, 0]);
    expect(after["net"]![2]).toBeGreaterThanOrEqual(14);
    // Its neighbour is clear of it, with what stands on it.
    const [next, d] = [after["next"]!, after["d"]!];
    const net = after["net"]!;
    const apart = (axis: 0 | 1) =>
      next[axis]! >= net[axis]! + net[axis + 2]! || net[axis]! >= next[axis]! + next[axis + 2]!;
    expect(apart(0) || apart(1)).toBe(true);
    expect([d[0]! - next[0]!, d[1]! - next[1]!]).toEqual([4, 4]);
    expect(await arrange(source, { method: "grid", ids: ["a"] })).toBeUndefined();
    expect(await arrange(source, { method: "grid", ids: ["a", "far"] })).toBeUndefined();
  });

  it("keeps Platforms sharing an Object as they are to each other", async () => {
    const source = `vpc one [at: 0,0, size: 12x12] {
  server both [at: 10,4, also-in: two]
}
vpc two [at: 12,0, size: 12x12]
server a [at: 2,30]
server b [at: 40,3]
a --> both
both --> b
`;
    const before = await parse(source);
    for (const method of ["horizontal", "vertical", "tree", "grid"] as const) {
      const now = await places((await arrange(source, { method }))!);
      expect([now["two"]![0]! - now["one"]![0]!, now["both"]![0]! - now["one"]![0]!]).toEqual([12, 10]);
    }
    expect(await arrangement(before, { method: "grid", ids: ["one"] })).toBeUndefined();
  });

  it("frees the Links of the Level's other Layers too", async () => {
    const source = `level "Ground" {
  server a [at: 0,0]
  server b [at: 3,40]
  layer "Data" {
    a --> b
  }
  layer "Power" {
    b --> a [via: -9,42 -9,2]
  }
}
`;
    const where = { level: 0, layer: 0 };
    const next = (await arrange(source, { method: "horizontal", where }))!;
    expect(next).toContain("    b --> a\n");
    const { a, b } = await places(next);
    expect(a![0]).toBeLessThan(b![0]!);
  });
});
