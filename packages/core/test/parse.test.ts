import { afterEach, expect, test, vi } from "vitest";
import {
  check,
  fromCopy,
  type MarinerMap,
  type MapNode,
  parse,
  ParseError,
  parseTimings,
  type Position,
  registerEntities,
  registerIcons,
  resolveIcon,
  setIconUrlLoading,
  toCopy,
  UnknownEntityError,
} from "../src/index.ts";
import levels from "./examples/levels.map.json";
import levelsSource from "./examples/levels.mariner?raw";
import medium from "./examples/medium.map.json";
import mediumSource from "./examples/medium.mariner?raw";
import small from "./examples/small.map.json";
import smallSource from "./examples/small.mariner?raw";

const entity = (width: number, depth: number, height: number) => ({
  size: { width, depth, height },
  colourRoles: ["body", "accent"],
});

registerEntities({
  types: {
    server: entity(4, 4, 6),
    ...Object.fromEntries(
      ["cloud", "database", "cache", "region", "vpc", "subnet", "rack"].map((name) => [name, entity(4, 4, 3)]),
    ),
  },
});

test("takes each node's size from its entity type and attaches links at the type's anchors", async () => {
  const unknown = await parse("tower a").catch((thrown: unknown) => thrown);
  expect(unknown).toBeInstanceOf(UnknownEntityError);
  expect(unknown).toMatchObject({ _tag: "UnknownEntityError", entityType: "tower" });
  // Packs can arrive at any time.
  registerEntities({
    types: {
      tower: { ...entity(2, 6, 9), anchors: [{ side: "front", offset: 0 }] },
    },
  });

  const { nodes, links } = await parse("tower a\ntower b\na --> b");

  expect(nodes.map((node) => node.size)).toEqual([
    { width: 2, depth: 6, height: 9 },
    { width: 2, depth: 6, height: 9 },
  ]);
  const path = links[0]!.path;
  for (const [end, node] of [
    [path[0]!, nodes[0]!],
    [path.at(-1)!, nodes[1]!],
  ] as const) {
    expect(end).toEqual({ x: node.position.x, y: node.position.y + 6, z: 0 });
  }
});

test("text keeps its lines, look and size, stays as low as it was, and can be the end of a Link", async () => {
  registerEntities({ types: { text: { ...entity(16, 6, 1), colourRoles: [], words: "Text" } } });

  const { nodes, links } = await parse(
    'text note1 "**Remember**\\nback up nightly" [at: 0,0, size: 40x24, text-color: navy]\nserver a [at: 60,10]\nnote1 --> a',
  );

  expect(nodes[0]).toEqual({
    id: "note1",
    type: "text",
    label: "**Remember**\nback up nightly",
    look: { color: "navy" },
    position: { x: 0, y: 0, z: 0 },
    size: { width: 40, depth: 24, height: 1 },
  });
  expect(links[0]).toMatchObject({ from: "note1", to: "a" });
  expect(links[0]!.path[0]).toMatchObject({ x: 40, y: 12 });
});

test("puts icons on a node's slots and faces, from registered names or URLs", async () => {
  registerEntities({
    types: {
      screen: { ...entity(4, 4, 3), iconSlots: [{ name: "display", face: "front", u: 1, v: 0, width: 2, height: 2 }] },
    },
  });
  const { nodes } = await parse(
    "screen a [icon: nginx on display, icon: ./my logos/x.svg on top]\n" +
      "screen b [icon: https://example.com/i.svg?on=1 on left, crisp]",
  );
  expect(nodes.map((node) => node.icons)).toEqual([
    [
      { source: "nginx", on: "display" },
      { source: "./my logos/x.svg", on: "top" },
    ],
    [{ source: "https://example.com/i.svg?on=1", on: "left", crisp: true }],
  ]);

  // Only ever a URL for an image to load, never markup.
  registerIcons({ nginx: '<svg xmlns="http://www.w3.org/2000/svg"/>' });
  expect(resolveIcon("nginx")).toEqual({
    url: "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E",
  });
  expect(resolveIcon("./x.svg")).toEqual({ url: "./x.svg" });
  expect(resolveIcon("ngnix")).toEqual({ problem: 'No icon is registered as "ngnix"' });
  setIconUrlLoading(false);
  expect(resolveIcon("./x.svg")).toEqual({
    problem: 'Loading icons from URLs is turned off, so "./x.svg" is not shown',
  });
  expect(resolveIcon("nginx")).toHaveProperty("url");
  setIconUrlLoading(true);
});

afterEach(() => {
  setIconUrlLoading(true);
  vi.unstubAllGlobals();
});

test("refuses an Icon from a site that is not allowed, and names what is", () => {
  setIconUrlLoading(["https://cdn.jsdelivr.net"]);
  expect(resolveIcon("https://example.com/x.svg")).toEqual({
    problem: 'Icons may load from https://cdn.jsdelivr.net, so "https://example.com/x.svg" is not shown',
  });
});

test("lets an Icon load from an allowed origin", () => {
  setIconUrlLoading(["https://cdn.jsdelivr.net"]);
  expect(resolveIcon("https://cdn.jsdelivr.net/npm/simple-icons/icons/github.svg")).toEqual({
    url: "https://cdn.jsdelivr.net/npm/simple-icons/icons/github.svg",
  });
});

test("lets a registered Icon load when only some origins are allowed", () => {
  registerIcons({ nginx: '<svg xmlns="http://www.w3.org/2000/svg"/>' });
  setIconUrlLoading(["https://cdn.jsdelivr.net"]);
  expect(resolveIcon("nginx")).toHaveProperty("url");
});

test("lets an Icon load from a page's own file when that origin is allowed", () => {
  vi.stubGlobal("location", { href: "https://playground.example/app", origin: "https://playground.example" });
  setIconUrlLoading(["https://playground.example", "https://cdn.jsdelivr.net"]);
  expect(resolveIcon("./icons/x.svg")).toEqual({ url: "./icons/x.svg" });
});

test("treats a // address as the site it names, not as the page", () => {
  vi.stubGlobal("location", { href: "https://playground.example/app", origin: "https://playground.example" });
  setIconUrlLoading(["https://playground.example", "https://cdn.jsdelivr.net"]);
  expect(resolveIcon("//example.com/x.svg")).toEqual({
    problem:
      'Icons may load from https://playground.example or https://cdn.jsdelivr.net, so "//example.com/x.svg" is not shown',
  });
});

test("lets image data in the Source load when only some origins are allowed", () => {
  setIconUrlLoading(["https://cdn.jsdelivr.net"]);
  expect(resolveIcon("data:image/svg+xml,<svg/>")).toEqual({ url: "data:image/svg+xml,<svg/>" });
});

test("lets every Icon address load by default", () => {
  expect(resolveIcon("https://example.com/x.svg")).toEqual({ url: "https://example.com/x.svg" });
  expect(resolveIcon("//example.com/x.svg")).toEqual({ url: "//example.com/x.svg" });
});

test.each([
  { size: "small", source: smallSource, expected: small },
  { size: "mid-sized", source: mediumSource, expected: medium },
])("parses a $size diagram into a laid-out Map", async ({ source, expected }) => {
  const map = await parse(source);
  expect(map).toEqual(expected);
  // Kept beside the Map, not in it, for the performance meter.
  expect(parseTimings(map)!.layoutMs).toBeGreaterThan(0);
  expect(parseTimings(map)!.statesSearched).toBeGreaterThan(0);
  expect(parseTimings(structuredClone(map))).toBeUndefined();
});

test("a line from the ground runs to its far end, named by the next free number", async () => {
  const { links } = await parse(
    "1,1 --> 6,4\n1,2 --> 3,3 [id: connection2]\n5,5 <--> 7,7\nserver b [at: 12,0]\n0,0 --> b\n",
  );
  expect(links.map((link) => link.id)).toEqual(["connection1", "connection2", "connection3", "0,0>b"]);
  const path = links[0]!.path;
  expect(path[0]).toMatchObject({ x: 1, y: 1 });
  expect(path.at(-1)).toMatchObject({ x: 6, y: 4 });
  // From the ground into a node, which the layout has to place around the line.
  expect(links[3]!.path[0]).toMatchObject({ x: 0, y: 0 });
  // Its start is left of the far end, so the route grid must reach back to it: the line still runs straight.
  const {
    links: [straight],
  } = await parse("16,15 --> 24,15");
  expect(straight!.path.map(({ x, y }) => [x, y])).toEqual([
    [16, 15],
    [24, 15],
  ]);
});

test("a cable between sides that don't line up jogs on the way, not against either node", async () => {
  registerEntities({ types: { hub: entity(4, 4, 3), slim: entity(4, 2, 3) } });
  // Placed by hand: the two anchors are a unit out of line.
  const { links } = await parse("hub a [at: 0,0]\nslim b [at: 20,0]\na <--> b");
  const path = links[0]!.path;
  const length = (from: Position, to: Position) => Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
  expect(path).toHaveLength(4);
  // Room for an arrowhead, which sits 2.5 back from its end.
  expect(length(path[0]!, path[1]!)).toBeGreaterThanOrEqual(4);
  expect(length(path.at(-2)!, path.at(-1)!)).toBeGreaterThanOrEqual(4);
});

/** Every unit point a path covers; fails on a leg that is fractional or moves along more than one axis. */
const walk = ({ path }: MarinerMap["links"][number]) =>
  path.slice(1).flatMap((to, index) => {
    const from = path[index]!;
    expect(Object.values(to).every(Number.isInteger)).toBe(true);
    const delta = [to.x - from.x, to.y - from.y, to.z - from.z] as const;
    expect(delta.filter((d) => d !== 0)).toHaveLength(1);
    const length = Math.abs(delta[0] + delta[1] + delta[2]);
    return Array.from({ length: length + 1 }, (_, step) => ({
      x: from.x + Math.sign(delta[0]) * step,
      y: from.y + Math.sign(delta[1]) * step,
      z: from.z + Math.sign(delta[2]) * step,
    }));
  });

const covers = ({ position: p, size }: MapNode, { x, y }: Position, inset = 0) =>
  x >= p.x + inset && x <= p.x + size.width - inset && y >= p.y + inset && y <= p.y + size.depth - inset;

test("routes cables at right angles, node to node, around entities and over platform edges", async () => {
  const ids = Array.from({ length: 12 }, (_, n) => `n${n}`);
  // Long-range, backward, parallel and self links, so straight lines would cross entities.
  const links = ids.flatMap((id, n) => [`${id} --> n${(n + 1) % 12}`, `${id} --- n${(n * 5 + 3) % 12}`]);
  // Links that end on a platform: from outside, from a sibling, and from and to its own contents.
  links.push("n0 --> n0", "n0 --> rack", "rack --> zone", "zone --> n5", "n5 --> zone", "n11 --> vpc");
  // Some are moved by hand, so cables are routed to where they end up.
  const hand: Record<string, string> = {
    n1: "[z: 2]",
    n2: "[nudge: -3,12]",
    n4: "[below: n3]",
    n6: "[right-of: n5]",
    n7: "[nudge: 6,-3]",
    n9: "[at: 1,1]",
  };
  const server = (id: string) => `server ${id} ${hand[id] ?? ""}`;
  const map = await parse(
    [
      ...ids.slice(0, 3).map(server),
      "region zone {",
      ...ids.slice(3, 5).map(server),
      "  vpc vpc {",
      ...ids.slice(5, 7).map(server),
      "    rack rack {",
      ...ids.slice(7, 9).map(server),
      "    }",
      "  }",
      "}",
      "region other {",
      ...ids.slice(9).map(server),
      "}",
      ...links,
    ].join("\n"),
  );

  const byId = new Map(map.nodes.map((node) => [node.id, node]));
  const platforms = map.nodes.filter((node) => map.nodes.some((child) => child.parent === node.id));
  expect(platforms.map((node) => node.id)).toEqual(["zone", "vpc", "rack", "other"]);
  // A platform is 1 thick, fits its children plus 4 units all round, and they stand on it.
  for (const { id, position, size } of platforms) {
    const children = map.nodes.filter((node) => node.parent === id);
    expect(size.height).toBe(1);
    expect(children.map((child) => child.position.z)).toEqual(children.map(() => position.z + 1));
    // `other` holds n9, pinned with `at`, which counts from the corner rather than from the padding.
    if (id === "other") continue;
    expect(position.x).toBe(Math.min(...children.map((c) => c.position.x)) - 4);
    expect(position.y).toBe(Math.min(...children.map((c) => c.position.y)) - 4);
    expect(position.x + size.width).toBe(Math.max(...children.map((c) => c.position.x + c.size.width)) + 4);
    expect(position.y + size.depth).toBe(Math.max(...children.map((c) => c.position.y + c.size.depth)) + 4);
  }

  const entities = map.nodes.filter((node) => !platforms.includes(node));
  expect(map.links).toHaveLength(links.length);
  expect(new Set(map.links.map((link) => link.id)).size).toBe(map.links.length);
  for (const link of map.links) {
    const points = walk(link);
    for (const [end, id] of [
      [points[0]!, link.from],
      [points.at(-1)!, link.to],
    ] as const) {
      const node = byId.get(id!)!;
      expect(covers(node, end) && !covers(node, end, 1)).toBe(true);
      // The cable reaches a raised node by climbing to it.
      if (entities.includes(node)) expect(end.z).toBe(node.position.z);
    }
    // Only the two end points may touch an entity (a leg boundary repeats a point, never an end).
    const [first, last] = [points[0]!, points.at(-1)!];
    const between = points.filter((p) => !(p.x === first.x && p.y === first.y) && !(p.x === last.x && p.y === last.y));
    expect(between.flatMap((p) => entities.filter((node) => covers(node, p)))).toEqual([]);
    // Over a platform, the cable lies on its top, never inside it.
    for (const point of points) {
      const under = platforms.filter((platform) => covers(platform, point, 1));
      if (under.length) expect(point.z).toBeGreaterThanOrEqual(Math.max(...under.map((n) => n.position.z + 1)));
    }
  }
  // From the ground to a node two platforms up, the cable climbs.
  const climb = map.links.find((link) => link.id === "n2>n3")!.path.map((p) => p.z);
  expect([climb[0], climb.at(-1)]).toEqual([0, 1]);
});

/** The way a leg runs over the ground; "0,0" if it only climbs. */
const heading = (from: Position, to: Position) => `${Math.sign(to.x - from.x)},${Math.sign(to.y - from.y)}`;

test("limits the work of a large diagram's Routes, which still keep clear of Objects", async () => {
  const [regions, each] = [12, 9];
  // Most run between regions far apart, which is what makes a Link expensive to search.
  const links = Array.from(
    { length: 150 },
    (_, n) => `n${n % (regions * each)} --> n${(n * 5 + 54) % (regions * each)}`,
  );
  // Nothing can reach a server with others on all sides of it.
  const ring = [0, 4, 8].flatMap((x) => [0, 4, 8].map((y) => ({ x, y })));
  const map = await parse(
    [
      ...Array.from({ length: regions }, (_, region) => [
        `region r${region} {`,
        ...Array.from({ length: each }, (_, n) => `  server n${region * each + n}`),
        "}",
      ]).flat(),
      ...ring.map(({ x, y }) => `server ring${x}${y} [at: ${x - 200},${y - 200}]`),
      ...links,
      "n0 --> ring44",
    ].join("\n"),
  );

  // Without a limit this is over 18 million.
  expect(parseTimings(map)!.statesSearched).toBeLessThan(10_000_000);
  const objects = map.nodes.filter((node) => !map.nodes.some((child) => child.parent === node.id));
  const walledIn = map.links.at(-1)!;
  for (const link of map.links) {
    if (link === walledIn) continue;
    const others = objects.filter(({ id }) => id !== link.from && id !== link.to);
    const points = walk(link);
    expect(others.filter((node) => points.some((point) => covers(node, point)))).toEqual([]);
  }
  // A Route that is only near the best doesn't dodge sideways a unit or two on its way.
  const dodges = map.links.flatMap(({ path }) =>
    path.slice(3).filter((end, index) => {
      const [start, from, to] = [path[index]!, path[index + 1]!, path[index + 2]!];
      const sideways = Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
      const [before, after] = [heading(start, from), heading(to, end)];
      return sideways > 0 && sideways <= 2 && before !== "0,0" && before === after;
    }),
  );
  expect(dodges.length).toBeLessThan(20);
  // One bend on the ground, whatever is in the way.
  const { path } = walledIn;
  const [first, last] = [path[0]!, path.at(-1)!];
  expect(walk(walledIn).every(({ x, y }) => y === first.y || x === last.x)).toBe(true);
}, 20_000);

test("keeps the best Route of a Link that is only just cheap enough to search for it", async () => {
  // Over open ground with many equally good ways, which are counted differently by the order they are tried in.
  const { links } = await parse(
    "server a [at: 0,0]\nserver b [at: 233,134]\nserver c [at: 22,-2]\nserver d [at: 50,132]\na --> b",
  );
  expect(links[0]!.path).toEqual([
    { x: 2, y: 4, z: 0 },
    { x: 2, y: 130, z: 0 },
    { x: 235, y: 130, z: 0 },
    { x: 235, y: 134, z: 0 },
  ]);
});

test("places nodes by hand: at, beside another node, nudged and raised", async () => {
  const source = (hand: (attributes: string) => string) =>
    [
      `server a ${hand("[at: 20,30]")}`,
      `server right ${hand("[right-of: a]")}`,
      `server left ${hand("[left-of: a, gap: 3]")}`,
      `server below ${hand("[below: right, gap: 0]")}`,
      `server above ${hand("[above: a, z: 2]")}`,
      `region r ${hand("[at: 50,0]")} {`,
      `  server p ${hand("[at: 1,1]")}`,
      `  server q ${hand("[at: 9,1]")}`,
      "  server auto",
      "}",
      "server shifted",
    ].join("\n");
  const nodesOf = async (text: string) => new Map((await parse(text)).nodes.map((node) => [node.id, node]));
  const nodes = await nodesOf(source((attributes) => attributes));
  const at = (id: string) => nodes.get(id)!.position;

  expect(at("a")).toEqual({ x: 20, y: 30, z: 0 });
  // Footprints are 4x4 and the default gap is 4. +x is "right" and +y "below" in the default view.
  expect(at("right")).toEqual({ x: 28, y: 30, z: 0 });
  expect(at("left")).toEqual({ x: 13, y: 30, z: 0 });
  expect(at("below")).toEqual({ x: 28, y: 34, z: 0 });
  expect(at("above")).toEqual({ x: 20, y: 22, z: 2 });
  // `at` counts from the parent's corner, and the parent grows to hold its contents.
  expect(at("r")).toEqual({ x: 50, y: 0, z: 0 });
  expect(at("p")).toEqual({ x: 51, y: 1, z: 1 });
  expect(at("q")).toEqual({ x: 59, y: 1, z: 1 });
  expect(nodes.get("r")!.size.width).toBe(17);

  // Nudge and z shift a node from wherever automatic layout had put it.
  const plain = "region r {\n  server a\n}\nserver b";
  const before = await nodesOf(plain);
  const after = await nodesOf(
    plain.replace("server a", "server a [nudge: 3,-2]").replace("server b", "server b [z: 4]"),
  );
  const [from, to] = [before.get("a")!.position, after.get("a")!.position];
  expect(to).toEqual({ x: from.x + 3, y: from.y - 2, z: from.z });
  expect(after.get("b")!.position).toEqual({ ...before.get("b")!.position, z: 4 });

  // Automatic layout works around a pinned node, even one dropped on an automatic node's spot.
  const spot = before.get("b")!.position;
  const around = await nodesOf(`${plain}\nserver pin [at: ${spot.x},${spot.y}]`);
  expect(around.get("pin")!.position).toEqual(spot);
  const [b, pin] = [around.get("b")!.position, around.get("pin")!.position];
  expect(Math.max(Math.abs(b.x - pin.x), Math.abs(b.y - pin.y))).toBeGreaterThanOrEqual(6);
});

test("an edit leaves the nodes it doesn't touch where they were", async () => {
  const lines = [
    "server a",
    "server b [nudge: 2,3]",
    "server pin [at: 40,2]",
    "region r {",
    "  server c",
    "  server d [at: 9,9]",
    "  vpc v {",
    "    server e [right-of: f]",
    "    server f",
    "  }",
    "}",
    "a --> c",
    "c --> e",
  ];
  const edit = (from: string, to: string) => lines.join("\n").replace(from, to);
  const positions = (map: MarinerMap) => Object.fromEntries(map.nodes.map((node) => [node.id, node.position]));

  const before = await parse(lines.join("\n"));
  // The same text again moves nothing, however often.
  const same = await parse(lines.join("\n"), { previous: before });
  expect(same).toEqual(before);
  expect(await parse(lines.join("\n"), { previous: same })).toEqual(before);
  expect(parseTimings(same)!.statesSearched).toBe(0);

  // Each of these reshuffles a fresh layout, or would without the old positions.
  for (const source of [
    edit("a --> c", "a --> c\nb --> a"),
    edit("server a", "server first\nserver a\nfirst --> a"),
    edit("  server c", "  server c\n  server extra\n  extra --> c"),
  ]) {
    const after = await parse(source, { previous: before });
    for (const { id, position } of before.nodes.filter((node) => !["r", "v"].includes(node.id))) {
      expect([id, positions(after)[id]]).toEqual([id, position]);
    }
    // New nodes get room of their own.
    const entities = after.nodes.filter((node) => !["r", "v"].includes(node.id));
    for (const [index, one] of entities.entries()) {
      for (const two of entities.slice(index + 1)) {
        const apart =
          Math.abs(one.position.x - two.position.x) >= one.size.width ||
          Math.abs(one.position.y - two.position.y) >= one.size.depth;
        expect([one.id, two.id, apart]).toEqual([one.id, two.id, true]);
      }
    }
  }

  // Changing a nudge moves that node by the difference, and `at` goes where it now says.
  const moved = positions(
    await parse(edit("nudge: 2,3", "nudge: 3,3").replace("at: 40,2", "at: 41,2"), { previous: before }),
  );
  const old = positions(before);
  expect(moved).toEqual({ ...old, b: { ...old.b!, x: old.b!.x + 1 }, pin: { ...old.pin!, x: 41 } });
});

test("an edit that moves nothing routes nothing, and one that can move something lays out again", async () => {
  registerEntities({ types: { gate: entity(4, 4, 3), wide: entity(8, 4, 3) } });
  const source = [
    "server a",
    "gate b [nudge: 2,3]",
    "region r [rotate: 90] {",
    "  server c",
    "  server d [at: 9,9]",
    "  vpc v {",
    "    server e [right-of: f]",
    "    server f",
    "  }",
    "}",
    "a --> c [via: 1,-9]",
    "c --> e [from: top 1]",
    "e --> 60,60",
    "70,1 --> b",
  ].join("\n");
  const before = await parse(source);
  const after = (from: string, to: string, previous = before) => {
    expect(source).toContain(from);
    return parse(source.replace(from, to), { previous });
  };
  const places = ({ nodes, links }: MarinerMap) => [
    nodes.map(({ position, size, rotate }) => ({ position, size, rotate })),
    links.map(({ path }) => path),
  ];

  const relabelled = await after("server a", 'server a "A longer name"');
  expect(relabelled.nodes[0]!.label).toBe("A longer name");
  // Text before what is hand-made moves it along the Source, which decides nothing either.
  for (const [from, to] of [
    ["server a", "%% a note\n\nserver a [color: red, opacity: 0.5, icon: x.svg on top]"],
    ["server a", "server a [also-in: v]"],
    ["region r [rotate: 90]", "region r [rotate: 90, collapsed]"],
    ["c --> e [from: top 1]", "c <--> e : hi [from: top 1, id: up, color: red, line: dashed, thickness: 2]"],
    ["e --> 60,60", "e ||--o{ 60,60 [arrowheads: end, start-head: diamond, traffic: none]"],
  ] as const) {
    const map = await after(from, to, relabelled);
    expect([to, parseTimings(map)!.statesSearched]).toEqual([to, 0]);
    expect(places(map)).toEqual(places(before));
    expect(map).not.toEqual(before);
  }

  // Everything that decides a place or a Route.
  for (const [from, to] of [
    ["server a", "wide a"],
    ["server a", "server a [size: 6x6]"],
    ["server a", "server a [z: 2]"],
    ["server a", "server a [at: 0,0]"],
    ["server a\ngate b [nudge: 2,3]", "gate b [nudge: 2,3]\nserver a"],
    ["nudge: 2,3", "nudge: 2,4"],
    ["rotate: 90", "rotate: 180"],
    ["at: 9,9", "at: 9,10"],
    ["right-of: f", "below: f"],
    ["right-of: f", "right-of: f, gap: 5"],
    ["region r [rotate: 90] {\n  server c", "server c\nregion r [rotate: 90] {"],
    ["via: 1,-9", "via: 1,-10"],
    ["from: top 1", "from: top 2"],
    ["from: top 1", "from: left 1"],
    ["from: top 1", "from: top 1, to: left"],
    ["60,60", "60,61"],
    ["70,1", "71,1"],
    ["c --> e", "e --> c"],
    ["e --> 60,60\n70,1 --> b", "70,1 --> b\ne --> 60,60"],
  ] as const) {
    const map = await after(from, to);
    expect([to, parseTimings(map)!.statesSearched > 0]).toEqual([to, true]);
  }

  const renamed = await parse(source.replaceAll(/\ba\b/g, "other"), { previous: before });
  expect(parseTimings(renamed)!.statesSearched).toBeGreaterThan(0);

  // What is remembered beside the Map goes on to the next one: a move is the same after a Label edit.
  const move = ["nudge: 2,3", "nudge: 4,3"] as const;
  expect(places(await after(...move, relabelled))).toEqual(places(await after(...move)));
  const pin = ["at: 9,9", "at: 12,9"] as const;
  expect(places(await after(...pin, relabelled))).toEqual(places(await after(...pin)));
  // So it does by way of another thread, there and back.
  const abroad = () => fromCopy(structuredClone(toCopy(relabelled)));
  expect(abroad()).toEqual(relabelled);
  expect(parseTimings(abroad())).toEqual(parseTimings(relabelled));
  expect(places(await after(...move, abroad()))).toEqual(places(await after(...move)));
  expect(parseTimings(await after("server a", "server a [color: red]", abroad()))!.statesSearched).toBe(0);

  // A type may be registered again, with other places for links to attach.
  registerEntities({ types: { gate: { ...entity(4, 4, 3), anchors: [{ side: "back", offset: 1 }] } } });
  const attached = await parse(source, { previous: before });
  expect(attached.links[3]!.path.at(-1)!.y).toBe(before.nodes[1]!.position.y);

  // With no previous Map it is a fresh layout, wherever things had got to.
  const strayed = await parse(source, { previous: await after("server a", "server a [at: 90,90]") });
  expect(strayed.nodes[0]!.position).toMatchObject({ x: 90, y: 90 });
  expect((await parse(source)).nodes[0]!.position).toEqual(before.nodes[0]!.position);
});

test.each([
  ['server web1 "Web"\n  server web1\n', 2, 10, 'Duplicate id "web1"'],
  ["server a\nserver b\na --> b [id: a]", 3, 14, 'Duplicate id "a"'],
  ["server a\nserver b\na --> b [id: w]\nb --> a [id: w]", 4, 14, 'Duplicate id "w"'],
  ["server a [id: wan1]", 1, 11, 'Unknown node attribute "id"'],
  ["server a\na --> nope", 2, 7, 'Unknown link target "nope"'],
  ["server a\na-->a [width: 2]", 2, 8, 'Unknown link attribute "width"'],
  ["vpc a {\n  vpc b {\n  }", 1, 7, 'Missing "}"'],
  ["server a\n}", 2, 1, 'Unexpected "}"'],
  ["server a\n  sevrer b", 2, 3, 'Unknown entity type "sevrer"'],
  ["server a\nvpc v {\n  server b [right-of: a]\n}", 3, 23, '"a" is not in the same container as "b"'],
  ["server a [below: b]\nserver b [above: a]", 1, 18, 'Placement of "a" goes round in a circle'],
  ["server a [right-of: nope]", 1, 21, 'Unknown placement target "nope"'],
  ["server a [at: 1,2, nudge: 1,0]", 1, 20, '"nudge" cannot be combined with "at"'],
  ["server a [at: 1]", 1, 15, 'Expected "at: x,y" in whole units'],
  ["server a [icon: nginx]", 1, 17, 'Expected "icon: <name, path or URL> on <slot or face>"'],
  ["server a [icon: nginx on back]", 1, 26, '"server" has no icon slot "back": use top, front, left or right'],
  ["server a [crisp: yes]", 1, 18, '"crisp" takes no value'],
  ["server a [color.trim: red]", 1, 11, 'Entity type "server" has no colour role "trim"'],
  ["server a [color: red, color.body: blue]", 1, 23, 'Duplicate colour for role "body"'],
  ["server a [color: #12]", 1, 18, 'Invalid color "#12"'],
  ["server a\n%%{ renderer: minimal }%%", 2, 1, "The header must come before any statement"],
  ["%%{ them: minimal }%%", 1, 5, 'Unknown header setting "them"'],
  ["%%{ camera: 1,2,0,4 }%%", 1, 13, 'Expected "camera: panX,panY,zoom,yaw"'],
])("rejects %j with a ParseError pointing at the mistake", async (text, line, column, message) => {
  const error = await parse(text).catch((thrown: unknown) => thrown);
  expect(error).toBeInstanceOf(ParseError);
  expect(await check(text).catch((thrown: unknown) => thrown)).toEqual(error);
  expect(error).toMatchObject({ line, column, message: `${line}:${column}: ${message}` });
});

test("takes a size of 500 units a side, and a position, via point, loose end, gap or height of 2000", async () => {
  const { nodes, links } = await parse(
    "server a [at: 2000,-2000, size: 500x500, z: 2000]\n" +
      "server b [right-of: a, gap: 2000, nudge: -2000,2000]\n" +
      "a --> b [via: 2000,-2000 -2000,2000]\n" +
      "2000,0 --> a\n" +
      "b --> -2000,2000\n",
  );
  expect(nodes[0]).toMatchObject({
    position: { x: 2000, y: -2000, z: 2000 },
    size: { width: 500, depth: 500 },
  });
  expect(links[0]!.via).toEqual([
    { x: 2000, y: -2000 },
    { x: -2000, y: 2000 },
  ]);
  expect(links[1]).toMatchObject({ fromPoint: { x: 2000, y: 0 } });
  expect(links[2]).toMatchObject({ toPoint: { x: -2000, y: 2000 } });
});

test("a size can be as large as the diagram needs", async () => {
  const { nodes } = await parse("server a [size: 5000x8000]");
  expect(nodes[0]).toMatchObject({ size: { width: 5000, depth: 8000 } });
});

test.each([
  ["server a [at: 2001,0]", 1, 15, '"at" is at most 2000 units in either direction'],
  ["server a [at: 0,-2001]", 1, 17, '"at" is at most 2000 units in either direction'],
  [
    "server a [at: 0,0]\nserver b [right-of: a, nudge: 2001,0]",
    2,
    31,
    '"nudge" is at most 2000 units in either direction',
  ],
  ["server a [at: 0,0]\nserver b [right-of: a, gap: 2001]", 2, 29, '"gap" is at most 2000 units'],
  ["server a [z: 2001]", 1, 14, '"z" is at most 2000 units'],
  ["server a\nserver b\na --> b [via: 2001,0]", 3, 15, '"via" is at most 2000 units in either direction'],
  ["server a\n2001,0 --> a", 2, 1, "A loose end is at most 2000 units in either direction"],
  ["server a\na --> 0,-2001", 2, 9, "A loose end is at most 2000 units in either direction"],
])("rejects %j with a ParseError pointing at the number past the limit", async (text, line, column, message) => {
  const error = await parse(text).catch((thrown: unknown) => thrown);
  expect(error).toBeInstanceOf(ParseError);
  expect(await check(text).catch((thrown: unknown) => thrown)).toEqual(error);
  expect(error).toMatchObject({ line, column, message: `${line}:${column}: ${message}` });
});

test("a relationship operator puts a marker on each end, which the head attributes and arrowheads override", async () => {
  const { links } = await parse(
    "server a\nserver b\na ||--o{ b : places\na }|..o| b [end-head: diamond, start-head-color: red]\na ||--|| b [arrowheads: end]\n",
  );
  expect(links.map(({ style, startHead, endHead }) => [style, startHead, endHead])).toEqual([
    ["solid", "only-one", "zero-or-many"],
    ["dashed", "one-or-many", "diamond"],
    ["solid", undefined, "only-one"],
  ]);
  expect(links[1]!.startHeadColor).toBe("red");
});

const shape = (map: MarinerMap) =>
  map.levels!.map(({ name, layers }) => [
    name,
    layers.map((layer) => [layer.name, layer.nodes.map(({ id }) => id), layer.links.map(({ id }) => id)]),
  ]);

test("lists every Level and Layer, the Map's own Nodes and Links being the first Layer's", async () => {
  const map = await parse(levelsSource);
  expect(shape(map)).toEqual([
    [
      "Building 1",
      [
        ["Network", ["r", "sw", "web"], ["web>sw", "wan"]],
        ["Power", ["r", "sw", "web"], ["web>sw", "web>sw#2"]],
      ],
    ],
    ["Building 2", [[undefined, ["backup", "vault"], ["backup>vault"]]]],
  ]);
  expect(map.nodes).toBe(map.levels![0]!.layers[0]!.nodes);
  expect(map.links).toBe(map.levels![0]!.layers[0]!.links);
  const [network, power] = map.levels![0]!.layers;
  expect(power!.nodes.map(({ position }) => position)).toEqual(network!.nodes.map(({ position }) => position));
  await expect(check(levelsSource)).resolves.toBeUndefined();
  expect(map).toEqual(levels);
});

test("keeps the layout memory of every Layer through `previous` and a worker copy", async () => {
  const at = (source: string) =>
    `level "A" {\n  server a\n}\nlevel "B" {\n  server b\n  server c\n  layer "N" {\n  }\n  layer "S" {\n${source}  }\n}`;
  // A nudge is only undone by `previous` if its memory is there.
  const nudged = at("").replace("server b", "server b [nudge: 3,0]");
  const map = await parse(nudged);
  const copy = fromCopy(structuredClone(toCopy(map)));
  const again = await parse(nudged, { previous: copy });
  expect(again).toEqual(map);
  expect(parseTimings(again)!.statesSearched).toBe(0);
  // Taking the block's Levels away leaves the Nodes where they were.
  const plain = await parse("server a", { previous: copy });
  expect(plain.nodes[0]!.position).toEqual(map.nodes[0]!.position);
});

test.each([
  ["a Level without a brace", 'level "A"\n  server a', 1, 1, 'Expected "{" after level "A"'],
  ["a Level left open", 'level "A" {\n  server a', 1, 1, 'Missing "}"'],
  ["a Layer left open", 'level "A" {\n  layer "N" {\n  server a', 2, 3, 'Missing "}"'],
  ["a brace too many", 'level "A" {\n}\n}', 3, 1, 'Unexpected "}"'],
  ["a Level in a Level", 'level "A" {\n  level "B" {\n  }\n}', 2, 3, "A level can't be inside another block"],
  ["a Layer outside a Level", 'level "A" {\n}\nlayer "N" {\n}', 3, 1, "A layer belongs directly inside a level"],
  ["a Layer and no Level", 'server a\nlayer "N" {\n}', 2, 1, "A layer belongs directly inside a level"],
  [
    "a statement before the first Level",
    '%% fine\nserver a\nlevel "A" {\n}',
    2,
    1,
    "Only the header and comments may come before the first level",
  ],
  ["a statement between Levels", 'level "A" {\n}\n  server a', 3, 3, "Only comments may come between levels"],
  [
    "a Header after the first Level",
    'level "A" {\n}\n%%{ top-label: off }%%',
    3,
    1,
    "The header must come before any statement",
  ],
  ["two Levels with one name", 'level "A" {\n}\nlevel "A" {\n}', 3, 1, 'There is already a level "A"'],
  [
    "two Layers of a Level with one name",
    'level "A" {\n  layer "N" {\n  }\n  layer "N" {\n  }\n}',
    4,
    3,
    'There is already a layer "N" in level "A"',
  ],
  [
    "a Node declared in a Layer",
    'level "A" {\n  layer "N" {\n    server db\n  }\n}',
    3,
    12,
    'Declare "db" under its level: a layer lists only links',
  ],
  [
    "a Link naming a Node that a later Layer declares",
    'level "A" {\n  server a\n  layer "N" {\n    a --> db\n  }\n  layer "S" {\n    server db\n  }\n}',
    7,
    12,
    'Declare "db" under its level: a layer lists only links',
  ],
  [
    "a Link outside any Layer naming a Node that a Layer declares",
    'level "A" {\n  server a\n  a --> db\n  layer "N" {\n  }\n  layer "S" {\n    server db\n  }\n}',
    7,
    12,
    'Declare "db" under its level: a layer lists only links',
  ],
  [
    "a Node id used in two Levels",
    'level "A" {\n  server web\n}\nlevel "B" {\n  server web\n}',
    5,
    10,
    'Id "web" is already used in level "A". Ids must be unique across levels',
  ],
  [
    "a Link id that is a Node id in another Level",
    'level "A" {\n  server web\n}\nlevel "B" {\n  0,0 --> 4,0 [id: web]\n}',
    5,
    20,
    'Id "web" is already used in level "A". Ids must be unique across levels',
  ],
  [
    "a Link id used for different Links on two Layers",
    'level "A" {\n  server a\n  server b\n  layer "N" {\n    a --> b [id: wan]\n  }\n  layer "S" {\n    b --> a [id: wan]\n  }\n}',
    8,
    18,
    'Link id "wan" is already used for another link in level "A"',
  ],
  ["a Link between Levels", 'level "A" {\n  server a\n}\nlevel "B" {\n  server b\n  b --> a\n}', 6, 9, undefined],
])("rejects %s", async (_, source, line, column, problem) => {
  const error = { name: "ParseError", line, column, ...(problem && { problem }) };
  await expect(parse(source)).rejects.toMatchObject(error);
  await expect(check(source)).rejects.toMatchObject(error);
});

test("takes a Layer's Link id again for the same Link, unnamed ground lines in every Level, and braces in Platforms and labels", async () => {
  const source = [
    'level "A" { %% {',
    '  server p "{%%" {',
    "    server a",
    "  }",
    "  server b",
    "  a --> b : open {",
    "  0,20 --> 4,20",
    '  layer "N" {',
    "    a --> b [id: wan]",
    "  }",
    '  layer "S" {',
    "    a -.-> b [id: wan]",
    "  }",
    "}",
    'level "B" {',
    "  0,0 --> 4,0",
    "}",
  ].join("\r\n");
  expect((await parse(source)).levels).toHaveLength(2);
});

test("a platform is as deep as the header says, or itself, and what stands on it starts at its top", async () => {
  const { nodes } = await parse(`%%{ platform-depth: 0, platform-radius: 2 }%%
region outer {
  subnet inner [platform-depth: 2.5, platform-radius: 0] {
    server web
  }
}`);
  expect(nodes.map(({ position, size }) => [position.z, size.height])).toEqual([
    [0, 0],
    [0, 2.5],
    [2.5, expect.any(Number)],
  ]);
  expect(nodes[1]!.platformRadius).toBe(0);
  // Laid out again from the last Map, as an edit is.
  const before = await parse("region a {\n  server b\n}");
  const after = await parse("%%{ platform-depth: 3 }%%\nregion a {\n  server b\n}", { previous: before });
  expect(after.nodes.map(({ position, size }) => [position.z, size.height])[1]![0]).toBe(3);
  await expect(parse("region a [platform-depth: 5]")).rejects.toThrow("from 0 to 4");
});
