/**
 * An SVG of the diagram: vector shapes with Labels and flat text as text. Loaded only when one is asked for.
 * It holds no scripts and points at nothing outside itself.
 */
import { type Mesh, type Object3D, type OrthographicCamera, type ShaderMaterial, Vector3 } from "three";
import { shaderOpacity } from "./fade.ts";
import { FAMILY, FONT_URL } from "./labels.ts";
import {
  arrange,
  type Bitmap,
  type Corner,
  createRests,
  type Face,
  faceOf,
  hex,
  look,
  partBefore,
  readColours,
  type Rest,
  sampleGrid,
  scan,
  type Shape,
} from "./svg-faces.ts";
import { type Ink, keyOf, SEAM, seamsOf, stretches } from "./svg-lines.ts";
import { type Capture, capture } from "./svg-scene.ts";
import type { Written } from "./words.ts";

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

/** Flat text, over everything but Labels and what is in front of it. */
export interface Writing {
  /** Of its box on screen, in order round it from the top left. */
  readonly corners: readonly Corner[];
  /** Of its box in px of its own, which its words are placed by. */
  readonly width: number;
  readonly height: number;
  readonly opacity: number;
  readonly words: readonly (Words | Block)[];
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
  readonly writings?: readonly Writing[];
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
const see = (opacity: number) => ({ opacity: opacity < 1 ? +opacity.toFixed(3) : undefined });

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
    // A corner on a straight stretch says nothing. Within half a hundredth of a px, as the file's numbers are rounded.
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

/** Text at the slant of its box. `hidden` paints, in black, where something is in front of it: `number` tells its mask from others. */
const writingOf = (
  { corners: [from, right, , down], width, height, opacity, words }: Writing,
  hidden: readonly string[],
  number: number,
) => {
  const [across, along] = [right!, down!].map((to, i) =>
    [0, 1].map((k) => (to[k]! - from![k]!) / (i ? height : width)),
  ) as [number[], number[]];
  const matrix = [...across, ...along, from![0], from![1]].map((n) => +n.toFixed(4)).join(" ");
  // The inner one cuts off what sticks out of the box.
  const text = [
    `<g${attributes({ transform: `matrix(${matrix})`, ...see(opacity) })}><svg${attributes({ width, height })}>`,
    ...labelsOf(words),
    "</svg></g>",
  ];
  if (!hidden.length) return text;
  const id = `front${number}`;
  const everywhere = { x: "-1%", y: "-1%", width: "102%", height: "102%" };
  return [
    `<mask${attributes({ id, maskUnits: "userSpaceOnUse", ...everywhere })}>`,
    `<rect${attributes({ ...everywhere, fill: "#ffffff" })}/>`,
    ...hidden,
    `</mask><g${attributes({ mask: `url(#${id})` })}>`,
    ...text,
    "</g>",
  ];
};

/** What of these faces is in front of flat text, each as dark as it is solid. */
const frontsOf = async ({ corners }: Writing, faces: readonly Face[], rest: Rest) => {
  const text = faceOf(corners, { colour: "", opacity: 1 }, { part: -1, order: -1 });
  const paths = new Map<number, string>();
  for (let i = 0; text && i < faces.length; i++) {
    if (!(i & 1023)) await rest();
    const { bitmap, paint } = faces[i]!;
    // What an icon is on is there too.
    const part = bitmap ? [] : partBefore(faces[i]!, text);
    if (part.length) paths.set(paint.opacity, (paths.get(paint.opacity) ?? "") + pathOf(part, true));
  }
  // The stroke closes the hairlines between faces side by side.
  return [...paths].map(
    ([opacity, d]) => `<path${attributes({ stroke: "#000000", "stroke-width": SEAM, ...see(opacity), d })}/>`,
  );
};

const documentOf = (
  { width, height, background }: Pick<Drawing, "width" | "height" | "background">,
  parts: readonly string[],
) =>
  `<svg${attributes({ xmlns: "http://www.w3.org/2000/svg", width, height, viewBox: `0 0 ${width} ${height}` })}>\n` +
  `<rect${attributes({ width, height, fill: background })}/>\n${parts.join("\n")}\n</svg>\n`;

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
  return [...paths].map(([colour, d]) => `<path${attributes({ fill: hex(colour), d })}/>`);
};

export const drawSvg = async (drawing: Drawing, rest = createRests()): Promise<string> => {
  const { width, height, faces, lines, behind = [], writings = [], labels, pixels } = drawing;
  const grid = drawing.grid ?? sampleGrid(width, height);
  const [solid, clear] = [faces.filter((face) => !face.clear), faces.filter((face) => face.clear)];
  if (pixels && clear.some(({ paint }) => paint.lit))
    await readColours(clear, await look(clear, grid, rest), pixels.clear, rest);
  const samples = await look(solid, grid, rest);
  if (pixels) await readColours(solid, samples, pixels.solid, rest);

  const veils = faces.filter(({ veil }) => veil);
  const sights = { solid: { faces: solid, samples }, veils: { faces: veils, samples: await look(veils, grid, rest) } };

  const bitmaps = new Map<string, { readonly id: string; readonly bitmap: Bitmap }>();
  const painted: string[] = [];
  /** Shapes that follow each other in one colour are one path. */
  const layers: Shape[][] = [];
  const { shapes, dust } = await arrange(faces, sights, [width, height], rest);
  for (const shape of shapes) {
    const before = layers.at(-1)?.[0];
    const alone = shape.clear || shape.bitmap || before?.clear || before?.bitmap;
    if (!alone && before?.paint.colour === shape.paint.colour) layers.at(-1)!.push(shape);
    else layers.push([shape]);
  }
  const seams = seamsOf(layers);
  for (let i = 0; i < layers.length; i++) {
    if (!(i & 63)) await rest();
    const { paint, bitmap, clear: isClear } = layers[i]![0]!;
    if (bitmap) {
      if (!bitmaps.has(bitmap.url)) bitmaps.set(bitmap.url, { id: `picture${bitmaps.size}`, bitmap });
      const matrix = `matrix(${bitmap.matrix.map((n) => +n.toFixed(4)).join(" ")})`;
      const href = `#${bitmaps.get(bitmap.url)!.id}`;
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

  const seen = shapes.flatMap((shape) => shape.faces);
  const written: string[] = [];
  for (const [i, writing] of writings.entries())
    written.push(...writingOf(writing, await frontsOf(writing, seen, rest), i));

  const defs = [...bitmaps.values()].map(({ id, bitmap: { url, crisp } }) => {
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
    ...written,
    ...labelsOf(labels),
  ]);
};

/** What a painter of text does to a canvas, as a list. */
const record = (paintLabels: (context: CanvasRenderingContext2D) => void): Drawing["labels"] => {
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

/** The flat text in a scene, farthest first, for a picture of `width` by `height` px. */
const writingsIn = (content: Object3D, camera: OrthographicCamera, width: number, height: number): Writing[] => {
  const found: Writing[] = [];
  content.updateMatrixWorld();
  content.traverse((object) => {
    const written = object.userData.words as Written | undefined;
    if (!written) return;
    const { geometry, material, matrixWorld } = object as Mesh;
    // A plane has its corners row by row.
    const corners = [0, 1, 3, 2].map((i): Corner => {
      const at = new Vector3().fromBufferAttribute(geometry.getAttribute("position"), i);
      const { x, y, z } = at.applyMatrix4(matrixWorld).project(camera);
      return [((x + 1) / 2) * width, ((1 - y) / 2) * height, ((z + 1) / 2) * (camera.far - camera.near)];
    });
    const opacity = shaderOpacity(material as ShaderMaterial);
    found.push({ corners, width: written.width, height: written.height, opacity, words: record(written.paint) });
  });
  return found.sort((a, b) => b.corners[0]![2] - a.corners[0]![2]);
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
  /** The diagram, and the camera aimed at just what the canvas shows. */
  readonly content: Object3D;
  readonly camera: OrthographicCamera;
  /** Draws it again with each flat text's box in one colour, where it was drawn with none. */
  cover(): void;
}

/** A pixel look's own px, joined into rectangles of one colour. */
const drawPixels = async (
  { canvas, width, height, pixel, content, camera, cover }: PixelView,
  labels: Drawing["labels"],
  rest: Rest,
): Promise<string> => {
  const [columns, rows] = [Math.ceil(width / pixel), Math.ceil(height / pixel)];
  const copy = Object.assign(document.createElement("canvas"), { width: columns, height: rows });
  const context = copy.getContext("2d", { willReadFrequently: true })!;
  const read = () => {
    context.drawImage(canvas, 0, 0);
    return context.getImageData(0, 0, columns, rows).data;
  };
  const pixels = read();
  const writings = writingsIn(content, camera, canvas.width * pixel, canvas.height * pixel);
  if (writings.length) cover();
  const covered = writings.length ? read() : pixels;
  /** The px in front of each writing's box: those it didn't change. */
  const fronts = writings.map(({ corners }) => {
    const hidden = new Set<number>();
    scan(corners, { columns, rows, density: 1 / pixel }, (first, end) => {
      for (let i = first; i < end; i++)
        if ([0, 1, 2].every((k) => covered[4 * i + k] === pixels[4 * i + k])) hidden.add(i);
    });
    return hidden;
  });
  const counts = new Map<number, number>();
  const colourAt = (i: number) => (pixels[4 * i]! << 16) | (pixels[4 * i + 1]! << 8) | pixels[4 * i + 2]!;
  for (let i = 0; i < columns * rows; i++) counts.set(colourAt(i), (counts.get(colourAt(i)) ?? 0) + 1);
  // The commonest is the backdrop: one rectangle under the rest.
  const ground = [...counts].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  const colourOver = (i: number) => (colourAt(i) === ground ? NOTHING : colourAt(i));
  const pixelled = async (colour: (i: number) => number) => {
    const grid = attributes({ "shape-rendering": "crispEdges", transform: `scale(${pixel})` });
    return [`<g${grid}>`, ...(await rectangles(columns, rows, colour, rest)), "</g>"];
  };
  const written: string[] = [];
  for (const [i, writing] of writings.entries()) {
    const front = fronts[i]!;
    const hidden = front.size ? await pixelled((at) => (front.has(at) ? 0 : NOTHING)) : [];
    written.push(...writingOf(writing, hidden, i));
  }
  return documentOf({ width, height, background: hex(ground) }, [
    ...(await pixelled(colourOver)),
    ...written,
    ...labelsOf(labels),
  ]);
};

const drawScene = async (
  { gather, pixels: reading, ...shot }: ReturnType<typeof capture> & Pick<Drawing, "writings">,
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
  const labels = record(paintLabels);
  const rest = createRests(signal);
  const drawn =
    "canvas" in view
      ? drawPixels(view, labels, rest)
      : drawScene(
          { ...capture(view), writings: writingsIn(view.content, view.camera, view.width, view.height) },
          labels,
          rest,
        );
  return drawn.then(withFont).then((svg) => new Blob([svg], { type: "image/svg+xml" }));
};
