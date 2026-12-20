/** The themes iso-pixel ships, and how a colour is picked from one. */
import type { Theme } from "@mariner/core";
import { Color } from "three";

export const pico8: Theme = {
  name: "pico8",
  background: "#1d2b53",
  outline: "#000000",
  text: "#fff1e8",
  textBackground: "#000000",
  palette: {
    black: "#000000",
    "dark-blue": "#1d2b53",
    "dark-purple": "#7e2553",
    "dark-green": "#008751",
    brown: "#ab5236",
    "dark-grey": "#5f574f",
    grey: "#c2c3c7",
    white: "#fff1e8",
    red: "#ff004d",
    orange: "#ffa300",
    yellow: "#ffec27",
    green: "#00e436",
    blue: "#29adff",
    lavender: "#83769c",
    pink: "#ff77a8",
    peach: "#ffccaa",
  },
  shades: {
    "dark-blue": "black",
    "dark-purple": "black",
    "dark-green": "dark-grey",
    brown: "dark-purple",
    "dark-grey": "dark-blue",
    grey: "lavender",
    white: "grey",
    red: "dark-purple",
    orange: "brown",
    yellow: "orange",
    green: "dark-green",
    blue: "lavender",
    lavender: "dark-grey",
    pink: "dark-purple",
    peach: "pink",
  },
  roles: {
    body: "grey",
    accent: "dark-grey",
    light: "green",
    link: "white",
    highlight: "red",
    "database.body": "blue",
    "cache.body": "orange",
    "cloud.body": "white",
    "zone.body": "lavender",
    "region.body": "dark-green",
    "vpc.body": "dark-purple",
    "subnet.body": "dark-grey",
    "rack.body": "brown",
    "cluster.body": "pink",
    "firewall.body": "red",
    "cache.light": "yellow",
  },
  boxes: ["blue", "green", "orange", "pink", "yellow"],
};

/** The original Game Boy's four greens. */
export const gameboy: Theme = {
  name: "gameboy",
  background: "#9bbc0f",
  outline: "#0f380f",
  text: "#9bbc0f",
  textBackground: "#0f380f",
  palette: { darkest: "#0f380f", dark: "#306230", light: "#8bac0f", lightest: "#9bbc0f" },
  shades: { lightest: "light", light: "dark", dark: "darkest" },
  roles: {
    body: "lightest",
    accent: "dark",
    light: "darkest",
    link: "darkest",
    highlight: "dark",
    "database.body": "lightest",
    "cache.body": "light",
    "cloud.body": "lightest",
    "zone.body": "light",
    "region.body": "dark",
    "vpc.body": "light",
    "subnet.body": "dark",
    "rack.body": "darkest",
    "cluster.body": "light",
  },
  boxes: ["lightest", "light", "dark"],
};

const HEX = /^#([\da-f]{3}){1,2}$/i;

const nearest = ({ palette }: Theme, hex: string): string => {
  const wanted = new Color(hex);
  const distance = (name: string) => {
    const { r, g, b } = new Color(palette[name]);
    return (r - wanted.r) ** 2 + (g - wanted.g) ** 2 + (b - wanted.b) ** 2;
  };
  return Object.keys(palette).reduce((best, next) => (distance(next) < distance(best) ? next : best));
};

/**
 * The palette name for a colour written in the Source: a name, or a hex value
 * snapped to the nearest entry. A theme allowing any colour keeps the hex value.
 * Anything else gets `fallback`.
 */
export const pick = (theme: Theme, colour: string | undefined, fallback: string): string => {
  if (colour !== undefined && Object.hasOwn(theme.palette, colour)) return colour;
  if (colour === undefined || !HEX.test(colour)) return fallback;
  return theme.anyColour ? colour : nearest(theme, colour);
};

/** The CSS hex of a name from `pick`. */
export const hexOf = ({ palette }: Theme, colour: string): string => palette[colour] ?? colour;

/** A lighter colour than `colour`: a palette entry it shades, else for lack of one a much darker one. */
export const contrasting = (theme: Theme, colour: string): string => {
  if (!Object.hasOwn(theme.palette, colour))
    return `#${new Color(colour).lerp(new Color("#ffffff"), 0.45).getHexString()}`;
  return (
    Object.keys(theme.shades).find((name) => theme.shades[name] === colour) ?? darker(theme, darker(theme, colour))
  );
};

/** The next darker colour, for flat shading. */
export const darker = ({ palette, shades }: Theme, colour: string): string =>
  Object.hasOwn(palette, colour)
    ? (shades[colour] ?? colour)
    : `#${new Color(colour).multiplyScalar(0.5).getHexString()}`;
