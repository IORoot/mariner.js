/** Flat isometric vector illustration: few colours, three tones, thin dark outlines. */
import { atThickness, linkLook, type Theme } from "@mariner/core";
import { cable, outerLook, bodyPath } from "@mariner/renderer-three-base";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial } from "three";
import { inkLines, type Kit } from "../../kit.ts";
import { cel } from "../../shaders.ts";
import type { Style } from "../../style.ts";
import { mix, theme } from "../../themes.ts";
import { roomy } from "../design.ts";
import { models } from "./models.ts";

const INK = "#27405c";
/** The edge of the roads that lines run along. */
const KERB = "#8ca2bb";

export const paper: Theme = {
  ...theme({
    name: "paper",
    background: "#ffffff",
    outline: INK,
    text: INK,
    textBackground: "#ffffff",
    palette: {
      black: "#1c2b3c",
      "dark-blue": "#14568a",
      "dark-purple": "#4a5f8c",
      "dark-green": "#6f9c7b",
      brown: "#b98a52",
      "dark-grey": "#6d7b8a",
      grey: "#dfe3e9",
      white: "#ffffff",
      red: "#e0705f",
      orange: "#f2a93b",
      yellow: "#f7c531",
      green: "#cde2cf",
      blue: "#2f7db5",
      lavender: "#c4d9ec",
      pink: "#f3d5c6",
      peach: "#f5ddbd",
      teal: "#7fb7c4",
    },
  }),
  // Its own throughout: white and pale blue walls, deep blue and yellow for the rest.
  roles: {
    body: "white",
    accent: "blue",
    light: "yellow",
    link: "dark-blue",
    highlight: "orange",
    "database.accent": "dark-blue",
    "vm.body": "lavender",
    "container.body": "blue",
    "container.accent": "dark-blue",
    "function.body": "yellow",
    "bucket.body": "lavender",
    "firewall.body": "blue",
    "firewall.accent": "dark-blue",
    "dns.accent": "dark-blue",
    "cdn.body": "lavender",
    "zone.body": "green",
    "region.body": "grey",
    "vpc.body": "green",
    "subnet.body": "grey",
    "cluster.body": "grey",
    "rack.body": "grey",
  },
};

/** A rectangle with round corners, as `[x, z]` points. */
const rounded = (x0: number, z0: number, x1: number, z1: number, radius: number): [number, number][] => {
  const r = Math.max(0.01, Math.min(radius, (x1 - x0) / 2, (z1 - z0) / 2));
  const corners = [
    [x1 - r, z1 - r, 0],
    [x0 + r, z1 - r, 1],
    [x0 + r, z0 + r, 2],
    [x1 - r, z0 + r, 3],
  ] as const;
  return corners.flatMap(([x, z, quarter]) =>
    Array.from({ length: 6 }, (_, i): [number, number] => {
      const a = ((quarter + i / 5) * Math.PI) / 2;
      return [x + Math.cos(a) * r, z + Math.sin(a) * r];
    }),
  );
};

/** A pale slab with darker sides and a white road inlaid round its edge. */
const platform = (kit: Kit, width: number, depth: number, height: number, colour: string, square: boolean) => {
  const corner = (radius: number) => (square ? 0 : radius);
  const ground = mix(colour, "#ffffff", 0.4);
  // Everything stays at or under `height`, where lines and objects sit.
  kit.prism(mix(colour, "#6f8aa6", 0.3), rounded(0, 0, width, depth, corner(1.6)), 0, height - 0.08);
  // The paving, unedged so that each slab has one line round its top.
  kit.prism(ground, rounded(0.02, 0.02, width - 0.02, depth - 0.02, corner(1.58)), height - 0.1, height - 0.06, {
    edges: false,
  });
  const inlay = (colour: string, inset: number, y: number) => {
    const outline = rounded(inset, inset, width - inset, depth - inset, corner(1.8 - inset / 2));
    kit.prism(colour, outline, height - 0.1, y, { edges: false });
    kit.line([...outline, outline[0]!].map(([x, z]) => [x, y + 0.005, z]));
  };
  if (width < 7 || depth < 7) return;
  inlay("#ffffff", 0.45, height - 0.04);
  inlay(ground, 1.6, height - 0.02);
  // Lane markings.
  const mark = mix(colour, "#6f8aa6", 0.2);
  const y = height - 0.02;
  for (let x = 3; x < width - 3.5; x += 1.6) {
    for (const z of [1, depth - 1.05]) kit.box(mark, [x, y - 0.03, z - 0.02], [x + 0.7, y, z + 0.08], { edges: false });
  }
  for (let z = 3; z < depth - 3.5; z += 1.6) {
    for (const x of [1, width - 1.05]) kit.box(mark, [x - 0.02, y - 0.03, z], [x + 0.08, y, z + 0.7], { edges: false });
  }
};

export const minimal: Style = {
  traffic: (shown) => ({ kind: "packets", colour: shown.palette.yellow!, lift: 0.2 }),
  name: "minimal",
  theme: paper,
  models,
  // The cache's bolt and the bucket needn't stand as tall as the plain ones.
  footprints: {
    ...roomy,
    cache: { width: 12, depth: 6, height: 10 },
    bucket: { width: 10, depth: 10, height: 10 },
    "load-balancer": { width: 14, depth: 11, height: 6 },
  },
  finish(shown) {
    const solid = cel({ tones: [1, 0.9, 0.66], shadow: "#2a6ca8", warmShadow: "#b8620c" });
    const glow = cel({ tones: [1, 1, 1] });
    const glass = cel({ tones: [1, 0.95, 0.9], opacity: 0.4 });
    return {
      material: (surface) => ({ solid, glow, glass })[surface],
      ink: { colour: shown.outline, width: 1.1, fine: { colour: KERB, width: 1 } },
    };
  },
  platform(kit, { width, depth, height }, colour, _theme, node) {
    platform(kit, width, depth, height, colour, node.platformRadius !== undefined);
  },
  /** The plain cable, laid along a narrow white road. */
  cable(link, colour, shown) {
    const group = cable(link, colour);
    const path = bodyPath(link);
    // The road and its kerbs are the outer part: each keeps its own colour unless the Source sets one.
    const surface = outerLook(link, shown, { colour: "#ffffff", opacity: 1 });
    const kerb = outerLook(link, shown, { colour: KERB, opacity: 1 });
    const corners: number[] = [];
    const kerbs: number[] = [];
    const half = atThickness(0.55, linkLook(link).thickness);
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1]!, path[i]!];
      if (a.z !== b.z) continue;
      const [dx, dy] = [Math.sign(b.x - a.x), Math.sign(b.y - a.y)];
      // Ends reach past the corners so that they close.
      const [from, to] = [
        { x: a.x - dx * half, y: a.y - dy * half },
        { x: b.x + dx * half, y: b.y + dy * half },
      ];
      const at = (end: { x: number; y: number }, side: number) => [
        end.x - dy * half * side,
        a.z + 0.005,
        end.y + dx * half * side,
      ];
      corners.push(...at(from, 1), ...at(to, 1), ...at(to, -1), ...at(from, 1), ...at(to, -1), ...at(from, -1));
      for (const side of [1, -1])
        kerbs.push(
          ...at({ x: a.x + dx * half, y: a.y + dy * half }, side),
          ...at({ x: b.x - dx * half, y: b.y - dy * half }, side),
        );
    }
    if (corners.length && surface && kerb) {
      // The cable and its traffic sit just above the road.
      for (const child of group.children) child.position.y += 0.03;
      const road = new Mesh(
        new BufferGeometry().setAttribute("position", new Float32BufferAttribute(corners, 3)),
        new MeshBasicMaterial({
          color: surface.colour,
          opacity: surface.opacity,
          transparent: surface.opacity < 1,
          side: DoubleSide,
        }),
      );
      const edges = inkLines(kerbs, { colour: kerb.colour, opacity: kerb.opacity, width: 1 });
      // Not faces for a selection to repaint.
      road.userData.pulse = edges.userData.pulse = true;
      group.add(road, edges);
    }
    return group;
  },
};
