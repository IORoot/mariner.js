/** Hand-inked prop design: chunky little machines in flat cel colour, with lilac shadows. */
import { atThickness, linkLook } from "@mariner/core";
import { cable, outerLook, bodyPath } from "@mariner/renderer-three-base";
import { inkLines } from "../../kit.ts";
import { cel, shell } from "../../shaders.ts";
import type { Style } from "../../style.ts";
import { mix, theme, type PaletteName } from "../../themes.ts";
import { roomy } from "../design.ts";
import { models } from "./models.ts";
import { casing, code, CREAM, disc, front, INK, shadow, top } from "./parts.ts";

const palette: Record<PaletteName, string> = {
  black: "#33303a",
  "dark-blue": "#454c66",
  "dark-purple": "#6a587c",
  "dark-green": "#747a55",
  brown: "#a5805c",
  "dark-grey": "#737d81",
  grey: "#a8b2b5",
  white: "#ece8da",
  red: "#d4553f",
  orange: "#ee7a2d",
  yellow: "#f6c84e",
  green: "#abaf7d",
  blue: "#6f98ad",
  lavender: "#b3adc6",
  pink: "#e2a095",
  peach: "#e9c79c",
  teal: "#7fa399",
};

/** Casing, trim and screen or lamp of each object, by palette name. */
const objects: Record<string, readonly [PaletteName, PaletteName, PaletteName]> = {
  server: ["green", "dark-green", "orange"],
  vm: ["grey", "dark-blue", "orange"],
  container: ["orange", "dark-grey", "yellow"],
  function: ["yellow", "dark-blue", "orange"],
  database: ["teal", "dark-blue", "yellow"],
  cache: ["green", "dark-blue", "yellow"],
  bucket: ["dark-grey", "dark-blue", "yellow"],
  queue: ["yellow", "dark-blue", "orange"],
  "load-balancer": ["green", "dark-grey", "yellow"],
  firewall: ["orange", "dark-blue", "yellow"],
  router: ["green", "dark-grey", "orange"],
  switch: ["grey", "dark-grey", "yellow"],
  gateway: ["dark-green", "dark-blue", "orange"],
  dns: ["yellow", "dark-grey", "orange"],
  cdn: ["blue", "dark-grey", "yellow"],
  cloud: ["white", "dark-blue", "orange"],
  user: ["green", "dark-grey", "orange"],
  client: ["grey", "dark-blue", "orange"],
  laptop: ["dark-green", "dark-blue", "orange"],
  phone: ["dark-grey", "dark-blue", "orange"],
};

export const fieldKit = theme({
  name: "field-kit",
  background: "#fdfdfb",
  outline: INK,
  text: INK,
  textBackground: "#fffdf6",
  palette,
  roles: {
    body: "green",
    accent: "dark-blue",
    light: "orange",
    link: "orange",
    highlight: "red",
    ...Object.fromEntries(
      Object.entries(objects).flatMap(([type, [body, accent, light]]) => [
        [`${type}.body`, body],
        [`${type}.accent`, accent],
        [`${type}.light`, light],
      ]),
    ),
    "region.body": "grey",
    "zone.body": "lavender",
    "vpc.body": "green",
    "subnet.body": "peach",
    "cluster.body": "blue",
    "rack.body": "dark-grey",
  },
});

export const anime: Style = {
  traffic: (shown) => ({ kind: "chevrons", colour: shown.palette.orange!, lift: 0.2 }),
  name: "anime",
  theme: fieldKit,
  models,
  footprints: {
    ...roomy,
    cache: { width: 12, depth: 6, height: 10 },
    bucket: { width: 10, depth: 10, height: 10 },
    "load-balancer": { width: 14, depth: 11, height: 7 },
  },
  finish() {
    // One shade tone, on the faces that look right.
    const solid = cel({ tones: [1, 0.95, 0.72], shadow: "#453b66", warmShadow: "#a8401f", grain: 0.025 });
    const glow = cel({ tones: [1, 1, 0.95] });
    const glass = cel({ tones: [1, 1, 1], opacity: 0.26 });
    return {
      material: (surface) => ({ solid, glow, glass })[surface],
      // Two passes a hair apart: a line of uneven weight.
      ink: { colour: INK, width: 1.4, wobble: 0.03, passes: 2, fine: { colour: INK, width: 1.6 } },
      shell: shell(INK, 0.1),
    };
  },
  /** A deck plate: a pale panel in a thick frame of its own colour, screwed down at the corners. */
  platform(kit, { width, depth, height }, colour, shown, node) {
    shadow(kit, 0.5, 0.2, width, depth - 0.5, 1.4);
    casing(kit, colour, [0, 0, 0], [width, height - 0.04, depth], node.platformRadius === undefined ? 0.4 : 0.01);
    const y = height - 0.04;
    const rim = Math.min(1.1, width / 8, depth / 8);
    kit.box(mix(colour, shown.background, 0.6), [rim, y - 0.1, rim], [width - rim, height - 0.01, depth - rim], {
      bevel: 0,
    });
    for (const x of [rim / 2, width - rim / 2]) {
      for (const z of [rim / 2, depth - rim / 2]) disc(kit, CREAM, top(y), x, z, rim * 0.22, 0.03);
    }
    // Its stock number on the front edge.
    if (width < 9 || height < 0.8) return;
    const face = front(depth);
    const serial = `${node.type.slice(0, 2).toUpperCase()}-${Math.round(width)}${Math.round(depth)}`;
    code(kit, face, serial, 1.2, height * 0.22, height * 0.5, 0.03);
    for (let i = 0; i < 5; i++) code(kit, face, "1", width - 3.4 + i * 0.4, height * 0.22, height * 0.5, 0.03);
  },
  /** The plain cable as an insulated lead, inked down both sides. */
  cable(link, colour, shown) {
    const group = cable(link, colour);
    const path = bodyPath(link);
    if (linkLook(link).line === "dashed") return group;
    const outer = outerLook(link, shown, { colour: INK, opacity: 1 });
    const half = atThickness(0.16, linkLook(link).thickness);
    const segments: number[] = [];
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1]!, path[i]!];
      const [dx, dy] = [Math.sign(b.x - a.x), Math.sign(b.y - a.y)];
      for (const s of [half, -half]) {
        if (!dx && !dy) continue;
        // The outer line reaches round a corner and the inner one stops short.
        segments.push(a.x - dy * s, a.z + 0.03, a.y + dx * s, b.x - dy * s, b.z + 0.03, b.y + dx * s);
      }
    }
    if (outer && segments.length) {
      const edges = inkLines(segments, {
        colour: outer.colour,
        opacity: outer.opacity,
        width: 1.2,
        wobble: 0.04,
        passes: 2,
      });
      // Not a face for a selection to repaint.
      edges.userData.pulse = true;
      group.add(edges);
    }
    return group;
  },
};
