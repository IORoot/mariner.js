/** The platforms: rounded decks over a grey-green hull, mossy and trailing at their edges. */
import { getEntityType, type StyleSize } from "@mariner/core";
import type { Kit } from "../../kit.ts";
import type { Place, Surroundings } from "../../style.ts";
import { mix } from "../../themes.ts";
import { bush, chance, front, HULL, moss, porthole, rounded, side, soft, vine, type Face } from "./parts.ts";

/** Width of the pale coaming round a deck. */
const RIM = 0.8;

export const platform = (kit: Kit, { width, depth, height }: Required<StyleSize>, colour: string, square: boolean) => {
  const radius = square ? 0 : Math.min(3, width / 4, depth / 4);
  const lip = height * 0.62;
  const hull = mix(colour, "#56807a", 0.6);
  kit.prism(hull, rounded(0.12, 0.12, width - 0.12, depth - 0.12, radius), 0, lip, soft(hull, 0.35));
  kit.prism(HULL, rounded(0, 0, width, depth, radius), lip, height - 0.04);
  // The floor, in the platform's own colour.
  kit.prism(colour, rounded(RIM, RIM, width - RIM, depth - RIM, radius - RIM / 2), height - 0.2, height - 0.015, {
    fade: { colour: mix(colour, "#ffffff", 0.3), along: [1, 0, 1] },
  });
  const y = height - 0.008;
  // Deck seams.
  for (let x = 7; x < width - 4; x += 7)
    kit.line([
      [x, y, RIM],
      [x, y, RIM + 1.4],
    ]);
  for (let x = 7; x < width - 4; x += 7)
    kit.line([
      [x, y, depth - RIM - 1.4],
      [x, y, depth - RIM],
    ]);
  for (let z = 7; z < depth - 4; z += 7)
    kit.line([
      [width - RIM - 1.4, y, z],
      [width - RIM, y, z],
    ]);
  // Fittings in the hull.
  const r = Math.min(0.34, lip * 0.45);
  const fit = (face: Face, length: number) => {
    for (let u = radius + 1.5, i = 0; u < length - radius - 1; u += 5.5, i++) {
      if (i % 3 === 2) kit.line([face.at(u - 0.8, lip / 2, 0.02), face.at(u + 0.8, lip / 2, 0.02)]);
      else porthole(kit, face, u, lip / 2, r, "#8fd8d0");
    }
  };
  fit(front(depth - 0.12), width);
  fit(side(width - 0.12), depth);
  kit.line([
    [radius, lip * 0.2, depth - 0.1],
    [width - radius, lip * 0.2, depth - 0.1],
  ]);
  kit.line([
    [width - 0.1, lip * 0.2, radius],
    [width - 0.1, lip * 0.2, depth - radius],
  ]);
  kit.line([
    [width / 2, 0, depth - 0.1],
    [width / 2, lip, depth - 0.1],
  ]);
};

/** What is on or over the deck and must be left clear: objects, other platforms and lines. */
const taken = (map: Surroundings, node: Place) => {
  const parents = new Map(map.nodes.map((n) => [n.id, n.parent]));
  const holds = (outer: string, id: string | undefined): boolean =>
    id !== undefined && (id === outer || holds(outer, parents.get(id)));
  const boxes = map.nodes
    .filter((other) => !holds(other.id, node.id) && getEntityType(other.type))
    .map(({ position: p, size: s }) => ({ x0: p.x, z0: p.y, x1: p.x + s.width, z1: p.y + s.depth }));
  const lines = map.links.flatMap(({ path }) =>
    path.slice(1).map((b, i) => {
      const a = path[i]!;
      return {
        x0: Math.min(a.x, b.x) - 0.5,
        z0: Math.min(a.y, b.y) - 0.5,
        x1: Math.max(a.x, b.x) + 0.5,
        z1: Math.max(a.y, b.y) + 0.5,
      };
    }),
  );
  return [...boxes, ...lines];
};

/** Growth in clumps round the edge of a deck, where nothing else is. */
export const scenery = (kit: Kit, { width, depth, height }: Required<StyleSize>, node: Place, map: Surroundings) => {
  if (width < 6 || depth < 6) return;
  const busy = taken(map, node);
  const clear = (x: number, z: number, r: number) => {
    const [px, pz] = [node.position.x + x, node.position.y + z];
    return !busy.some((b) => px > b.x0 - r && px < b.x1 + r && pz > b.z0 - r && pz < b.z1 + r);
  };
  const radius = Math.min(3, width / 4, depth / 4);
  const seed = node.position.x * 0.37 + node.position.y * 0.71 + width;
  const y = height - 0.02;
  const edges: { length: number; back: boolean; at(u: number): [number, number]; face?: Face; flat: boolean }[] = [
    { length: width, back: true, flat: true, at: (u) => [u, 1.05] },
    { length: depth, back: true, flat: false, at: (u) => [1.05, u] },
    { length: width, back: false, flat: true, at: (u) => [u, depth - 1], face: front(depth) },
    { length: depth, back: false, flat: false, at: (u) => [width - 1, u], face: side(width) },
  ];
  edges.forEach(({ length, back, at, face, flat }, edge) => {
    for (let u = radius, i = 0; u <= length - radius; u += 3.6, i++) {
      const key = seed + edge * 17 + i * 3.3;
      // In clumps, with gaps between.
      if (chance(key) > (back ? 0.6 : 0.45)) continue;
      const along = u + chance(key + 1) * 0.8;
      const [x, z] = at(along);
      if (x > width - 1 || z > depth - 1 || !clear(x, z, 1.15)) continue;
      const long = 1.2 + chance(key + 2) * 0.8;
      moss(kit, x, y, z, flat ? long : 0.85, flat ? 0.85 : long, key);
      const r = 0.6 + chance(key + 3) * (back ? 0.55 : 0.15);
      if (chance(key + 4) > (back ? 0.2 : 0.6)) bush(kit, x, y, z, r, key);
      if (back && chance(key + 5) > 0.6) bush(kit, x + (flat ? 1.2 : 0), y, z + (flat ? 0 : 1.2), r * 0.6, key + 9);
      // Spilling over the front and right edges.
      if (face && clear(x + (flat ? 0 : 1), z + (flat ? 1 : 0), 0.2)) {
        for (let k = 0; k < 2; k++)
          vine(
            kit,
            face,
            along - 0.45 + k * 0.9,
            height + 0.05,
            height * (0.55 + chance(key + 6 + k) * 0.4),
            key + k,
            0.08,
          );
      }
    }
  });
};
