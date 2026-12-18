import { expect, test } from "vitest";
import {
  type InfraMap,
  type MapNode,
  parse,
  ParseError,
  type Position,
  registerEntities,
  UnknownEntityError,
} from "../src/index.ts";
import expected from "./examples/small.map.json";
import source from "./examples/small.inframap?raw";

const entity = (width: number, depth: number, height: number) => ({
  size: { width, depth, height },
  colourRoles: ["body"],
});

registerEntities({
  types: {
    server: entity(4, 4, 6),
    ...Object.fromEntries(["cloud", "database", "cache", "region", "vpc", "subnet", "rack"].map((name) => [name, entity(4, 4, 3)])),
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
  for (const [end, node] of [[path[0]!, nodes[0]!], [path.at(-1)!, nodes[1]!]] as const) {
    expect(end).toEqual({ x: node.position.x, y: node.position.y + 6, z: 0 });
  }
});

test("parses a small diagram into a laid-out Map", async () => {
  expect(await parse(source)).toEqual(expected);
});

/** Every unit point a path covers; fails on a leg that is fractional or moves along more than one axis. */
const walk = ({ path }: InfraMap["links"][number]) =>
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
  const server = (id: string) => `server ${id}`;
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
  // A platform is 1 thick, fits its children plus 1 unit all round, and they stand on it.
  for (const { id, position, size } of platforms) {
    const children = map.nodes.filter((node) => node.parent === id);
    expect(size.height).toBe(1);
    expect(children.map((child) => child.position.z)).toEqual(children.map(() => position.z + 1));
    expect(position.x).toBe(Math.min(...children.map((c) => c.position.x)) - 1);
    expect(position.y).toBe(Math.min(...children.map((c) => c.position.y)) - 1);
    expect(position.x + size.width).toBe(Math.max(...children.map((c) => c.position.x + c.size.width)) + 1);
    expect(position.y + size.depth).toBe(Math.max(...children.map((c) => c.position.y + c.size.depth)) + 1);
  }

  const entities = map.nodes.filter((node) => !platforms.includes(node));
  expect(map.links).toHaveLength(links.length);
  expect(new Set(map.links.map((link) => link.id)).size).toBe(map.links.length);
  for (const link of map.links) {
    const points = walk(link);
    for (const [end, id] of [[points[0]!, link.from], [points.at(-1)!, link.to]] as const) {
      const node = byId.get(id)!;
      expect(covers(node, end) && !covers(node, end, 1)).toBe(true);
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

test.each([
  ['server web1 "Web"\n  server web1\n', 2, 10, 'Duplicate id "web1"'],
  ["server a\na --> nope", 2, 7, 'Unknown link target "nope"'],
  ["server a\na-->a [width: 2]", 2, 8, 'Unknown link attribute "width"'],
  ["vpc a {\n  vpc b {\n  }", 1, 7, 'Missing "}"'],
  ["server a\n}", 2, 1, 'Unexpected "}"'],
  ["server a\n  sevrer b", 2, 3, 'Unknown entity type "sevrer"'],
])("rejects %j with a ParseError pointing at the mistake", async (text, line, column, message) => {
  const error = await parse(text).catch((thrown: unknown) => thrown);
  expect(error).toBeInstanceOf(ParseError);
  expect(error).toMatchObject({ line, column, message: `${line}:${column}: ${message}` });
});
