/**
 * A platform: a flat, very pale area whose border says what kind of boundary it
 * is, by pattern as well as by colour.
 */
import type { Kit } from "../../kit.ts";
import { mix } from "../../mix.ts";

interface Border {
  readonly width: number;
  /** Dash and gap, in units; solid without. */
  readonly dash?: readonly [number, number];
  /** A second, inner line. */
  readonly double?: boolean;
}

const BORDERS: Readonly<Record<string, Border>> = {
  region: { width: 0.6 },
  vpc: { width: 0.3, double: true },
  subnet: { width: 0.4, dash: [1.3, 0.8] },
  zone: { width: 0.45, dash: [3, 1.2] },
  cluster: { width: 0.45, dash: [0.45, 0.6] },
  rack: { width: 0.3 },
};

const INK = "#1f2937";
const FLAT = { surface: "glow", edges: false } as const;

export const platform = (kit: Kit, width: number, depth: number, height: number, colour: string, type: string) => {
  const { width: thick, dash, double } = BORDERS[type] ?? { width: 0.3 };
  const line = mix(colour, INK, 0.62);
  kit.box(mix(colour, INK, 0.14), [0, 0, 0], [width, height - 0.08, depth], { bevel: 0, edges: false });
  kit.box(colour, [0, height - 0.1, 0], [width, height - 0.04, depth], { ...FLAT, bevel: 0 });

  /** A border `inset` from the platform's edge, `wide` across. Stays under `height`. */
  const border = (inset: number, wide: number) => {
    const [x0, z0, x1, z1] = [inset, inset, width - inset, depth - inset];
    const bar = (a: number, b: number, c: number, d: number) =>
      kit.box(line, [a, height - 0.06, b], [c, height - 0.01, d], { ...FLAT, bevel: 0 });
    /** The stretches of a side `long` units long: whole dashes, one at each corner. */
    const stretches = (long: number): [number, number][] => {
      if (!dash) return [[0, long]];
      const [on, off] = dash;
      const count = Math.max(2, Math.round((long + off) / (on + off)));
      const gap = (long - count * on) / (count - 1);
      return Array.from({ length: count }, (_, i) => [i * (on + gap), i * (on + gap) + on]);
    };
    for (const [from, to] of stretches(x1 - x0)) {
      bar(x0 + from, z0, x0 + to, z0 + wide);
      bar(x0 + from, z1 - wide, x0 + to, z1);
    }
    for (const [from, to] of stretches(z1 - z0)) {
      bar(x0, z0 + from, x0 + wide, z0 + to);
      bar(x1 - wide, z0 + from, x1, z0 + to);
    }
  };
  border(0.2, thick);
  if (double && width > 4 && depth > 4) border(0.2 + thick + 0.3, thick * 0.5);
  // A rack's mounting rails, with their holes.
  if (type === "rack" && width > 6 && depth > 6) {
    for (const x of [0.8, width - 1.7]) {
      kit.box(mix(colour, INK, 0.2), [x, height - 0.08, 0.8], [x + 0.9, height - 0.03, depth - 0.8], {
        ...FLAT,
        bevel: 0,
      });
      for (let z = 1.4; z < depth - 1.4; z += 1.2)
        kit.box(line, [x + 0.27, height - 0.05, z], [x + 0.63, height - 0.02, z + 0.4], { ...FLAT, bevel: 0 });
    }
  }
};
