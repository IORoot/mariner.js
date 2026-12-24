import { entity } from "./entity.ts";
import { voxels } from "./voxels.ts";

/** One way in, fanning out to three machines: a diagram of itself, on a slab. */
export const loadBalancer = () => {
  const v = voxels(14, 11, 4).paint("a", [0, 13], [0, 10], 0);
  // The wires: a trunk, a spine across and a branch to each.
  v.paint("l", [3, 7], 5, 0)
    .paint("l", 7, [1, 9], 0)
    .paint("l", [8, 10], 1, 0)
    .paint("l", [8, 10], 5, 0)
    .paint("l", [8, 10], 9, 0);
  v.paint("b", [0, 2], [4, 6], [0, 3]);
  for (const y of [0, 4, 8]) v.paint("b", [11, 13], [y, y + 2], [0, 1]);
  return entity(
    v.skin(),
    [
      { name: "front", face: "front", u: 0, v: 1, width: 3, height: 3, inset: 4 },
      { name: "top", face: "top", u: 0, v: 4, width: 3, height: 3 },
    ],
    { flips: false },
  );
};

/** A brick wall with battlements. */
export const firewall = () => {
  const v = voxels(11, 3, 9)
    .paint("b", [0, 10], [0, 2], [0, 7])
    // Courses of bricks three long, staggered.
    .paint("a", [0, 10], [0, 2], [0, 7], (x, _, z) => z % 3 === 2 || (x + (Math.floor(z / 3) % 2) * 2) % 4 === 3)
    .paint("b", [0, 10], [0, 2], 8, (x) => x % 4 !== 3);
  return entity(v.skin(), [
    { name: "front", face: "front", u: 3, v: 2, width: 5, height: 5 },
    { name: "top", face: "top", u: 0, v: 0, width: 3, height: 3 },
  ]);
};

/** A wireless router: a flat box, lamps along the front and two antennae. */
export const router = () => {
  const v = voxels(10, 6, 10)
    .paint("b", [0, 9], [0, 5], [0, 2])
    .paint("l", [1, 8], 5, 1, (x) => x % 2 === 1)
    .paint("a", [1, 2], [0, 1], [3, 9])
    .paint("a", [7, 8], [0, 1], [3, 9])
    .paint("l", [1, 2], [0, 1], 9)
    .paint("l", [7, 8], [0, 1], 9);
  return entity(v.skin(), [
    { name: "front", face: "front", u: 3, v: 0, width: 4, height: 3 },
    { name: "top", face: "top", u: 2, v: 0, width: 6, height: 4, inset: 7 },
  ]);
};

/** A long flat unit with two rows of ports. */
export const networkSwitch = () => {
  const v = voxels(14, 6, 4)
    .paint("b", [0, 13], [0, 5], [0, 3])
    .paint("a", [1, 12], 5, [0, 2], (x, _, z) => z !== 1 && x % 2 === 1)
    .paint("l", [1, 12], 5, 3, (x) => x % 2 === 1);
  return entity(v.skin(), [
    { name: "top", face: "top", u: 0, v: 0, width: 14, height: 6 },
    { name: "right", face: "right", u: 1, v: 0, width: 4, height: 4 },
  ]);
};

/** An arched gate with something passing through. */
export const gateway = () => {
  const v = voxels(10, 4, 10)
    .paint("b", [0, 2], [0, 3], [0, 7])
    .paint("b", [7, 9], [0, 3], [0, 7])
    .paint("b", [1, 8], [0, 3], 8)
    .paint("b", [2, 7], [0, 3], 9)
    .paint("b", [3, 6], [0, 3], 7, (x) => x === 3 || x === 6)
    .paint("a", [0, 9], [0, 3], 0, (x) => x < 3 || x > 6)
    // An arrow through the arch.
    .paint("l", [4, 5], [0, 3], 3)
    .paint("l", [3, 6], 2, 3)
    .paint("l", [4, 5], 3, 3);
  return entity(v.skin(), [
    { name: "front", face: "front", u: 3, v: 8, width: 4, height: 2 },
    { name: "top", face: "top", u: 3, v: 0, width: 4, height: 4 },
  ]);
};

/** A signpost: names on boards, each pointing somewhere. */
export const dns = () => {
  const v = voxels(10, 3, 12)
    .paint("a", [3, 6], [0, 2], 0)
    .paint("a", [4, 5], 0, [1, 11])
    // One board points right, the other left.
    .paint("b", [2, 8], [1, 2], [8, 10])
    .paint("b", 9, [1, 2], 9)
    .paint("l", [3, 7], 2, 9)
    .paint("b", [1, 7], [1, 2], [3, 5])
    .paint("b", 0, [1, 2], 4)
    .paint("l", [2, 6], 2, 4);
  return entity(v.skin(), [
    { name: "front", face: "front", u: 2, v: 8, width: 7, height: 3 },
    { name: "top", face: "top", u: 4, v: 2, width: 2, height: 1 },
  ]);
};

/** A globe wired to copies at the corners: the same content, everywhere. */
export const cdn = () => {
  const ball = (x: number, y: number, z: number) => (x - 6) ** 2 + (y - 6) ** 2 + (z - 7) ** 2 <= 22;
  const v = voxels(13, 13, 12)
    .paint("a", [1, 11], [1, 11], 0, (x, y) => x === y || x + y === 12)
    .paint("b", [2, 10], [2, 10], [3, 11], ball)
    // The equator.
    .paint("l", [2, 10], [2, 10], 7, ball)
    .paint("a", 6, 6, [0, 2]);
  for (const x of [0, 10])
    for (const y of [0, 10]) v.paint("b", [x, x + 2], [y, y + 2], [0, 2]).paint("l", x + 1, y + 1, 2);
  return entity(v.skin(), [
    { name: "front", face: "front", u: 5, v: 8, width: 3, height: 2, inset: 2 },
    { name: "top", face: "top", u: 5, v: 5, width: 3, height: 3 },
  ]);
};

/** A puffy cloud, floating. */
export const cloud = () => {
  const outline = [
    "........bbbb....",
    ".......bbbbbb...",
    "..bbb..bbbbbbb..",
    ".bbbbb.bbbbbbb..",
    "bbbbbbbbbbbbbbb.",
    "bbbbbbbbbbbbbbbb",
    "bbbbbbbbbbbbbbbb",
    ".bbbbbbbbbbbbbb.",
  ];
  // The thin stalk it floats on is the only thing touching the ground.
  const v = voxels(16, 4, 12).paint("a", [7, 8], [1, 2], [0, 3]);
  outline.forEach((row, down) => {
    v.paint("b", [0, 15], [0, 3], 11 - down, (x) => row[x] === "b");
  });
  return entity(v.skin(), [
    { name: "front", face: "front", u: 7, v: 5, width: 6, height: 4 },
    { name: "top", face: "top", u: 8, v: 0, width: 4, height: 4 },
  ]);
};

/** A person: head and shoulders. */
export const user = () => {
  const v = voxels(10, 6, 13)
    // Shoulders, rounded off.
    .paint("a", [0, 9], [1, 4], [0, 3])
    .paint("a", [1, 8], [1, 4], 4)
    .paint("l", [4, 5], 4, [1, 4])
    .paint("b", [4, 5], [2, 3], 5)
    // The head, its corners knocked off, with two eyes.
    .paint("b", [2, 7], [0, 5], [6, 12], (x, y, z) => {
      const ends = [x === 2 || x === 7, y === 0 || y === 5, z === 6 || z === 12];
      return ends.filter(Boolean).length < 2;
    })
    .paint("a", [3, 6], 5, 9, (x) => x === 3 || x === 6);
  return entity(v.skin(), [{ name: "front", face: "front", u: 3, v: 0, width: 4, height: 4, inset: 1 }]);
};

/** A desktop computer: a screen on a stand, with its keyboard. */
export const client = () => {
  const v = voxels(10, 8, 10)
    .paint("a", [3, 6], [0, 2], 0)
    .paint("a", [4, 5], 0, [1, 3])
    .paint("b", [0, 9], [1, 2], [2, 9])
    .paint("a", [1, 8], 2, [3, 8])
    .paint("b", [1, 8], [5, 7], 0)
    .paint("a", [2, 7], [5, 6], 0);
  return entity(v.skin(), [
    { name: "screen", face: "front", u: 1, v: 3, width: 8, height: 6, inset: 5 },
    { name: "top", face: "top", u: 0, v: 5, width: 10, height: 2 },
  ]);
};

export const laptop = () => {
  const v = voxels(10, 8, 8)
    .paint("b", [0, 9], [0, 7], 0)
    .paint("a", [1, 8], [2, 4], 0)
    .paint("a", [4, 5], [6, 6], 0)
    .paint("b", [0, 9], 0, [1, 7])
    .paint("a", [1, 8], 0, [2, 6]);
  return entity(v.skin(), [
    { name: "screen", face: "front", u: 1, v: 2, width: 8, height: 5, inset: 7 },
    { name: "top", face: "top", u: 0, v: 0, width: 10, height: 2, inset: 7 },
  ]);
};

export const phone = () => {
  const v = voxels(6, 2, 11)
    .paint("b", [0, 5], [0, 1], [0, 10], (x, _, z) => !((x === 0 || x === 5) && (z === 0 || z === 10)))
    .paint("a", [1, 4], 1, [2, 8])
    .paint("l", [2, 3], 1, 1);
  return entity(v.skin(), [{ name: "screen", face: "front", u: 1, v: 2, width: 4, height: 7 }]);
};
