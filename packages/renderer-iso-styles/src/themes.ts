/** How a style's themes are put together, and how a colour is picked from one. */
import type { Theme } from "@mariner/core";
import { navy } from "@mariner/renderer-iso-lowpoly";

export interface ThemeParts {
  readonly name: string;
  readonly background: string;
  /** The ink. */
  readonly outline: string;
  readonly text: string;
  readonly textBackground: string;
  /** The same names as every other theme's, so that colours written in the text work. */
  readonly palette: Readonly<Record<PaletteName, string>>;
  /** Over iso-lowpoly's choices of palette name per role. */
  readonly roles?: Readonly<Record<string, string>>;
}

export type PaletteName =
  | "black"
  | "dark-blue"
  | "dark-purple"
  | "dark-green"
  | "brown"
  | "dark-grey"
  | "grey"
  | "white"
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "blue"
  | "lavender"
  | "pink"
  | "peach"
  | "teal";

export const theme = ({ roles, ...parts }: ThemeParts): Theme => ({
  ...parts,
  shades: {},
  boxes: navy.boxes,
  roles: { ...navy.roles, ...roles },
});

export { hexFor } from "@mariner/renderer-iso-lowpoly";

/** `colour` moved `by` (0 to 1) towards `towards`. */
export { mix } from "./mix.ts";
