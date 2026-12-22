/** What the databases have in common: a drum of tiers with a white lid. What stands on it tells them apart. */
import type { voxels } from "@mariner/entities-basic";
import type { Brush, Paint } from "@mariner/renderer-three-base/brush";
import { round } from "../../product.ts";

const [X, Z, RADIUS, GAP] = [5, 3.6, 3.2, 0.4];

/** Where the lid of a drum of one tier is: what stands on it starts here. */
export const LID = 2.8;

/** White shows between the tiers and on the lid. */
export const drum = (b: Brush, p: Paint, tiers = 1, top = LID) => {
  const tier = (top - 0.1 - 1 + GAP) / tiers;
  b.cylinder(p.white, [X, (1 + top) / 2, Z], RADIUS - 0.35, top - 1);
  for (let i = 0; i < tiers; i++) b.cylinder(p.body, [X, 1 + i * tier + (tier - GAP) / 2, Z], RADIUS, tier - GAP);
};

/** The same in voxels, a pale line under each tier but the first. */
export const drumVoxels = (v: ReturnType<typeof voxels>, top = 2) => {
  const inside = (x: number, y: number) => round(x, y, 1, 0, 8, 7);
  v.paint("b", [1, 8], [0, 6], [1, top], inside);
  v.paint("a", [1, 8], [0, 6], [1, top - 1], (x, y, z) => z % 3 === 0 && inside(x, y));
};
