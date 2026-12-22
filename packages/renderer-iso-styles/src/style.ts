/** What a style is: its colours, its own models and how it paints them. */
import type { MarinerMap, MapLink, MapNode, StyleSize, Theme } from "@mariner/core";
import type { LabelStyle } from "@mariner/renderer-three-base";
import type { TrafficLook } from "@mariner/renderer-three-base";
import type { Object3D } from "three";
import type { Finish, Kit } from "./kit.ts";

/** Colour role (the type's `colourRoles`) to CSS hex. */
export type Colours = Readonly<Record<string, string>>;

/** Draws one object type filling `size`, from the origin, facing +z. */
export type Model = (kit: Kit, colours: Colours, theme: Theme, size: Required<StyleSize>) => void;

export interface Style {
  /** The renderer's name in the text's header. */
  readonly name: string;
  /** The colours it draws in. */
  readonly theme: Theme;
  /** By type name. A type without one is drawn as a plain box. */
  readonly models: Readonly<Record<string, Model>>;
  /** Where a type's footprint isn't the usual one: within 50% of it. */
  readonly footprints?: Readonly<Record<string, StyleSize>>;
  finish(theme: Theme): Finish;
  /** How traffic looks on its lines; a line's own `traffic:` overrides the kind. */
  traffic(theme: Theme, lineColour: string): TrafficLook;
  /** From an arrowhead's tip to its base on this link, if the style's `cable` draws its own heads. */
  head?(link: MapLink, forward: boolean): number;
  /** Names set otherwise than in the usual pixel font above each object. */
  readonly labels?: LabelStyle;
  /** A platform filling `size`; `colour` is its own. Its top face is at `size.height`. */
  platform(kit: Kit, size: Required<StyleSize>, colour: string, theme: Theme, node: MapNode): void;
  /** Decoration round a platform, in its own coordinates, where `map` leaves room. Never picked. */
  scenery?(kit: Kit, size: Required<StyleSize>, node: MapNode, map: MarinerMap, colour: string): void;
  /** Lights and shadow catchers, for a lit style. Shadows are on if there are any. */
  lights?(map: MarinerMap): Object3D[];
  /** A line, if not the plain flat one. `userData.ref` and the label anchor come from `cable`. */
  cable?(link: MapLink, colour: string, theme: Theme): Object3D;
}
