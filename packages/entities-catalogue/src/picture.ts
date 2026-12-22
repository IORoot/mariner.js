import type { Key, voxels } from "@mariner/entities-basic";

/** Paints a symbol facing the front, `deep` units back from `front`, from rows of keys: the top row first, the last one on the deck. */
export const picture = (
  v: ReturnType<typeof voxels>,
  [left, front]: readonly [number, number],
  deep: number,
  rows: readonly string[],
  bottom = 1,
) => {
  for (const [down, row] of rows.entries())
    for (const [across, key] of [...row].entries())
      if (key !== ".") v.paint(key as Key, left + across, [front - deep + 1, front], bottom + rows.length - 1 - down);
};
