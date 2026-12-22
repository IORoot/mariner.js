/** What the databases have in common: a drum of stacked tiers. What stands on or round it tells them apart. */
import type { voxels } from "@mariner/entities-basic";
import type { Brush, Paint } from "@mariner/renderer-three-base/brush";

/** White shows between the tiers and on the lid. */
export const drum = (
  b: Brush,
  p: Paint,
  [x, z]: readonly [number, number],
  radius: number,
  [bottom, top]: readonly [number, number],
  tiers: number,
) => {
  const gap = 0.4;
  const tier = (top - 0.1 - bottom + gap) / tiers;
  b.cylinder(p.white, [x, (bottom + top) / 2, z], radius - 0.3, top - bottom);
  for (let i = 0; i < tiers; i++) b.cylinder(p.body, [x, bottom + i * tier + (tier - gap) / 2, z], radius, tier - gap);
};

/** A low drum in voxels, `height` high, with a line of ink round it if there is room. */
export const drumSkin = (v: ReturnType<typeof voxels>, height: number) => {
  // Only the corners cut: a truer circle is all pleats.
  const within = (x: number, y: number) => Math.min(x - 1, 8 - x) + Math.min(y, 6 - y) > 0;
  v.paint("b", [1, 8], [0, 6], [1, height], within);
  if (height > 2) v.paint("a", [1, 8], [0, 6], 2, within);
};
