/** A hand-inked picture book: cottages on square tiles of land, between pale paths. */
import { atThickness, linkLook, type MapLink, type Theme } from "@mariner/core";
import { cable, outerLook, bodyPath } from "@mariner/renderer-three-base";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial } from "three";
import { inkLines } from "../../kit.ts";
import { cel, shell } from "../../shaders.ts";
import type { Style } from "../../style.ts";
import { theme, type PaletteName } from "../../themes.ts";
import { roomy } from "../design.ts";
import { platform, scenery } from "./land.ts";
import { models } from "./models.ts";
import { CREAM, INK } from "./parts.ts";

const palette: Record<PaletteName, string> = {
  black: "#35302e",
  "dark-blue": "#4d6279",
  "dark-purple": "#74506f",
  "dark-green": "#58794a",
  brown: "#96643c",
  "dark-grey": "#75757c",
  grey: "#b7b2a4",
  white: "#f2e8ce",
  red: "#bd5440",
  orange: "#d9894a",
  yellow: "#e6bd52",
  green: "#9cb457",
  blue: "#549aab",
  lavender: "#a596b4",
  pink: "#dc8f8c",
  peach: "#ecc096",
  teal: "#5b9c8e",
};

/** Walls, roof or trim, and lamp of each object, by palette name. */
const objects: Record<string, readonly [PaletteName, PaletteName, PaletteName]> = {
  server: ["peach", "dark-blue", "yellow"],
  vm: ["white", "red", "yellow"],
  container: ["red", "dark-grey", "yellow"],
  function: ["orange", "brown", "yellow"],
  database: ["blue", "dark-blue", "yellow"],
  cache: ["white", "red", "yellow"],
  bucket: ["brown", "dark-grey", "blue"],
  queue: ["peach", "teal", "red"],
  "load-balancer": ["white", "dark-purple", "yellow"],
  firewall: ["red", "dark-grey", "yellow"],
  router: ["green", "brown", "yellow"],
  switch: ["white", "teal", "yellow"],
  gateway: ["grey", "red", "yellow"],
  dns: ["peach", "dark-green", "red"],
  cdn: ["blue", "red", "yellow"],
  cloud: ["white", "red", "yellow"],
  user: ["peach", "red", "yellow"],
  client: ["white", "brown", "yellow"],
  laptop: ["grey", "dark-grey", "yellow"],
  phone: ["dark-blue", "red", "yellow"],
};

const meadow: Theme = theme({
  name: "meadow",
  background: "#e4e1d6",
  outline: INK,
  text: INK,
  textBackground: "#fbf4df",
  palette,
  roles: {
    body: "white",
    accent: "red",
    light: "yellow",
    link: "red",
    highlight: "pink",
    ...Object.fromEntries(
      Object.entries(objects).flatMap(([type, [body, accent, light]]) => [
        [`${type}.body`, body],
        [`${type}.accent`, accent],
        [`${type}.light`, light],
      ]),
    ),
    "zone.body": "yellow",
    "region.body": "green",
    "vpc.body": "grey",
    "subnet.body": "white",
    "cluster.body": "green",
    "rack.body": "orange",
  },
});

/** A cream path with inked edges under the flat runs of a link. */
const road = (link: MapLink, shown: Theme) => {
  const path = bodyPath(link);
  const half = atThickness(0.42, linkLook(link).thickness);
  const corners: number[] = [];
  const kerbs: number[] = [];
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1]!, path[i]!];
    if (a.z !== b.z) continue;
    const [dx, dy] = [Math.sign(b.x - a.x), Math.sign(b.y - a.y)];
    const at = (end: { x: number; y: number }, reach: number, side: number) => [
      end.x + dx * reach - dy * half * side,
      a.z + 0.01,
      end.y + dy * reach + dx * half * side,
    ];
    corners.push(
      ...at(a, -half, 1),
      ...at(b, half, 1),
      ...at(b, half, -1),
      ...at(a, -half, 1),
      ...at(b, half, -1),
      ...at(a, -half, -1),
    );
    for (const side of [1, -1]) kerbs.push(...at(a, half, side), ...at(b, -half, side));
  }
  // The bed and its inked edges are the outer part: each keeps its own colour unless the Source sets one.
  const surface = outerLook(link, shown, { colour: CREAM, opacity: 1 });
  const kerb = outerLook(link, shown, { colour: INK, opacity: 1 });
  if (!corners.length || !surface || !kerb) return [];
  const bed = new Mesh(
    new BufferGeometry().setAttribute("position", new Float32BufferAttribute(corners, 3)),
    new MeshBasicMaterial({
      color: surface.colour,
      opacity: surface.opacity,
      transparent: surface.opacity < 1,
      side: DoubleSide,
    }),
  );
  const edges = inkLines(kerbs, { colour: kerb.colour, opacity: kerb.opacity, width: 1, wobble: 0.04 });
  // Not faces for a selection to repaint.
  bed.userData.pulse = edges.userData.pulse = true;
  return [bed, edges];
};

export const storybook: Style = {
  traffic: (shown) => ({ kind: "dots", colour: shown.palette["dark-blue"]!, lift: 0.2 }),
  name: "storybook",
  theme: meadow,
  models,
  footprints: {
    cache: { width: 12, depth: 6, height: 10 },
    bucket: { width: 10, depth: 10, height: 10 },
    "load-balancer": { width: 14, depth: 11, height: 7 },
    ...roomy,
  },
  finish(shown) {
    const solid = cel({
      tones: [1, 0.9, 0.7],
      shadow: "#4a2f5c",
      warmShadow: "#8c3a22",
      hatch: { colour: shown.outline, strength: 0.3, spacing: 5 },
      grain: 0.1,
    });
    const glow = cel({ tones: [1, 0.97, 0.9], grain: 0.05 });
    const glass = cel({ tones: [1, 1, 1], opacity: 0.25 });
    return {
      material: (surface) => ({ solid, glow, glass })[surface],
      ink: { colour: shown.outline, width: 1.2, wobble: 0.025, fine: { colour: "#6b5238", width: 0.9 } },
      shell: shell(shown.outline, 0.07),
    };
  },
  platform(kit, { width, depth, height }, colour, _theme, node) {
    platform(kit, width, depth, height, colour, node.type);
  },
  scenery,
  cable(link, colour, shown) {
    const group = cable(link, colour);
    const under = road(link, shown);
    if (under.length) for (const child of group.children) child.position.y += 0.035;
    group.add(...under);
    return group;
  },
};
