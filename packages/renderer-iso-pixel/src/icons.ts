/**
 * Icons painted on models: one textured square on each voxel face an icon
 * covers, so it follows the model's surface and turns with it. SVG is only ever
 * loaded into an image and drawn onto a canvas, so it can't run scripts.
 */
import { getEntityType, type IconSlot, type MapIcon, type MapNode, resolveIcon, type Theme } from "@infrastructuremap/core";
import {
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  NearestFilter,
  SRGBColorSpace,
} from "three";
import type { VoxelSkin } from "./voxels.ts";

/** Icon pixels per unit: 1 is the voxel resolution. */
const PIXELS_PER_UNIT = 1;
/** Source samples per icon pixel, each way, when pixelating. */
const SAMPLES = 8;
/** Texture pixels per unit for `[crisp]` icons. */
const CRISP_PIXELS_PER_UNIT = 32;
/** A texel less covered than this is left clear. Low, so that thin lines survive. */
const COVERAGE = 0.3;
/** How far in front of the voxel face an icon is drawn. */
const LIFT = 0.02;

/** Where on the node an icon goes: the named slot, else centred on the face. */
const iconRect = ({ type, size }: MapNode, on: string, isPlatform: boolean): Omit<IconSlot, "name" | "inset"> => {
  // Slots are measured on the type's own size, which a platform doesn't have.
  const slot = isPlatform ? undefined : getEntityType(type)?.iconSlots?.find((s) => s.name === on);
  if (slot) return slot;
  const face = (["top", "front", "left", "right"] as const).find((name) => name === on) ?? "front";
  const across = face === "left" || face === "right" ? size.depth : size.width;
  const up = face === "top" ? size.depth : size.height;
  const side = Math.min(across, up);
  return { face, u: Math.floor((across - side) / 2), v: Math.floor((up - side) / 2), width: side, height: side };
};

/**
 * A square on the outermost voxel face under each unit of the rectangle, in
 * three.js axes from the model's corner. Units with no voxel behind them are
 * left out.
 */
const iconGeometry = ({ layers }: VoxelSkin, { face, u, v, width, height }: ReturnType<typeof iconRect>): BufferGeometry => {
  const [across, deep, tall] = [layers[0]![0]!.length, layers[0]!.length, layers.length];
  const filled = (x: number, y: number, z: number) => (layers[z]?.[y]?.[x] ?? ".") !== ".";
  /**
   * The position, along the face's axis, of the first voxel face met coming in
   * from the `high` or low end of a line of `length` voxels, if any is filled.
   */
  const surface = (length: number, high: boolean, at: (n: number) => boolean) => {
    for (let step = 0; step < length; step++) {
      const n = high ? length - 1 - step : step;
      if (at(n)) return high ? n + 1 + LIFT : n - LIFT;
    }
    return undefined;
  };
  /** The point `a` units rightwards and `b` up the face, `d` along its axis, as x, y (up), z. */
  const point = (a: number, b: number, d: number): [number, number, number] => {
    switch (face) {
      case "front":
        return [a, b, d];
      case "back":
        return [across - a, b, d];
      case "right":
        return [d, b, deep - a];
      case "left":
        return [d, b, a];
      case "top":
        return [a, d, deep - b];
    }
  };
  const depthAt = (a: number, b: number) => {
    switch (face) {
      case "front":
        return surface(deep, true, (y) => filled(a, y, b));
      case "back":
        return surface(deep, false, (y) => filled(across - 1 - a, y, b));
      case "right":
        return surface(across, true, (x) => filled(x, deep - 1 - a, b));
      case "left":
        return surface(across, false, (x) => filled(x, a, b));
      case "top":
        return surface(tall, true, (z) => filled(a, deep - 1 - b, z));
    }
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < width; i++) {
    for (let j = 0; j < height; j++) {
      const depth = depthAt(u + i, v + j);
      if (depth === undefined) continue;
      const first = positions.length / 3;
      // Anticlockwise from outside.
      for (const [di, dj] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) {
        positions.push(...point(u + i + di, v + j + dj, depth));
        uvs.push((i + di) / width, (j + dj) / height);
      }
      indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
};

/**
 * Shrinks RGBA pixels, `samples` to a texel each way, to `columns` x `rows`
 * texels, each either clear or the palette colour most of its samples are nearest.
 */
export const pixelate = (
  rgba: Uint8ClampedArray,
  columns: number,
  rows: number,
  samples: number,
  palette: readonly string[],
): Uint8ClampedArray<ArrayBuffer> => {
  const colours = palette.map((hex) => {
    const n = Number.parseInt(hex.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255] as const;
  });
  const nearest = (at: number) => {
    let best = 0;
    let least = Infinity;
    colours.forEach(([r, g, b], index) => {
      const distance = (r - rgba[at]!) ** 2 + (g - rgba[at + 1]!) ** 2 + (b - rgba[at + 2]!) ** 2;
      if (distance < least) [best, least] = [index, distance];
    });
    return best;
  };

  const result = new Uint8ClampedArray(columns * rows * 4);
  for (let texel = 0; texel < columns * rows; texel++) {
    const [left, top] = [(texel % columns) * samples, Math.floor(texel / columns) * samples];
    const votes = colours.map(() => 0);
    let covered = 0;
    for (let y = top; y < top + samples; y++) {
      for (let x = left; x < left + samples; x++) {
        const at = (y * columns * samples + x) * 4;
        if (rgba[at + 3]! < 128) continue;
        covered++;
        votes[nearest(at)]!++;
      }
    }
    if (covered < COVERAGE * samples * samples) continue;
    result.set([...colours[votes.indexOf(Math.max(...votes))]!, 255], texel * 4);
  }
  return result;
};

/** The image scaled to fit in the middle of a canvas of this size. */
const fitted = (image: HTMLImageElement, width: number, height: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  const [w, h] = [image.naturalWidth || width, image.naturalHeight || height];
  const scale = Math.min(width / w, height / h);
  context.drawImage(image, (width - w * scale) / 2, (height - h * scale) / 2, w * scale, h * scale);
  return { canvas, context };
};

/** `columns` and `rows` are the icon's size in units. */
const texture = (image: HTMLImageElement, columns: number, rows: number, crisp: boolean, theme: Theme): CanvasTexture => {
  let result: CanvasTexture;
  if (crisp) result = new CanvasTexture(fitted(image, columns * CRISP_PIXELS_PER_UNIT, rows * CRISP_PIXELS_PER_UNIT).canvas);
  else {
    const [wide, high] = [columns * PIXELS_PER_UNIT, rows * PIXELS_PER_UNIT];
    const { context } = fitted(image, wide * SAMPLES, high * SAMPLES);
    const { data } = context.getImageData(0, 0, wide * SAMPLES, high * SAMPLES);
    const canvas = document.createElement("canvas");
    canvas.width = wide;
    canvas.height = high;
    const pixels = pixelate(data, wide, high, SAMPLES, Object.values(theme.palette));
    canvas.getContext("2d")!.putImageData(new ImageData(pixels, wide, high), 0, 0);
    result = new CanvasTexture(canvas);
    result.minFilter = result.magFilter = NearestFilter;
    result.generateMipmaps = false;
  }
  result.colorSpace = SRGBColorSpace;
  return result;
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

export const createIconPainter = () => {
  // Kept from one Map to the next, so that re-parsing doesn't make icons blink.
  const images = new Map<string, { image?: HTMLImageElement; readonly loading: Promise<HTMLImageElement> }>();
  const warned = new Set<string>();
  let pending: Promise<void>[] = [];

  const warn = (message: string) => {
    if (warned.has(message)) return;
    warned.add(message);
    console.warn(`infrastructuremap: ${message}`);
  };

  const imageOf = (url: string) => {
    let entry = images.get(url);
    if (!entry) {
      const added: { image?: HTMLImageElement; loading: Promise<HTMLImageElement> } = { loading: loadImage(url) };
      added.loading.then(
        (image) => (added.image = image),
        () => {},
      );
      images.set(url, (entry = added));
    }
    return entry;
  };

  const mesh = (node: MapNode, model: VoxelSkin, icon: MapIcon, isPlatform: boolean, theme: Theme, redraw: () => void) => {
    const resolved = resolveIcon(icon.source);
    if ("problem" in resolved) return void warn(resolved.problem);

    const rect = iconRect(node, icon.on, isPlatform);
    const crisp = icon.crisp ?? false;
    // Hidden until there is something to show.
    const material = new MeshBasicMaterial({ visible: false, transparent: crisp, alphaTest: crisp ? 0.01 : 0.5 });
    let disposed = false;
    material.addEventListener("dispose", () => {
      disposed = true;
      material.map?.dispose();
    });

    const failed = () => warn(`Icon "${icon.source}" could not be loaded`);
    const paint = (image: HTMLImageElement) => {
      if (disposed) return;
      try {
        material.map = texture(image, rect.width, rect.height, crisp, theme);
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
    return new Mesh(iconGeometry(model, rect), material);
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
