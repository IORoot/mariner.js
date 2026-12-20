/** A short piece of a Link's line, showing its colour, line style and arrows. Plain SVG: no WebGL. */
import type { MapLink } from "mariner-js";

const DASHES = { solid: "", dashed: "5 3", thick: "" };
const WIDTHS = { solid: 2, dashed: 2, thick: 4 };

const shape = (name: string, attributes: Record<string, string | number>) => {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, `${value}`);
  return element;
};

/** Left is `from`, right is `to`. */
export const lineSample = ({ style, arrows }: Pick<MapLink, "style" | "arrows">, colour: string) => {
  const svg = shape("svg", { viewBox: "0 0 48 12", width: "100%", height: 12, fill: colour, "aria-hidden": "true" });
  // Short of an end with an arrowhead, which it would otherwise poke out of.
  const [start, end] = [arrows === "both" ? 8 : 1, arrows === "none" ? 47 : 40];
  svg.append(
    shape("line", {
      x1: start,
      x2: end,
      y1: 6,
      y2: 6,
      stroke: colour,
      "stroke-width": WIDTHS[style],
      "stroke-dasharray": DASHES[style],
    }),
  );
  if (arrows !== "none") svg.append(shape("path", { d: "M47 6 L38 1 V11 Z" }));
  if (arrows === "both") svg.append(shape("path", { d: "M1 6 L10 1 V11 Z" }));
  return svg;
};
