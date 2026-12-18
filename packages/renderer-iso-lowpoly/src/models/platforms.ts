/**
 * The edging that tells the platforms apart, laid on the floor of tiles that the
 * drawing makes for any container. Unlike the other models it is not stretched:
 * a unit is a unit whatever the platform's size. Raised pieces keep to the rim,
 * within the container's padding; marks further in are flat, so that they never
 * show through an icon.
 */
import type { LowpolySkin } from "../glb.ts";
import { type Kit, METAL, model } from "./kit.ts";

type Colours = Parameters<Parameters<typeof model>[1]>[1];

interface Floor {
  readonly width: number;
  readonly depth: number;
  /** The height of the floor. */
  readonly y: number;
}

type Trim = (kit: Kit, colours: Colours, floor: Floor) => void;

/** How far in from the sides a rim lies, and how wide it is. */
const INSET = 0.15;
const RIM = 0.35;

/** A strip along each side, `height` above the floor. */
const border = (kit: Kit, colour: string, { width, depth, y }: Floor, height: number, wide = RIM, glow = false) => {
  const style = { bevel: 0, glow };
  for (const z of [INSET, depth - INSET - wide]) kit.box(colour, [INSET, y - 0.1, z], [width - INSET, y + height, z + wide], style);
  for (const x of [INSET, width - INSET - wide]) {
    kit.box(colour, [x, y - 0.1, INSET + wide], [x + wide, y + height, depth - INSET - wide], style);
  }
};

/** A block at each corner. */
const corners = (kit: Kit, colour: string, { width, depth, y }: Floor, size: number, height: number, glow = false) => {
  for (const x of [0.05, width - 0.05 - size]) {
    for (const z of [0.05, depth - 0.05 - size]) {
      kit.box(colour, [x, y - 0.1, z], [x + size, y + height, z + size], { glow, bevel: glow ? 0 : 0.1 });
    }
  }
};

/** A flat mark, too low to reach an icon. */
const mark = (kit: Kit, colour: string, x: number, z: number, width: number, depth: number, y: number) =>
  kit.box(colour, [x, y - 0.05, z], [x + width, y + 0.015, z + depth], { bevel: 0 });

/** How many pieces about `pitch` long fit in `length`, and the pitch that fills it exactly. */
const spaced = (length: number, pitch: number) => {
  const count = Math.max(1, Math.round(length / pitch));
  return [count, length / count] as const;
};

const TRIMS: Readonly<Record<string, Trim>> = {
  /** A thin, plain border. */
  zone: (kit, { accent }, floor) => border(kit, accent, floor, 0.12, 0.25),

  /** A heavy border with a lit block at each corner. */
  region(kit, { accent, light }, floor) {
    border(kit, accent, floor, 0.2, 0.5);
    corners(kit, accent, floor, 0.95, 0.35);
    corners(kit, light, { ...floor, y: floor.y + 0.4 }, 0.95, 0.05, true);
  },

  /** A lit fence: a private network. */
  vpc(kit, { light }, floor) {
    const { width, depth, y } = floor;
    border(kit, light, floor, 0.1, 0.15, true);
    const [across, dx] = spaced(width - 2 * INSET - 0.3, 3);
    const [down, dz] = spaced(depth - 2 * INSET - 0.3, 3);
    const post = (x: number, z: number) => {
      kit.box(METAL, [x, y - 0.1, z], [x + 0.3, y + 0.55, z + 0.3], { bevel: 0 });
      kit.box(light, [x + 0.05, y + 0.55, z + 0.05], [x + 0.25, y + 0.7, z + 0.25], { bevel: 0, glow: true });
    };
    for (let i = 0; i <= across; i++) for (const z of [INSET, depth - INSET - 0.3]) post(INSET + i * dx, z);
    for (let i = 1; i < down; i++) for (const x of [INSET, width - INSET - 0.3]) post(x, INSET + i * dz);
  },

  /** A dashed border. */
  subnet(kit, _, { width, depth, y }) {
    const [across, dx] = spaced(width - 2 * INSET, 1.6);
    const [down, dz] = spaced(depth - 2 * INSET, 1.6);
    const dash = (x0: number, z0: number, x1: number, z1: number) =>
      kit.box(METAL, [x0, y - 0.1, z0], [x1, y + 0.12, z1], { bevel: 0 });
    for (let i = 0; i < across; i++) {
      const x = INSET + i * dx;
      for (const z of [INSET, depth - INSET - 0.25]) dash(x + dx * 0.18, z, x + dx * 0.82, z + 0.25);
    }
    for (let i = 0; i < down; i++) {
      const z = INSET + i * dz;
      for (const x of [INSET, width - INSET - 0.25]) dash(x, z + dz * 0.18, x + 0.25, z + dz * 0.82);
    }
  },

  /** Drilled rails down both sides, with slots across the floor. */
  rack(kit, { accent }, { width, depth, y }) {
    for (const x of [INSET, width - INSET - 0.6]) {
      kit.box(METAL, [x, y - 0.1, INSET], [x + 0.6, y + 0.2, depth - INSET], { bevel: 0.08 });
      const [holes, pitch] = spaced(depth - 2 * INSET, 1);
      for (let i = 0; i < holes; i++) mark(kit, accent, x + 0.15, INSET + (i + 0.3) * pitch, 0.3, pitch * 0.4, y + 0.2);
    }
    const [slots, pitch] = spaced(depth - 1, 2);
    for (let i = 0; i < slots; i++) mark(kit, accent, 1.2, 0.5 + (i + 0.4) * pitch, width - 2.4, 0.3, y);
  },

  /** A grid of pips: many of the same. */
  cluster(kit, { accent }, floor) {
    const { width, depth, y } = floor;
    border(kit, accent, floor, 0.12, 0.25);
    const [across, dx] = spaced(width - 1, 2.5);
    const [down, dz] = spaced(depth - 1, 2.5);
    for (let i = 0; i < across; i++) {
      for (let j = 0; j < down; j++) mark(kit, accent, 0.5 + (i + 0.5) * dx - 0.3, 0.5 + (j + 0.5) * dz - 0.3, 0.6, 0.6, y);
    }
  },
};

/** One skin per type and size, so that each colouring is built once. */
const skins = new Map<string, LowpolySkin>();

/** The edging for a platform of this type, if it is one of the starter platforms. */
export const platformTrim = (type: string): LowpolySkin | undefined => {
  if (!Object.hasOwn(TRIMS, type)) return undefined;
  return (size, colours) => {
    const { width, depth, height } = size;
    const key = [type, width, depth, height].join();
    let skin = skins.get(key);
    if (!skin) {
      const floor = { width, depth, y: height };
      // Model units are the diagram's own, so nothing is stretched.
      skin = model([width, height, depth], (kit, painted) => TRIMS[type]!(kit, painted, floor));
      skins.set(key, skin);
    }
    return skin(size, colours);
  };
};
