/**
 * The platforms. Their size comes from their contents, so each skin is a
 * function of it. The field is the primary colour; the edging tells them apart.
 */
import type { EntityType, IconSlot, Size } from "@infrastructuremap/core";
import { type Key, type Skin, voxels } from "./voxels.ts";

/** An empty platform; one with contents grows to fit them. */
const SIZE = { width: 8, depth: 8, height: 1 };

const top: IconSlot = { name: "top", face: "top", u: 0, v: 0, width: SIZE.width, height: SIZE.depth };

/**
 * What colour a unit of the slab is. `edge` is how far in from the nearest side
 * it lies and `along` how far it is along that side.
 */
type Pattern = (at: { x: number; y: number; width: number; edge: number; along: number; corner: boolean }) => Key;

const platform = (pattern: Pattern) => {
  const skin = ({ width, depth }: Size): Skin => {
    const v = voxels(width, depth, 1);
    for (let y = 0; y < depth; y++) {
      for (let x = 0; x < width; x++) {
        const [across, down] = [Math.min(x, width - 1 - x), Math.min(y, depth - 1 - y)];
        const edge = Math.min(across, down);
        const along = across < down ? y : x;
        v.paint(pattern({ x, y, width, edge, along, corner: across < 3 && down < 3 }), x, y, 0);
      }
    }
    return v.skin();
  };
  const type: EntityType = { size: SIZE, colourRoles: ["body", "accent", "light"], iconSlots: [top] };
  return { type, skin };
};

/** Plain, with a thin border. */
export const zone = () => platform(({ edge }) => (edge === 0 ? "a" : "b"));

/** A heavy border with a lit mark at each corner. */
export const region = () => platform(({ edge, corner }) => (edge === 0 ? (corner ? "l" : "a") : "b"));

/** A lit fence: a private network. */
export const vpc = () => platform(({ edge }) => (edge === 0 ? "l" : "b"));

/** A dashed border. */
export const subnet = () => platform(({ edge, along }) => (edge === 0 && along % 4 < 2 ? "a" : "b"));

/** Rails down both sides and slots across. */
export const rack = () =>
  platform(({ x, y, edge, along, width }) => {
    if (edge === 0) return along % 2 === 0 ? "a" : "b";
    return y % 4 === 1 && x > 1 && x < width - 2 ? "a" : "b";
  });

/** A grid of dots: many of the same. */
export const cluster = () => platform(({ x, y, edge }) => (edge === 0 || (x % 3 === 1 && y % 3 === 1) ? "a" : "b"));
