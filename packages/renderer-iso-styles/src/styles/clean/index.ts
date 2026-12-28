/** A clean 3D-model look: warm greys and off-white, muted steel blue, no outlines, soft contact shadows. */
import type { Style } from "../../style.ts";
import { theme, type PaletteName } from "../../themes.ts";
import { materials } from "./finish.ts";
import { roomy } from "../design.ts";
import { models } from "./models.ts";
import { platform } from "./platform.ts";

/** Casing and trim of each object, by palette name. */
const objects: Record<string, readonly [PaletteName, PaletteName]> = {
  server: ["white", "blue"],
  vm: ["white", "blue"],
  container: ["grey", "blue"],
  function: ["white", "blue"],
  database: ["white", "blue"],
  cache: ["white", "dark-grey"],
  bucket: ["white", "blue"],
  queue: ["grey", "blue"],
  "load-balancer": ["white", "blue"],
  firewall: ["red", "dark-grey"],
  router: ["white", "dark-grey"],
  switch: ["grey", "blue"],
  gateway: ["white", "blue"],
  dns: ["white", "blue"],
  cdn: ["white", "blue"],
  cloud: ["white", "blue"],
  user: ["white", "blue"],
  client: ["white", "blue"],
  laptop: ["grey", "blue"],
  phone: ["dark-grey", "blue"],
};

const bench = theme({
  name: "bench",
  background: "#ffffff",
  outline: "#8a8f99",
  text: "#2b2f38",
  textBackground: "#ffffff",
  palette: {
    black: "#2b2f38",
    "dark-blue": "#2f4f7c",
    "dark-purple": "#635a85",
    "dark-green": "#4f7468",
    brown: "#8d7568",
    "dark-grey": "#5b5f69",
    grey: "#cdc8c2",
    white: "#efedea",
    red: "#c9715f",
    orange: "#dd9a62",
    yellow: "#e6c36a",
    green: "#8cc7a4",
    blue: "#4a74a8",
    lavender: "#a7bedd",
    pink: "#d9929f",
    peach: "#e9c6ac",
    teal: "#6fa8a6",
  },
  roles: {
    body: "white",
    accent: "blue",
    light: "green",
    link: "dark-blue",
    highlight: "orange",
    // Over iso-lowpoly's colours, type by type.
    ...Object.fromEntries(
      Object.entries(objects).flatMap(([type, [body, accent]]) => [
        [`${type}.body`, body],
        [`${type}.accent`, accent],
        [`${type}.light`, "green"],
      ]),
    ),
    "zone.body": "#eeece9",
    "region.body": "#e4e9f0",
    "vpc.body": "#f4f3f1",
    "subnet.body": "#dde6f1",
    "cluster.body": "#ebe6e0",
    "rack.body": "#e0dfdf",
  },
});

export const clean: Style = {
  traffic: (shown) => ({ kind: "packets", colour: shown.palette.orange!, width: 0.7, lift: 0.15 }),
  name: "clean",
  theme: bench,
  models,
  footprints: {
    ...roomy,
    container: { width: 10, depth: 5, height: 6 },
    cache: { width: 12, depth: 6, height: 8 },
    bucket: { width: 10, depth: 10, height: 11 },
    queue: { width: 14, depth: 5, height: 6 },
    "load-balancer": { width: 14, depth: 11, height: 6 },
    dns: { width: 10, depth: 3, height: 11 },
    cdn: { width: 13, depth: 13, height: 10 },
    cloud: { width: 16, depth: 6, height: 12 },
  },
  finish() {
    const made = materials();
    return { material: (surface) => made[surface], bevel: 0.2 };
  },
  platform(kit, { width, depth, height }, colour, _theme, node) {
    platform(kit, width, depth, height, colour, node.platformRadius !== undefined);
  },
};
