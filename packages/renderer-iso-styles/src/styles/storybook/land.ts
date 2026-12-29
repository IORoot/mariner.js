/**
 * The platforms: square tiles of land, earth showing at the sides, inside a pale
 * grey path; and the bushes and rocks that grow along their edges.
 */
import { getEntityType } from "@mariner/core";
import type { Kit } from "../../kit.ts";
import type { Place, Surroundings } from "../../style.ts";
import { mix } from "../../themes.ts";
import { bush, chance, darker, paler, pine, rock, shadow } from "./parts.ts";

type Terrain = "grass" | "sand" | "stone" | "snow" | "meadow" | "clay" | "water";

const TERRAINS: Readonly<Record<string, Terrain>> = {
  zone: "sand",
  region: "grass",
  vpc: "stone",
  subnet: "snow",
  cluster: "meadow",
  rack: "clay",
};
const PATH = "#cbc8bd";
/** Width of the path round a tile. */
const RIM = 1;

/** A colour with more blue than anything else is water. */
const terrainOf = (type: string, colour: string): Terrain => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16)) as [number, number, number];
  return b > r * 1.25 && b >= g ? "water" : (TERRAINS[type] ?? "grass");
};

/** An irregular round patch. */
const blob = (x: number, z: number, rx: number, rz: number, seed: number): [number, number][] =>
  Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    const r = 0.7 + chance(seed + i) * 0.5;
    return [x + Math.cos(a) * rx * r, z - Math.sin(a) * rz * r];
  });

export const platform = (kit: Kit, width: number, depth: number, height: number, colour: string, type: string) => {
  const terrain = terrainOf(type, colour);
  const earth = terrain === "water" ? darker(colour, 0.25) : mix(colour, "#7a5436", terrain === "snow" ? 0.45 : 0.6);
  // The layers are thick and reach well down: thin ones lose to their own silhouette
  // shell when zoomed out, and turn black.
  const lip = height - 0.4;
  kit.box(earth, [0, 0, 0], [width, lip, depth]);
  // Strata and stones in the cut.
  for (let x = 0.4, i = 0; x < width - 1; x += 1.3, i++) {
    const y = lip * (0.3 + chance(i) * 0.4);
    kit.line([
      [x, y, depth + 0.02],
      [x + 0.6 + chance(i + 4) * 0.5, y + 0.05, depth + 0.02],
    ]);
  }
  for (let z = 0.4, i = 30; z < depth - 1; z += 1.3, i++) {
    const y = lip * (0.3 + chance(i) * 0.4);
    kit.line([
      [width + 0.02, y, z],
      [width + 0.02, y + 0.05, z + 0.6 + chance(i + 4) * 0.5],
    ]);
  }
  // The path: a slab of pale flags, with the land let into it.
  const flags = height - 0.05;
  kit.box(PATH, [0, lip, 0], [width, flags, depth]);
  const ground = height - 0.025;
  kit.box(colour, [RIM, 0.05, RIM], [width - RIM, ground, depth - RIM]);
  const y = height - 0.012;
  const line = (points: readonly (readonly [number, number])[]) => kit.line(points.map(([x, z]) => [x, y, z]));
  for (let x = 2.5; x < width - 1; x += 2.6) {
    line([
      [x, 0],
      [x + 0.1, RIM],
    ]);
    line([
      [x + 1, depth - RIM],
      [x + 1.1, depth],
    ]);
  }
  for (let z = 2.5; z < depth - 1; z += 2.6) {
    line([
      [0, z],
      [RIM, z + 0.1],
    ]);
    line([
      [width - RIM, z + 1],
      [width, z + 1.1],
    ]);
  }

  // Blotches of lighter and darker ground, then its marks.
  const [w, d] = [width - 2 * RIM, depth - 2 * RIM];
  const spot = (seed: number, margin: number): [number, number] => [
    RIM + margin + chance(seed) * Math.max(0, w - 2 * margin),
    RIM + margin + chance(seed + 0.5) * Math.max(0, d - 2 * margin),
  ];
  const patch = terrain === "snow" ? ["#e4e8e6", "#fbfaf5"] : [darker(colour, 0.1), paler(colour, 0.2)];
  for (let i = 0; i < Math.round((w * d) / 55); i++) {
    const [x, z] = spot(i * 3.1 + width, 3);
    const r = Math.min(2.6, w / 3, d / 3) * (0.5 + chance(i) * 0.6);
    kit.prism(patch[i % 2]!, blob(x, z, r, r * 0.8, i), 0.1, ground + 0.004 + (i % 3) * 0.002, { edges: false });
  }
  const count = Math.round((w * d) / (terrain === "stone" ? 22 : 12));
  for (let i = 0; i < count; i++) {
    const [x, z] = spot(i * 7.3 + depth, 1.1);
    const roll = chance(i * 2.7 + width);
    if (terrain === "grass" || terrain === "meadow") {
      line([
        [x - 0.35, z - 0.25],
        [x - 0.1, z + 0.15],
        [x, z - 0.4],
        [x + 0.15, z + 0.15],
        [x + 0.4, z - 0.2],
      ]);
      if (terrain === "meadow" && roll > 0.55) {
        const petal = ["#f6efd8", "#e8a0a0", "#f0c648"][i % 3]!;
        kit.prism(petal, blob(x + 0.6, z + 0.4, 0.22, 0.22, i), 0.1, y, { edges: false });
      }
    } else if (terrain === "sand" || terrain === "clay") {
      if (roll > 0.6)
        line([
          [x - 0.8, z],
          [x - 0.3, z - 0.2],
          [x + 0.2, z],
          [x + 0.8, z - 0.15],
        ]);
      else
        for (const k of [0, 1, 2])
          line([
            [x + k * 0.35, z + (k % 2) * 0.3],
            [x + k * 0.35 + 0.1, z + (k % 2) * 0.3],
          ]);
    } else if (terrain === "stone") {
      const stone = blob(x, z, 0.5 + roll, 0.4 + roll * 0.6, i);
      kit.prism(paler(colour, chance(i) * 0.3), stone, 0.1, y - 0.002, { edges: false });
      line([...stone, stone[0]!]);
    } else if (terrain === "snow") {
      if (roll > 0.5)
        line([
          [x - 0.5, z],
          [x, z - 0.25],
          [x + 0.5, z],
        ]);
      else
        for (const k of [0, 1, 2])
          line([
            [x + k * 0.5, z - k * 0.3],
            [x + k * 0.5 + 0.18, z - k * 0.3 - 0.1],
          ]);
    } else if (roll > 0.3) {
      line([
        [x - 0.9, z],
        [x - 0.45, z - 0.3],
        [x, z],
        [x + 0.45, z - 0.3],
        [x + 0.9, z],
      ]);
    }
  }
  // The edge of the land, inked.
  line([
    [RIM, RIM],
    [width - RIM, RIM],
    [width - RIM, depth - RIM],
    [RIM, depth - RIM],
    [RIM, RIM],
  ]);
};

interface Box {
  readonly x0: number;
  readonly z0: number;
  readonly x1: number;
  readonly z1: number;
}

/** What is on or over the tile and must be left clear: objects, other platforms and lines. */
const taken = (map: Surroundings, node: Place): Box[] => {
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
        x0: Math.min(a.x, b.x) - 0.6,
        z0: Math.min(a.y, b.y) - 0.6,
        x1: Math.max(a.x, b.x) + 0.6,
        z1: Math.max(a.y, b.y) + 0.6,
      };
    }),
  );
  return [...boxes, ...lines];
};

/** Growth along the edges of a tile, where nothing else is: taller at the back, low in front. */
export const scenery = (
  kit: Kit,
  { width, depth, height }: { width: number; depth: number; height: number },
  node: Place,
  map: Surroundings,
  colour: string,
) => {
  const terrain = terrainOf(node.type, colour);
  if (terrain === "water" || width < 7 || depth < 7) return;
  const busy = taken(map, node);
  const clear = (x: number, z: number, r: number) => {
    const [px, pz] = [node.position.x + x, node.position.y + z];
    return !busy.some((b) => px > b.x0 - r && px < b.x1 + r && pz > b.z0 - r && pz < b.z1 + r);
  };
  const inset = RIM + 1;
  const seed = node.position.x * 0.37 + node.position.y * 0.71 + width;
  const edges: [number, boolean, (u: number) => [number, number]][] = [
    [width, true, (u) => [u, inset]],
    [depth, true, (u) => [inset, u]],
    [width, false, (u) => [u, depth - inset]],
    [depth, false, (u) => [width - inset, u]],
  ];
  edges.forEach(([length, back, at], side) => {
    for (let u = inset, i = 0; u <= length - inset; u += 3.4, i++) {
      const key = seed + side * 17 + i * 3.3;
      // In clumps, with gaps between.
      if (chance(key) > (back ? 0.62 : 0.4)) continue;
      const [x, z] = at(u + chance(key + 1) * 0.8);
      const r = 0.55 + chance(key + 2) * 0.3;
      if (x > width - inset || z > depth - inset || !clear(x, z, 1.1)) continue;
      const roll = chance(key + 3);
      const y = height - 0.02;
      shadow(kit, x - r, z - r * 0.6, x + r * 0.5, z + r * 0.6, y + 0.01);
      const tall = back && roll > 0.45;
      if (terrain === "grass" || terrain === "meadow") {
        if (tall && roll > 0.75) bush(kit, x, y + 0.7, z, r * 1.35, ["#b9772f", "#c9a233", "#5f8a3c"][i % 3]!);
        else if (tall) pine(kit, x, y, z, 3.4);
        else bush(kit, x, y, z, r, terrain === "meadow" && roll > 0.2 ? "#86a547" : "#64853a");
      } else if (terrain === "snow") {
        if (roll > 0.3) pine(kit, x, y, z, back ? 3 : 1.6, "#7f9c92", "#f6f7f2");
        else rock(kit, x, y, z, r * 0.7, "#c4ccd2");
      } else if (terrain === "stone") {
        if (tall) pine(kit, x, y, z, 3.2);
        else rock(kit, x, y, z, r, "#a29d92");
      } else if (tall && roll > 0.65) {
        const green = "#6e8c4a";
        kit.cylinder(green, [x, y + 1.2, z], 0.35, 2.4, { sides: 8 });
        kit.tube(
          green,
          [
            [x, y + 1, z],
            [x + 0.8, y + 1.1, z],
            [x + 0.8, y + 1.9, z],
          ],
          0.22,
        );
        kit.tube(
          green,
          [
            [x, y + 1.4, z],
            [x - 0.7, y + 1.5, z],
            [x - 0.7, y + 2.2, z],
          ],
          0.22,
        );
        kit.sphere(green, [x, y + 2.4, z], 0.35, { edges: false });
      } else if (roll > 0.3) rock(kit, x, y, z, r, terrain === "clay" ? "#c07f52" : "#c49a5c");
      else bush(kit, x, y, z, r * 0.7, "#8f9a48");
    }
  });
};
