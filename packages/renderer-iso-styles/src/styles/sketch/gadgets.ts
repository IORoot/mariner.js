/** The newer objects in the same village, drawn with this style's pen. */
import { village } from "../village.ts";
import { bricks, DARK, door, front, paints, panel, plinth, right, roof, walls, window } from "./draw.ts";

export const gadgets = village((theme) => {
  const paint = paints(theme);
  return {
    wood: paint.wood,
    stone: paint.stone,
    dark: DARK,
    paper: paint.paper,
    leaf: paint.wash(theme.palette.green!),
    wall: paint.wash,
    trim: paint.deep,
    ground: (kit, [x0, z0, x1, z1], height) => plinth(kit, paint, x0, z0, x1, z1, height),
    walls(kit, colour, min, max) {
      kit.box(colour, min, max);
      for (const [face, from, to] of walls(min, max)) bricks(kit, face, from, min[1], to, max[1], 0.2);
    },
    roof: (kit, colour, plot, y, rise) => roof(kit, colour, plot, y, rise),
    window(kit, face, at, u, v, width, height, glow) {
      const on = face === "front" ? front(at) : right(at);
      window(kit, on, u + width / 2, v, width, height, width < 1);
      panel(kit, paint.wash(glow), on, u + width * 0.18, v + height * 0.15, u + width * 0.82, v + height * 0.7, 0.16);
    },
    door: (kit, x, z, y, width, height) => door(kit, paint, front(z), x + width / 2, y, width, height),
    tree(kit, x, y, z, radius) {
      kit.cylinder(paint.wood, [x, y + radius * 0.6, z], radius * 0.2, radius * 1.2, { sides: 6 });
      kit.sphere(paint.wash(theme.palette.green!), [x, y + radius * 1.6, z], radius, { detail: 1 });
    },
  };
});
