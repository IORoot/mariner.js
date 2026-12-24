import { expect, test } from "vitest";
import { pictureFrame, pictureSize } from "../src/export.ts";

test("a picture is the view or what is drawn with a margin, at each scale, and may be too large to draw", () => {
  const view = { width: 1400, height: 851 };
  const sizes = (frame: { width: number; height: number }, limit: number) =>
    [1, 2, 4].map((scale) => {
      const { width, height, tooLarge } = pictureSize(frame, scale, limit, "png", () => true);
      return `${width} × ${height}${tooLarge ? " too large" : ""}`;
    });
  expect(sizes(pictureFrame(view), 5600)).toEqual(["1400 × 851", "2800 × 1702", "5600 × 3404"]);
  expect(sizes(pictureFrame(view), 3000)).toEqual(["1400 × 851", "2800 × 1702", "5600 × 3404 too large"]);

  // Sticking out past the view's top left, in a look whose pixels are 2 CSS px: a whole number of them.
  const drawn = { left: -20.4, top: 50.2, width: 300.3, height: 200.1 };
  const whole = pictureFrame(view, drawn, 2);
  expect(whole).toEqual({ left: -38, top: 34, width: 334, height: 234 });
  expect(sizes(whole, 1000)).toEqual(["334 × 234", "668 × 468", "1336 × 936 too large"]);
  // Some browsers cap a canvas's area too, well inside the limit on its sides.
  expect(
    [1, 2, 4].map((scale) => {
      const holds = (width: number, height: number) => width * height <= 4096 ** 2;
      return pictureSize(view, scale, 16384, "png", holds).tooLarge;
    }),
  ).toEqual([false, false, true]);
  // A WebP's sides stop at 16,383 px, whatever the browser can draw.
  const wide = { width: 4096, height: 10 };
  expect(pictureSize(wide, 4, 32768, "jpeg").tooLarge).toBe(false);
  expect(pictureSize(wide, 4, 32768, "webp").tooLarge).toBe(true);
  expect(pictureSize({ width: 16383, height: 10 }, 1, 32768, "webp").tooLarge).toBe(false);
  // Tall and narrow: the longer side is what counts.
  expect(sizes({ width: 100, height: 600 }, 1000)).toEqual([
    "100 × 600",
    "200 × 1200 too large",
    "400 × 2400 too large",
  ]);
});
