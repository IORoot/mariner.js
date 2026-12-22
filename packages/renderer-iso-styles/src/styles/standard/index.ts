/**
 * A technical diagram for real use: conventional symbols and true equipment
 * shapes, light grey cases with one accent per category, thin dark outlines.
 */
import { outerLook } from "@mariner/renderer-three-base";
import { cel, shell } from "../../shaders.ts";
import type { Style } from "../../style.ts";
import { theme, type PaletteName } from "../../themes.ts";
import { line, headOf } from "./cable.ts";
import { roomy } from "../design.ts";
import { models } from "./models.ts";
import { platform } from "./platform.ts";

const INK = "#2c3442";

/** The accent of each category. */
const categories: readonly (readonly [PaletteName, readonly string[]])[] = [
  ["blue", ["server", "vm", "container", "function"]],
  ["teal", ["database", "cache", "bucket", "queue"]],
  ["dark-purple", ["load-balancer", "router", "switch", "gateway", "dns", "cdn", "cloud"]],
  ["red", ["firewall"]],
  ["orange", ["user", "client", "laptop", "phone"]],
];

const light = theme({
  name: "light",
  background: "#fbfcfd",
  outline: INK,
  text: "#18202d",
  textBackground: "#ffffff",
  palette: {
    black: "#1f2530",
    "dark-blue": "#1d4478",
    "dark-purple": "#6546a8",
    "dark-green": "#2f6b45",
    brown: "#85603f",
    "dark-grey": "#4b5563",
    grey: "#d8dce2",
    white: "#f4f5f7",
    red: "#bd3b2c",
    orange: "#b76200",
    yellow: "#e2ac1c",
    green: "#2fa25a",
    blue: "#1f6fbd",
    lavender: "#b9abe0",
    pink: "#d5688a",
    peach: "#efc09a",
    teal: "#0e7c70",
  },
  roles: {
    body: "grey",
    accent: "blue",
    light: "green",
    link: "black",
    highlight: "orange",
    // Over iso-lowpoly's colours, type by type.
    ...Object.fromEntries(
      categories.flatMap(([accent, types]) =>
        types.flatMap((type) => [
          [`${type}.body`, "grey"],
          [`${type}.accent`, accent],
          [`${type}.light`, "green"],
        ]),
      ),
    ),
    // A wall is brick all through.
    "firewall.body": "red",
    "firewall.accent": "grey",
    "zone.body": "#f7f1e4",
    "region.body": "#e9eef5",
    "vpc.body": "#f1ecf9",
    "subnet.body": "#e8f4ec",
    "cluster.body": "#e5f0fb",
    "rack.body": "#eceef1",
  },
});

export const standard: Style = {
  traffic: (shown) => ({ kind: "chevrons", colour: shown.palette.blue!, width: 0.8, lift: 0.15 }),
  name: "standard",
  theme: light,
  models,
  footprints: {
    ...roomy,
    server: { width: 7, depth: 6, height: 9 },
    container: { width: 10, depth: 5, height: 6 },
    function: { width: 10, depth: 3, height: 10 },
    database: { width: 9, depth: 9, height: 10 },
    cache: { width: 10, depth: 8, height: 8 },
    bucket: { width: 10, depth: 10, height: 10 },
    queue: { width: 14, depth: 5, height: 6 },
    firewall: { width: 11, depth: 3, height: 9 },
    router: { width: 10, depth: 8, height: 5 },
    switch: { width: 14, depth: 8, height: 4 },
    dns: { width: 12, depth: 3, height: 10 },
    cdn: { width: 13, depth: 13, height: 10 },
    cloud: { width: 16, depth: 4, height: 10 },
    user: { width: 10, depth: 6, height: 12 },
    phone: { width: 6, depth: 2, height: 9 },
  },
  labels: { font: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', size: 12, weight: 600, below: true },
  finish(shown) {
    const solid = cel({ tones: [1, 0.92, 0.8], shadow: "#27344d", warmShadow: "#5a3a1c" });
    const glow = cel({ tones: [1, 1, 1] });
    // Only the contact shadows are see-through.
    const glass = cel({ tones: [1, 1, 1], opacity: 0.045 });
    return {
      material: (surface) => ({ solid, glow, glass })[surface],
      ink: { colour: shown.outline, width: 1.5 },
      shell: shell(shown.outline, 0.11),
    };
  },
  platform(kit, { width, depth, height }, colour, _theme, node) {
    platform(kit, width, depth, height, colour, node.type);
  },
  head: headOf,
  cable(link, colour, shown) {
    return line(link, colour, outerLook(link, shown, { colour: shown.background, opacity: 1 }));
  },
};
