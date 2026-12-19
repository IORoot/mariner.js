/** The newer objects in this style's village. */
import { village } from "../village.ts";
import { bush, CREAM, DARK, door, footing, gable, LEAF, pane, shadow, STONE, WOOD } from "./parts.ts";

export const gadgets = village(() => ({
  wood: WOOD,
  stone: STONE,
  dark: DARK,
  paper: CREAM,
  leaf: LEAF,
  wall: (colour) => colour,
  trim: (colour) => colour,
  ground(kit, [x0, z0, x1, z1], height) {
    shadow(kit, x0, z0, x1, z1);
    footing(kit, x0, z0, x1, z1, height);
  },
  walls: (kit, colour, min, max) => kit.box(colour, min, max),
  roof: (kit, colour, plot, y, rise, wall) => gable(kit, colour, plot, y, rise, { wall, over: 0.3 }),
  window: (kit, face, at, u, v, width, height, glow) => pane(kit, face, at, u, v, width, height, glow),
  door: (kit, x, z, y, width, height) => door(kit, x, z, y, width, height),
  tree: (kit, x, y, z, radius) => bush(kit, x, y, z, radius),
}));
