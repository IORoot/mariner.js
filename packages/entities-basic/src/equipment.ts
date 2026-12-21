/** Network equipment, workshop machines, and the services that have no box of their own. */
import { entity } from "./entity.ts";
import { round, voxels } from "./voxels.ts";

/** An access point: a domed disc with a status lamp at the front. */
export const accessPoint = () => {
  const v = voxels(8, 8, 3)
    .paint("b", [0, 7], [0, 7], [0, 1], (x, y) => round(x, y, 0, 0, 8, 8))
    .paint("a", [1, 6], [1, 6], 2, (x, y) => round(x, y, 1, 1, 6, 6))
    .paint("l", [3, 4], 7, 1);
  // A lit ring on the dome, over a dark base.
  v.paint("l", [2, 5], [2, 5], 2, (x, y) => round(x, y, 2, 2, 4, 4)).paint("a", [3, 4], [3, 4], 2);
  v.paint("a", [0, 7], [0, 7], 0, (x, y) => round(x, y, 0, 0, 8, 8));
  return entity(v.skin(), [{ name: "top", face: "top", u: 2, v: 2, width: 4, height: 4 }], { flips: false });
};

/** A patch panel: a row of ports with a lamp above each. */
export const patchPanel = () => {
  const v = voxels(12, 3, 4)
    .paint("b", [0, 11], [0, 2], [0, 3])
    .paint("a", [1, 10], 2, 1, (x) => x % 2 === 1)
    .paint("l", [1, 10], 2, 3, (x) => x % 2 === 1);
  // Rack ears, a label strip and a dark foot.
  v.paint("a", [0, 11], 2, [0, 3], (x) => x === 0 || x === 11)
    .paint("a", [1, 10], 1, 3)
    .paint("a", [1, 10], 2, 0);
  return entity(v.skin(), [{ name: "top", face: "top", u: 0, v: 0, width: 12, height: 3 }]);
};

/** A battery backup: a tower with a readout over its vents. */
export const ups = () => {
  const v = voxels(6, 8, 8)
    .paint("b", [0, 5], [0, 7], [0, 7])
    .paint("a", [1, 4], 7, [5, 6])
    .paint("l", [1, 2], 7, 5)
    .paint("a", [1, 4], 7, 1)
    .paint("a", [1, 4], 7, 3);
  // A round socket and vents on the side, over a dark plinth.
  v.paint("a", 5, [2, 4], [4, 6], (_, y, z) => !((y === 2 || y === 4) && (z === 4 || z === 6))).paint("l", 5, 3, 5);
  v.paint("a", 5, [1, 6], [1, 2], (_, y) => y % 2 === 1)
    .paint("a", [0, 5], 7, 0)
    .paint("a", 5, [0, 7], 0)
    .paint("a", [1, 4], [1, 3], 7, (_, y) => y !== 2);
  return entity(v.skin(), [{ name: "top", face: "top", u: 0, v: 0, width: 6, height: 8 }]);
};

/** A printer: paper standing in the feed, a sheet coming out on the tray. */
export const printer = () => {
  const v = voxels(10, 8, 7)
    .paint("b", [0, 9], [0, 6], [0, 3])
    .paint("a", [1, 8], [1, 5], 4)
    .paint("b", [2, 7], 0, [4, 6])
    .paint("a", [2, 7], 7, 1)
    .paint("l", [3, 6], 7, 2)
    .paint("l", 8, 6, 2);
  // Lines on the sheet, keys on the lid and a stripe round the body.
  v.paint("a", [3, 6], 0, 5)
    .paint("a", [1, 3], 6, 3)
    .paint("l", 7, 6, 3)
    .paint("a", 9, [0, 6], 1)
    .paint("a", [0, 9], 6, 0);
  return entity(v.skin(), [{ name: "top", face: "top", u: 1, v: 2, width: 8, height: 5, inset: 2 }]);
};

/** A cell mast: four braced legs on square footings, a ball at the peak and two signal arcs either side. */
export const cellTower = () => {
  const v = voxels(10, 10, 14);
  for (const x of [0, 8]) for (const y of [0, 8]) v.paint("a", [x, x + 1], [y, y + 1], [0, 1]);
  // The legs step in from the footings to meet under the ball, ringed twice on the way.
  const inset = (z: number) => Math.round((z - 2) / 2);
  for (let z = 2; z <= 10; z++) {
    const k = inset(z);
    for (const x of [k, 9 - k]) for (const y of [k, 9 - k]) v.paint("b", x, y, z);
  }
  for (const z of [4, 8]) {
    const k = inset(z);
    v.paint("b", [k, 9 - k], [k, 9 - k], z, (x, y) => x === k || x === 9 - k || y === k || y === 9 - k);
  }
  v.paint("a", [3, 6], [3, 6], [10, 13], (x, y, z) => (x - 4.5) ** 2 + (y - 4.5) ** 2 + (z - 11.5) ** 2 <= 3);
  // The arcs lie along the diagonal, which the isometric view sees face on; each is mirrored.
  const arcs = [
    [7, [11, 12]],
    [6, [10, 10]],
    [6, [13, 13]],
    [9, [10, 12]],
    [8, [9, 9]],
    [8, [13, 13]],
  ] as const;
  for (const [x, zs] of arcs) for (const across of [x, 9 - x]) v.paint("l", across, 9 - across, zs);
  // The mast is painted in bands, as real ones are.
  v.paint("a", [0, 9], [0, 9], [5, 6], (x, y, z) => {
    const k = inset(z);
    return (x === k || x === 9 - k) && (y === k || y === 9 - k);
  });
  return entity(v.skin(), [{ name: "front", face: "front", u: 0, v: 0, width: 2, height: 2 }]);
};

/** A satellite dish on its post: a rimmed bowl facing front, the feed held out before it. */
export const satelliteDish = () => {
  const off = (x: number, z: number) => (x - 3.5) ** 2 + (z - 5) ** 2;
  const v = voxels(8, 8, 9)
    .paint("a", [1, 6], [1, 6], [0, 1])
    .paint("b", [2, 5], [2, 5], 1)
    .paint("a", [3, 4], [1, 2], [2, 4])
    // The bowl, with its rim standing proud.
    .paint("b", [0, 7], [2, 3], [2, 8], (x, _, z) => off(x, z) <= 13)
    .paint("a", [0, 7], [3, 4], [2, 8], (x, _, z) => off(x, z) <= 13 && off(x, z) > 6)
    // The arm up to the feed.
    .paint("a", 3, 4, 3)
    .paint("a", 3, 5, 4)
    .paint("a", 3, 6, 5)
    .paint("l", [3, 4], 7, 5);
  return entity(v.skin(), [{ name: "front", face: "front", u: 1, v: 0, width: 6, height: 2, inset: 1 }]);
};

/** A desk phone: handset on the left, screen and keys beside it. */
export const deskPhone = () => {
  const v = voxels(8, 7, 4)
    .paint("b", [0, 7], [0, 6], [0, 1])
    .paint("a", [0, 1], [0, 1], 2)
    .paint("a", [0, 1], [5, 6], 2)
    .paint("a", [0, 1], [0, 6], 3)
    .paint("l", [3, 6], 1, 2)
    .paint("a", [3, 7], [3, 5], 1, (x, y) => x % 2 === 1 && y % 2 === 1);
  // A second lamp, a lit key and a dark skirt.
  v.paint("l", 7, 1, 1).paint("l", 7, 5, 1).paint("a", [2, 7], 6, 0).paint("a", 7, [0, 6], 0);
  return entity(v.skin(), [{ name: "front", face: "front", u: 2, v: 0, width: 4, height: 2 }], { flips: false });
};

/** A smart-home hub: a small block with a lit ring on top. */
export const iotHub = () => {
  const v = voxels(6, 6, 4)
    .paint("b", [0, 5], [0, 5], [0, 2], (x, y) => !((x === 0 || x === 5) && (y === 0 || y === 5)))
    .paint("l", [1, 4], [1, 4], 3, (x, y) => x === 1 || x === 4 || y === 1 || y === 4)
    .paint("a", [2, 3], [2, 3], 3);
  // A band round the middle with a lamp facing front.
  v.paint("a", [0, 5], [0, 5], 1, (x, y) => (x === 5 || y === 5) && !(x === 5 && y === 5)).paint("l", [2, 3], 5, 1);
  return entity(v.skin(), [{ name: "front", face: "front", u: 1, v: 0, width: 4, height: 3 }], { flips: false });
};

/** A games console with its pad lying in front. */
export const gamesConsole = () => {
  const v = voxels(10, 8, 4)
    .paint("b", [0, 9], [0, 3], [0, 3])
    .paint("a", [4, 8], 3, 2)
    .paint("l", [1, 2], 3, 1)
    .paint("a", [2, 7], [5, 7], 0)
    .paint("b", 3, 6, 1)
    .paint("l", 6, 6, 1);
  // A disc tray and vents on top, and coloured buttons on the pad.
  v.paint("a", [6, 8], [0, 2], 3, (x, y) => !(x !== 7 && y !== 1)).paint("a", [1, 3], [0, 2], 3, (x) => x !== 2);
  v.paint("a", [0, 9], 3, 0).paint("l", 7, 5, 0);
  return entity(v.skin(), [{ name: "top", face: "top", u: 0, v: 4, width: 10, height: 4 }], { flips: false });
};

/** A 3D printer: a bed in a gantry frame, the print half grown under the head. */
export const printer3d = () => {
  const v = voxels(10, 10, 11)
    .paint("b", [0, 9], [0, 9], [0, 1])
    .paint("a", [2, 7], [2, 7], 2)
    .paint("a", 0, [4, 5], [2, 10])
    .paint("a", 9, [4, 5], [2, 10])
    .paint("a", [0, 9], [4, 5], 10)
    .paint("b", [1, 8], 5, 7)
    .paint("a", [4, 5], [4, 5], [6, 7])
    .paint("l", [3, 6], [3, 6], 3)
    .paint("l", [4, 5], [4, 5], 4);
  // The print banded by filament, a screen on the base and a lamp at the head.
  v.paint("a", [3, 6], [3, 6], 4, (x, y) => x === 3 || x === 6 || y === 3 || y === 6);
  v.paint("a", [2, 5], 9, [0, 1])
    .paint("l", [3, 4], 9, 1)
    .paint("l", 7, 9, 0)
    .paint("a", 9, [0, 9], 0)
    .paint("l", 4, 5, 6);
  return entity(v.skin(), [{ name: "front", face: "front", u: 1, v: 0, width: 8, height: 2 }]);
};

/** A laser cutter: an open lid, a rail over the bed and the beam coming down. */
export const laserCutter = () => {
  const v = voxels(12, 9, 6)
    .paint("b", [0, 11], [0, 8], [0, 3])
    .paint("a", [1, 10], [1, 6], 3)
    .paint("b", [0, 11], 0, [4, 5])
    .paint("b", [1, 10], 3, 4)
    .paint("a", [5, 6], 3, [4, 5])
    .paint("l", 5, 4, 4)
    .paint("l", [9, 10], 8, 2);
  // A cut glowing on the bed, a window in the lid and vents in front.
  v.paint("l", [3, 8], [4, 6], 3, (x, y) => x === 3 || x === 8 || y === 6).paint("a", [2, 9], 0, 5);
  v.paint("a", [1, 6], 8, [1, 2], (x) => x % 2 === 1)
    .paint("a", [0, 11], 8, 0)
    .paint("a", 11, [0, 8], 0)
    .paint("a", 11, [2, 6], 2, (_, y) => y % 2 === 0);
  return entity(v.skin(), [{ name: "front", face: "front", u: 1, v: 0, width: 8, height: 3 }], { flips: false });
};

/** A VPN: a padlock. */
export const vpn = () => {
  const v = voxels(8, 6, 10)
    .paint("a", [0, 7], [0, 5], 0)
    .paint("b", [1, 6], [1, 4], [1, 6])
    .paint("a", [3, 4], 4, [2, 4])
    .paint("a", 2, [2, 3], [7, 8])
    .paint("a", 5, [2, 3], [7, 8])
    .paint("a", [2, 5], [2, 3], 9)
    .paint("l", 6, 4, 5);
  // A banded body around the keyhole.
  v.paint("a", [2, 5], 4, 4).paint("a", [1, 6], 4, 1).paint("a", 6, [1, 4], 2).paint("l", [3, 4], 4, 3);
  return entity(v.skin(), [{ name: "front", face: "front", u: 1, v: 4, width: 6, height: 3, inset: 1 }]);
};

/** A proxy: a box in the middle, traffic passing over it both ways. */
export const proxy = () => {
  const v = voxels(10, 8, 8)
    .paint("b", [2, 7], [1, 6], [0, 5])
    .paint("a", [0, 7], 2, 6)
    .paint("a", 8, [1, 3], 6)
    .paint("a", 9, 2, 6)
    .paint("l", [2, 9], 5, 6)
    .paint("l", 1, [4, 6], 6)
    .paint("l", 0, 5, 6)
    .paint("l", [3, 6], 6, 1, (x) => x % 2 === 1);
  // Vents down the side, a lid plate and a dark plinth.
  v.paint("a", 7, [2, 5], [1, 4], (_, y) => y % 2 === 0)
    .paint("a", [3, 6], [3, 4], 5)
    .paint("a", [2, 7], 6, 0)
    .paint("a", 7, [1, 6], 0);
  return entity(v.skin(), [{ name: "front", face: "front", u: 3, v: 2, width: 4, height: 3, inset: 1 }]);
};

/** A tunnel: an arched passage with a lit line running through it. */
export const tunnel = () => {
  const v = voxels(12, 8, 7).paint("a", [0, 11], [2, 5], 0);
  const arch = (y: number, z: number) =>
    ((y - 3.5) / 4) ** 2 + (z / 6.5) ** 2 <= 1 && ((y - 3.5) / 2.8) ** 2 + (z / 5) ** 2 > 1;
  v.paint("b", [2, 9], [0, 7], [0, 6], (_, y, z) => arch(y, z));
  for (const x of [1, 10]) v.paint("a", x, [0, 7], [0, 6], (_, y, z) => arch(y, z));
  v.paint("l", [0, 11], [3, 4], 1);
  // Ribs along the arch.
  for (const x of [4, 7]) v.paint("a", x, [0, 7], [0, 6], (_, y, z) => arch(y, z));
  return entity(v.skin(), [{ name: "top", face: "top", u: 2, v: 2, width: 8, height: 4 }]);
};
