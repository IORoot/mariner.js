/** Smooth glossy white hardware on a pale board, lit softly, with violet and blue light. */
import { MeshBasicMaterial, MeshStandardMaterial } from "three";
import type { Style } from "../../style.ts";
import { theme } from "../../themes.ts";
import { board } from "./board.ts";
import { tubes, headOf } from "./cable.ts";
import { lights, sky } from "./light.ts";
import { roomy } from "../design.ts";
import { models } from "./models.ts";

export const studio = theme({
  name: "studio",
  background: "#e5e4e7",
  outline: "#8b8b95",
  text: "#2a2740",
  textBackground: "#ffffff",
  palette: {
    black: "#1b1a2b",
    "dark-blue": "#2a2f9a",
    "dark-purple": "#5b21b6",
    "dark-green": "#2f7d6d",
    brown: "#8d7a70",
    "dark-grey": "#4a4955",
    grey: "#d6d5de",
    white: "#eeecf3",
    red: "#e5507a",
    orange: "#f09a52",
    yellow: "#f2d16b",
    green: "#3cc9a0",
    blue: "#3550f5",
    lavender: "#b9a8f5",
    pink: "#d65cf0",
    peach: "#f0d5c8",
    teal: "#3cc3dc",
  },
  roles: {
    accent: "dark-grey",
    light: "blue",
    link: "blue",
    highlight: "pink",
    ...Object.fromEntries(
      [
        "server",
        "database",
        "router",
        "firewall",
        "cloud",
        "cache",
        "vm",
        "container",
        "function",
        "bucket",
        "queue",
        "load-balancer",
        "switch",
        "gateway",
        "dns",
        "cdn",
        "user",
        "client",
        "laptop",
        "phone",
      ].flatMap((type) => [
        [`${type}.body`, "white"],
        [`${type}.accent`, "dark-grey"],
        [`${type}.light`, "blue"],
      ]),
    ),
    body: "white",
    "zone.body": "grey",
    "region.body": "lavender",
    "vpc.body": "white",
    "subnet.body": "grey",
    "cluster.body": "grey",
    "rack.body": "grey",
  },
});

export const tech: Style = {
  traffic: (shown) => ({
    kind: "gradient",
    colour: shown.palette.pink!,
    second: shown.palette.teal!,
    width: 2,
    lift: 0.7,
  }),
  name: "tech",
  theme: studio,
  models,
  footprints: {
    ...roomy,
    database: { width: 7, depth: 7, height: 8 },
    cache: { width: 12, depth: 6, height: 11 },
    bucket: { width: 10, depth: 10, height: 9 },
    firewall: { width: 11, depth: 3, height: 8 },
    router: { width: 10, depth: 8, height: 6 },
    "load-balancer": { width: 14, depth: 11, height: 5 },
    function: { width: 10, depth: 3, height: 10 },
    cdn: { width: 13, depth: 13, height: 10 },
    cloud: { width: 16, depth: 4, height: 10 },
    user: { width: 10, depth: 6, height: 11 },
  },
  finish() {
    const envMap = sky();
    const solid = new MeshStandardMaterial({ vertexColors: true, roughness: 0.22, envMap, envMapIntensity: 0.55 });
    const glow = new MeshBasicMaterial({ vertexColors: true });
    const glass = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.05,
      envMap,
      envMapIntensity: 1.2,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    });
    return { material: (surface) => ({ solid, glow, glass })[surface], bevel: 0.3 };
  },
  platform(kit, { width, depth, height }, colour) {
    board(kit, width, depth, height, colour);
  },
  lights,
  head: headOf,
  cable: tubes,
};
