/**
 * A Platform's shape. Each renderer draws it 1 Unit thick with square corners,
 * and it is rounded and scaled to its depth here, so that no renderer has to.
 */
import { type MarinerMap, type MapNode, platformRadius } from "@mariner/core";
import {
  BackSide,
  type BufferAttribute,
  BufferGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  type InstancedMesh,
  Matrix4,
  Mesh,
  type Object3D,
  Shape,
  Vector2,
} from "three";
import type { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import type { Recall } from "./recall.ts";

/** A flat platform is squashed to this, and only `SHOWS` of it stands above where it is, so its layers don't fight. */
const SQUASHED = 0.05;
const SHOWS = 0.004;
/** Cuts along each side of a corner. */
const CUTS = 6;

interface Corners {
  readonly width: number;
  readonly depth: number;
  readonly radius: number;
}

/** Where a spot of the square footprint goes on the rounded one, and which way is out of its corner. */
export const rounding = (x: number, z: number, { width, depth, radius }: Corners) => {
  const u = radius - Math.min(x, width - x);
  const v = radius - Math.min(z, depth - z);
  if (u <= 0 || v <= 0) return undefined;
  const length = Math.hypot(u, v);
  const pull = 1 - Math.max(u, v) / length;
  const [across, along] = [x < width / 2 ? 1 : -1, z < depth / 2 ? 1 : -1];
  return { x: x + across * u * pull, z: z + along * v * pull, out: [(-across * u) / length, (-along * v) / length] };
};

/** Where the square footprint has to be cut for its corners to bend: `[axis, at]`, 0 for x and 2 for z. */
const cutsOf = ({ width, depth, radius }: Corners): [0 | 2, number][] =>
  ([0, 2] as const).flatMap((axis) =>
    Array.from({ length: CUTS }, (_, i) => (radius * (i + 1)) / CUTS).flatMap((at): [0 | 2, number][] => [
      [axis, at],
      [axis, (axis ? depth : width) - at],
    ]),
  );

/** Whether a part of the square footprint reaches into a corner. All the rest is left as it was drawn. */
const reachesCorner = (xs: number[], zs: number[], { width, depth, radius }: Corners) =>
  (Math.min(...xs) < radius || Math.max(...xs) > width - radius) &&
  (Math.min(...zs) < radius || Math.max(...zs) > depth - radius);

/** A vertex as all its attributes in a row, position first. */
type Vertex = number[];

const between = (a: Vertex, b: Vertex, t: number): Vertex => a.map((value, i) => value + (b[i]! - value) * t);

/** A convex polygon split in two where it crosses a cut. */
const split = (polygon: Vertex[], axis: number, at: number): Vertex[][] => {
  const low: Vertex[] = [];
  const high: Vertex[] = [];
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length]!;
    const [from, to] = [a[axis]! - at, b[axis]! - at];
    if (from <= 0) low.push(a);
    if (from >= 0) high.push(a);
    if (from * to < 0) {
      const crossing = between(a, b, from / (from - to));
      low.push(crossing);
      high.push(crossing);
    }
  });
  return [low, high].filter((part) => part.length > 2);
};

/** The triangles of one or more copies of a geometry, each placed by a matrix, bent round the corners. */
const bent = (geometry: BufferGeometry, placements: Matrix4[], back: Matrix4, corners: Corners): BufferGeometry => {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  const names = ["position", ...Object.keys(flat.attributes).filter((name) => name !== "position")];
  const sizes = names.map((name) => flat.getAttribute(name).itemSize);
  const normalAt = names.includes("normal")
    ? sizes.slice(0, names.indexOf("normal")).reduce((sum, size) => sum + size, 0)
    : undefined;
  const cuts = cutsOf(corners);
  const out: number[][] = names.map(() => []);
  const result = new BufferGeometry();
  const groups = flat.groups.length
    ? flat.groups
    : [{ start: 0, count: flat.getAttribute("position").count, materialIndex: 0 }];
  let written = 0;
  for (const { start, count, materialIndex } of groups) {
    const first = written;
    for (const placement of placements) {
      const placed = flat.clone().applyMatrix4(placement);
      const attributes = names.map((name) => placed.getAttribute(name) as BufferAttribute);
      const vertex = (i: number): Vertex =>
        attributes.flatMap((attribute, a) =>
          Array.from({ length: sizes[a]! }, (_, part) => attribute.getComponent(i, part)),
        );
      for (let i = start; i < start + count; i += 3) {
        let polygons = [[vertex(i), vertex(i + 1), vertex(i + 2)]];
        for (const [axis, at] of cuts) {
          polygons = polygons.flatMap((polygon) => {
            const crossed =
              polygon.some((corner) => corner[axis]! < at) && polygon.some((corner) => corner[axis]! > at);
            if (!crossed) return [polygon];
            const [xs, zs] = [polygon.map((corner) => corner[0]!), polygon.map((corner) => corner[2]!)];
            return reachesCorner(xs, zs, corners) ? split(polygon, axis, at) : [polygon];
          });
        }
        for (const polygon of polygons) {
          for (let k = 1; k < polygon.length - 1; k++) {
            for (const corner of [polygon[0]!, polygon[k]!, polygon[k + 1]!]) {
              const moved = [...corner];
              const to = rounding(moved[0]!, moved[2]!, corners);
              if (to) {
                [moved[0], moved[2]] = [to.x, to.z];
                if (normalAt !== undefined) {
                  // A wall turns with the curve it now follows, facing the way it did.
                  const [nx, nz] = [moved[normalAt]!, moved[normalAt + 2]!];
                  const long = Math.hypot(nx, nz) * (nx * to.out[0]! + nz * to.out[1]! < 0 ? -1 : 1);
                  [moved[normalAt], moved[normalAt + 2]] = [to.out[0]! * long, to.out[1]! * long];
                }
              }
              let at = 0;
              sizes.forEach((size, a) => {
                for (let part = 0; part < size; part++) out[a]!.push(moved[at++]!);
              });
              written++;
            }
          }
        }
      }
    }
    if (flat.groups.length) result.addGroup(first, written - first, materialIndex);
  }
  for (const [a, name] of names.entries()) result.setAttribute(name, new Float32BufferAttribute(out[a]!, sizes[a]!));
  return result.applyMatrix4(back);
};

/** A 53-bit hash of numbers, at the precision geometry has. */
const hashOf = (lists: Iterable<ArrayLike<number>>): number => {
  let [a, b] = [0xdeadbeef, 0x41c6ce57];
  for (const list of lists) {
    for (const bits of new Uint32Array(Float32Array.from(list).buffer)) {
      a = Math.imul(a ^ bits, 2654435761);
      b = Math.imul(b ^ bits, 1597334677);
      a ^= a >>> 15;
      b ^= b >>> 13;
    }
    a = Math.imul(a ^ list.length, 2654435761);
  }
  return 4294967296 * (2097151 & b) + (a >>> 0);
};

/**
 * `bent`, remembered: bending is slow, and few redraws change a Platform. Told apart by all that goes into them, so
 * where a Platform stands makes no difference.
 */
const bend = (
  bends: Recall<BufferGeometry>,
  geometry: BufferGeometry,
  placements: Matrix4[],
  back: Matrix4,
  corners: Corners,
) => {
  const { attributes, index, groups } = geometry;
  const names = Object.keys(attributes);
  const hash = hashOf([
    ...names.map((name) => attributes[name]!.array),
    index?.array ?? [],
    ...placements.map(({ elements }) => elements),
    back.elements,
  ]);
  const key = JSON.stringify([hash, names, groups, placements.length, corners]);
  return bends.get(key, () => bent(geometry, placements, back, corners));
};

/** Line segments, each a pair of points, cut and bent the same way. */
const bentLines = (points: number[], matrix: Matrix4, corners: Corners): number[] => {
  const back = matrix.clone().invert();
  const cuts = cutsOf(corners);
  const out: number[] = [];
  const placed = new Float32BufferAttribute(points, 3).applyMatrix4(matrix);
  for (let i = 0; i < placed.count; i += 2) {
    const [a, b] = [i, i + 1].map((at) => [placed.getX(at), placed.getY(at), placed.getZ(at)]) as [Vertex, Vertex];
    const stops = cuts
      .map(([axis, at]) => (at - a[axis]!) / (b[axis]! - a[axis]!))
      .filter((t) => t > 0 && t < 1)
      .sort((s, t) => s - t);
    const along = [0, ...stops, 1].map((t) => {
      const [x, y, z] = between(a, b, t) as [number, number, number];
      const to = rounding(x, z, corners);
      return [to?.x ?? x, y, to?.z ?? z];
    });
    for (let k = 1; k < along.length; k++) out.push(...along[k - 1]!, ...along[k]!);
  }
  const bentBack = new Float32BufferAttribute(out, 3).applyMatrix4(back);
  return Array.from(bentBack.array);
};

/** Rounds the corners of everything in a drawing of a Platform, but for what moves. */
const roundCorners = (drawing: Object3D, corners: Corners, bends: Recall<BufferGeometry>) => {
  drawing.updateMatrixWorld(true);
  const parts: Object3D[] = [];
  const visit = (part: Object3D) => {
    if (part.userData.animate) return;
    parts.push(part);
    part.children.forEach(visit);
  };
  visit(drawing);
  // Geometries are shared between drawings, so each part is given one of its own.
  for (const part of parts) {
    const mesh = part as Mesh;
    const matrix = part.matrixWorld;
    const back = matrix.clone().invert();
    if ((part as LineSegments2).isLineSegments2) {
      const { instanceStart, instanceEnd } = mesh.geometry.attributes as Record<string, BufferAttribute>;
      const points: number[] = [];
      for (let i = 0; i < instanceStart!.count; i++) {
        for (const end of [instanceStart!, instanceEnd!]) points.push(end.getX(i), end.getY(i), end.getZ(i));
      }
      mesh.geometry = new LineSegmentsGeometry().setPositions(bentLines(points, matrix, corners));
    } else if ((part as InstancedMesh).isInstancedMesh) {
      const tiles = part as InstancedMesh;
      tiles.geometry.computeBoundingBox();
      const placements: Matrix4[] = [];
      // Only the copies in a corner are merged, to be bent: a large platform has thousands of others.
      let kept = 0;
      for (let i = 0; i < tiles.count; i++) {
        const own = new Matrix4();
        tiles.getMatrixAt(i, own);
        const placement = matrix.clone().multiply(own);
        const { min, max } = tiles.geometry.boundingBox!.clone().applyMatrix4(placement);
        if (reachesCorner([min.x, max.x], [min.z, max.z], corners)) placements.push(placement);
        else tiles.setMatrixAt(kept++, own);
      }
      tiles.count = kept;
      const merged = new Mesh(bend(bends, tiles.geometry, placements, back, corners), tiles.material);
      merged.applyMatrix4(tiles.matrix);
      merged.castShadow = tiles.castShadow;
      merged.receiveShadow = tiles.receiveShadow;
      tiles.parent!.add(merged);
      if (!kept) tiles.removeFromParent();
    } else if (mesh.isMesh) {
      mesh.geometry = bend(bends, mesh.geometry, [matrix], back, corners);
    } else if (mesh.geometry?.getAttribute("position")) {
      const points = Array.from((mesh.geometry.toNonIndexed().getAttribute("position") as BufferAttribute).array);
      mesh.geometry = new BufferGeometry().setAttribute(
        "position",
        new Float32BufferAttribute(bentLines(points, matrix, corners), 3),
      );
    }
  }
};

const removeShells = (drawing: Object3D) => {
  const shells: Object3D[] = [];
  drawing.traverse((part) => {
    const { material } = part as Mesh;
    if (!Array.isArray(material) && material?.side === BackSide) shells.push(part);
  });
  for (const shell of shells) shell.removeFromParent();
};

/** What highlighting traces. Its curves are fine enough that no edge shows between their facets. */
const outlineOf = ({ width, depth, radius }: Corners, height: number) => {
  const r = Math.max(0, radius);
  const points = [
    [width - r, depth - r],
    [r, depth - r],
    [r, r],
    [width - r, r],
  ].flatMap(([x, z], quarter) =>
    Array.from({ length: r ? 97 : 1 }, (_, i) => {
      const a = ((quarter + i / 96) * Math.PI) / 2;
      const corner = r ? [x! + Math.cos(a) * r, z! + Math.sin(a) * r] : [x!, z!];
      // Drawn in x and y, then laid flat: y becomes z.
      return new Vector2(corner[0], corner[1]);
    }),
  );
  return new ExtrudeGeometry(new Shape(points), { depth: height, bevelEnabled: false })
    .rotateX(Math.PI / 2)
    .translate(0, height, 0);
};

/**
 * A Platform drawn by `draw`, which is given it 1 Unit thick. `object` is the
 * whole of it, to be placed where the node is; what belongs on its surface, such
 * as icons, goes in `slab` with `unit`; what stands on it goes in `object` with `top`.
 * `bends` keeps bent corners from one drawing to the next.
 */
export const platformSlab = (
  map: MarinerMap,
  node: MapNode,
  draw: (unit: MapNode) => Object3D,
  bends: Recall<BufferGeometry>,
) => {
  const { width, depth } = node.size;
  // Two Units unless the Map or the Platform says otherwise.
  const written = platformRadius(map.header, node) ?? 2;
  const unit: MapNode = {
    ...node,
    size: { ...node.size, height: 1 },
    // Set tells a renderer that rounds its platforms of itself to draw this one square.
    ...(written !== undefined && { platformRadius: written }),
  };
  const slab = draw(unit);
  // Some renderers ink a silhouette from behind, which covers the layers of a platform squashed thinner than drawn.
  if (node.size.height < 1) removeShells(slab);
  const corners = { width, depth, radius: Math.min(written ?? 0, width / 2, depth / 2) };
  if (corners.radius > 0) roundCorners(slab, corners, bends);

  // Flat platforms one on another are lifted apart.
  let flat = 0;
  for (let on = node.parent; on !== undefined; ) {
    const under = map.nodes.find((other) => other.id === on);
    if (under && under.size.height < SQUASHED) flat++;
    on = under?.parent;
  }
  const height = Math.max(node.size.height, SQUASHED);
  const top = Math.max(node.size.height, SHOWS) + flat * SHOWS;
  slab.scale.y = height;
  slab.position.y = top - height;

  const object = new Group();
  object.add(slab);
  object.userData.outline = outlineOf(corners, height).translate(0, top - height, 0);
  return { object, slab, unit, top: { ...node, size: { ...node.size, height: top } } };
};
