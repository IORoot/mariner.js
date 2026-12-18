/**
 * Icons painted on models: one textured square on each voxel face an icon
 * covers, so it follows the model's surface and turns with it, pixelated to the
 * theme's palette unless `[crisp]`.
 */
import type { MapIcon, MapNode, Theme } from "@infrastructuremap/core";
import { createIconPainter, faceGeometry, type FaceSquare, fitted, type IconRect } from "@infrastructuremap/renderer-three-base";
import { type BufferGeometry, CanvasTexture, Color, NearestFilter } from "three";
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

/**
 * A square on the outermost voxel face under each unit of the rectangle, in
 * three.js axes from the model's corner. Units with no voxel behind them are
 * left out.
 */
const iconGeometry = ({ layers }: VoxelSkin, rect: IconRect): BufferGeometry => {
  const { face, u, v, width, height } = rect;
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

  const squares: FaceSquare[] = [];
  for (let i = 0; i < width; i++) {
    for (let j = 0; j < height; j++) {
      const depth = depthAt(u + i, v + j);
      if (depth !== undefined) squares.push({ a: u + i, b: v + j, width: 1, height: 1, depth });
    }
  }
  return faceGeometry(rect, { width: across, depth: deep }, squares);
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
    const n = new Color(hex).getHex();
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
  return result;
};

export const createPixelIcons = () => {
  const painter = createIconPainter({
    material: ({ crisp = false }) => ({ transparent: crisp, alphaTest: crisp ? 0.01 : 0.5 }),
    texture: (image, { width, height }, { crisp = false }, theme) => texture(image, width, height, crisp, theme),
  });
  return {
    reset: painter.reset,
    settled: painter.settled,
    mesh: (node: MapNode, model: VoxelSkin, icon: MapIcon, isPlatform: boolean, theme: Theme, redraw: () => void) =>
      painter.mesh(node, icon, isPlatform, theme, redraw, (rect) => iconGeometry(model, rect)),
  };
};
