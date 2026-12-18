import { expect, test } from "vitest";
import { type InfraMap, parse, ParseError } from "../src/index.ts";
import expected from "./examples/small.map.json";
import source from "./examples/small.inframap?raw";

test("parses a small diagram into a laid-out Map", async () => {
  expect(await parse(source)).toEqual(expected);
});

/** Every unit point a path covers; fails on a diagonal or fractional leg. */
const walk = ({ path }: InfraMap["links"][number]) =>
  path.slice(1).flatMap((to, index) => {
    const from = path[index]!;
    expect([from.x, from.y, to.x, to.y].every(Number.isInteger)).toBe(true);
    expect(from.x === to.x || from.y === to.y).toBe(true);
    const length = Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
    return Array.from({ length: length + 1 }, (_, step) => ({
      x: from.x + Math.sign(to.x - from.x) * step,
      y: from.y + Math.sign(to.y - from.y) * step,
    }));
  });

test("routes cables at right angles, from node to node, around everything else", async () => {
  const ids = Array.from({ length: 12 }, (_, n) => `n${n}`);
  // Long-range, backward, parallel and self links, so straight lines would cross entities.
  const links = ids.flatMap((id, n) => [`${id} --> n${(n + 1) % 12}`, `${id} --- n${(n * 5 + 3) % 12}`]);
  const map = await parse([...ids.map((id) => `server ${id}`), ...links, "n0 --> n0"].join("\n"));

  const touching = (point: { x: number; y: number }) =>
    map.nodes
      .filter(({ position: p, size }) => point.x >= p.x && point.x <= p.x + size.width && point.y >= p.y && point.y <= p.y + size.depth)
      .map((node) => node.id);

  expect(map.links).toHaveLength(links.length + 1);
  expect(new Set(map.links.map((link) => link.id)).size).toBe(map.links.length);
  for (const link of map.links) {
    const points = walk(link);
    expect(touching(points[0]!)).toEqual([link.from]);
    expect(touching(points.at(-1)!)).toEqual([link.to]);
    // Only the two end points may touch an entity (a leg boundary repeats a point, never an end).
    expect(points.slice(1, -1).flatMap(touching)).toEqual([]);
  }
});

test.each([
  ['server web1 "Web"\n  server web1\n', 2, 10, 'Duplicate id "web1"'],
  ["server a\na --> nope", 2, 7, 'Unknown link target "nope"'],
  ["server a\na-->a [width: 2]", 2, 8, 'Unknown link attribute "width"'],
])("rejects %j with a ParseError pointing at the mistake", async (text, line, column, message) => {
  const error = await parse(text).catch((thrown: unknown) => thrown);
  expect(error).toBeInstanceOf(ParseError);
  expect(error).toMatchObject({ _tag: "ParseError", line, column, message: `${line}:${column}: ${message}` });
});
