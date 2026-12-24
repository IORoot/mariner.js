/**
 * The part of painting icons on models that renderers share: where on a node an
 * icon goes, loading it, and the textured mesh it is drawn with. SVG is only ever
 * loaded into an image and drawn onto a canvas, so it can't run scripts. A
 * renderer says what shape the mesh is and how the image becomes its texture.
 */
import {
  type Face,
  getEntityType,
  type IconSlot,
  type MapIcon,
  type MapNode,
  resolveIcon,
  type Theme,
} from "@mariner/core";
import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  type MeshBasicMaterialParameters,
  SRGBColorSpace,
  type Texture,
} from "three";

export type IconRect = Omit<IconSlot, "name">;

/** Where on the node an icon goes: the named slot, else centred on the face. */
const iconRect = ({ type, size }: MapNode, on: string, isPlatform: boolean): IconRect => {
  // Slots are measured on the type's own size, which a platform doesn't have.
  const slot = isPlatform ? undefined : getEntityType(type)?.iconSlots?.find((s) => s.name === on);
  if (slot) return slot;
  const face = (["top", "front", "left", "right"] as const).find((name) => name === on) ?? "front";
  const across = face === "left" || face === "right" ? size.depth : size.width;
  const up = face === "top" ? size.depth : size.height;
  const side = Math.min(across, up);
  return { face, u: Math.floor((across - side) / 2), v: Math.floor((up - side) / 2), width: side, height: side };
};

/** A rectangle of a face (as `u`, `v`, `width`, `height`), `depth` along the face's axis. */
export interface FaceSquare {
  readonly a: number;
  readonly b: number;
  readonly width: number;
  readonly height: number;
  readonly depth: number;
}

/**
 * The point `a` units rightwards and `b` up a face of a `width` x `depth`
 * footprint, `d` along its axis, in three.js axes (x, y up, z).
 */
export const facePoint = (
  face: Face,
  width: number,
  depth: number,
  a: number,
  b: number,
  d: number,
): [number, number, number] => {
  switch (face) {
    case "front":
      return [a, b, d];
    case "back":
      return [width - a, b, d];
    case "right":
      return [d, b, depth - a];
    case "left":
      return [d, b, a];
    case "top":
      return [a, d, depth - b];
  }
};

/** Squares of a face, textured with their part of the icon that fills `rect`. */
export const faceGeometry = (
  { face, u, v, width, height }: IconRect,
  footprint: { readonly width: number; readonly depth: number },
  squares: readonly FaceSquare[],
): BufferGeometry => {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (const square of squares) {
    const first = positions.length / 3;
    // Anticlockwise from outside.
    for (const [di, dj] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ] as const) {
      const [a, b] = [square.a + di * square.width, square.b + dj * square.height];
      positions.push(...facePoint(face, footprint.width, footprint.depth, a, b, square.depth));
      uvs.push((a - u) / width, (b - v) / height);
    }
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
};

/** The image scaled to fit in the middle of a canvas of this size. */
export const fitted = (image: HTMLImageElement, width: number, height: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  const [w, h] = [image.naturalWidth || width, image.naturalHeight || height];
  const scale = Math.min(width / w, height / h);
  context.drawImage(image, (width - w * scale) / 2, (height - h * scale) / 2, w * scale, h * scale);
  return { canvas, context };
};

const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    // Without the server's permission another site's image can't be used by WebGL: fail instead.
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("could not be loaded"));
    image.src = url;
  });

export interface IconStyle {
  material(icon: MapIcon): MeshBasicMaterialParameters;
  texture(image: HTMLImageElement, rect: IconRect, icon: MapIcon, theme: Theme): Texture;
}

export const createIconPainter = (style: IconStyle) => {
  // Kept from one Map to the next, so that re-parsing doesn't make icons blink.
  const images = new Map<string, { image?: HTMLImageElement; readonly loading: Promise<HTMLImageElement> }>();
  const warned = new Set<string>();
  let pending: Promise<void>[] = [];

  const warn = (message: string) => {
    if (warned.has(message)) return;
    warned.add(message);
    console.warn(`mariner.js: ${message}`);
  };

  const imageOf = (url: string) => {
    let entry = images.get(url);
    if (!entry) {
      const added: { image?: HTMLImageElement; loading: Promise<HTMLImageElement> } = { loading: loadImage(url) };
      added.loading.then(
        (image) => (added.image = image),
        () => {},
      );
      entry = added;
      images.set(url, entry);
    }
    return entry;
  };

  /** The mesh for one of a node's icons, shaped by `geometry`; nothing if the icon may not be shown. */
  const mesh = (
    node: MapNode,
    icon: MapIcon,
    isPlatform: boolean,
    theme: Theme,
    redraw: () => void,
    geometry: (rect: IconRect) => BufferGeometry,
  ) => {
    const resolved = resolveIcon(icon.source);
    if ("problem" in resolved) return void warn(resolved.problem);

    const rect = iconRect(node, icon.on, isPlatform);
    // Hidden until there is something to show.
    const material = new MeshBasicMaterial({ ...style.material(icon), visible: false });
    let disposed = false;
    material.addEventListener("dispose", () => {
      disposed = true;
      material.map?.dispose();
    });

    const failed = () => warn(`Icon "${icon.source}" could not be loaded`);
    const paint = (image: HTMLImageElement) => {
      if (disposed) return;
      try {
        const texture = style.texture(image, rect, icon, theme);
        texture.colorSpace = SRGBColorSpace;
        material.map = texture;
        material.visible = true;
        material.needsUpdate = true;
      } catch {
        failed();
      }
    };
    const { image, loading } = imageOf(resolved.url);
    if (image) paint(image);
    else {
      pending.push(
        loading.then((loaded) => {
          paint(loaded);
          if (!disposed) redraw();
        }, failed),
      );
    }
    const decal = new Mesh(geometry(rect), material);
    // Not part of the model: highlighting mustn't trace it.
    decal.userData.decal = true;
    return decal;
  };

  return {
    mesh,
    /** Call before painting a new Map. */
    reset() {
      pending = [];
    },
    /** Resolves once the icons of the latest Map are painted, or have failed. */
    settled: async (): Promise<void> => void (await Promise.all(pending)),
  };
};
