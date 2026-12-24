/**
 * What every style's models are written with: shapes placed in model units
 * (x right, y up, z towards the front, from the footprint's back left corner),
 * painted per vertex and merged, so that a model costs a few draw calls. The
 * style decides the materials and whether edges are inked.
 */
import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  EdgesGeometry,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  type Material,
  Mesh,
  type Object3D,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type Point = readonly [number, number, number];
export type Axis = "x" | "y" | "z";
/** `solid` is lit or shaded by the style, `glow` is full brightness, `glass` see-through. */
export type Surface = "solid" | "glow" | "glass";

export interface Options {
  readonly surface?: Surface;
  /** False leaves this shape's edges uninked. */
  readonly edges?: boolean;
  /** The colour shades into `colour` from one side of the shape to the other, the way `along` points. */
  readonly fade?: { readonly colour: string; readonly along: Point };
}

export interface Ink {
  readonly colour: string;
  /** In rendered px (about 2 per CSS px on a sharp screen). */
  readonly width: number;
  /** Units the line strays by, for a hand-drawn look. Default 0. */
  readonly wobble?: number;
  /** Times each line is drawn over. Default 1. */
  readonly passes?: number;
  /** How solid the line is, from 0 to 1. Default 1. */
  readonly opacity?: number;
  /** For `line`'s detail, if it is to be thinner or paler than the edges. */
  readonly fine?: { readonly colour: string; readonly width: number };
}

/**
 * `spin` turns about the upright axis through `pivot`, `roll` about the axis
 * towards the front, `bob` rises and falls, `slide` travels `by` over and over,
 * `throb` swells and shrinks, `blink` comes and goes, `sweep` turns to and fro.
 */
export type Motion = "spin" | "roll" | "bob" | "slide" | "throb" | "blink" | "sweep";

export interface Kit {
  /** A box between two corners; `bevel` rounds its edges by that many units (default the style's). */
  box(colour: string, min: Point, max: Point, options?: Options & { bevel?: number }): void;
  /** Any other shape, with normals, placed already. It is the kit's to dispose of. */
  mesh(colour: string, geometry: BufferGeometry, options?: Options): void;
  /** About `axis`, centred on `centre`; `top` is the far end's radius (0 makes a cone). */
  cylinder(
    colour: string,
    centre: Point,
    radius: number,
    length: number,
    options?: Options & { axis?: Axis; sides?: number; top?: number },
  ): void;
  sphere(colour: string, centre: Point, radius: number, options?: Options & { scale?: Point; detail?: number }): void;
  /** A solid of revolution about the upright axis: `profile` is `[radius, height]` pairs from `centre`. */
  lathe(
    colour: string,
    centre: Point,
    profile: readonly (readonly [number, number])[],
    options?: Options & { sides?: number },
  ): void;
  /** An upright prism: `outline` is `[x, z]` corners in order, from `bottom` to `top`. */
  prism(
    colour: string,
    outline: readonly (readonly [number, number])[],
    bottom: number,
    top: number,
    options?: Options,
  ): void;
  torus(colour: string, centre: Point, radius: number, thickness: number, options?: Options & { axis?: Axis }): void;
  /** An outline extruded across: `[x, y]` corners along z, or `[z, y]` corners along x. */
  slab(
    colour: string,
    outline: readonly (readonly [number, number])[],
    from: number,
    to: number,
    options?: Options & { axis?: "x" | "z" },
  ): void;
  /** The convex solid with `points` as its corners. */
  hull(colour: string, points: readonly Point[], options?: Options): void;
  /** A round pipe or wire through `points`. */
  tube(colour: string, points: readonly Point[], radius: number, options?: Options): void;
  /** A line of ink through `points`, for detail drawn on a surface. Nothing without ink. */
  line(points: readonly Point[]): void;
  /** What `draw` adds moves as one, about `pivot`. */
  animate(motion: Motion, pivot: Point, draw: (kit: Kit) => void, options?: { period?: number; by?: Point }): void;
}

export interface Finish {
  material(surface: Surface): Material;
  readonly ink?: Ink | undefined;
  /** Default bevel of boxes, in units. */
  readonly bevel?: number;
  /** Edges sharper than this many degrees are inked (default 25). */
  readonly crease?: number;
  /** Drawn behind solids to outline the silhouettes of round shapes, which have no edges. */
  readonly shell?: Material | undefined;
}

const SURFACES: readonly Surface[] = ["solid", "glow", "glass"];

/** The same numbers every run, so that a wobbly line stays put between draws. */
const noise = (seed: number) => {
  const value = Math.sin(seed * 127.1) * 43758.5453;
  return (value - Math.floor(value)) * 2 - 1;
};

/** Segments as flat `x,y,z` pairs, drawn by hand if the ink says. */
const strokes = (segments: readonly number[], { wobble = 0, passes = 1 }: Ink): number[] => {
  if (!wobble) return [...segments];
  const out: number[] = [];
  let seed = 1;
  for (let pass = 0; pass < passes; pass++) {
    for (let i = 0; i < segments.length; i += 6) {
      const a = new Vector3(...(segments.slice(i, i + 3) as [number, number, number]));
      const b = new Vector3(...(segments.slice(i + 3, i + 6) as [number, number, number]));
      const pieces = Math.max(1, Math.round(a.distanceTo(b) / 1.5));
      let from = a.clone();
      for (let k = 1; k <= pieces; k++) {
        const to = a.clone().lerp(b, k / pieces);
        to.x += noise(seed++) * wobble;
        to.y += noise(seed++) * wobble;
        to.z += noise(seed++) * wobble;
        out.push(from.x, from.y, from.z, to.x, to.y, to.z);
        from = to;
      }
    }
  }
  return out;
};

/** Ink over flat `x,y,z` pairs of segments, drawn by hand if the ink says. Never picked. Each call gives another such object. */
const inkings = (
  segments: readonly number[],
  ink: Ink,
  { colour, width } = ink as { colour: string; width: number },
) => {
  const geometry = new LineSegmentsGeometry().setPositions(strokes(segments, ink));
  const opacity = ink.opacity ?? 1;
  const material = new LineMaterial({ color: colour, linewidth: width, opacity, transparent: opacity < 1 });
  return () => {
    const lines = new LineSegments2(geometry, material);
    // Picking is by the surfaces; a line would take what is behind it.
    lines.raycast = () => {};
    return lines;
  };
};

/** One object of `inkings`. */
export const inkLines = (...ink: Parameters<typeof inkings>) => inkings(...ink)();

/** Builds what `draw` adds into an object, in the finish's materials and ink. */
export const build = (finish: Finish, draw: (kit: Kit) => void): Group => mould(finish, draw)();

/**
 * `build` for something drawn many times over: each call gives another object,
 * which moves by itself but shares its shapes and materials with the others.
 */
export const mould = (finish: Finish, draw: (kit: Kit) => void): (() => Group) => {
  const parts: Record<Surface, BufferGeometry[]> = { solid: [], glow: [], glass: [] };
  const inked: number[] = [];
  const drawn: number[] = [];
  /** Each makes one part of the object. */
  const pieces: (() => Object3D)[] = [];

  const add = (colour: string, shape: BufferGeometry, { surface = "solid", edges = true, fade }: Options = {}) => {
    const geometry = shape.index ? shape.toNonIndexed() : shape;
    if (geometry !== shape) shape.dispose();
    geometry.deleteAttribute("uv");
    if (finish.ink && edges) {
      const outline = new EdgesGeometry(geometry, finish.crease ?? 25);
      inked.push(...(outline.getAttribute("position").array as Float32Array));
      outline.dispose();
    }
    const paint = new Color(colour);
    const count = geometry.getAttribute("position").count;
    const colours = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) paint.toArray(colours, i * 3);
    if (fade) shade(geometry, colours, new Color(fade.colour), new Vector3(...fade.along));
    geometry.setAttribute("color", new BufferAttribute(colours, 3));
    parts[surface].push(geometry);
  };

  const shade = (geometry: BufferGeometry, colours: Float32Array, to: Color, way: Vector3) => {
    const position = geometry.getAttribute("position");
    const reach = Array.from(
      { length: position.count },
      (_, i) => way.x * position.getX(i) + way.y * position.getY(i) + way.z * position.getZ(i),
    );
    const [low, high] = [Math.min(...reach), Math.max(...reach)];
    const from = new Color().fromArray(colours);
    const paint = new Color();
    reach.forEach((at, i) => {
      paint
        .copy(from)
        .lerp(to, (at - low) / (high - low || 1))
        .toArray(colours, i * 3);
    });
  };

  const along = (geometry: BufferGeometry, axis: Axis) => {
    if (axis === "x") geometry.rotateZ(-Math.PI / 2);
    if (axis === "z") geometry.rotateX(Math.PI / 2);
    return geometry;
  };

  const kit: Kit = {
    mesh: add,
    box(colour, min, max, options = {}) {
      const [w, h, d] = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
      const bevel = Math.min(options.bevel ?? finish.bevel ?? 0, w / 2.1, h / 2.1, d / 2.1);
      const geometry = bevel > 0.01 ? new RoundedBoxGeometry(w, h, d, 2, bevel) : new BoxGeometry(w, h, d);
      add(colour, geometry.translate(min[0] + w / 2, min[1] + h / 2, min[2] + d / 2), options);
    },
    cylinder(colour, centre, radius, length, options = {}) {
      const geometry = new CylinderGeometry(options.top ?? radius, radius, length, options.sides ?? 24);
      add(colour, along(geometry, options.axis ?? "y").translate(...centre), options);
    },
    sphere(colour, centre, radius, options = {}) {
      const geometry = new IcosahedronGeometry(radius, options.detail ?? 2);
      add(colour, geometry.scale(...(options.scale ?? [1, 1, 1])).translate(...centre), options);
    },
    lathe(colour, centre, profile, options = {}) {
      const geometry = new LatheGeometry(
        profile.map(([r, y]) => new Vector2(r, y)),
        options.sides ?? 24,
      );
      add(colour, geometry.translate(...centre), options);
    },
    prism(colour, outline, bottom, top, options) {
      // Drawn in x, -z and then laid down, which keeps the extrusion upwards.
      const shape = new Shape(outline.map(([x, z]) => new Vector2(x, -z)));
      const geometry = new ExtrudeGeometry(shape, { depth: top - bottom, bevelEnabled: false });
      add(colour, geometry.rotateX(-Math.PI / 2).translate(0, bottom, 0), options);
    },
    slab(colour, outline, from, to, options = {}) {
      const shape = new Shape(outline.map(([u, v]) => new Vector2(u, v)));
      const geometry = new ExtrudeGeometry(shape, { depth: to - from, bevelEnabled: false });
      if (options.axis === "x") geometry.rotateY(-Math.PI / 2).translate(to, 0, 0);
      else geometry.translate(0, 0, from);
      add(colour, geometry, options);
    },
    hull(colour, points, options) {
      add(colour, new ConvexGeometry(points.map((point) => new Vector3(...point))), options);
    },
    torus(colour, centre, radius, thickness, options = {}) {
      const geometry = new TorusGeometry(radius, thickness, 8, 32).rotateX(Math.PI / 2);
      add(colour, along(geometry, options.axis ?? "y").translate(...centre), { edges: false, ...options });
    },
    tube(colour, points, radius, options) {
      const curve = new CatmullRomCurve3(
        points.map((point) => new Vector3(...point)),
        false,
        "catmullrom",
        0.1,
      );
      add(colour, new TubeGeometry(curve, points.length * 8, radius, 8), { edges: false, ...options });
    },
    line(points) {
      for (let i = 1; i < points.length; i++) drawn.push(...points[i - 1]!, ...points[i]!);
    },
    animate(motion, pivot, moving, { period = 2, by = [1, 0, 0] } = {}) {
      const cast = mould(finish, moving);
      pieces.push(() => {
        const part = cast();
        const holder = new Group();
        part.position.set(-pivot[0], -pivot[1], -pivot[2]);
        holder.position.set(...pivot);
        holder.add(part);
        holder.userData.animate = (seconds: number) => {
          const turn = (seconds / period) % 1;
          if (motion === "spin") holder.rotation.y = turn * Math.PI * 2;
          else if (motion === "roll") holder.rotation.z = -turn * Math.PI * 2;
          else if (motion === "bob") holder.position.y = pivot[1] + Math.sin(turn * Math.PI * 2) * 0.25;
          else if (motion === "slide")
            holder.position.set(pivot[0] + by[0] * turn, pivot[1] + by[1] * turn, pivot[2] + by[2] * turn);
          else if (motion === "throb") holder.scale.setScalar(1 + Math.sin(turn * Math.PI * 2) * 0.1);
          else if (motion === "sweep") holder.rotation.y = Math.sin(turn * Math.PI * 2) * 0.5;
          else holder.visible = turn < 0.6;
        };
        return holder;
      });
    },
  };
  draw(kit);

  for (const surface of SURFACES) {
    if (!parts[surface].length) continue;
    const [geometry, material, { shell }] = [mergeGeometries(parts[surface])!, finish.material(surface), finish];
    pieces.push(() => {
      const mesh = new Mesh(geometry, material);
      mesh.castShadow = surface === "solid";
      mesh.receiveShadow = surface !== "glass";
      mesh.userData.glass = surface === "glass";
      return mesh;
    });
    if (surface === "solid" && shell) {
      pieces.push(() => {
        const behind = new Mesh(geometry, shell);
        behind.raycast = () => {};
        return behind;
      });
    }
    for (const geometry of parts[surface]) geometry.dispose();
  }
  const { ink } = finish;
  if (ink && inked.length) pieces.push(inkings(inked, ink));
  if (ink && drawn.length) pieces.push(inkings(drawn, ink, ink.fine));
  return () => {
    const group = new Group();
    for (const piece of pieces) group.add(piece());
    return group;
  };
};

/** A kit that draws `scale` times as large, moved to `at`: for a drawing made in its own units. */
export const placed = (kit: Kit, scale: number, [ox, oy, oz]: Point): Kit => {
  const p = ([x, y, z]: Point): Point => [x * scale + ox, y * scale + oy, z * scale + oz];
  const n = (value: number) => value * scale;
  return {
    box: (colour, min, max, options = {}) =>
      kit.box(colour, p(min), p(max), options.bevel === undefined ? options : { ...options, bevel: n(options.bevel) }),
    mesh: (colour, geometry, options) =>
      kit.mesh(colour, geometry.scale(scale, scale, scale).translate(ox, oy, oz), options),
    cylinder: (colour, centre, radius, length, options = {}) =>
      kit.cylinder(
        colour,
        p(centre),
        n(radius),
        n(length),
        options.top === undefined ? options : { ...options, top: n(options.top) },
      ),
    sphere: (colour, centre, radius, options) => kit.sphere(colour, p(centre), n(radius), options),
    lathe: (colour, centre, profile, options) =>
      kit.lathe(
        colour,
        p(centre),
        profile.map(([r, y]) => [n(r), n(y)]),
        options,
      ),
    prism: (colour, outline, bottom, top, options) =>
      kit.prism(
        colour,
        outline.map(([x, z]) => [n(x) + ox, n(z) + oz]),
        n(bottom) + oy,
        n(top) + oy,
        options,
      ),
    torus: (colour, centre, radius, thickness, options) =>
      kit.torus(colour, p(centre), n(radius), n(thickness), options),
    slab: (colour, outline, from, to, options = {}) => {
      // `u` is x and the extrusion z, unless it runs along x, when `u` is z.
      const [u, w] = options.axis === "x" ? [oz, ox] : [ox, oz];
      kit.slab(
        colour,
        outline.map(([a, v]) => [n(a) + u, n(v) + oy]),
        n(from) + w,
        n(to) + w,
        options,
      );
    },
    hull: (colour, points, options) => kit.hull(colour, points.map(p), options),
    tube: (colour, points, radius, options) => kit.tube(colour, points.map(p), n(radius), options),
    line: (points) => kit.line(points.map(p)),
    animate: (motion, pivot, draw, { period, by } = {}) =>
      kit.animate(motion, p(pivot), (part) => draw(placed(part, scale, [ox, oy, oz])), {
        ...(period === undefined ? {} : { period }),
        ...(by === undefined ? {} : { by: [n(by[0]), n(by[1]), n(by[2])] as Point }),
      }),
  };
};

/** A kit for a drawing `width` by `height` by `depth`, fitted to a footprint: as large as it goes, centred. */
export const fitted = (
  kit: Kit,
  size: { width: number; height: number; depth: number },
  [width, height, depth]: Point,
): Kit => {
  const scale = Math.min(size.width / width, size.depth / depth, size.height / height);
  return placed(kit, scale, [(size.width - width * scale) / 2, 0, (size.depth - depth * scale) / 2]);
};
