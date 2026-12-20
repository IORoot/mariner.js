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

const HEX = /^#([\da-f]{3}){1,2}$/i;

/** The CSS hex for a colour written in the text (a palette name or a hex value), else the palette's `fallback`. */
export const hexFor = ({ palette }: Theme, written: string | undefined, fallback: string): string => {
  if (written !== undefined && Object.hasOwn(palette, written)) return palette[written]!;
  if (written !== undefined && HEX.test(written)) return written;
  return palette[fallback] ?? fallback;
};

/** `colour` moved `by` (0 to 1) towards `towards`. */
export { mix } from "./mix.ts";
