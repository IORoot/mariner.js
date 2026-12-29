/**
 * Entity types: what a `server` or a `database` is, whichever renderer draws
 * it. They arrive in packs, registered at runtime, together with each renderer's
 * skins for them (which `core` only stores, and never looks inside).
 */
import { Context } from "effect";
import type { Size } from "./map.ts";
import { revise } from "./revision.ts";

/**
 * A side of an entity's footprint, named as seen in the default 45° view:
 * `front` faces +y (the lower left of the screen), `right` faces +x (the lower
 * right), `back` -y and `left` -x.
 */
export type Side = "front" | "back" | "left" | "right";

export type Face = Side | "top";

/** A point on the footprint's edge where links can attach. */
export interface Anchor {
  readonly side: Side;
  /** Units along the side from its minimum corner: along x for front and back, along y for left and right. */
  readonly offset: number;
}

/**
 * A rectangle on a face that an icon can go in, in units. `u` runs rightwards
 * and `v` upwards from the face's bottom left corner, seen from outside; on the
 * top face, seen from above with the front edge nearest, `v` runs towards the back.
 */
export interface IconSlot {
  readonly name: string;
  readonly face: Face;
  readonly u: number;
  readonly v: number;
  readonly width: number;
  readonly height: number;
  /** How far the surface is set back into the footprint's box, e.g. a screen. Default 0. */
  readonly inset?: number;
}

/** A piece of a flat shape: an outline, `[x, y]` corners in Units from the back left, standing between two heights. */
export interface FlatPart {
  /** The Colour role it is painted in. */
  readonly role: string;
  readonly outline: readonly (readonly [number, number])[];
  readonly hole?: readonly (readonly [number, number])[];
  readonly from: number;
  readonly to: number;
}

/** An outline lying on the ground and extruded upwards, at one size. */
export interface FlatShape {
  readonly parts: readonly FlatPart[];
  /** The box its Label is written in, and how high up. Absent if it has no room for one. */
  readonly words?: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly depth: number;
    readonly height: number;
  };
}

export interface EntityType {
  /**
   * The product it stands for, as people write it, e.g. "Azure Virtual Network", or what a flowchart means by a
   * flat shape. Absent for a generic thing.
   */
  readonly name?: string;
  /** Footprint (`width` along x, `depth` along y) and `height`, in units. */
  readonly size: Size;
  /** Other nodes stand on it: it takes `size`, and what is dropped on it goes inside. */
  readonly platform?: boolean;
  /**
   * An object that other nodes may be put in, such as a database server. With any in it, it is drawn as a
   * platform, and its own model stands small in that platform's corner: its emblem.
   */
  readonly holds?: boolean;
  /** Set to false on a type that `holds` to leave its Platform bare. */
  readonly emblem?: false;
  /**
   * An object that is only words, its label, lying flat on what it stands on: these are the ones that a new one
   * has. It is as wide and deep as its box, and its words stay the same size in any box.
   */
  readonly words?: string;
  /**
   * A flat shape, made for the size it has rather than stretched to it. Every Renderer draws it from this, with its
   * Label on top, so it needs no skin. Its height is the same at any size.
   */
  readonly flat?: (size: { readonly width: number; readonly depth: number }) => FlatShape;
  /** Default: true. Set to false so the Top view's Flip leaves objects of this type as they are. */
  readonly flips?: boolean;
  /** Names of the colours skins and themes deal in; the first is the primary one. */
  readonly colourRoles: readonly string[];
  /**
   * Its own CSS hex for a colour role, e.g. a product's real colour. A colour in the Source wins over it,
   * and it wins over the renderer's theme. A renderer with few colours draws the nearest of them.
   */
  readonly colours?: Readonly<Record<string, string>>;
  /** Default: the middle of each side. */
  readonly anchors?: readonly Anchor[];
  readonly iconSlots?: readonly IconSlot[];
}

export interface EntityPack {
  /** By the name used in the Source. */
  readonly types?: Readonly<Record<string, EntityType>>;
  /** Renderer name (e.g. `iso-pixel`) to entity type name to whatever that renderer draws. */
  readonly skins?: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
}

export interface Registry {
  type(name: string): EntityType | undefined;
  skin(renderer: string, type: string): unknown;
}

const types = new Map<string, EntityType>();
const skins = new Map<string, Map<string, unknown>>();

const registry: Registry = {
  type: (name) => types.get(name),
  skin: (renderer, type) => skins.get(renderer)?.get(type),
};

export const EntityRegistry = Context.Reference<Registry>("@mariner/EntityRegistry", {
  defaultValue: () => registry,
});

const check = (name: string, { size, anchors = [] }: EntityType) => {
  const fail = (problem: string): never => {
    throw new Error(`Entity type "${name}": ${problem}`);
  };
  if (![size.width, size.depth, size.height].every((n) => Number.isInteger(n) && n > 0)) {
    fail("size must be whole units, at least 1");
  }
  for (const { side, offset } of anchors) {
    const length = side === "front" || side === "back" ? size.width : size.depth;
    if (!Number.isInteger(offset) || offset < 0 || offset > length)
      fail(`anchor offset ${offset} is not on the ${side} side`);
  }
};

/** Adds a pack's entity types and skins. A later pack replaces what an earlier one had under the same name. */
export const registerEntities = (pack: EntityPack): void => {
  const added = Object.entries(pack.types ?? {});
  for (const [name, type] of added) check(name, type);
  for (const [name, type] of added) types.set(name, type);
  for (const [renderer, byType] of Object.entries(pack.skins ?? {})) {
    const known = skins.get(renderer) ?? new Map<string, unknown>();
    skins.set(renderer, known);
    for (const [type, skin] of Object.entries(byType)) known.set(type, skin);
  }
  revise();
};

/** The registered entity type of this name, if any. */
export const getEntityType = (name: string): EntityType | undefined => registry.type(name);

/** Whether a type is only words, even if a new one has none. */
export const isWordsType = (type: EntityType | undefined): type is EntityType & { readonly words: string } =>
  type?.words !== undefined;

/** Every registered type's name, in the order they arrived. */
export const entityTypeNames = (): string[] => [...types.keys()];

/** The renderer's skin for an entity type, if any pack gave one. */
export const getSkin = (renderer: string, type: string): unknown => registry.skin(renderer, type);
