/** Fine pencil on white: each thing a specimen under glass, on a shaded plinth. */
import { atThickness, linkLook } from "@mariner/core";
import { cable, type OuterLook, outerLook, bodyPath } from "@mariner/renderer-three-base";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial } from "three";
import { inkLines } from "../../kit.ts";
import { shell } from "../../shaders.ts";
import type { Style } from "../../style.ts";
import { mix, theme, type PaletteName } from "../../themes.ts";
import { hexagon, LEAD, loop, PAPER, shade, stipple } from "./case.ts";
import { miniature } from "./gadgets.ts";
import { models } from "./models.ts";
import { graphite, pane } from "./pencil.ts";

const INK = "#635a50";

const palette: Record<PaletteName, string> = {
  black: "#3a3634",
  "dark-blue": "#506a80",
  "dark-purple": "#705f7e",
  "dark-green": "#567058",
  brown: "#96775a",
  "dark-grey": "#69635d",
  grey: "#c9c6c0",
  white: "#f2efe6",
  red: "#c9766a",
  orange: "#d79c66",
  yellow: "#d6b970",
  green: "#93bb98",
  blue: "#92c4d2",
  lavender: "#b4aecb",
  pink: "#dca0a2",
  peach: "#e2a68c",
  teal: "#85bdb4",
};

/** The tint of each type's case. */
const tints: Record<string, PaletteName> = {
  server: "green",
  vm: "blue",
  container: "yellow",
  function: "peach",
  database: "yellow",
  cache: "pink",
  bucket: "green",
  queue: "blue",
  "load-balancer": "green",
  firewall: "peach",
  router: "blue",
  switch: "yellow",
  gateway: "pink",
  dns: "peach",
  cdn: "blue",
  cloud: "blue",
  user: "peach",
  client: "yellow",
  laptop: "green",
  phone: "pink",
};

export const cabinet = theme({
  name: "cabinet",
  background: "#fdfdfb",
  outline: INK,
  text: "#35302b",
  textBackground: "#ffffff",
  palette,
  roles: {
    body: "green",
    accent: "dark-grey",
    light: "white",
    link: "dark-grey",
    highlight: "red",
    ...Object.fromEntries(
      Object.entries(tints).flatMap(([type, tint]) => [
        [`${type}.body`, tint],
        [`${type}.accent`, "dark-grey"],
        [`${type}.light`, "white"],
      ]),
    ),
    "zone.body": "yellow",
    "region.body": "blue",
    "vpc.body": "green",
    "subnet.body": "white",
    "cluster.body": "peach",
    "rack.body": "lavender",
  },
});

/** Narrow glass tubing under the flat runs of a line: a white bore with pencilled sides. */
const tubing = (link: Parameters<typeof cable>[0], outer: OuterLook | undefined) => {
  const path = bodyPath(link);
  const half = atThickness(0.42, linkLook(link).thickness);
  const corners: number[] = [];
  const sides: number[] = [];
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1]!, path[i]!];
    if (a.z !== b.z) continue;
    const [dx, dy] = [Math.sign(b.x - a.x), Math.sign(b.y - a.y)];
    const at = (end: { x: number; y: number }, reach: number, side: number) => [
      end.x + dx * reach - dy * half * side,
      a.z + 0.04,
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
    for (const side of [1, -1]) sides.push(...at(a, half, side), ...at(b, -half, side));
  }
  if (!corners.length) return [];
  const bore = new Mesh(
    new BufferGeometry().setAttribute("position", new Float32BufferAttribute(corners, 3)),
    new MeshBasicMaterial({ color: "#ffffff", side: DoubleSide }),
  );
  bore.userData.pulse = true;
  if (!outer) return [bore];
  const edges = inkLines(sides, { colour: outer.colour, opacity: outer.opacity, width: 1, wobble: 0.02 });
  // Not faces for a selection to repaint.
  edges.userData.pulse = true;
  return [bore, edges];
};

export const specimen: Style = {
  traffic: (shown) => ({ kind: "pulses", colour: shown.palette["dark-blue"]!, width: 1.1, lift: 0.3 }),
  name: "specimen",
  theme: cabinet,
  models,
  // Under glass like the rest, but clear, with room round it for the case and under it for the plinth.
  mounted: {
    model: (gadget) => miniature(gadget, { clear: true }),
    lift: 2.1,
    footprint: ({ width, depth, height }) => {
      const roomier = (side: number) => Math.min(side + 2, Math.floor(side * 1.5));
      return { width: roomier(width), depth: roomier(depth), height: height + 3 };
    },
  },
  // Room in the low ones for a case above the plinth.
  footprints: {
    server: { width: 5, depth: 6, height: 11 },
    vm: { width: 8, depth: 8, height: 10 },
    container: { width: 10, depth: 5, height: 8 },
    queue: { width: 14, depth: 5, height: 7 },
    "load-balancer": { width: 14, depth: 11, height: 8 },
    cache: { width: 10, depth: 6, height: 14 },
    bucket: { width: 10, depth: 10, height: 11 },
    switch: { width: 14, depth: 6, height: 7 },
    firewall: { width: 11, depth: 3, height: 9 },
    // Room round the newer, smaller things for their cases.
    nas: { width: 12, depth: 8, height: 10 },
    "wifi-hotspot": { width: 7, depth: 7, height: 10 },
    camera: { width: 8, depth: 8, height: 12 },
    tv: { width: 14, depth: 3, height: 12 },
    tablet: { width: 10, depth: 3, height: 13 },
    lightbulb: { width: 6, depth: 6, height: 12 },
    "power-strip": { width: 12, depth: 4, height: 6 },
    speaker: { width: 7, depth: 7, height: 13 },
    modem: { width: 9, depth: 7, height: 7 },
    "access-point": { width: 10, depth: 10, height: 7 },
    "patch-panel": { width: 14, depth: 4, height: 8 },
    ups: { width: 8, depth: 10, height: 12 },
    printer: { width: 12, depth: 10, height: 11 },
    "cell-tower": { width: 12, depth: 12, height: 18 },
    "satellite-dish": { width: 10, depth: 10, height: 13 },
    "desk-phone": { width: 10, depth: 9, height: 8 },
    "iot-hub": { width: 8, depth: 8, height: 8 },
    "games-console": { width: 12, depth: 10, height: 8 },
    "printer-3d": { width: 12, depth: 12, height: 15 },
    "laser-cutter": { width: 14, depth: 11, height: 10 },
    vpn: { width: 10, depth: 8, height: 14 },
    proxy: { width: 12, depth: 10, height: 12 },
    tunnel: { width: 14, depth: 10, height: 11 },
  },
  finish() {
    const solid = graphite();
    const glow = new MeshBasicMaterial({
      vertexColors: true,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const glass = pane();
    return {
      material: (surface) => ({ solid, glow, glass })[surface],
      ink: { colour: INK, width: 1.15, wobble: 0.015, fine: { colour: "#564d44", width: 0.9 } },
      shell: shell(INK, 0.05),
    };
  },
  /** A broad shallow plinth: dense graphite sides and a pale, stippled top. */
  platform(kit, { width, depth, height }, colour) {
    shade(kit, 0, 0, depth);
    kit.box(mix(colour, LEAD, 0.66), [0, 0, 0], [width, height - 0.15, depth]);
    kit.box(mix(colour, "#ffffff", 0.62), [0, height - 0.15, 0], [width, height, depth]);
    const y = height + 0.01;
    loop(kit, 0.35, 0.35, width - 0.35, depth - 0.35, y);
    loop(kit, 0.65, 0.65, width - 0.65, depth - 0.65, y);
    stipple(kit, 0.8, 0.8, width - 0.8, depth - 0.8, y, Math.round(width * depth * 0.045));
    // The paper's edge, hatched just inside the border.
    for (let x = 1; x < width - 1; x += 0.45)
      kit.line([
        [x, y, depth - 0.7],
        [x + 0.25, y, depth - 1.15],
      ]);
    for (let z = 1; z < depth - 1; z += 0.45)
      kit.line([
        [width - 0.7, y, z],
        [width - 1.15, y, z + 0.25],
      ]);
    hexagon(kit, width - 2, (height - 0.15) / 2, depth + 0.03, Math.min(0.42, height * 0.36));
  },
  cable(link, colour, shown) {
    const group = cable(link, colour);
    const under = tubing(link, outerLook(link, shown, { colour: INK, opacity: 1 }));
    if (under.length) for (const child of group.children) child.position.y += 0.06;
    group.add(...under);
    return group;
  },
};
