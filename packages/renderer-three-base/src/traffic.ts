/**
 * What moves along a line to show which way it flows: a ribbon over the path,
 * patterned by a shader, so that any number of pulses costs one draw call.
 * Hidden until the clock first moves it, so a still diagram has none.
 *
 * An SVG can't hold a shader, so `svg-traffic.ts` draws each kind's pattern again, as shapes. Change the
 * pattern in the shader and it has to change there too.
 */
import { DEFAULT_THICKNESS, linkLook, type MapLink, type Position, type Traffic, UNIT_PX } from "@mariner/core";
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial } from "three";
import type { Animate } from "./clock.ts";

export interface TrafficLook {
  readonly kind: Traffic;
  /** CSS hex. */
  readonly colour: string;
  /** What a gradient flows to and from; white if absent. */
  readonly second?: string;
  /** Times the usual size. */
  readonly width?: number;
  /** Units above the ground the line lies on: enough to clear a raised line. */
  readonly lift?: number;
}

/** Pixels: a square is 2 by 2 CSS px at zoom 1, and the band has this many lanes of them, touching. */
const PIXEL_SQUARE = 2 / UNIT_PX;
const PIXEL_LANES = 4;

/** By kind: the ribbon's width in units, units per second, and the pattern's length in units. */
export const KINDS: Readonly<Record<Exclude<Traffic, "none">, { width: number; speed: number; every: number }>> = {
  pulses: { width: 0.6, speed: 8, every: 4 },
  comet: { width: 0.6, speed: 14, every: Infinity },
  gradient: { width: 0.35, speed: 6, every: 10 },
  dashes: { width: 0.25, speed: 3, every: 2 },
  packets: { width: 1.2, speed: 5, every: 7 },
  chevrons: { width: 1.3, speed: 4, every: 3 },
  dots: { width: 0.8, speed: 6, every: 2.5 },
  // Pixels set their own repeat (the whole path, in whole squares) and their own width (see PIXEL_*).
  pixels: { width: PIXEL_SQUARE * PIXEL_LANES, speed: 4, every: 0 },
};
const ORDER = Object.keys(KINDS);
/**
 * What each kind's pattern is made of, for the shader and for `svg-traffic.ts`. Lengths along the line are in units,
 * and those across it are parts of half the ribbon's width.
 */
export const PATTERN = {
  pulse: 1.3,
  dash: 1.2,
  /** A box, and the lighter one inside it. */
  packet: { length: 1.4, from: 0.25, to: 1.15, across: 0.65, dark: 0.45 },
  chevron: 0.8,
  /** Where a dot starts to fade out, as a part of its radius. */
  dot: 0.85,
  /** The tail narrows from the ribbon's width to `narrow` of it. */
  comet: { tail: 9, head: 0.8, narrow: 0.35 },
  /** The faintest a lane and a square can be, and the slowest a lane, as a part of the usual. */
  pixel: { lane: 0.35, square: 0.6, slow: 0.5 },
  /** What `hash` makes its fractions out of. */
  hash: [12.9898, 78.233, 43758.5453],
} as const;

/** As GLSL writes a float: never without a point. */
const float = (value: number) => (Number.isInteger(value) ? value.toFixed(1) : String(value));

const { packet, comet, pixel, hash } = PATTERN;
const material = (
  kind: keyof typeof KINDS,
  { colour, second = "#ffffff" }: TrafficLook,
  half: number,
  repeat: number,
  lanes: number,
  cells: number,
) =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    uniforms: {
      time: { value: 0 },
      colour: { value: new Color(colour) },
      second: { value: new Color(second) },
      kind: { value: ORDER.indexOf(kind) },
      speed: { value: KINDS[kind].speed },
      repeat: { value: repeat },
      reach: { value: half },
      lanes: { value: lanes },
      cells: { value: cells },
    },
    vertexShader: `
      attribute float flow;
      attribute float across;
      varying float vFlow;
      varying float vAcross;
      void main() {
        vFlow = flow;
        vAcross = across;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    // `flow` grows the way the traffic goes.
    fragmentShader: `
      uniform float time, speed, repeat, reach, lanes, cells;
      uniform int kind;
      uniform vec3 colour, second;
      varying float vFlow;
      varying float vAcross;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(${hash[0]}, ${hash[1]}))) * ${hash[2]}); }
      void main() {
        // A pixel lane has its own speed, fixed by its index.
        float lane = floor(clamp((vAcross * 0.5 + 0.5) * lanes, 0.0, lanes - 1.0));
        float rate = kind == 7 ? speed * (${float(pixel.slow)} + hash(vec2(lane, 0.0))) : speed;
        float x = mod(vFlow - time * rate, repeat);
        float side = abs(vAcross);
        float alpha = 1.0;
        vec3 paint = colour;
        if (kind == 0) alpha = step(x, ${float(PATTERN.pulse)});
        else if (kind == 1) {
          float behind = mod(time * speed - vFlow, repeat);
          alpha = behind < ${float(comet.tail)} ? 1.0 - behind / ${float(comet.tail)} : 0.0;
          paint = mix(colour, second, step(behind, ${float(comet.head)}));
          if (side > mix(${float(comet.narrow)}, 1.0, alpha)) alpha = 0.0;
        }
        else if (kind == 2) paint = mix(colour, second, 0.5 + 0.5 * sin(x / repeat * 6.28318));
        else if (kind == 3) alpha = step(x, ${float(PATTERN.dash)});
        else if (kind == 4) {
          alpha = step(x, ${float(packet.length)});
          if (side > ${float(packet.across)} || x < ${float(packet.from)} || x > ${float(packet.to)}) paint = mix(colour, vec3(0.0), ${float(packet.dark)});
        }
        else if (kind == 5) alpha = step(mod(vFlow - time * speed + side * reach, repeat), ${float(PATTERN.chevron)});
        else if (kind == 6) alpha = 1.0 - smoothstep(${float(PATTERN.dot)}, 1.0, length(vec2(x - repeat * 0.5, vAcross * reach)) / reach);
        else {
          // A square per cell, with no gap to its neighbours; each lane and square has its own opacity.
          float cell = repeat / cells;
          float laneOpacity = mix(${float(pixel.lane)}, 1.0, hash(vec2(lane, 1.0)));
          float squareOpacity = mix(${float(pixel.square)}, 1.0, hash(vec2(lane, floor(x / cell))));
          alpha = laneOpacity * squareOpacity;
        }
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(paint, alpha);
        #include <colorspace_fragment>
      }`,
  });

/** How much wider a line's traffic is for its thickness: the square root, so thin and thick lines sit near 0.7 and 1.5. */
const thicknessWidth = (thickness: number) => Math.sqrt(thickness / DEFAULT_THICKNESS);

/** The traffic of a link: none on a line without arrows, unless the text asks for some. */
export const traffic = (link: MapLink, look: TrafficLook): Mesh | undefined => {
  const shape = linkLook(link);
  const kind = link.traffic ?? (!shape.start && !shape.end ? "none" : look.kind);
  if (kind === "none") return;
  const legs = link.path.slice(1).map((to, i) => {
    const from = link.path[i]!;
    const d = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
    return { from, d, length: Math.abs(d.x) + Math.abs(d.y) + Math.abs(d.z) };
  });
  const total = legs.reduce((sum, leg) => sum + leg.length, 0);
  if (!total) return;

  // Two-way lines carry a narrower stream each way, side by side.
  const both = shape.start && shape.end;
  const pixels = kind === "pixels";
  const width =
    link.trafficWidth ??
    (pixels
      ? KINDS.pixels.width
      : KINDS[kind].width * (look.width ?? 1) * thicknessWidth(shape.thickness) * (both ? 0.6 : 1));
  const half = width / 2;
  const lift = look.lift ?? 0.05;
  const corners: number[] = [];
  const flows: number[] = [];
  const sides: number[] = [];
  for (const way of both ? [1, -1] : [1]) {
    const shift = both ? way * half : 0;
    let gone = 0;
    for (const { from, d, length } of legs) {
      if (!length) continue;
      const dir = { x: d.x / length, y: d.y / length, z: d.z / length };
      // Across the leg, on the ground; a climbing leg is drawn facing x.
      const across: Position = dir.z ? { x: 1, y: 0, z: 0 } : { x: -dir.y, y: dir.x, z: 0 };
      const vertex = (end: 0 | 1, side: -1 | 1) => {
        const s = end * length;
        const out = shift + side * half;
        // Map x, y, z are three x, z, y.
        corners.push(
          from.x + dir.x * s + across.x * out,
          from.z + dir.z * s + lift,
          from.y + dir.y * s + across.y * out,
        );
        flows.push(way === 1 ? gone + s : total - gone - s);
        sides.push(side);
      };
      // `svg-traffic.ts` counts on this order.
      for (const [end, side] of [
        [0, 1],
        [1, 1],
        [1, -1],
        [0, 1],
        [1, -1],
        [0, -1],
      ] as const)
        vertex(end, side);
      gone += length;
    }
  }
  const geometry = new BufferGeometry()
    .setAttribute("position", new Float32BufferAttribute(corners, 3))
    .setAttribute("flow", new Float32BufferAttribute(flows, 1))
    .setAttribute("across", new Float32BufferAttribute(sides, 1));
  // A whole number of repeats, so that the pattern loops without a jump.
  const every = KINDS[kind].every;
  const lanes = pixels ? PIXEL_LANES : 1;
  const cells = pixels ? Math.max(1, Math.round(total / PIXEL_SQUARE)) : 1;
  const repeat = pixels
    ? total
    : every === Infinity
      ? total + comet.tail
      : total / Math.max(1, Math.round(total / every));
  const shader = material(kind, look, half, repeat, lanes, cells);
  const mesh = new Mesh(geometry, shader);
  mesh.renderOrder = 2;
  mesh.visible = false;
  mesh.raycast = () => {};
  mesh.userData.pulse = mesh.userData.traffic = true;
  mesh.userData.animate = ((seconds) => {
    mesh.visible = true;
    shader.uniforms.time!.value = seconds;
  }) satisfies Animate;
  return mesh;
};
