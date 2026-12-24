/** Reads what an SVG needs from a Three.js scene: its faces, lines and bitmaps as they are on screen, and their colours. */
import {
  BackSide,
  type BufferAttribute,
  type Camera,
  Color,
  DoubleSide,
  FrontSide,
  type InstancedMesh,
  type LineBasicMaterial,
  type Material,
  Matrix3,
  Matrix4,
  type Mesh,
  type MeshBasicMaterial,
  NoBlending,
  type Object3D,
  type OrthographicCamera,
  type Points,
  type PointsMaterial,
  type Scene,
  type ShaderMaterial,
  type Side,
  SRGBColorSpace,
  type Texture,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import type { LineMaterial } from "three/addons/lines/LineMaterial.js";
import type { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { shaderOpacity } from "./fade.ts";
import type { Drawing } from "./svg.ts";
import {
  between,
  type Bitmap,
  clip,
  type Corner,
  type Face,
  faceOf,
  type Paint,
  type Rest,
  sampleGrid,
} from "./svg-faces.ts";
import type { Ink } from "./svg-lines.ts";
import { trafficMarkers } from "./svg-traffic.ts";

export interface Capture {
  readonly gl: WebGLRenderer;
  readonly scene: Scene;
  /** The diagram, in the scene. */
  readonly content: Object3D;
  /** The lines or dots behind it, in the scene. */
  readonly backdrop: Object3D;
  /** Already aimed at just what the picture shows. */
  readonly camera: OrthographicCamera;
  /** Of the picture, in CSS px. */
  readonly width: number;
  readonly height: number;
  /** The rendered px to a CSS px that lines and dots are sized for. */
  readonly density: number;
  /** The most px a side that can be drawn. */
  readonly limit: number;
  /** Draws the scene. */
  paint(): void;
}

/**
 * Units nearer for each step of a material's polygon offset: enough to settle which of two faces is in front, and
 * at Traffic's 3 steps less than the 0.05 it is lifted by.
 */
const NUDGE = 0.01;

/**
 * Half way between the extremes of three, number by number. Not their mean, as the two triangles that make
 * up a strip of a round wall have different ones, and would come out as saw teeth.
 */
const middleOf = (values: readonly (readonly number[])[]) =>
  [0, 1, 2].map((k) => {
    const [a, b, c] = values.map((value) => value[k]!) as [number, number, number];
    return (Math.min(a, b, c) + Math.max(a, b, c)) / 2;
  }) as [number, number, number];

/** The part of a line in the picture. */
const within = (from: Corner, to: Corner, width: number, height: number): [Corner, Corner] | undefined => {
  let [start, end] = [0, 1];
  for (const [speed, room] of [
    [from[0] - to[0], from[0]],
    [to[0] - from[0], width - from[0]],
    [from[1] - to[1], from[1]],
    [to[1] - from[1], height - from[1]],
  ] as const) {
    if (speed > 0) end = Math.min(end, room / speed);
    else if (speed < 0) start = Math.max(start, room / speed);
    else if (room < 0) return;
  }
  return start < end ? [between(from, to, start), between(from, to, end)] : undefined;
};

/** Makes bitmaps of textures, each part of one only once. */
const createBitmaps = () => {
  const urls = new Map<string, string>();
  /** The part of a texture that `uvs` span, and the numbers that put it on the triangle they belong to. */
  return ({ image, flipY, offset: { x: shiftX, y: shiftY }, uuid }: Texture) =>
    (uvs: readonly (readonly [number, number])[], corners: readonly Corner[]): Bitmap => {
      const { width, height } = image as { width: number; height: number };
      // Down from the top of the texture, as parts of it.
      const at = uvs.map(([u, v]) => [u + shiftX, flipY ? 1 - v - shiftY : v + shiftY] as const);
      const [left, top] = [Math.min(...at.map(([u]) => u)), Math.min(...at.map(([, v]) => v))];
      const [across, down] = [Math.max(...at.map(([u]) => u)) - left, Math.max(...at.map(([, v]) => v)) - top];
      const key = [uuid, left, top, across, down].join();
      if (!urls.has(key)) {
        const sheet = Object.assign(document.createElement("canvas"), { width, height });
        const data = (image as { data?: Uint8Array }).data;
        if (data) sheet.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(width * across));
        canvas.height = Math.max(1, Math.round(height * down));
        const context = canvas.getContext("2d")!;
        context.imageSmoothingEnabled = false;
        // Over and over, as one that scrolls comes round again.
        for (let x = Math.floor(left); x < left + across; x++)
          for (let y = Math.floor(top); y < top + down; y++)
            context.drawImage(
              data ? sheet : (image as CanvasImageSource),
              Math.round((x - left) * width),
              Math.round((y - top) * height),
            );
        urls.set(key, canvas.toDataURL());
      }
      // The camera has no perspective, so a flat image is only skewed.
      const [[u0, v0], [u1, v1], [u2, v2]] = at.map(([u, v]) => [(u - left) / across, (v - top) / down]) as [
        number,
        number,
      ][] as [[number, number], [number, number], [number, number]];
      const size = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
      const [x, y] = [0, 1].map((k) => {
        const [p, q, r] = corners.map((corner) => corner[k]!) as [number, number, number];
        const right = ((q - p) * (v2 - v0) - (r - p) * (v1 - v0)) / size;
        const under = ((r - p) * (u1 - u0) - (q - p) * (u2 - u0)) / size;
        return [right, under, p - right * u0 - under * v0] as const;
      }) as [readonly [number, number, number], readonly [number, number, number]];
      return {
        url: urls.get(key)!,
        matrix: [x[0], y[0], x[1], y[1], x[2], y[2]],
        crisp: Boolean((image as { data?: unknown }).data),
      };
    };
};

/**
 * How the triangles of a mesh are painted, as far as can be told without drawing it. Those that come out in the same
 * colour share a paint, across meshes too.
 */
const createPaints = () => {
  const paints = new Map<string, Paint>();
  const [tone, corner, normalAt, facing] = [new Color(), new Color(), new Vector3(), new Vector3()];
  return ({ geometry }: Mesh, material: Material) => {
    const { normal, color } = geometry.attributes as Record<string, BufferAttribute | undefined>;
    const { uniforms } = material as Partial<ShaderMaterial>;
    const { color: own, vertexColors, isMeshBasicMaterial } = material as MeshBasicMaterial;
    const { shell } = material.userData;
    const base = (shell ? (uniforms!.colour!.value as Color) : own)?.clone();
    const opacity = ((uniforms?.opacity?.value as number | undefined) ?? material.opacity) * shaderOpacity(material);
    const lit = !isMeshBasicMaterial && !shell;
    /** Given the numbers of its corners, whether it is turned to us, and what turns normals to where the mesh points. */
    const paintOf = (three: readonly number[], front: boolean, turned: Matrix3): Paint => {
      if (vertexColors && color)
        tone.setRGB(...middleOf(three.map((k) => corner.fromBufferAttribute(color, k).toArray())));
      else tone.set(1, 1, 1);
      if (base) tone.multiply(base);
      const colour = `#${tone.getHexString()}`;
      let key = `${colour} ${opacity}`;
      if (lit) {
        // Faces of one material and colour that look the same way, to about a degree, come out the same.
        const ways = three.map((k) => normalAt.fromBufferAttribute(normal!, k).applyNormalMatrix(turned).toArray());
        facing.set(...middleOf(ways)).normalize();
        key = [colour, material.id, front, ...facing.toArray().map((value) => Math.round(value * 50))].join();
      }
      if (!paints.has(key)) paints.set(key, { colour, opacity, lit });
      return paints.get(key)!;
    };
    return { lit, paintOf };
  };
};

/** What can change is read before this returns. `gather` then makes the faces out of that. */
export const capture = (
  options: Capture,
): Omit<Drawing, "labels" | "faces" | "pixels"> & {
  readonly pixels: ReturnType<typeof readPixels>;
  gather(rest: Rest): Promise<Face[]>;
} => {
  const { gl, scene, content, backdrop, camera, width, height, density, limit, paint: draw } = options;
  scene.updateMatrixWorld();
  const span = camera.far - camera.near;
  const toClip = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const matrix = new Matrix4();
  const point = new Vector3();
  const cornerOf = (nudge = 0): Corner => {
    point.applyMatrix4(matrix);
    return [((point.x + 1) / 2) * width, ((1 - point.y) / 2) * height, ((point.z + 1) / 2) * span + nudge];
  };
  const cornerAt = (position: Pick<BufferAttribute, "getX" | "getY" | "getZ">, i: number, nudge?: number) => {
    point.set(position.getX(i), position.getY(i), position.getZ(i));
    return cornerOf(nudge);
  };

  const faces: Face[] = [];
  const lines: Ink[] = [];
  const passes = { solid: [] as Mesh[], clear: [] as Mesh[] };
  const paintsOf = createPaints();
  const bitmapOf = createBitmaps();
  /** For each mesh, what makes its faces, and how far it is if it is clear: those are drawn from the back. */
  const meshes: { readonly depth: number; readonly make: (rest: Rest) => Promise<void> }[] = [];
  let count = 0;

  const addLines = (object: Object3D, into: (Ink | ReturnType<typeof dotOf>)[]) => {
    matrix.multiplyMatrices(toClip, object.matrixWorld);
    const { geometry, material } = object as LineSegments2 | (Mesh & { material: LineBasicMaterial });
    const wide = (object as LineSegments2).isLineSegments2;
    const [starts, ends] = wide
      ? [geometry.getAttribute("instanceStart"), geometry.getAttribute("instanceEnd")]
      : [geometry.getAttribute("position"), geometry.getAttribute("position")];
    const look = {
      colour: `#${material.color.getHexString()}`,
      width: (wide ? (material as LineMaterial).linewidth : 1) / density,
      opacity: material.opacity * shaderOpacity(material),
    };
    for (let i = 0; i < starts!.count; i += wide ? 1 : 2) {
      const seen = within(cornerAt(starts!, i), cornerAt(ends!, wide ? i : i + 1), width, height);
      if (seen) into.push({ from: seen[0], to: seen[1], ...look });
    }
  };
  const dotOf = ([x, y]: Corner, { color, size }: PointsMaterial) => {
    const side = size / density;
    return {
      x: x - side / 2,
      y: y - side / 2,
      width: side,
      height: side,
      colour: `#${color.getHexString()}`,
      opacity: 1,
    };
  };

  const add = (corners: readonly Corner[], paint: Paint, options: Parameters<typeof faceOf>[2]) => {
    let shown = corners;
    for (const [k, end] of [
      [0, width],
      [1, height],
    ] as const) {
      if (corners.some((corner) => corner[k] < 0)) shown = clip(shown, (corner) => -corner[k]);
      if (shown.length && corners.some((corner) => corner[k] > end)) shown = clip(shown, (corner) => corner[k] - end);
      if (shown.length < 3) return;
    }
    const face = faceOf(shown, paint, options);
    if (face) faces.push(face);
  };

  /** Where a mesh goes among the others, for its material. */
  const placeOf = (mesh: Mesh, material: Material) => {
    const clear = material.transparent;
    const { boundingSphere } = (mesh as InstancedMesh).isInstancedMesh ? (mesh as InstancedMesh) : mesh.geometry;
    return {
      clear,
      // Which of two faces at one depth is in front: by the order asked for, then clear over solid, then as they come,
      // with room for half a billion faces of each.
      order: mesh.renderOrder * 1e9 + (clear ? 5e8 : 0),
      depth: clear
        ? point.copy(boundingSphere!.center).applyMatrix4(mesh.matrixWorld).applyMatrix4(toClip).z
        : Infinity,
      nudge: material.polygonOffset ? material.polygonOffsetFactor * NUDGE : 0,
    };
  };

  const addTraffic = (mesh: Mesh) => {
    const part = meshes.length;
    const { order, depth, nudge } = placeOf(mesh, mesh.material as Material);
    matrix.multiplyMatrices(toClip, mesh.matrixWorld);
    const position = mesh.geometry.getAttribute("position");
    const markers = trafficMarkers(mesh, (i) => cornerAt(position, i, nudge));
    const make = async () => {
      for (const { corners, paint } of markers)
        add(corners, paint, { part, order: order + count++, clear: paint.opacity < 1 });
    };
    meshes.push({ depth, make });
  };

  const addMesh = (mesh: Mesh, material: Material, start: number, end: number) => {
    const { geometry } = mesh;
    const { position, normal, uv } = geometry.attributes as Record<string, BufferAttribute | undefined>;
    const part = meshes.length;
    // A shadow has no edges, and a glow that fades out across a face no one colour.
    if ((material as { isShadowMaterial?: boolean }).isShadowMaterial || mesh.userData.glow) return;
    const { clear, order, depth, nudge } = placeOf(mesh, material);
    const { lit, paintOf } = paintsOf(mesh, material);
    /** How far out along its normals a shell is pushed. */
    const push = material.userData.shell ? ((material as ShaderMaterial).uniforms.width!.value as number) : 0;
    const out = new Vector3();
    const turned = new Matrix3();
    const world = mesh.matrixWorld.clone();
    const mirrored = world.determinant() < 0;
    const { index } = geometry;
    const instances = (mesh as InstancedMesh).isInstancedMesh ? (mesh as InstancedMesh).count : 1;
    /** Where each corner is on screen: x, y and depth in turn. */
    const placed = new Float64Array(position!.count * 3);
    if (lit) passes[clear ? "clear" : "solid"].push(mesh);
    const { side, depthWrite } = material;
    const { map } = material as MeshBasicMaterial;
    // As Three.js does: all the back faces of something see-through are drawn before any of its front ones.
    const twice = clear && side === DoubleSide && !material.forceSinglePass;
    /** What a texture shows, if it scrolls, is as of now. */
    const bitmapNow = map && uv ? bitmapOf(map) : undefined;
    const drawInstance = (instance: number, shown: Side) => {
      const at = world.clone();
      if ((mesh as InstancedMesh).isInstancedMesh) {
        (mesh as InstancedMesh).getMatrixAt(instance, matrix);
        at.multiply(matrix);
      }
      turned.getNormalMatrix(at);
      matrix.multiplyMatrices(toClip, at);
      for (let i = 0; i < position!.count; i++) {
        point.fromBufferAttribute(position!, i);
        if (push) point.addScaledVector(out.fromBufferAttribute(normal!, i), push);
        placed.set(cornerOf(nudge), i * 3);
      }
      for (let i = start; i + 2 < end; i += 3) {
        const three = [0, 1, 2].map((k) => (index ? index.getX(i + k) : i + k));
        const [a, b, c] = three.map((k) => 3 * k) as [number, number, number];
        const area =
          (placed[b]! - placed[a]!) * (placed[c + 1]! - placed[a + 1]!) -
          (placed[b + 1]! - placed[a + 1]!) * (placed[c]! - placed[a]!);
        // On screen y goes down, so a face turned to us goes round the other way.
        const front = area < 0 !== mirrored;
        if (shown !== DoubleSide && front === (shown === BackSide)) continue;
        const corners = [a, b, c].map((k): Corner => [placed[k]!, placed[k + 1]!, placed[k + 2]!]);

        const bitmap = bitmapNow?.(
          three.map((k) => [uv!.getX(k), uv!.getY(k)] as const),
          corners,
        );
        const paint = paintOf(three, front, turned);
        add(corners, paint, { part, order: order + count++, clear, veil: clear && depthWrite, bitmap });
      }
    };
    const make = async (rest: Rest) => {
      for (const shown of twice ? [BackSide, FrontSide] : [side])
        for (let instance = 0; instance < instances; instance++) {
          await rest();
          drawInstance(instance, shown);
        }
    };
    meshes.push({ depth, make });
  };

  content.traverseVisible((object) => {
    if ((object as LineSegments2).isLineSegments2 || (object as { isLineSegments?: boolean }).isLineSegments) {
      if ((object as Mesh<never, Material>).material.visible) addLines(object, lines);
      return;
    }
    const mesh = object as Mesh;
    // Flat text is written, not drawn.
    if (!mesh.isMesh || mesh.userData.words) return;
    const { geometry, material } = mesh;
    const total = (geometry.index ?? geometry.getAttribute("position")).count;
    const parts = Array.isArray(material) ? geometry.groups : [{ start: 0, count: total, materialIndex: 0 }];
    for (const { start, count: length, materialIndex } of parts) {
      const own = [material].flat()[materialIndex ?? 0];
      if (!own?.visible) continue;
      if (mesh.userData.traffic) addTraffic(mesh);
      else addMesh(mesh, own, start, Math.min(total, start + length));
    }
  });

  const behind: (Ink | ReturnType<typeof dotOf>)[] = [];
  for (const object of backdrop.children) {
    if (!(object as Points).isPoints) {
      addLines(object, behind);
      continue;
    }
    matrix.multiplyMatrices(toClip, object.matrixWorld);
    const position = (object as Points).geometry.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      const at = cornerAt(position, i);
      if (at[0] > 0 && at[0] < width && at[1] > 0 && at[1] < height)
        behind.push(dotOf(at, (object as Points).material as PointsMaterial));
    }
  }

  const grid = sampleGrid(width, height, limit);
  return {
    width,
    height,
    background: `#${(scene.background as Color).getHexString()}`,
    lines,
    behind,
    grid,
    pixels: readPixels({ gl, scene, camera, draw, grid, passes }),
    async gather(rest) {
      for (const { make } of meshes.sort((a, b) => (a.depth === b.depth ? 0 : b.depth - a.depth))) await make(rest);
      return faces;
    },
  };
};

interface Reading {
  readonly gl: WebGLRenderer;
  readonly scene: Scene;
  readonly camera: Camera;
  readonly draw: () => void;
  readonly grid: ReturnType<typeof sampleGrid>;
  readonly passes: Readonly<Record<"solid" | "clear", readonly Mesh[]>>;
}

const STOPPED = "The browser stopped drawing before the picture was done: try again";

/**
 * Draws the solid meshes, then the clear ones, each alone and in no shadow. Leaves the scene as it was by the
 * time it returns. Rejects if the WebGL context is lost.
 */
const readPixels = ({ gl, scene, camera, draw, grid: { columns, rows }, passes }: Reading) => {
  const undo: (() => void)[] = [];
  const lights: Object3D[] = [];
  scene.traverse((object) => {
    if (!(object as { isLight?: boolean }).isLight) return;
    lights.push(object);
    if (!object.castShadow) return;
    object.castShadow = false;
    undo.push(() => (object.castShadow = true));
  });
  const clears = new Set(passes.clear.flatMap(({ material }) => material));
  for (const material of clears) {
    // Its own colour, whatever is behind it.
    const { blending, depthWrite } = material;
    Object.assign(material, { blending: NoBlending, depthWrite: true });
    undo.push(() => Object.assign(material, { blending, depthWrite }));
  }
  const read = async (meshes: readonly Mesh[], layer: number) => {
    const pixels = new Uint8Array(columns * rows * 4);
    if (!meshes.length) return pixels;
    for (const object of [...meshes, ...lights]) {
      const { mask } = object.layers;
      object.layers.set(layer);
      undo.push(() => (object.layers.mask = mask));
    }
    camera.layers.set(layer);
    const target = new WebGLRenderTarget(columns, rows, { colorSpace: SRGBColorSpace });
    try {
      gl.setRenderTarget(target);
      draw();
      // Reading from a lost context never ends.
      if (gl.getContext().isContextLost()) throw new Error(STOPPED);
      await gl.readRenderTargetPixelsAsync(target, 0, 0, columns, rows, pixels);
      return pixels;
    } catch (cause) {
      // Three.js gives no reason when the context is lost while it waits.
      throw cause ?? new Error(STOPPED);
    } finally {
      target.dispose();
    }
  };
  const { mask } = camera.layers;
  const before = gl.getRenderTarget();
  try {
    return Promise.all([read(passes.solid, 1), read(passes.clear, 2)]).then(([solid, clear]) => ({ solid, clear }));
  } finally {
    gl.setRenderTarget(before);
    camera.layers.mask = mask;
    for (const back of undo.reverse()) back();
  }
};
