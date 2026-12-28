/** A greenhouse habitat painted on white: rounded pods, portholes, turquoise water and soft leaves. */
import { atThickness, linkLook, type Theme } from "@mariner/core";
import { cable, outerLook, bodyPath } from "@mariner/renderer-three-base";
import { type BufferGeometry, CircleGeometry, Mesh, MeshBasicMaterial } from "three";
import { inkLines } from "../../kit.ts";
import { cel, shell } from "../../shaders.ts";
import type { Style } from "../../style.ts";
import { theme, type PaletteName } from "../../themes.ts";
import { roomy } from "../design.ts";
import { models } from "./models.ts";
import { HULL, INK } from "./parts.ts";
import { platform, scenery } from "./platform.ts";

const palette: Record<PaletteName, string> = {
  black: "#2c3a38",
  "dark-blue": "#47707f",
  "dark-purple": "#72657f",
  "dark-green": "#57795a",
  brown: "#a07d5e",
  "dark-grey": "#728a86",
  grey: "#c3d1c8",
  white: "#f1f2e8",
  red: "#d9654c",
  orange: "#ee8a45",
  yellow: "#f0c862",
  green: "#a9c487",
  blue: "#6dbccd",
  lavender: "#bdbbd4",
  pink: "#e8a99e",
  peach: "#f0d3b4",
  teal: "#55c3c2",
};

/** Casing, trim and water or lamp of each object, by palette name. */
const objects: Record<string, readonly [PaletteName, PaletteName, PaletteName]> = {
  server: ["white", "orange", "teal"],
  vm: ["white", "orange", "teal"],
  container: ["orange", "white", "teal"],
  function: ["yellow", "orange", "teal"],
  database: ["white", "teal", "blue"],
  cache: ["white", "orange", "teal"],
  bucket: ["grey", "orange", "teal"],
  queue: ["white", "orange", "teal"],
  "load-balancer": ["white", "orange", "teal"],
  firewall: ["orange", "white", "teal"],
  router: ["white", "orange", "teal"],
  switch: ["white", "orange", "teal"],
  gateway: ["white", "orange", "teal"],
  dns: ["white", "orange", "teal"],
  cdn: ["white", "orange", "blue"],
  cloud: ["white", "orange", "blue"],
  user: ["teal", "orange", "yellow"],
  client: ["white", "orange", "teal"],
  laptop: ["white", "orange", "teal"],
  phone: ["orange", "white", "teal"],
};

export const canopy: Theme = theme({
  name: "canopy",
  background: "#fdfdfa",
  outline: INK,
  text: "#27403b",
  textBackground: "#fbfcf5",
  palette,
  roles: {
    body: "white",
    accent: "orange",
    light: "teal",
    link: "dark-blue",
    highlight: "red",
    ...Object.fromEntries(
      Object.entries(objects).flatMap(([type, [body, accent, light]]) => [
        [`${type}.body`, body],
        [`${type}.accent`, accent],
        [`${type}.light`, light],
      ]),
    ),
    "zone.body": "peach",
    "region.body": "blue",
    "vpc.body": "green",
    "subnet.body": "grey",
    "cluster.body": "lavender",
    "rack.body": "pink",
  },
});

export const biodome: Style = {
  traffic: (shown) => ({ kind: "gradient", colour: shown.palette.teal!, second: "#ffffff", width: 1.6, lift: 0.12 }),
  name: "biodome",
  theme: canopy,
  models,
  footprints: {
    ...roomy,
    container: { width: 10, depth: 5, height: 7 },
    cache: { width: 12, depth: 6, height: 12 },
    bucket: { width: 10, depth: 10, height: 11 },
    queue: { width: 14, depth: 5, height: 6 },
    "load-balancer": { width: 14, depth: 11, height: 6 },
    cloud: { width: 16, depth: 6, height: 12 },
  },
  finish() {
    const solid = cel({ tones: [1, 0.91, 0.76], shadow: "#1f5158", warmShadow: "#9c4a36", grain: 0.035 });
    const glow = cel({ tones: [1, 0.98, 0.94] });
    const glass = cel({ tones: [1, 0.95, 0.9], opacity: 0.22 });
    return {
      material: (surface) => ({ solid, glow, glass })[surface],
      ink: { colour: INK, width: 1.15, wobble: 0.012, fine: { colour: INK, width: 0.9 } },
      shell: shell(INK, 0.075),
      crease: 30,
    };
  },
  platform: (kit, size, colour, _theme, node) => platform(kit, size, colour, node.platformRadius !== undefined),
  scenery,
  /** A water pipe: inked down both sides, with a pale collar at every bend. */
  cable(link, colour, shown) {
    const group = cable(link, colour);
    const path = bodyPath(link);
    const outer = outerLook(link, shown, { colour: INK, opacity: 1 });
    const half = atThickness(0.2, linkLook(link).thickness);
    const segments: number[] = [];
    const collars: BufferGeometry[] = [];
    path.forEach((b, i) => {
      const a = path[i - 1];
      if (!a) return;
      const [dx, dy] = [Math.sign(b.x - a.x), Math.sign(b.y - a.y)];
      if (linkLook(link).line !== "dashed" && (dx || dy)) {
        for (const s of [half, -half])
          segments.push(a.x - dy * s, a.z + 0.03, a.y + dx * s, b.x - dy * s, b.z + 0.03, b.y + dx * s);
      }
      if (i === path.length - 1 || a.z !== b.z) return;
      for (const [r, lift] of [
        [half + 0.24, 0.05],
        [half * 0.7, 0.07],
      ] as const) {
        collars.push(new CircleGeometry(r, 16).rotateX(-Math.PI / 2).translate(b.x, b.z + lift, b.y));
      }
    });
    collars.forEach((geometry, i) => {
      const collar = new Mesh(geometry, new MeshBasicMaterial({ color: i % 2 ? colour : HULL }));
      // Trimmings: never repainted by selection.
      collar.userData.pulse = true;
      group.add(collar);
      if (i % 2) return;
      const ring = geometry.getAttribute("position");
      for (let k = 1; k < ring.count - 1; k++)
        segments.push(ring.getX(k), ring.getY(k), ring.getZ(k), ring.getX(k + 1), ring.getY(k + 1), ring.getZ(k + 1));
    });
    if (outer && segments.length) {
      const edges = inkLines(segments, { colour: outer.colour, opacity: outer.opacity, width: 1 });
      edges.userData.pulse = true;
      group.add(edges);
    }
    return group;
  },
};
