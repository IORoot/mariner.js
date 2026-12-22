/** What every Pack's voxel skins are held to, for the Pack tests. */
import { type EntityType, getEntityType, getSkin, type IconSlot, type Size } from "@mariner/core";
import { expect } from "vitest";

interface Skin {
  readonly colours: Readonly<Record<string, string>>;
  readonly layers: readonly (readonly string[])[];
}

/**
 * Whether a voxel surface lies under every unit of the slot, with nothing
 * anywhere in front of it: icons are painted on the outermost voxel.
 */
const backed = ({ layers }: Skin, { width, depth, height }: Size, slot: IconSlot) => {
  const inset = slot.inset ?? 0;
  const solid = (x: number, y: number, z: number) => (layers[z]?.[y]?.[x] ?? ".") !== ".";
  return Array.from({ length: slot.width * slot.height }, (_, n) => {
    const [u, v] = [slot.u + (n % slot.width), slot.v + Math.floor(n / slot.width)];
    // The voxel under this unit of the slot, and the step outwards from the face.
    const [x, y, z, dx, dy, dz] = {
      top: [u, depth - 1 - v, height - 1 - inset, 0, 0, 1],
      front: [u, depth - 1 - inset, v, 0, 1, 0],
      back: [width - 1 - u, inset, v, 0, -1, 0],
      right: [width - 1 - inset, depth - 1 - u, v, 1, 0, 0],
      left: [inset, u, v, -1, 0, 0],
    }[slot.face] as [number, number, number, number, number, number];
    const outwards = Array.from({ length: inset + 1 }, (_, n) =>
      solid(x + dx * (n + 1), y + dy * (n + 1), z + dz * (n + 1)),
    );
    return solid(x, y, z) && !outwards.includes(true);
  }).every(Boolean);
};

/** A registered type's voxel skin fills its size, in the type's own roles, with a surface under every icon slot. */
export const checkSkin = (name: string, { iconSlots = true } = {}) => {
  const type: EntityType = getEntityType(name)!;
  const found = getSkin("iso-pixel", name) as Skin | ((size: Size) => Skin);
  const skin = typeof found === "function" ? found(type.size) : found;
  const { width, depth, height } = type.size;
  expect(
    skin.layers.map((layer) => layer.map((row) => row.length)),
    name,
  ).toEqual(Array(height).fill(Array(depth).fill(width)));
  // A platform's grid and border are shades the renderer makes of its body.
  const roles = type.platform ? [...type.colourRoles, "grid", "edge"] : type.colourRoles;
  expect(
    Object.values(skin.colours).filter((role) => !roles.includes(role)),
    name,
  ).toEqual([]);
  if (!iconSlots) return;
  expect(type.iconSlots?.length, name).toBeGreaterThan(0);
  for (const slot of type.iconSlots!) expect(backed(skin, type.size, slot), `${name} ${slot.name}`).toBe(true);
};
