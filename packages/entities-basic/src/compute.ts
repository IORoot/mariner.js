import { entity } from "./entity.ts";
import { voxels } from "./voxels.ts";

/** A tower: a stack of drive bays, each with its lamp. */
export const server = () => {
  const v = voxels(5, 6, 9).paint("b", [0, 4], [0, 5], [0, 8]);
  for (const z of [1, 3, 5, 7]) v.paint("a", [0, 2], 5, z).paint("l", 3, 5, z);
  // Vents down the side.
  v.paint("a", 4, [1, 3], [6, 7]);
  return entity(v.skin(), [
    { name: "front", face: "front", u: 1, v: 3, width: 3, height: 3 },
    { name: "top", face: "top", u: 0, v: 0, width: 5, height: 6 },
  ]);
};

/** A machine within a machine: an open frame holding a smaller one. */
export const vm = () => {
  const edge = (n: number) => n === 0 || n === 7;
  const v = voxels(8, 8, 8)
    .paint("b", [0, 7], [0, 7], [0, 7], (x, y, z) => [x, y, z].filter(edge).length >= 2)
    .paint("b", [0, 7], [0, 7], 0)
    .paint("a", [2, 5], [2, 5], [1, 5])
    .paint("l", [3, 4], 5, 4);
  return entity(v.skin(), [
    { name: "front", face: "front", u: 2, v: 1, width: 4, height: 4, inset: 2 },
    { name: "top", face: "top", u: 2, v: 2, width: 4, height: 4, inset: 2 },
  ]);
};

/** A shipping container: corrugated sides and a pair of doors at the end. */
export const container = () => {
  const v = voxels(10, 5, 5)
    .paint("b", [0, 9], [0, 4], [0, 4])
    // Every other rib of the long side and the roof is cut away.
    .paint(".", [1, 8], 4, [1, 3], (x) => x % 2 === 0)
    .paint("a", [1, 8], 3, [1, 3], (x) => x % 2 === 0)
    .paint("a", [1, 8], [0, 4], 4, (x) => x % 2 === 0)
    // A flat placard amidships.
    .paint("b", [3, 6], 4, [1, 3])
    // The doors' seam and locking bars.
    .paint("a", 9, 2, [0, 4])
    .paint("l", 9, [1, 3], 2, (_, y) => y !== 2);
  return entity(v.skin(), [
    { name: "front", face: "front", u: 3, v: 1, width: 4, height: 3 },
    { name: "right", face: "right", u: 0, v: 0, width: 5, height: 5 },
    { name: "top", face: "top", u: 0, v: 0, width: 10, height: 5 },
  ]);
};

/** A great lambda, standing. */
export const lambda = () => {
  const v = voxels(10, 3, 11);
  const glyph = [
    ".bbbb.....",
    ".bbbbb....",
    "....bb....",
    "....bbb...",
    "....bbb...",
    "...bbbbb..",
    "...bb.bb..",
    "..bbb.bb..",
    "..bb..bbb.",
    ".bbb...bbb",
    "bbb....bbb",
  ];
  glyph.forEach((row, down) => {
    v.paint("b", [0, 9], [0, 2], 10 - down, (x) => row[x] === "b");
  });
  return entity(v.skin(), [{ name: "top", face: "top", u: 1, v: 0, width: 4, height: 3 }]);
};
