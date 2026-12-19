/**
 * The platforms. Their size is their own or their contents', so the skin is a
 * function of it. All look alike: a square grid and one thin border, every part
 * a shade of the platform's one colour.
 */
import type { EntityType, IconSlot, Size } from "@infrastructuremap/core";
import type { Skin } from "./voxels.ts";

/** An empty platform; one with contents grows to fit them. */
const SIZE = { width: 8, depth: 8, height: 1 };
/** Units between grid lines. */
const GRID = 4;

const top: IconSlot = { name: "top", face: "top", u: 0, v: 0, width: SIZE.width, height: SIZE.depth };

export const platform = () => {
  const skin = ({ width, depth }: Size): Skin => {
    const row = (y: number) =>
      Array.from({ length: width }, (_, x) => {
        if (x === 0 || y === 0 || x === width - 1 || y === depth - 1) return "e";
        return x % GRID === 0 || y % GRID === 0 ? "g" : "b";
      }).join("");
    // "g" and "e" aren't roles of the type: the renderer shades them from the body.
    return { colours: { b: "body", g: "grid", e: "edge" }, layers: [Array.from({ length: depth }, (_, y) => row(y))] };
  };
  const type: EntityType = { size: SIZE, platform: true, colourRoles: ["body"], iconSlots: [top] };
  return { type, skin };
};
