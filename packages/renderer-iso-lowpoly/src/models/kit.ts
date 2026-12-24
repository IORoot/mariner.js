/**
 * What the built-in models are written with: bevelled shapes placed in model
 * units (x right, y up, z towards the front, from the origin), painted per
 * vertex and merged, so that a model costs one draw call plus one per part.
 */
import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  Color,
  DataTexture,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  Shape,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { LowpolySkin } from "../glb.ts";

/** Hardware neutrals, the same in every theme. Everything else comes from the colour roles. */
export const DARK = "#232946";
export const METAL = "#d5dcf2";

export type Point = readonly [number, number, number];
export type Axis = "x" | "y" | "z";

/** A colour darkened towards `DARK` (negative `by`) or lightened towards white. */
export const shade = (colour: string, by: number) =>
  `#${new Color(colour).lerp(new Color(by < 0 ? DARK : "#ffffff"), Math.abs(by)).getHexString()}`;

interface Style {
  /** Unlit, at full brightness: lamps and glowing strips. */
  readonly glow?: boolean;
}

export interface Kit {
  /** A box between two corners, its edges bevelled by `bevel` units (0 for sharp). */
  box(colour: string, min: Point, max: Point, style?: Style & { bevel?: number }): void;
  /** A faceted cylinder about `axis`, its rims bevelled. */
  cylinder(
    colour: string,
    centre: Point,
    radius: number,
    length: number,
    style?: Style & { axis?: Axis; bevel?: number; sides?: number; scale?: Point; tilt?: number },
  ): void;
  /** A faceted solid of revolution about the upright axis: `profile` is `[radius, height]` pairs from `centre`. */
  lathe(
    colour: string,
    centre: Point,
    profile: readonly (readonly [number, number])[],
    style?: Style & { sides?: number; scale?: Point },
  ): void;
  /**
   * A flat outline pushed out from `from` to `to`, its edges bevelled. About `z`
   * the points are `[x, y]`; about `y` they are `[x, z]`, lying on the floor; about
   * `x` they are `[z, y]`.
   */
  prism(
    colour: string,
    points: readonly (readonly [number, number])[],
    from: number,
    to: number,
    style?: Style & { axis?: Axis; bevel?: number },
  ): void;
  /** A square beam `thickness` across from one point to another, at any angle. */
  strut(colour: string, from: Point, to: Point, thickness: number, style?: Style): void;
  /** A low-poly ball, squashed by `scale`. */
  ball(colour: string, centre: Point, radius: number, style?: Style & { scale?: Point }): void;
  /** A hoop about `axis`, or `arc` radians of one. */
  ring(
    colour: string,
    centre: Point,
    radius: number,
    tube: number,
    style?: Style & { axis?: Axis; arc?: number },
  ): void;
  /** A scrolling readout, `width` by `height`, facing out of the front. `name` is its part name, `screen:<name>`. */
  screen(name: string, colour: string, centre: Point, width: number, height: number): void;
  /**
   * An animated part, named `<kind>:<name>` (see `animate.ts`). It turns about
   * `pivot`; what `draw` places is in model units like everything else.
   * `userData` must be plain JSON.
   */
  part(name: string, pivot: Point, draw: (kit: Kit) => void, userData?: object): void;
}

/** Shared by every model. Three recompiles them if the renderer disposes of them. */
const LIT = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1 });
const GLOW = new MeshBasicMaterial({ vertexColors: true });

const screens = new Map<string, MeshBasicMaterial>();

/** Lines of made-up text in `colour` on dark glass, as a texture that can scroll. */
const screenMaterial = (colour: string) => {
  let material = screens.get(colour);
  if (material) return material;
  const [width, height] = [16, 32];
  const data = new Uint8Array(width * height * 4);
  const ink = new Color(colour).getHex(SRGBColorSpace);
  for (let y = 0; y < height; y++) {
    const line = y % 4 < 2 ? Math.floor(y / 4) : -1;
    // Lengths and indents that look like code, the same every time.
    const [from, to] = [2 + ((line * 5) % 3), 9 + ((line * 7) % 6)];
    for (let x = 0; x < width; x++) {
      const rgb = line >= 0 && x >= from && x < to ? ink : 0x10183a;
      data.set([(rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255, 255], (y * width + x) * 4);
    }
  }
  const map = new DataTexture(data, width, height);
  map.colorSpace = SRGBColorSpace;
  map.wrapT = RepeatWrapping;
  map.needsUpdate = true;
  material = new MeshBasicMaterial({ map });
  screens.set(colour, material);
  return material;
};

const painted = (geometry: BufferGeometry, colour: string) => {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  flat.deleteAttribute("uv");
  const { r, g, b } = new Color(colour);
  const count = flat.getAttribute("position").count;
  const colours = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colours.set([r, g, b], i * 3);
  return flat.setAttribute("color", new BufferAttribute(colours, 3));
};

const turned = (geometry: BufferGeometry, axis: Axis) => {
  if (axis === "x") geometry.rotateZ(-Math.PI / 2);
  if (axis === "z") geometry.rotateX(Math.PI / 2);
  return geometry;
};

const faceted = (profile: readonly (readonly [number, number])[], sides: number) => {
  const lathe = new LatheGeometry(
    profile.map(([x, y]) => new Vector2(x, y)),
    sides,
  );
  const flat = lathe.toNonIndexed();
  flat.computeVertexNormals();
  lathe.dispose();
  return flat;
};

/** Fills `into`, whose origin is at `pivot`, stretching model units by `scale`. */
const assemble = (into: Group, pivot: Point, scale: Point, draw: (kit: Kit) => void) => {
  const lit: BufferGeometry[] = [];
  const glow: BufferGeometry[] = [];
  const add = (geometry: BufferGeometry, colour: string, at: Point, style: Style) =>
    (style.glow ? glow : lit).push(
      painted(geometry, colour)
        .translate(at[0] - pivot[0], at[1] - pivot[1], at[2] - pivot[2])
        .scale(...scale),
    );
  const place = (object: Group | Mesh, at: Point) =>
    object.position.set((at[0] - pivot[0]) * scale[0], (at[1] - pivot[1]) * scale[1], (at[2] - pivot[2]) * scale[2]);

  const lathe: Kit["lathe"] = (
    colour,
    centre,
    profile,
    { sides = 16, scale: squash = [1, 1, 1] as Point, ...style } = {},
  ) => add(faceted(profile, sides).scale(...squash), colour, centre, style);

  draw({
    lathe,
    prism(colour, points, from, to, { axis = "z", bevel = 0.12, ...style } = {}) {
      // About y the outline is drawn upside down, then tipped forwards onto the floor.
      const flip = axis === "y" ? -1 : 1;
      const rim = Math.min(bevel, (to - from) / 2.5);
      const geometry = new ExtrudeGeometry(
        new Shape(points.map(([x, y]) => new Vector2(axis === "x" ? -x : x, y * flip))),
        {
          depth: to - from - 2 * rim,
          bevelEnabled: rim > 0,
          bevelThickness: rim,
          bevelSize: rim,
          bevelOffset: -rim,
          bevelSegments: 1,
        },
      ).translate(0, 0, from + rim);
      if (axis === "y") geometry.rotateX(-Math.PI / 2);
      if (axis === "x") geometry.rotateY(Math.PI / 2);
      add(geometry, colour, [0, 0, 0], style);
    },
    box(colour, min, max, { bevel = 0.12, ...style } = {}) {
      const [w, h, d] = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
      const radius = Math.min(bevel, w / 2.5, h / 2.5, d / 2.5);
      // Only the big shapes are worth a second step round their edges.
      const geometry = bevel
        ? new RoundedBoxGeometry(w, h, d, radius > 0.25 ? 2 : 1, radius)
        : new BoxGeometry(w, h, d);
      add(geometry, colour, [min[0] + w / 2, min[1] + h / 2, min[2] + d / 2], style);
    },
    cylinder(
      colour,
      centre,
      radius,
      length,
      { axis = "y", bevel = 0.15, sides = 16, scale: squash, tilt, ...style } = {},
    ) {
      const rim = Math.min(bevel, radius / 2, length / 2.5);
      const half = length / 2;
      const profile = [
        [0, -half],
        [radius - rim, -half],
        [radius, rim - half],
        [radius, half - rim],
        [radius - rim, half],
        [0, half],
      ];
      const geometry = turned(faceted(profile as [number, number][], sides), axis);
      if (squash) geometry.scale(...squash);
      // Leans about x: a negative tilt turns what faces the front upwards.
      if (tilt) geometry.rotateX(tilt);
      add(geometry, colour, centre, style);
    },
    strut(colour, from, to, thickness, style = {}) {
      const along = new Vector3(...to).sub(new Vector3(...from));
      const geometry = new BoxGeometry(thickness, along.length(), thickness);
      geometry.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.normalize()));
      const middle = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2] as const;
      add(geometry, colour, middle, style);
    },
    ball(colour, centre, radius, { scale: squash = [1, 1, 1] as Point, ...style } = {}) {
      add(new IcosahedronGeometry(radius, 2).scale(...squash), colour, centre, style);
    },
    ring(colour, centre, radius, tube, { axis = "y", arc = 2 * Math.PI, ...style } = {}) {
      // A torus faces +z to begin with.
      const hoop = new TorusGeometry(radius, tube, 6, Math.ceil((20 * arc) / (2 * Math.PI)), arc);
      if (axis === "y") hoop.rotateX(Math.PI / 2);
      if (axis === "x") hoop.rotateY(Math.PI / 2);
      add(hoop, colour, centre, style);
    },
    screen(name, colour, centre, width, height) {
      const mesh = new Mesh(new PlaneGeometry(width, height).scale(...scale), screenMaterial(colour));
      mesh.name = `screen:${name}`;
      place(mesh, centre);
      into.add(mesh);
    },
    part(name, at, drawPart, userData = {}) {
      const part = new Group();
      part.name = name;
      Object.assign(part.userData, userData);
      place(part, at);
      assemble(part, at, scale, drawPart);
      into.add(part);
    },
  });

  for (const [geometries, material] of [
    [lit, LIT],
    [glow, GLOW],
  ] as const) {
    if (geometries.length === 0) continue;
    into.add(new Mesh(mergeGeometries(geometries), material));
    for (const geometry of geometries) geometry.dispose();
  }
};

/**
 * A skin from a model drawn `[width, height, depth]` units big. Each colouring
 * is built once; every node then gets a copy sharing its geometry.
 */
export const model = (
  [width, height, depth]: Point,
  draw: (kit: Kit, colours: { readonly body: string; readonly accent: string; readonly light: string }) => void,
): LowpolySkin => {
  const built = new Map<string, Group>();
  return (size, colours) => {
    const key = JSON.stringify([size, colours]);
    let template = built.get(key);
    if (!template) {
      const { body = METAL, accent = DARK, light = "#3ddc84" } = colours;
      template = new Group();
      const scale = [size.width / width, size.height / height, size.depth / depth] as const;
      assemble(template, [0, 0, 0], scale, (kit) => draw(kit, { body, accent, light }));
      built.set(key, template);
    }
    return template.clone();
  };
};
