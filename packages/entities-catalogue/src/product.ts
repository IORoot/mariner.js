/** How a Pack here is written: a file per type, each a `product`, gathered with `pack`. */
import type { EntityPack, EntityType, IconSlot, Size } from "@mariner/core";
import { type Skin, platform as basicPlatform, voxels } from "@mariner/entities-basic";
import { type Brush, type Gadget, type Paint, SHARED_DRAWINGS } from "@mariner/renderer-three-base/brush";

export { round } from "@mariner/entities-basic";
export { feet, lamp, rounded, vents } from "@mariner/renderer-three-base/brush";

export interface Product {
  /** As its maker writes it. Shown as the Library tile's tooltip. */
  readonly name: string;
  /** Of the footprint and of both drawings, in whole units. */
  readonly size: Size;
  /** The real thing's colours, as `#rrggbb`: `accent` is its trim and ports, `light` its lamp or screen. */
  readonly colours: Readonly<Record<"body" | "accent" | "light", string>>;
  /** At least one, over a flat part of both drawings. */
  readonly iconSlots: readonly IconSlot[];
  /** For the modelled renderers: x right, y up, z towards the front, filling `size`. At least one part moves. */
  draw(brush: Brush, paint: Paint): void;
  /** For iso-pixel and gameboy: x right, y towards the front, z up, in whole units. */
  voxels(grid: ReturnType<typeof voxels>): void;
}

interface Entry {
  readonly type: EntityType;
  readonly skin: Skin | ((size: Size) => Skin);
  /** None for a platform, which every renderer draws its own way. */
  readonly drawing?: Gadget;
}

/** A skin made when it is first looked at: with hundreds of products, making all of them would hold up every page. */
const later = (make: () => Skin): Skin => {
  let made: Skin | undefined;
  const skin = () => (made ??= make());
  return {
    get colours() {
      return skin().colours;
    },
    get layers() {
      return skin().layers;
    },
  };
};

export const product = ({ name, size, colours, iconSlots, draw, voxels: fill }: Product): Entry => {
  const { width, depth, height } = size;
  return {
    type: { name, size, colourRoles: Object.keys(colours), colours, iconSlots },
    skin: later(() => {
      const grid = voxels(width, depth, height);
      fill(grid);
      return grid.skin();
    }),
    drawing: { size: [width, height, depth], draw },
  };
};

/**
 * A platform in its provider's colour, drawn as each renderer draws platforms.
 * One that nests directly in another alternates dark and pale with it, and one
 * that objects stand on contrasts with their stand (see `cloud.ts`): duotone has
 * only three colours, and gives like shades the same one.
 */
export const platform = (name: string, body: string): Entry => {
  const { type, skin } = basicPlatform();
  return { type: { ...type, name, colours: { body } }, skin };
};

/** Entries by the name used in the Source, in the order the Library shows them. */
export const pack = (entries: Readonly<Record<string, Entry>>): EntityPack => {
  const each = <T>(pick: (entry: Entry) => T | undefined) =>
    Object.fromEntries(
      Object.entries(entries).flatMap(([type, entry]) => {
        const picked = pick(entry);
        return picked === undefined ? [] : [[type, picked]];
      }),
    ) as Record<string, T>;
  return {
    types: each(({ type }) => type),
    skins: { "iso-pixel": each(({ skin }) => skin), [SHARED_DRAWINGS]: each(({ drawing }) => drawing) },
  };
};
