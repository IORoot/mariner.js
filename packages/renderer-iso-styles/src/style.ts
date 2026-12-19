/** What a style is: its themes, its own models and how it paints them. */
import type { InfraMap, MapLink, MapNode, StyleSize, Theme } from "@infrastructuremap/core";
import type { Object3D } from "three";
import type { Finish, Kit } from "./kit.ts";

/** Colour role (the type's `colourRoles`) to CSS hex. */
export type Colours = Readonly<Record<string, string>>;

/** Draws one object type filling `size`, from the origin, facing +z. */
export type Model = (kit: Kit, colours: Colours, theme: Theme, size: Required<StyleSize>) => void;

export interface Style {
  /** The renderer's name in the text's header. */
  readonly name: string;
  /** The first is the default. */
  readonly themes: readonly [Theme, ...Theme[]];
  /** By type name. A type without one is drawn as a plain box. */
  readonly models: Readonly<Record<string, Model>>;
  /** Where a type's footprint isn't the usual one: within 50% of it. */
  readonly footprints?: Readonly<Record<string, StyleSize>>;
  finish(theme: Theme): Finish;
  /** A platform filling `size`; `colour` is its own. Its top face is at `size.height`. */
  platform(kit: Kit, size: Required<StyleSize>, colour: string, theme: Theme, node: MapNode): void;
  /** Lights and shadow catchers, for a lit style. Shadows are on if there are any. */
  lights?(map: InfraMap): Object3D[];
  /** A line, if not the plain flat one. `userData.ref` and the label anchor come from `cable`. */
  cable?(link: MapLink, colour: string, theme: Theme): Object3D;
}
