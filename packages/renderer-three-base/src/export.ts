/**
 * Pictures: what of the view one shows and how large it is, and the rendered canvas and the labels
 * composited into an image file at that size.
 */
import type { PictureFormat, PictureOptions } from "@mariner/core";
import type { Box } from "./labels.ts";

/** In px, on a screen or in an image. */
export interface Size {
  readonly width: number;
  readonly height: number;
}

export const TOO_LARGE = "The picture is too large for this browser to draw: try a smaller size";

/** The most px a side that a WebP can have. */
const WEBP_LIMIT = 16_383;

/** CSS px left round everything drawn. */
const MARGIN = 16;

/**
 * What a picture shows, in CSS px from the view's top left: the view, or with `drawn`, all of that and
 * a margin, wherever it is. `step` is the CSS px of a drawn pixel, which the edges don't cut through.
 */
export const pictureFrame = ({ width, height }: Size, drawn?: Box, step = 1): Box => {
  if (!drawn) return { left: 0, top: 0, width, height };
  const span = (from: number, length: number) => {
    const start = Math.floor((from - MARGIN) / step) * step;
    return [start, Math.ceil((from + length + MARGIN) / step) * step - start] as const;
  };
  const [left, across] = span(drawn.left, drawn.width);
  const [top, down] = span(drawn.top, drawn.height);
  return { left, top, width: across, height: down };
};

/** The largest canvas area known to work, to begin with one that every browser can draw, and the smallest known not to. */
let [roomy, cramped] = [4096 ** 2, Infinity];

/** Whether a canvas this large can be drawn on. Browsers cap the area, each at its own, and only trying one tells. */
const canvasHolds = (width: number, height: number) => {
  const area = width * height;
  if (area > roomy && area < cramped) {
    const canvas = Object.assign(document.createElement("canvas"), { width, height });
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context?.fillRect(width - 1, height - 1, 1, 1);
    if (context && !isBlank(context)) roomy = area;
    else cramped = area;
    // Lets go of its memory now, not when it is collected.
    canvas.width = canvas.height = 0;
  }
  return area <= roomy;
};

/** Whether nothing was drawn at the last px, as when a canvas is too large: drawing on it then does nothing. */
const isBlank = (context: CanvasRenderingContext2D) => {
  try {
    return !context.getImageData(context.canvas.width - 1, context.canvas.height - 1, 1, 1).data[3];
  } catch {
    return true;
  }
};

/**
 * A picture's size in image px, given the CSS px it shows and the most px a side that can be drawn.
 * It is too large if the browser can't draw it or the format can't hold it.
 */
export const pictureSize = (size: Size, scale: number, limit: number, format?: PictureFormat) =>
  pictureSizeWhere(canvasHolds, size, scale, limit, format);

/** `pictureSize` where `holds` says whether a canvas can be that large, for tests, which have no canvas. */
export const pictureSizeWhere = (
  holds: typeof canvasHolds,
  { width, height }: Size,
  scale: number,
  limit: number,
  format: PictureFormat = "png",
) => {
  const size = { width: Math.round(width * scale), height: Math.round(height * scale) };
  const most = format === "webp" ? Math.min(limit, WEBP_LIMIT) : limit;
  return { ...size, tooLarge: Math.max(size.width, size.height) > most || !holds(size.width, size.height) };
};

/** The box round all of these. */
export const around = (boxes: readonly Box[]): Box => {
  const left = Math.min(...boxes.map((box) => box.left));
  const top = Math.min(...boxes.map((box) => box.top));
  return {
    left,
    top,
    width: Math.max(...boxes.map((box) => box.left + box.width)) - left,
    height: Math.max(...boxes.map((box) => box.top + box.height)) - top,
  };
};

/** A canvas's own px that differ from its top left one, boxed. Call in the same task as the render. */
export const inkedPart = (canvas: HTMLCanvasElement): Box | undefined => {
  const { width, height } = canvas;
  const copy = Object.assign(canvas.ownerDocument.createElement("canvas"), { width, height });
  const context = copy.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(canvas, 0, 0);
  const { data } = context.getImageData(0, 0, width, height);
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const at = 4 * (y * width + x);
      const apart =
        Math.abs(data[at]! - data[0]!) + Math.abs(data[at + 1]! - data[1]!) + Math.abs(data[at + 2]! - data[2]!);
      // Less is the last of a soft shadow, which nobody sees end.
      if (apart < 12) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = y;
    }
  return right < 0 ? undefined : { left, top, width: right + 1 - left, height: bottom + 1 - top };
};

/**
 * Call in the same task as the render. `size` is the picture's in CSS px, `ratio` its image px for each
 * of them, and `pixel` the image px of a rendered one; `canvas` may overhang the picture.
 */
export const exportPicture = (
  canvas: HTMLCanvasElement,
  size: Size,
  ratio: number,
  pixel: number,
  paintLabels?: (context: CanvasRenderingContext2D) => void,
  { format = "png", quality }: Partial<PictureOptions> = {},
): Promise<Blob> => {
  const image = canvas.ownerDocument.createElement("canvas");
  image.width = Math.round(size.width * ratio);
  image.height = Math.round(size.height * ratio);
  const context = image.getContext("2d");
  if (!context) throw new Error(TOO_LARGE);
  context.imageSmoothingEnabled = false;
  context.drawImage(canvas, 0, 0, canvas.width * pixel, canvas.height * pixel);
  context.scale(ratio, ratio);
  paintLabels?.(context);
  // The backdrop fills it, so a clear px is a drawing that failed.
  if (isBlank(context)) throw new Error(TOO_LARGE);
  return new Promise((resolve, reject) => {
    const type = `image/${format}`;
    image.toBlob(
      (blob) => {
        if (!blob) reject(new Error(TOO_LARGE));
        // A browser hands back a PNG for a format it can't make.
        else if (blob.type !== type)
          reject(new Error("This browser can't make that kind of picture: pick another format"));
        else resolve(blob);
      },
      type,
      quality,
    );
  });
};
