/**
 * The shared gadget drawings (`renderer-three-base`), made with the style kit:
 * by hand for a style that shows the starter devices themselves, and by every
 * style for the types whose Pack gives a shared drawing.
 */
import type { Theme } from "@mariner/core";
import { type Brush, type Gadget, nearest, type Paint, type Point } from "@mariner/renderer-three-base";
import { CylinderGeometry } from "three";
import type { Kit } from "./kit.ts";
import { mix } from "./mix.ts";
import type { Colours, Model, Style } from "./style.ts";

export const brush = (kit: Kit, scale: Point): Brush => {
  const [sx, sy, sz] = scale;
  const at = ([x, y, z]: Point): Point => [x * sx, y * sy, z * sz];
  const self: Brush = {
    box(colour, min, max, { bevel, glow } = {}) {
      // Slivers are left unlined, or the ink would swallow them.
      const thin = [0, 1, 2].filter((axis) => max[axis]! - min[axis]! < 0.3).length > 1;
      kit.box(colour, at(min), at(max), {
        surface: glow ? "glow" : "solid",
        edges: !thin,
        ...(bevel === undefined ? {} : { bevel: bevel * sx }),
      });
    },
    cylinder(colour, centre, radius, length, { axis = "y", glow, tilt } = {}) {
      const surface = glow ? "glow" : "solid";
      const edges = radius >= 0.3;
      if (tilt) {
        const disc = new CylinderGeometry(radius * sx, radius * sx, length * sz, 28).rotateX(Math.PI / 2).rotateX(tilt);
        kit.mesh(colour, disc.translate(...at(centre)), { surface, edges });
        return;
      }
      const along = { x: sx, y: sy, z: sz }[axis];
      kit.cylinder(colour, at(centre), radius * sx, length * along, {
        axis,
        surface,
        edges,
        sides: radius < 0.5 ? 10 : 24,
      });
    },
    ball: (colour, centre, radius, { glow } = {}) =>
      kit.sphere(colour, at(centre), radius * sx, { surface: glow ? "glow" : "solid", edges: false }),
    ring: (colour, centre, radius, thickness, { axis = "y", glow } = {}) =>
      kit.torus(colour, at(centre), radius * sx, thickness * sx, {
        axis,
        surface: glow ? "glow" : "solid",
        edges: false,
      }),
    beam: (colour, from, to, thickness) => kit.tube(colour, [at(from), at(to)], (thickness * sx) / 2),
    slab(colour, outline, from, to, axis) {
      if (axis === "y")
        kit.prism(
          colour,
          outline.map(([x, z]) => [x * sx, z * sz]),
          from * sy,
          to * sy,
        );
      else {
        // Across the outline, then along the push.
        const [across, along] = axis === "x" ? [sz, sx] : [sx, sz];
        kit.slab(
          colour,
          outline.map(([u, y]) => [u * across, y * sy]),
          from * along,
          to * along,
          { axis },
        );
      }
    },
    screen(colour, [x, y, z], width, height) {
      const [left, bottom] = [x - width / 2, y - height / 2];
      self.box(mix(colour, "#000000", 0.75), [left, bottom, z - 0.08], [left + width, bottom + height, z], {
        bevel: 0,
      });
      for (let row = 0; row < 4; row++) {
        const top = bottom + height * (0.82 - row * 0.2);
        self.box(
          colour,
          [left + width * 0.08, top - height * 0.07, z - 0.02],
          [left + width * (0.9 - ((row * 3) % 4) * 0.14), top, z + 0.02],
          { glow: true, bevel: 0 },
        );
      }
      // A bright line travelling down the picture.
      self.move(
        "slide",
        [x, bottom + height * 0.9, z],
        (scan) =>
          scan.box(
            mix(colour, "#ffffff", 0.6),
            [left, bottom + height * 0.88, z],
            [left + width, bottom + height * 0.92, z + 0.04],
            { glow: true, bevel: 0 },
          ),
        {
          period: 2.5,
          by: [0, -height * 0.84, 0],
        },
      );
    },
    move(motion, pivot, draw, { period, by } = {}) {
      kit.animate(motion, at(pivot), (part) => draw(brush(part, scale)), {
        ...(period === undefined ? {} : { period }),
        ...(by === undefined ? {} : { by: at(by) }),
      });
    },
  };
  return self;
};

/** What a style draws a shared drawing's trimmings in: its own versions of those colours. */
const paintFor = (style: Style, theme: Theme, { body, accent, light }: Colours): Paint => {
  const limit = style.limit?.(theme);
  const own = (name: string) => theme.palette[limit ? nearest(theme, theme.palette[name]!, limit) : name]!;
  return {
    body: body!,
    accent: accent!,
    light: light!,
    dark: own("black"),
    metal: own("grey"),
    red: own("red"),
    amber: own("orange"),
    blue: own("blue"),
    green: own("green"),
    white: own("white"),
  };
};

/** A shared drawing standing as it is, filling `size`. */
export const standing =
  (style: Style, gadget: Gadget): Model =>
  (kit, colours, theme, { width, height, depth }) => {
    const [w, h, d] = gadget.size;
    gadget.draw(brush(kit, [width / w, height / h, depth / d]), paintFor(style, theme, colours));
  };
