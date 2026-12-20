import { entity } from "./entity.ts";
import { round, voxels } from "./voxels.ts";

/** A cylinder of stacked discs. */
export const database = () => {
  const v = voxels(7, 7, 9).paint("b", [0, 6], [0, 6], [0, 8], (x, y) => round(x, y, 0, 0, 7, 7));
  for (const z of [2, 5]) {
    // A recessed band between the discs.
    v.paint(".", [0, 6], [0, 6], z).paint("a", [1, 5], [1, 5], z, (x, y) => round(x, y, 1, 1, 5, 5));
  }
  return entity(v.skin(), [
    { name: "front", face: "front", u: 2, v: 3, width: 3, height: 2 },
    { name: "top", face: "top", u: 2, v: 2, width: 3, height: 3 },
  ]);
};

/** A lightning bolt over a flat store: the same data, but fast. */
export const cache = () => {
  const disc = (x: number, y: number) => round(x, y, 0, 0, 12, 6);
  const v = voxels(12, 6, 18).paint("b", [0, 11], [0, 5], [0, 2], disc).paint("a", [0, 11], [0, 5], 1, disc);
  // The bolt's outline as it should look on screen, where the front face it
  // stands in slopes down to the right; so it is sheared the other way here.
  const outline = [
    [4.5, 12],
    [8.6, 12],
    [5.4, 7.5],
    [8.6, 7.5],
    [1.5, 0],
    [3.6, 5.2],
    [0, 5.2],
  ] as const;
  const inside = (sx: number, sy: number) =>
    outline.reduce((odd, [ax, ay], i) => {
      const [bx, by] = outline[(i + 1) % outline.length]!;
      return ay > sy !== by > sy && sx < ax + ((sy - ay) / (by - ay)) * (bx - ax) ? !odd : odd;
    }, false);
  v.paint("l", [0, 11], 3, [3, 17], (x, _, z) => inside((x + 0.5) * 0.71, (z - 2.5) * 0.87 - (x + 0.5) * 0.35 + 2.5));
  return entity(v.skin(), [
    { name: "front", face: "front", u: 5, v: 0, width: 2, height: 3 },
    { name: "top", face: "top", u: 5, v: 0, width: 2, height: 1, inset: 15 },
  ]);
};

/** A pail: it widens upwards, has a rim and a wire handle, and is open. */
export const bucket = () => {
  /** An eight-sided ring of this size, centred, its corners cut by `cut`. */
  const octagon = (size: number, cut: number) => (x: number, y: number) => {
    const [i, j] = [x - (10 - size) / 2, y - (10 - size) / 2];
    const inside = i >= 0 && j >= 0 && i < size && j < size;
    return inside && Math.min(i, size - 1 - i) + Math.min(j, size - 1 - j) >= cut;
  };
  const v = voxels(10, 10, 13)
    .paint("b", [0, 9], [0, 9], [0, 2], octagon(6, 1))
    .paint("b", [0, 9], [0, 9], [3, 5], octagon(8, 2))
    .paint("b", [0, 9], [0, 9], [6, 8], octagon(10, 3))
    .paint("a", [0, 9], [0, 9], 7, octagon(10, 3))
    // Hollow out the top.
    .paint(".", [0, 9], [0, 9], [6, 8], octagon(8, 2))
    .paint("a", [0, 9], [0, 9], 5, octagon(8, 2))
    // The handle arches over the mouth.
    .paint("b", 0, 4, [9, 10])
    .paint("b", 9, 4, [9, 10])
    .paint("b", 1, 4, 11)
    .paint("b", 8, 4, 11)
    .paint("b", [2, 7], 4, 12);
  return entity(v.skin(), [
    { name: "front", face: "front", u: 3, v: 6, width: 4, height: 3 },
    { name: "top", face: "top", u: 3, v: 2, width: 4, height: 3, inset: 7 },
  ]);
};

/** Messages in a line on a track. */
export const queue = () => {
  const v = voxels(14, 5, 5).paint("a", [0, 13], [0, 4], 0);
  for (const x of [0, 5, 10]) v.paint("b", [x, x + 3], [0, 4], [1, 4]).paint("l", [x + 1, x + 2], [1, 3], 4);
  return entity(v.skin(), [
    { name: "front", face: "front", u: 5, v: 1, width: 4, height: 4 },
    { name: "top", face: "top", u: 5, v: 0, width: 4, height: 5 },
  ]);
};
