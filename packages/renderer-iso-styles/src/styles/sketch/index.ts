/** Ink line art with hatched shade, in black and white or coloured pencil. */
import { linkLook, type Theme } from "@mariner/core";
import { cable, bodyPath } from "@mariner/renderer-three-base";
import { inkLines, type Ink } from "../../kit.ts";
import { cel, shell } from "../../shaders.ts";
import type { Style } from "../../style.ts";
import { mix, theme, type PaletteName } from "../../themes.ts";
import { roomy } from "../design.ts";
import { chance, stipple, stroke, top, walls } from "./draw.ts";
import { models } from "./models.ts";

const INK = "#1d1d1d";
const PAPER = "#f5f4f0";

const pencils: Record<PaletteName, string> = {
  black: "#3a3a3c",
  "dark-blue": "#5b7aa8",
  "dark-purple": "#8d6f9e",
  "dark-green": "#5f8f6c",
  brown: "#b08460",
  "dark-grey": "#8c8f96",
  grey: "#d9d8d4",
  white: "#fbfaf6",
  red: "#d4766a",
  orange: "#e3a15f",
  yellow: "#ead27a",
  green: "#99bd83",
  blue: "#87b2d4",
  lavender: "#aea6cf",
  pink: "#e2a3b4",
  peach: "#efc9a8",
  teal: "#86bdb6",
};

/** Each pencil as the grey of the same lightness. */
const greys = Object.fromEntries(
  Object.entries(pencils).map(([name, hex]) => {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as [number, number, number];
    const value = Math.round(0.3 * r + 0.59 * g + 0.11 * b);
    return [name, mix(`#${value.toString(16).padStart(2, "0").repeat(3)}`, "#ffffff", 0.35)];
  }),
) as Record<PaletteName, string>;

const paper = {
  background: PAPER,
  outline: INK,
  text: INK,
  textBackground: "#fffefa",
  roles: { link: "black", highlight: "red" },
};
export const mono = theme({
  name: "mono",
  ...paper,
  background: "#f5f5f5",
  textBackground: "#fefefe",
  palette: { ...greys, black: INK, red: "#8a8a8a" },
});
export const colourPencil = theme({ name: "colour-pencil", ...paper, palette: pencils });

const pen = (colour: string): Ink => ({
  colour,
  width: 1.8,
  wobble: 0.035,
  passes: 2,
  fine: { colour: mix(colour, PAPER, 0.2), width: 1.1 },
});

/** The same hand in either of its two papers-and-pencils. */
const drawnIn = (name: string, colours: Theme): Style => ({
  traffic: (shown) => ({ kind: "dashes", colour: shown.palette.red!, width: 2.4, lift: 0.3 }),
  name,
  theme: colours,
  // The pencils come in any colour, the pen in black and greys alone.
  ...(colours === mono && { limit: ({ palette }) => Object.keys(palette) }),
  models,
  footprints: roomy,
  finish(shown) {
    const streaks = shown.name === "mono" ? 0.08 : 0.3;
    const solid = cel({
      tones: [1, 0.95, 0.78],
      shadow: shown.name === "mono" ? "#4c4c4c" : "#4a4a55",
      hatch: { colour: shown.outline, strength: 0.85, spacing: 5 },
      grain: 0.07,
      streaks,
    });
    const glow = cel({ tones: [1, 1, 0.92], grain: 0.05 });
    const glass = cel({ tones: [1, 0.95, 0.9], opacity: 0.3 });
    return {
      material: (surface) => ({ solid, glow, glass })[surface],
      ink: pen(shown.outline),
      shell: shell(shown.outline, 0.08),
    };
  },
  /** A cut slab of ground: its layers showing at the sides and paving drawn on top. */
  platform(kit, { width, depth, height }, colour, shown) {
    const paint = mix(colour, shown.background, shown.name === "mono" ? 0.7 : 0.55);
    kit.box(paint, [0, 0, 0], [width, height, depth]);
    for (const [face, from, to] of walls([0, 0, 0], [width, height, depth])) {
      const wave: [number, number][] = [];
      for (let u = from; u < to; u += 1.5) wave.push([u, height * (0.45 + chance(u + to) * 0.25)]);
      wave.push([to, height * 0.5]);
      stroke(kit, face, wave);
      stipple(kit, face, from, 0, to, height * 0.5, Math.round((to - from) * 1.2));
    }
    // A kerb of stones round the edge, then flagstones drawn only here and there.
    const paving = top(height);
    const inset = 1;
    stroke(
      kit,
      paving,
      [
        [inset, inset],
        [width - inset, inset],
        [width - inset, depth - inset],
        [inset, depth - inset],
        [inset, inset],
      ],
      0.03,
    );
    for (let u = inset; u < width - inset; u += 2.2) {
      for (const v of [0, depth - inset])
        stroke(
          kit,
          paving,
          [
            [u, v],
            [u + 0.1, v + inset],
          ],
          0.03,
        );
    }
    for (let v = inset; v < depth - inset; v += 2.2) {
      for (const u of [0, width - inset])
        stroke(
          kit,
          paving,
          [
            [u, v],
            [u + inset, v + 0.1],
          ],
          0.03,
        );
    }
    for (let x = inset, i = 0; x + 4 <= width; x += 4) {
      for (let z = inset; z + 3 <= depth; z += 3, i++) {
        if (chance(i * 7 + width) > 0.3) continue;
        const skew = (chance(i + depth) - 0.5) * 0.4;
        stroke(
          kit,
          paving,
          [
            [x + 0.4, z + 0.4],
            [x + 3.2 + skew, z + 0.4],
            [x + 3.3, z + 2.2 + skew],
            [x + 2, z + 2.3],
          ],
          0.03,
        );
      }
    }
    stipple(kit, paving, inset, inset, width - inset, depth - inset, Math.round(width * depth * 0.035));
  },
  /** The plain cable with the pen gone over it. */
  cable(link, colour) {
    const group = cable(link, colour);
    const path = bodyPath(link);
    const segments: number[] = [];
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1]!, path[i]!];
      // Dashed cables keep their gaps.
      if (linkLook(link).line !== "dashed") segments.push(a.x, a.z + 0.08, a.y, b.x, b.z + 0.08, b.y);
    }
    if (segments.length) {
      const over = inkLines(segments, { colour, width: 1.4, wobble: 0.12, passes: 2 });
      // Not a face for a selection to repaint.
      over.userData.pulse = true;
      group.add(over);
    }
    return group;
  },
});

export const sketch = drawnIn("sketch", mono);
export const pencil = drawnIn("colour-pencil", colourPencil);
