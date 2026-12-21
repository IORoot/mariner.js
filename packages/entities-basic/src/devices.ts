import { entity } from "./entity.ts";
import { voxels } from "./voxels.ts";

/** A network-attached storage box: a case of drive bays, a lamp for each. */
export const nas = () => {
  const v = voxels(10, 6, 5)
    .paint("b", [0, 9], [0, 5], [0, 4])
    .paint("a", [1, 8], 5, [1, 2])
    .paint("l", [1, 2], 5, 3)
    .paint("l", 8, 5, 3);
  // Three bays with handles, vents on the lid and side, and a dark plinth.
  v.paint("b", [1, 8], 5, [1, 3])
    .paint("a", [1, 8], 5, [1, 3], (x) => x % 3 !== 0)
    .paint("b", [1, 8], 5, 1, (x) => x % 3 === 2);
  v.paint("l", [1, 8], 5, 3, (x) => x % 3 === 1);
  v.paint("a", [1, 8], [1, 3], 4, (x) => x % 2 === 0).paint("a", 9, [1, 4], [1, 3], (_, __, z) => z !== 2);
  v.paint("a", [0, 9], 5, 0).paint("a", 9, [0, 5], 0);
  return entity(v.skin(), [{ name: "top", face: "top", u: 1, v: 1, width: 8, height: 4 }]);
};

/** A desktop hotspot: a flat box with two antennae, the Wi-Fi sign on its lid and a lamp row in front. */
export const wifiHotspot = () => {
  const v = voxels(5, 5, 6)
    .paint("b", [0, 4], [0, 4], [0, 1])
    // The sign on the lid: an arc and its dot, fanning towards the back.
    .paint("a", [1, 3], 1, 1)
    .paint("a", [0, 4], 2, 1, (x) => x === 0 || x === 4)
    .paint("a", 2, 3, 1)
    .paint("l", [0, 4], 4, 0, (x) => x % 2 === 0)
    .paint("b", [0, 4], 0, [2, 5], (x) => x === 0 || x === 4);
  // Lamps on the antenna tips, and a dark skirt down the side.
  v.paint("l", [0, 4], 0, 5, (x) => x === 0 || x === 4).paint("a", 4, [0, 3], 0);
  return entity(v.skin(), [{ name: "right", face: "right", u: 1, v: 0, width: 3, height: 2 }]);
};

/** A ceiling camera on a bracket, its lens facing the front. */
export const camera = () => {
  const v = voxels(6, 6, 8)
    .paint("a", [2, 3], [0, 1], [0, 2])
    .paint("b", [0, 5], [1, 5], [3, 7])
    .paint("a", [2, 3], 5, [4, 5]);
  // A wide lens with a glint, a sunshade, a recording lamp and a band down the side.
  v.paint("a", [1, 4], 5, [3, 6], (x, _, z) => !((x === 1 || x === 4) && (z === 3 || z === 6))).paint("l", 3, 5, 5);
  v.paint("a", [0, 5], 5, 7)
    .paint("l", 0, 5, 3)
    .paint("a", 5, [1, 5], 4)
    .paint("a", [1, 4], [2, 4], 7, (_, y) => y === 3);
  return entity(v.skin(), [{ name: "top", face: "top", u: 0, v: 1, width: 6, height: 4 }]);
};

/** A flat screen on a stand: a lit panel in a thin frame. */
export const tv = () => {
  const v = voxels(12, 2, 9)
    .paint("b", [0, 11], [0, 1], [2, 8])
    .paint("l", [1, 10], 1, [3, 7])
    .paint("b", [5, 6], [0, 1], [0, 1])
    .paint("b", [2, 9], [0, 1], 0);
  // A chart on the screen, a sound bar under it and a dark stand.
  v.paint("a", [2, 9], 1, 3, (x) => x % 2 === 0)
    .paint("a", [4, 8], 1, 4, (x) => x % 2 === 0)
    .paint("a", 6, 1, 5);
  v.paint("b", [2, 5], 1, 6)
    .paint("a", [1, 10], 1, 2, (x) => x % 3 !== 0)
    .paint("a", [2, 9], [0, 1], 0);
  return entity(v.skin(), [{ name: "top", face: "top", u: 1, v: 0, width: 10, height: 2 }]);
};

/** A tablet standing on its foot, the screen lit. */
export const tablet = () => {
  const v = voxels(8, 2, 10)
    .paint("b", [0, 7], [0, 1], [0, 9], (x, _, z) => !((x === 0 || x === 7) && (z === 0 || z === 9)))
    .paint("l", [1, 6], 1, [1, 8])
    .paint("a", [3, 4], 1, 9)
    .paint("a", [1, 6], 0, 0);
  // A grid of apps under a status bar.
  v.paint("a", [1, 6], 1, [2, 6], (x, _, z) => x !== 3 && x !== 4 && z !== 4)
    .paint("a", [3, 4], 1, [2, 3])
    .paint("b", [1, 4], 1, 8);
  return entity(v.skin(), [{ name: "top", face: "top", u: 1, v: 0, width: 6, height: 2 }]);
};

/** A bulb in its socket: the glass lit, the threads of the base in accent. */
export const lightbulb = () => {
  const v = voxels(4, 4, 8)
    .paint("a", [1, 2], [1, 2], [0, 2])
    .paint("l", [0, 3], [0, 3], [3, 7], (x, y, z) => (x - 1.5) ** 2 + (y - 1.5) ** 2 + (z - 5) ** 2 <= 4.5);
  // The filament showing through the glass, over a threaded base.
  v.paint("a", [1, 2], 3, 5)
    .paint("a", [0, 3], 2, 6, (x) => x === 0 || x === 3)
    .paint("b", [1, 2], [1, 2], [0, 2], (_, __, z) => z !== 1);
  return entity(v.skin(), [{ name: "front", face: "front", u: 1, v: 4, width: 2, height: 2 }]);
};

/** A strip of sockets along a lead, one lamp at the end. */
export const powerStrip = () => {
  const v = voxels(10, 3, 2)
    .paint("b", [0, 9], [0, 2], [0, 1])
    .paint("a", [1, 8], 1, 1, (x) => x % 2 === 0)
    .paint("l", 9, [0, 2], 1);
  // Paired sockets, a rocker switch at one end and a stripe down the front.
  v.paint("b", [1, 8], 1, 1)
    .paint("a", [1, 7], 1, 1, (x) => x % 3 !== 0)
    .paint("a", 0, [0, 2], 1)
    .paint("a", [0, 9], 2, 0)
    .paint("l", 0, 1, 1);
  return entity(v.skin(), [{ name: "top", face: "top", u: 0, v: 0, width: 10, height: 3 }], { flips: false });
};

/** A tower speaker: a woofer in accent and a tweeter above it. */
export const speaker = () => {
  const v = voxels(5, 5, 9)
    .paint("b", [0, 4], [0, 4], [0, 8])
    .paint("a", [1, 3], 4, [1, 3])
    .paint("b", 2, 4, 2)
    .paint("l", 2, 4, 6);
  // A ringed tweeter, a grille on the lid and trim down the side.
  v.paint("a", [1, 3], 4, [5, 7], (x, _, z) => !(x === 2 && z === 6)).paint(
    "a",
    [1, 3],
    [1, 3],
    8,
    (x, y) => (x + y) % 2 === 0,
  );
  v.paint("a", 4, [0, 4], 0).paint("a", 4, [1, 3], [2, 6], (_, __, z) => z % 2 === 0);
  return entity(v.skin(), [{ name: "top", face: "top", u: 0, v: 0, width: 5, height: 5 }]);
};

/** A modem: a flat box with a row of lamps along the front. */
export const modem = () => {
  const v = voxels(7, 5, 3).paint("b", [0, 6], [0, 4], [0, 2]).paint("l", [1, 4], 4, 1).paint("a", 5, 4, 1);
  // Vents on the lid, ports down the side and a dark skirt.
  v.paint("a", [1, 5], [1, 2], 2, (x) => x % 2 === 1)
    .paint("a", 6, [1, 3], 1, (_, y) => y !== 2)
    .paint("a", [0, 6], 4, 0)
    .paint("a", 6, [0, 4], 0);
  return entity(v.skin(), [{ name: "top", face: "top", u: 0, v: 0, width: 7, height: 5 }]);
};
