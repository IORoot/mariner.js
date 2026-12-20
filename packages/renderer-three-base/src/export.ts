/**
 * PNG export: the rendered canvas and the labels composited at device
 * resolution, so the file matches the screen pixel for pixel.
 */
import type { createLabelOverlay } from "./labels.ts";

/**
 * Call in the same task as the render. `scale` is the device pixels per rendered
 * pixel; `canvas` must sit in a parent that clips it to the visible view.
 */
export const exportPng = (
  canvas: HTMLCanvasElement,
  scale: number,
  labels: ReturnType<typeof createLabelOverlay> | undefined,
): Promise<Blob> => {
  const view = canvas.parentElement!;
  const ratio = window.devicePixelRatio;
  const image = view.ownerDocument.createElement("canvas");
  image.width = Math.round(view.clientWidth * ratio);
  image.height = Math.round(view.clientHeight * ratio);
  const context = image.getContext("2d")!;
  context.imageSmoothingEnabled = false;
  context.drawImage(canvas, 0, 0, canvas.width * scale, canvas.height * scale);
  context.scale(ratio, ratio);
  labels?.paint(context);
  return new Promise((resolve, reject) => {
    image.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("exportPng: could not encode the image"))),
      "image/png",
    );
  });
};
