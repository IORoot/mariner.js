/**
 * Crowded sci-fi machinery drawn like an anime background: teal and seafoam
 * plating, cream casings, dark works, screens and lamps, finely inked over slate.
 */
import { outerLook } from "@mariner/renderer-three-base";
import { cel } from "../../shaders.ts";
import type { Finish } from "../../kit.ts";
import type { Style } from "../../style.ts";
import { theme, type PaletteName } from "../../themes.ts";
import { hoses } from "./cable.ts";
import { roomy } from "../design.ts";
import { models } from "./models.ts";
import { AMBER, CREAM, DARK, HULL, INK, RED, SCREEN, SEAFOAM } from "./parts.ts";
import { platform } from "./platform.ts";

const palette: Record<PaletteName, string> = {
  black: "#252e3a",
  "dark-blue": "#56718c",
  "dark-purple": "#716b8c",
  "dark-green": "#547f6c",
  brown: "#a58b73",
  "dark-grey": DARK,
  grey: "#93a9b0",
  white: CREAM,
  red: RED,
  orange: "#ee9460",
  yellow: AMBER,
  green: SEAFOAM,
  blue: "#82b4cc",
  lavender: "#b5b4d6",
  pink: "#eca0a8",
  peach: "#eecaa4",
  teal: HULL,
};

/** Hull, casing and glow of each object, by palette name. */
const objects: Record<string, readonly [PaletteName, PaletteName, PaletteName]> = {
  server: ["teal", "white", "green"],
  vm: ["teal", "white", "green"],
  container: ["green", "white", "yellow"],
  function: ["white", "teal", "yellow"],
  database: ["teal", "white", "green"],
  cache: ["green", "white", "yellow"],
  bucket: ["teal", "white", "green"],
  queue: ["green", "white", "yellow"],
  "load-balancer": ["green", "white", "green"],
  firewall: ["white", "teal", "red"],
  router: ["green", "white", "yellow"],
  switch: ["teal", "white", "blue"],
  gateway: ["teal", "white", "green"],
  dns: ["white", "teal", "yellow"],
  cdn: ["green", "white", "yellow"],
  cloud: ["white", "teal", "green"],
  user: ["green", "white", "yellow"],
  client: ["teal", "white", "green"],
  laptop: ["teal", "white", "green"],
  phone: ["green", "white", "yellow"],
};

export const hangar = theme({
  name: "hangar",
  background: "#363d4c",
  outline: INK,
  text: "#1b2431",
  textBackground: SCREEN,
  palette,
  roles: {
    body: "teal",
    accent: "white",
    light: "green",
    link: "pink",
    highlight: "yellow",
    ...Object.fromEntries(
      Object.entries(objects).flatMap(([type, [body, accent, light]]) => [
        [`${type}.body`, body],
        [`${type}.accent`, accent],
        [`${type}.light`, light],
      ]),
    ),
    "region.body": "dark-blue",
    "zone.body": "dark-purple",
    "vpc.body": "dark-green",
    "subnet.body": "grey",
    "cluster.body": "blue",
    "rack.body": "dark-grey",
  },
});

const finish = (): Finish => {
  const solid = cel({ tones: [1, 0.86, 0.64], shadow: "#233056", warmShadow: "#7a3a4a" });
  const glow = cel({ tones: [1, 1, 0.94] });
  const glass = cel({ opacity: 0.3 });
  return {
    material: (surface) => ({ solid, glow, glass })[surface],
    ink: { colour: INK, width: 1.15, fine: { colour: "#33495a", width: 0.9 } },
  };
};

export const scifi: Style = {
  traffic: (shown) => ({ kind: "comet", colour: shown.palette.green!, second: "#ffffff", width: 2.4, lift: 0.35 }),
  name: "scifi",
  theme: hangar,
  models,
  footprints: {
    ...roomy,
    cache: { width: 12, depth: 6, height: 10 },
    "load-balancer": { width: 14, depth: 11, height: 7 },
    cloud: { width: 16, depth: 6, height: 12 },
    gateway: { width: 10, depth: 6, height: 10 },
  },
  finish,
  platform,
  cable: (link, colour, shown) => hoses(link, colour, finish(), outerLook(link, shown, { colour: INK, opacity: 1 })),
};
