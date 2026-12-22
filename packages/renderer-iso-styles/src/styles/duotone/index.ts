/** Two colours: a whole world painted one, lit hard, with dark conveyors and cartons in the other. */
import type { Theme } from "@mariner/core";
import { MeshBasicMaterial, MeshLambertMaterial } from "three";
import type { Style } from "../../style.ts";
import { hexFor, theme, type PaletteName } from "../../themes.ts";
import { conveyor, headOf } from "./cable.ts";
import { lights, type Shade } from "./light.ts";
import { roomy } from "../design.ts";
import { models } from "./models.ts";
import { platform } from "./platform.ts";

const TYPES = [
  "server",
  "vm",
  "container",
  "function",
  "database",
  "cache",
  "bucket",
  "queue",
  "load-balancer",
  "firewall",
  "router",
  "switch",
  "gateway",
  "dns",
  "cdn",
  "cloud",
  "user",
  "client",
  "laptop",
  "phone",
];

/** `world` paints everything, `mark` the conveyors, crates and accents. */
const pair = (
  name: string,
  { world, mark, lamp, highlight }: Record<"world" | "mark" | "lamp" | "highlight", PaletteName>,
  palette: Record<PaletteName, string>,
  ground: string,
  decks: Record<"zone" | "region" | "vpc" | "subnet" | "cluster" | "rack", string>,
): Theme =>
  theme({
    name,
    background: ground,
    outline: palette[mark],
    text: palette[mark],
    textBackground: decks.subnet,
    palette,
    roles: {
      body: world,
      accent: mark,
      light: lamp,
      link: mark,
      highlight,
      ...Object.fromEntries(
        TYPES.flatMap((type) => [
          [`${type}.body`, world],
          [`${type}.accent`, mark],
          [`${type}.light`, lamp],
        ]),
      ),
      ...Object.fromEntries(Object.entries(decks).map(([type, colour]) => [`${type}.body`, colour])),
    },
  });

const hazard = pair(
  "hazard",
  { world: "yellow", mark: "black", lamp: "white", highlight: "red" },
  {
    black: "#24201a",
    "dark-blue": "#1f3566",
    "dark-purple": "#4a2d63",
    "dark-green": "#2f5233",
    brown: "#7a4a16",
    "dark-grey": "#4d473b",
    grey: "#b7ab8c",
    white: "#fff4cc",
    red: "#d8321f",
    orange: "#f07c00",
    yellow: "#ffc805",
    green: "#8fae1b",
    blue: "#1f62c9",
    lavender: "#9d8ad0",
    pink: "#e8649a",
    peach: "#ffb37a",
    teal: "#0f9c8c",
  },
  "#eab000",
  { zone: "#f5bd00", region: "#e3a600", vpc: "#fcc400", subnet: "#ffd21f", cluster: "#eeb200", rack: "#eeb200" },
);

const cobalt = pair(
  "cobalt",
  { world: "blue", mark: "white", lamp: "dark-blue", highlight: "orange" },
  {
    black: "#0e1530",
    "dark-blue": "#112a78",
    "dark-purple": "#43308f",
    "dark-green": "#14594f",
    brown: "#8a5a3c",
    "dark-grey": "#47506e",
    grey: "#aab2cc",
    white: "#fbf4e0",
    red: "#e2483d",
    orange: "#ff9a2e",
    yellow: "#ffd23a",
    green: "#46c08a",
    blue: "#2a5ae0",
    lavender: "#a9b6f5",
    pink: "#ee7fb0",
    peach: "#ffc29a",
    teal: "#27b6c4",
  },
  "#1c44b8",
  { zone: "#2250cc", region: "#173a9e", vpc: "#2451cd", subnet: "#2e62e0", cluster: "#1d47b8", rack: "#1d47b8" },
);

const SHADES: Readonly<Record<string, Shade>> = {
  hazard: { ambient: [0.62, 0.46, 0.4], ground: "#8a4a00", strength: 0.5 },
  cobalt: { ambient: [0.4, 0.4, 0.52], ground: "#07124a", strength: 0.5 },
};

/** The theme in use, which `lights` is not told. It can briefly be another renderer's. */
let shown = hazard;

const paintedIn = (name: string, colours: Theme): Style => ({
  traffic: (shown) => ({
    kind: "packets",
    colour: shown.palette[shown.roles.body as PaletteName]!,
    width: 1.15,
    lift: 0.55,
  }),
  name,
  theme: colours,
  limit: ({ roles }) => [roles.body!, roles.accent!, roles.light!],
  models,
  footprints: {
    ...roomy,
    cache: { width: 10, depth: 8, height: 11 },
    bucket: { width: 10, depth: 10, height: 11 },
    "load-balancer": { width: 14, depth: 11, height: 5 },
    gateway: { width: 10, depth: 6, height: 10 },
    cloud: { width: 16, depth: 6, height: 12 },
  },
  finish(next) {
    shown = next;
    const solid = new MeshLambertMaterial({ vertexColors: true });
    const glow = new MeshBasicMaterial({ vertexColors: true });
    const glass = new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false });
    return { material: (surface) => ({ solid, glow, glass })[surface], bevel: 0.16 };
  },
  platform(kit, { width, depth, height }, colour, current) {
    platform(kit, width, depth, height, colour, hexFor(current, undefined, current.roles.accent!));
  },
  lights: (map) => lights(map, SHADES[shown.name] ?? SHADES.hazard!),
  head: headOf,
  cable: (link, colour, painted) => conveyor(link, colour, shown.background, painted),
});

export const duotone = paintedIn("duotone", hazard);
export const duotoneCobalt = paintedIn("cobalt", cobalt);
