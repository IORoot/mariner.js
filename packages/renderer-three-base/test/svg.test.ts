import { expect, test } from "vitest";
import { drawSvg } from "../src/svg.ts";
import { type Corner, faceOf } from "../src/svg-faces.ts";

/** A square on screen, as deep into the page at its left and right sides as these say. */
const square = (
  left: number,
  top: number,
  size: number,
  [near, far]: [number, number],
  colour: string,
  part: number,
) => {
  const [right, bottom] = [left + size, top + size];
  const corners: Corner[] = [
    [left, top, near],
    [right, top, far],
    [right, bottom, far],
    [left, bottom, near],
  ];
  return faceOf(corners, { colour, opacity: 1 }, { part, order: part })!;
};

test("an SVG leaves out what is hidden, paints the nearer shape last and holds Labels as escaped text", async () => {
  const svg = await drawSvg({
    width: 100,
    height: 60,
    background: "#ffffff",
    faces: [
      square(20, 20, 30, [5, 5], "#00ff00", 1),
      square(10, 10, 30, [9, 9], "#ff0000", 2),
      // Behind the green one.
      square(25, 25, 10, [7, 7], "#0000ff", 3),
      // These two pass through each other half way across.
      square(60, 10, 20, [2, 4], "#111111", 4),
      square(60, 10, 20, [4, 2], "#222222", 5),
    ],
    lines: [],
    labels: [
      {
        text: `<b>"R&D"</b>\u0001`,
        x: 10,
        y: 50,
        width: 40,
        colour: "#000000",
        opacity: 1,
        font: "oblique 10deg 700 11px mono, sans",
      },
    ],
  });
  expect(svg).not.toContain("#0000ff");
  expect(svg.indexOf("#ff0000")).toBeGreaterThan(0);
  expect(svg.indexOf("#00ff00")).toBeGreaterThan(svg.indexOf("#ff0000"));
  // Each is seen on its own side of the middle, where the later one is cut.
  expect(svg.indexOf("#222222")).toBeGreaterThan(svg.indexOf("#111111"));
  expect(svg).toContain(`fill="#222222" d="M70 10l10 0 0 20-10 0z"`);
  expect(svg).toContain(`font-style="oblique 10deg" font-weight="700" font-size="11px" font-family="mono, sans"`);
  expect(svg).toContain("&lt;b&gt;&quot;R&amp;D&quot;&lt;/b&gt;</text>");
  expect(svg).not.toMatch(/<script|\son\w+=|https?:(?!\/\/www\.w3\.org)/);

  // Flat text is text at its own slant, less what is in front of it.
  const lying = (z: number, text: string) => ({
    corners: [
      [10, 20, z],
      [50, 0, z],
      [70, 10, z],
      [30, 30, z],
    ] as Corner[],
    width: 80,
    height: 40,
    opacity: 1,
    words: [{ text, x: 2, y: 12, width: 30, colour: "#123456", opacity: 1, font: "normal 400 11px mono" }],
  });
  const flat = await drawSvg({
    width: 100,
    height: 60,
    background: "#ffffff",
    faces: [square(20, 5, 10, [5, 5], "#00ff00", 1), square(0, 0, 60, [9, 9], "#ff0000", 2)],
    lines: [],
    writings: [lying(7, "<under>"), lying(3, "over")],
    labels: [],
  });
  const [under, over] = flat.split("&lt;under&gt;</text>");
  expect(under).toContain(`transform="matrix(0.5 -0.25 0.5 0.25 10 20)"`);
  expect(under!.match(/<mask/g)).toHaveLength(1);
  expect(over).toContain("over</text>");
  expect(over).not.toContain("mask=");
});
