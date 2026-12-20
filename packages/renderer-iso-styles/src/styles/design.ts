/**
 * For a set of models written in one box of ten units wide, ten high and eight
 * deep: each is fitted, centred, to whatever footprint it is given.
 */
import type { Theme } from "@mariner/core";
import { fitted, type Kit, placed } from "../kit.ts";
import type { Model } from "../style.ts";
import { NEWER } from "./footprints.ts";

export interface Paint {
  readonly body: string;
  readonly accent: string;
  readonly light: string;
}

/** How far back each thin thing starts, and how deep it is. */
const SHALLOW: Readonly<Record<string, readonly [number, number]>> = {
  tv: [2.3, 3.5],
  tablet: [2.9, 3.7],
  "power-strip": [2.2, 4.2],
};

export const designed = <Drawing>(
  drawings: Readonly<Record<string, Drawing>>,
  draw: (drawing: Drawing, kit: Kit, paint: Paint, theme: Theme) => void,
): Readonly<Record<string, Model>> =>
  Object.fromEntries(
    Object.entries(drawings).map(([type, drawing]): [string, Model] => {
      const [back, deep] = SHALLOW[type] ?? [0, 8];
      return [
        type,
        (kit, { body, accent, light }, theme, size) =>
          draw(
            drawing,
            placed(fitted(kit, size, [10, 10, deep]), 1, [0, 0, -back]),
            { body: body!, accent: accent!, light: light! },
            theme,
          ),
      ];
    }),
  );

/** Footprints with room for such a drawing, each within half as much again of the type's own. */
export const roomy = Object.fromEntries(
  Object.entries(NEWER).map(([type, [width, depth]]) => {
    const near = (value: number, wanted: number) =>
      Math.min(Math.max(wanted, Math.ceil(value / 2)), Math.floor(value * 1.5));
    const [w, d] = [near(width, 11), near(depth, 9)];
    return [type, { width: w, depth: d, height: Math.ceil(10 * Math.min(w / 10, d / (SHALLOW[type]?.[1] ?? 8), 1.1)) }];
  }),
);
