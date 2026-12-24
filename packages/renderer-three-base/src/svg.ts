/**
 * An SVG of the diagram: vector shapes with Labels as text. Loaded only when one is asked for.
 * It holds no scripts and points at nothing outside itself.
 */
import { FAMILY, FONT_URL } from "./labels.ts";
import {
  arrange,
  type Corner,
  createRests,
  type Face,
  type Ink,
  keyOf,
  look,
  type Picture,
  readColours,
  type Rest,
  sampleGrid,
  SEAM,
  seamsOf,
  type Shape,
  stretches,
} from "./svg-faces.ts";
import { type Capture, capture } from "./svg-scene.ts";

/** Text on one line. */
interface Words {
  text: string;
  readonly x: number;
  /** Of the line it stands on. */
  readonly y: number;
  width: number;
  readonly colour: string;
  readonly opacity: number;
  /** As a canvas has it: style, weight, size and family. */
  readonly font: string;
}

/** A block of colour behind words. */
interface Block {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly colour: string;
  readonly opacity: number;
}

export interface Drawing {
  /** In CSS px. */
  readonly width: number;
  readonly height: number;
  readonly background: string;
  readonly faces: readonly Face[];
  readonly lines: readonly Ink[];
  /** Lines and dots behind everything. */
  readonly behind?: readonly (Ink | Block)[];
  /** Over everything, in order. */
  readonly labels: readonly (Words | Block)[];
  /** The lit faces as they are drawn, solid ones and clear ones apart, `grid` px to the picture. */
  readonly pixels?: Readonly<Record<"solid" | "clear", Uint8Array>>;
  readonly grid?: ReturnType<typeof sampleGrid>;
}

/** Safe in an attribute and as text. What XML can't hold at all is left out. */
const escaped = (text: string) =>
  text
    .toWellFormed()
    // biome-ignore lint/suspicious/noControlCharactersInRegex: these are what it is for.
    .replace(/[\0-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const attributes = (values: Readonly<Record<string, string | number | undefined>>) =>
  Object.entries(values)
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => ` ${name}="${escaped(String(value))}"`)
    .join("");

const short = (hundredths: number) => String(hundredths / 100).replace(/^(-?)0\./, "$1.");
/** As few characters as can be, to a hundredth of a px. */
const number = (value: number) => short(Math.round(value * 100));
const see = (opacity: number, name = "opacity") => ({ [name]: opacity < 1 ? +opacity.toFixed(3) : undefined });

/** Path data through these points, each written as the step from the one before. */
const pathOf = (points: readonly Corner[], closed: boolean) => {
  let path = "";
  let [x, y] = [0, 0];
  points.forEach((point, i) => {
    const [nextX, nextY] = [Math.round(point[0] * 100), Math.round(point[1] * 100)];
    const [across, down] = [short(nextX - x), short(nextY - y)];
    path += `${i === 0 ? "M" : i === 1 ? "l" : across.startsWith("-") ? "" : " "}${across}${down.startsWith("-") ? "" : " "}${down}`;
    [x, y] = [nextX, nextY];
  });
  return closed ? `${path}z` : path;
};

/** The outline of faces that lie side by side: the edges that no two of them share. */
const outlineOf = (faces: readonly Face[]) => {
  /** By the corner they start at. */
  const edges = new Map<number, { readonly to: number; readonly corner: Corner }[]>();
  for (const { corners } of faces)
    corners.forEach((corner, i) => {
      const [from, to] = [keyOf(corner), keyOf(corners[(i + 1) % corners.length]!)];
      if (from === to) return;
      const back = edges.get(to);
      const same = back?.findIndex((edge) => edge.to === from) ?? -1;
      if (same >= 0) {
        back!.splice(same, 1);
        if (!back!.length) edges.delete(to);
      } else if (edges.has(from)) edges.get(from)!.push({ to, corner });
      else edges.set(from, [{ to, corner }]);
    });
  let path = "";
  while (edges.size) {
    const loop: Corner[] = [];
    let [at] = edges.keys();
    for (let next = edges.get(at!); next; next = edges.get(at!)) {
      const { to, corner } = next.pop()!;
      if (!next.length) edges.delete(at!);
      loop.push(corner);
      at = to;
    }
    // A corner on a straight stretch says nothing.
    const bends = loop.filter((p, i) => {
      const [o, q] = [loop.at(i - 1)!, loop[(i + 1) % loop.length]!];
      const off = (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
      return Math.abs(off) > 0.005 * Math.hypot(q[0] - o[0], q[1] - o[1]);
    });
    if (bends.length > 2) path += pathOf(bends, true);
  }
  return path;
};

/** Path data for lines, going on from one to the next where they meet. */
const joined = (lines: Iterable<readonly [Corner, Corner]>) => {
  const runs: Corner[][] = [];
  for (const [from, to] of lines) {
    const last = runs.at(-1);
    if (last && keyOf(last.at(-1)!) === keyOf(from)) last.push(to);
    else runs.push([from, to]);
  }
  return runs.map((run) => pathOf(run, false)).join("");
};

/** Lines, one path for each look. */
const inkPaths = async (
  lines: readonly Ink[],
  stretchesOf: (line: Ink) => ReturnType<typeof stretches>,
  rest: Rest,
) => {
  const paths = new Map<string, { readonly ink: Ink; readonly seen: (readonly [Corner, Corner])[] }>();
  for (let i = 0; i < lines.length; i++) {
    if (!(i & 63)) await rest();
    const ink = lines[i]!;
    for (const [from, to, shows] of stretchesOf(ink)) {
      const opacity = ink.opacity * shows;
      const key = `${ink.colour} ${ink.width} ${opacity}`;
      if (!paths.has(key)) paths.set(key, { ink: { ...ink, opacity }, seen: [] });
      paths.get(key)!.seen.push([from, to]);
    }
  }
  // Outlines are wider than what is drawn inside them, and go over it.
  const byWidth = [...paths.values()].sort((a, b) => a.ink.width - b.ink.width);
  return byWidth.map(({ ink: { colour, width, opacity }, seen }) => {
    const pen = { "stroke-width": number(width), "stroke-linecap": "round", "stroke-linejoin": "round" };
    return `<path fill="none"${attributes({ stroke: colour, ...pen, ...see(opacity), d: joined(seen) })}/>`;
  });
};

const blockOf = ({ x, y, width, height, colour, opacity }: Block) =>
  `<rect${attributes({ x: number(x), y: number(y), width: number(width), height: number(height), fill: colour, ...see(opacity) })}/>`;

const labelsOf = (labels: Drawing["labels"]) =>
  labels.map((label) => {
    if (!("text" in label)) return blockOf(label);
    const { text, x, y, width, colour, opacity, font } = label;
    // A style can have a space in it: `oblique 10deg`.
    const [, style, weight, size, family] = /^(.+?) ([\d.]+) (\S+px) (.*)$/.exec(font)!;
    return `<text${attributes({
      x: number(x),
      y: number(y),
      textLength: number(width),
      fill: colour,
      ...see(opacity),
      "font-style": style === "normal" ? undefined : style,
      "font-weight": weight,
      "font-size": size,
      "font-family": family,
    })}>${escaped(text)}</text>`;
  });

const documentOf = (
  { width, height, background }: Pick<Drawing, "width" | "height" | "background">,
  parts: readonly string[],
) =>
  `<svg${attributes({ xmlns: "http://www.w3.org/2000/svg", width, height, viewBox: `0 0 ${width} ${height}` })}>\n` +
  `<rect${attributes({ width, height, fill: background })}/>\n${parts.join("\n")}\n</svg>\n`;

const css = (colour: number) => `#${colour.toString(16).padStart(6, "0")}`;

const NOTHING = -1;

/** A grid of px, each a colour or `NOTHING`, joined into rectangles of one colour: a path for each. */
const rectangles = async (columns: number, rows: number, colourAt: (at: number) => number, rest: Rest) => {
  const left = Int32Array.from({ length: columns * rows }, (_, at) => colourAt(at));
  const paths = new Map<number, string>();
  for (let y = 0; y < rows; y++) {
    await rest();
    for (let x = 0; x < columns; x++) {
      const start = y * columns + x;
      const colour = left[start]!;
      if (colour === NOTHING) continue;
      let across = 1;
      while (x + across < columns && left[start + across] === colour) across++;
      let down = 1;
      grow: for (; y + down < rows; down++)
        for (let i = 0; i < across; i++) if (left[start + down * columns + i] !== colour) break grow;
      for (let j = 0; j < down; j++) left.fill(NOTHING, start + j * columns, start + j * columns + across);
      paths.set(colour, `${paths.get(colour) ?? ""}M${x} ${y}h${across}v${down}h-${across}z`);
    }
  }
  return [...paths].map(([colour, d]) => `<path${attributes({ fill: css(colour), d })}/>`);
};

export const drawSvg = async (drawing: Drawing, rest = createRests()): Promise<string> => {
  const { width, height, faces, lines, behind = [], labels, pixels } = drawing;
  const grid = drawing.grid ?? sampleGrid(width, height);
  const [solid, clear] = [faces.filter((face) => !face.clear), faces.filter((face) => face.clear)];
  if (pixels && clear.some(({ paint }) => paint.lit))
    await readColours(clear, await look(clear, grid, rest), pixels.clear, rest);
  const samples = await look(solid, grid, rest);
  if (pixels) await readColours(solid, samples, pixels.solid, rest);

  const veils = faces.filter(({ veil }) => veil);
  const sights = { solid: { faces: solid, samples }, veils: { faces: veils, samples: await look(veils, grid, rest) } };

  const pictures = new Map<string, { readonly id: string; readonly picture: Picture }>();
  const painted: string[] = [];
  /** Shapes that follow each other in one colour are one path. */
  const layers: Shape[][] = [];
  const { shapes, dust } = await arrange(faces, sights, [width, height], rest);
  for (const shape of shapes) {
    const before = layers.at(-1)?.[0];
    const alone = shape.clear || shape.picture || before?.clear || before?.picture;
    if (!alone && before?.paint.colour === shape.paint.colour) layers.at(-1)!.push(shape);
    else layers.push([shape]);
  }
  const seams = seamsOf(layers);
  for (let i = 0; i < layers.length; i++) {
    if (!(i & 63)) await rest();
    const { paint, picture, clear: isClear } = layers[i]![0]!;
    if (picture) {
      if (!pictures.has(picture.url)) pictures.set(picture.url, { id: `picture${pictures.size}`, picture });
      const matrix = `matrix(${picture.matrix.map((n) => +n.toFixed(4)).join(" ")})`;
      const href = `#${pictures.get(picture.url)!.id}`;
      painted.push(`<use${attributes({ href, transform: matrix, ...see(paint.opacity) })}/>`);
      continue;
    }
    const d = layers[i]!.map((shape) => outlineOf(shape.faces)).join("");
    if (d) painted.push(`<path${attributes({ fill: paint.colour, ...(isClear && see(paint.opacity)), d })}/>`);
    const under = joined(seams[i]!);
    if (under) painted.push(`<path${attributes({ fill: "none", stroke: paint.colour, d: under })}/>`);
  }

  if (dust.size) {
    // A little coarser in colour, which makes for fewer and larger rectangles.
    const colourAt = (at: number) => {
      const face = solid[samples.seen[at]!];
      return face && dust.has(face) ? Number.parseInt(face.paint.colour.slice(1), 16) & 0xf8f8f8 : NOTHING;
    };
    painted.push(`<g${attributes({ transform: `scale(${1 / samples.density})` })}>`);
    painted.push(...(await rectangles(samples.columns, samples.rows, colourAt, rest)), "</g>");
  }

  const defs = [...pictures.values()].map(({ id, picture: { url, crisp } }) => {
    const style = crisp ? "image-rendering:pixelated" : undefined;
    return `<image${attributes({ id, width: 1, height: 1, preserveAspectRatio: "none", style, href: url })}/>`;
  });
  return documentOf(drawing, [
    ...(defs.length ? [`<defs>${defs.join("\n")}</defs>`] : []),
    ...(await inkPaths(
      behind.filter((one) => "from" in one),
      ({ from, to }) => [[from, to, 1]],
      rest,
    )),
    ...behind.filter((one) => "height" in one).map(blockOf),
    `<g${attributes({ "stroke-width": SEAM })}>`,
    ...painted,
    "</g>",
    ...(await inkPaths(lines, (line) => stretches(line, sights), rest)),
    ...labelsOf(labels),
  ]);
};

/** What the painter of Labels does to a canvas, as a list. */
const recordLabels = (paintLabels: (context: CanvasRenderingContext2D) => void): Drawing["labels"] => {
  const measure = document.createElement("canvas").getContext("2d")!;
  const labels: (Words | Block)[] = [];
  let [left, top] = [0, 0];
  const recorder = {
    font: "",
    fillStyle: "",
    globalAlpha: 1,
    translate(x: number, y: number) {
      left += x;
      top += y;
    },
    measureText(text: string) {
      measure.font = this.font;
      return measure.measureText(text);
    },
    fillRect(x: number, y: number, width: number, height: number) {
      labels.push({ x: x + left, y: y + top, width, height, colour: this.fillStyle, opacity: this.globalAlpha });
    },
    fillText(text: string, x: number, y: number) {
      const { font, fillStyle: colour, globalAlpha: opacity } = this;
      const { width } = this.measureText(text);
      const words: Words = { text, x: x + left, y: y + top, width, colour, opacity, font };
      const last = labels.at(-1);
      // Words side by side are one piece of text, which is easier to edit.
      if (last && "text" in last && last.y === words.y && last.colour === colour && last.font === font) {
        const gap = words.x - last.x - last.width;
        if (last.opacity === opacity && gap >= 0 && gap < this.measureText(" ").width * 1.5) {
          last.width += gap + width;
          last.text += `${gap > 0.5 ? " " : ""}${text}`;
          return;
        }
      }
      labels.push(words);
    },
  };
  paintLabels(recorder as unknown as CanvasRenderingContext2D);
  return labels;
};

/** The Labels' pixel font, carried in the file as nobody else has it. Without it they fall back to another. */
const withFont = async (svg: string) => {
  if (!svg.includes(FAMILY)) return svg;
  try {
    const bytes = new Uint8Array(await (await fetch(FONT_URL)).arrayBuffer());
    const data = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
    const face = `<style>@font-face{font-family:${FAMILY};src:url(data:font/woff2;base64,${data})}</style>`;
    return svg.replace("\n", () => `\n${face}\n`);
  } catch {
    return svg;
  }
};

/** A pixel look's canvas, just drawn, which may overhang the picture. */
interface PixelView {
  readonly canvas: HTMLCanvasElement;
  /** Of the picture, in CSS px. */
  readonly width: number;
  readonly height: number;
  /** CSS px to a rendered one. */
  readonly pixel: number;
}

/** A pixel look's own px, joined into rectangles of one colour. */
const drawPixels = async (
  { canvas, width, height, pixel }: PixelView,
  labels: Drawing["labels"],
  rest: Rest,
): Promise<string> => {
  const [columns, rows] = [Math.ceil(width / pixel), Math.ceil(height / pixel)];
  const copy = Object.assign(document.createElement("canvas"), { width: columns, height: rows });
  const context = copy.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(canvas, 0, 0);
  const { data: pixels } = context.getImageData(0, 0, columns, rows);
  const counts = new Map<number, number>();
  const colourAt = (i: number) => (pixels[4 * i]! << 16) | (pixels[4 * i + 1]! << 8) | pixels[4 * i + 2]!;
  for (let i = 0; i < columns * rows; i++) counts.set(colourAt(i), (counts.get(colourAt(i)) ?? 0) + 1);
  // The commonest is the backdrop: one rectangle under the rest.
  const ground = [...counts].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  const colourOver = (i: number) => (colourAt(i) === ground ? NOTHING : colourAt(i));
  return documentOf({ width, height, background: css(ground) }, [
    `<g${attributes({ "shape-rendering": "crispEdges", transform: `scale(${pixel})` })}>`,
    ...(await rectangles(columns, rows, colourOver, rest)),
    "</g>",
    ...labelsOf(labels),
  ]);
};

const drawScene = async (
  { gather, pixels: reading, ...shot }: ReturnType<typeof capture>,
  labels: Drawing["labels"],
  rest: Rest,
) => {
  // Together, so that either can fail first and nothing is left to fail unheard.
  const [faces, pixels] = await Promise.all([gather(rest), reading]);
  return drawSvg({ ...shot, faces, pixels, labels }, rest);
};

/**
 * Everything that may change is read from the scene, or from a pixel look's canvas, before this returns.
 * What follows only works on that, a little at a time, so that the page stays usable, and so that `signal` can
 * stop it: it then rejects with the signal's reason.
 */
export const exportSvg = (
  view: Capture | PixelView,
  paintLabels: (context: CanvasRenderingContext2D) => void,
  signal?: AbortSignal,
): Promise<Blob> => {
  const labels = recordLabels(paintLabels);
  const rest = createRests(signal);
  const drawn = "canvas" in view ? drawPixels(view, labels, rest) : drawScene(capture(view), labels, rest);
  return drawn.then(withFont).then((svg) => new Blob([svg], { type: "image/svg+xml" }));
};
