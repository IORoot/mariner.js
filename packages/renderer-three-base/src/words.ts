/**
 * Flat text: an Object that is only words (`EntityType.words`), its Label, lying on what it stands on. The
 * browser lays the words out, unseen, in a box of the Object's size, and they are painted from there onto a
 * surface in the scene. Every Renderer has them from here, so none draws these Objects itself.
 *
 * A Platform's top label (`top-label` in the Source), its name on its top face, is flat text too: along the edge from the bottom
 * corner of the screen to the right corner, chosen again as the view turns. It is part of the face: Links lie over
 * it, `text` Objects cover it, and a click on it is a click on the Platform.
 *
 * So is the Label of a flat shape (`EntityType.flat`) while its style is `on-shape`: in the box its type has for it, in
 * the middle. A click on it is a click on the shape.
 *
 * They are painted as finely as the view shows them, again only when that, the words or how they look changes, and
 * with an ellipsis where they don't all fit. A new Map keeps what is painted of the texts it leaves as they were.
 */
import {
  getEntityType,
  topLabelOn,
  type LabelLook,
  type MapNode,
  type MarinerMap,
  registryRevision,
  type Theme,
  turnRect,
  UNIT_PX,
} from "@mariner/core";
import {
  type BufferAttribute,
  type Camera,
  CanvasTexture,
  Color,
  Frustum,
  Group,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  type OrthographicCamera,
  PlaneGeometry,
  Raycaster,
  ShaderMaterial,
  Vector3,
} from "three";
import { bodyOf, colourIn, topLabelEdge, fontOf, type LabelStyle, paddingOf, PIXEL_FAMILY } from "./labels.ts";
import { isPlatform, isWords, isWrittenOn } from "./overlaps.ts";
import { refOf } from "./picking.ts";
import { createRecall } from "./recall.ts";
import { paintText, RICH_CSS, richText, shorten } from "./rich-text.ts";
import { turned, unturned } from "./turned.ts";

/** The camera layer the words are on, so that a drawing in large pixels can leave them out of those. An SVG uses 1 and 2. */
export const WORDS_LAYER = 3;

/** Units above what it stands on: over the tiles and borders of a Platform. */
const LIFT = 0.1;
/** A top label's: still over the patch where two Platforms overlap, but under the Links, which are raised to go over it. */
const TOP_LABEL_LIFT = 0.045;
const LINK_LIFT = 0.06;
/**
 * The most px to paint, all texts together: 64 MB of canvases, and 85 MB of textures made from them. Enough for
 * 170 texts of 16 x 6 Units in view at zoom 2 on a screen of 2 px to a CSS px, 42 at zoom 4 or 10 at zoom 8. Past that
 * they are all painted less finely.
 */
const MOST = 2 ** 24;
/** The most px a side to paint, which any graphics card can hold. */
const LARGEST = 8192;
/** The least contrast that small print needs, by WCAG. */
const READABLE = 4.5;

/** A top label's letters, in Units, unless the Header says otherwise: the same on every Platform. */
const LETTERS = 2;
/** Its line height, in letter heights. */
const LINE = 1.125;
/** Where its baseline sits in a line, in letter heights: the letters' bottom, not the line's, so the gap below them is the gap above. */
const BASELINE = 0.85;
/** Units it keeps from the Platform's edge and corner, to the letters. */
const MARGIN = 1.5;

/** The words as CSS has them: the canvas's own colours, which the browser gives multiplied by their opacity. */
const inkOf = (map: CanvasTexture) =>
  new ShaderMaterial({
    uniforms: { map: { value: map } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D map;
      varying vec2 vUv;
      void main() {
        vec4 ink = texture2D(map, vUv);
        if (ink.a < 0.004) discard;
        gl_FragColor = vec4(ink.rgb / ink.a, ink.a);
      }`,
  });

const textureOf = (canvas: HTMLCanvasElement) => {
  const texture = new CanvasTexture(canvas);
  texture.premultiplyAlpha = true;
  texture.minFilter = LinearMipmapLinearFilter;
  // It is always seen at a slant.
  texture.anisotropy = 16;
  return texture;
};

/** The surface a flat text is painted on. */
const surfaceOf = (geometry: PlaneGeometry, texture: CanvasTexture, order: number) => {
  const ink = inkOf(texture);
  const surface = new Mesh(geometry, ink);
  surface.layers.set(WORDS_LAYER);
  // After whatever else is see-through, or a faded Platform would be drawn over its words.
  surface.renderOrder = order;
  // Its material is changed, not copied, as it is painted again.
  surface.userData.decal = true;
  return { surface, ink };
};

const contrast = (a: Color, b: Color) => {
  // Three keeps colours in linear light, as WCAG's formula wants them.
  const [dark, light] = [a, b].map(({ r, g, b }) => 0.2126 * r + 0.7152 * g + 0.0722 * b).sort((x, y) => x - y);
  return (light! + 0.05) / (dark! + 0.05);
};

/** The first of the Renderer's label colours, black and white that can be read on these, or the best of them on a mixture. */
const readableOn = (grounds: readonly Color[], { text, textBackground }: Theme): string => {
  const colours = [text, textBackground, "#000000", "#ffffff"];
  const scores = colours.map((colour) => {
    const words = new Color(colour);
    return grounds.reduce((sum, ground) => sum + contrast(words, ground), 0) / grounds.length;
  });
  const enough = scores.findIndex((score) => score >= READABLE);
  return colours[enough < 0 ? scores.indexOf(Math.max(...scores)) : enough]!;
};

const DOWN = new Vector3(0, -1, 0);

/**
 * The colours of what lies under a Node, at a few spots: `ground` and then each Platform over it, as drawn.
 * Renderers shade and pattern a Platform's colour each in their own way, so what they built is asked.
 */
const coloursUnder = (map: MarinerMap, { position, size }: MapNode, built: Object3D, ground: Color): Color[] => {
  const opacities = new Map(map.nodes.map(({ id, opacity = 1 }) => [id, opacity]));
  const spots = [1, 3, 5].flatMap((across) => [1, 3, 5].map((deep) => [across / 6, deep / 6] as const));
  return spots.map(([across, deep]) => {
    const from = new Vector3(position.x + size.width * across, position.z + LIFT, position.y + size.depth * deep);
    // As a canvas blends what is see-through: in sRGB, which is darker than in linear light.
    const seen = ground.clone().convertLinearToSRGB();
    for (const { object, face, barycoord } of new Raycaster(from, DOWN).intersectObject(built).reverse()) {
      const ref = refOf(object);
      const { geometry, material } = object as Mesh;
      if (ref?.kind !== "node" || !face || !barycoord) continue;
      const { color, vertexColors } = material as MeshBasicMaterial;
      const painted = vertexColors && (geometry.getAttribute("color") as BufferAttribute | undefined);
      if (!painted && !color) continue;
      const drawn = painted ? new Color(0, 0, 0) : new Color(1, 1, 1);
      if (painted)
        for (const [corner, share] of [face.a, face.b, face.c].map((at, i) => [at, barycoord.getComponent(i)] as const))
          drawn.add(new Color().fromBufferAttribute(painted, corner).multiplyScalar(share));
      seen.lerp((color ? drawn.multiply(color) : drawn).convertLinearToSRGB(), opacities.get(ref.id) ?? 1);
    }
    return seen.convertSRGBToLinear();
  });
};

/** All that `coloursUnder` a Node goes by, measured from the Node, given which nodes hold others. */
const underKey = (map: MarinerMap, { position: at, size }: MapNode, holding: ReadonlySet<string | undefined>) =>
  JSON.stringify(
    map.nodes
      .filter(
        ({ position: p, size: s }) =>
          p.x < at.x + size.width && p.x + s.width > at.x && p.y < at.y + size.depth && p.y + s.depth > at.y,
      )
      .map(({ label: _label, look: _look, live: _live, stale: _stale, position: p, ...node }) => [
        node,
        [p.x - at.x, p.y - at.y, p.z - at.z],
        holding.has(node.id),
      ]),
  );

/**
 * `text` in lines no wider than `max`, broken between words, and inside one only if it is too long by itself.
 * Past `most` lines, the last that stays ends in an ellipsis.
 */
export const wrapLines = (text: string, max: number, most: number, measure: (text: string) => number): string[] => {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const longer = line ? `${line} ${word}` : word;
      if (measure(longer) <= max) {
        line = longer;
        continue;
      }
      if (line) lines.push(line);
      let rest = [...word];
      while (rest.length > 1 && measure(rest.join("")) > max) {
        let take = 1;
        while (measure(rest.slice(0, take + 1).join("")) <= max) take++;
        lines.push(rest.slice(0, take).join(""));
        rest = rest.slice(take);
      }
      line = rest.join("");
    }
    if (line) lines.push(line);
  }
  if (lines.length <= most) return lines;
  const kept = lines.slice(0, Math.max(0, most));
  const last = [...(kept.pop() ?? "")];
  if (most < 1) return [];
  while (last.length && measure(`${last.join("").trimEnd()}…`) > max) last.pop();
  return [...kept, `${last.join("").trimEnd()}…`];
};

/**
 * The lines of a top label on a face with this long an edge and this far across, in Units. The margins give way
 * before the name does: what still can't be shown is an ellipsis, and a face too small for that shows nothing.
 * `measure` gives a line's width in CSS px at zoom 1.
 */
export const topLabelLines = (
  name: string,
  along: number,
  across: number,
  measure: (text: string) => number,
  letters = LETTERS,
) => {
  const margins = 2 * MARGIN * UNIT_PX;
  const [long, deep] = [along * UNIT_PX, across * UNIT_PX];
  const line = LINE * letters * UNIT_PX;
  if (deep < line) return [];
  const wide = Math.max(long - margins, Math.min(measure("…"), long));
  const most = Math.max(1, Math.floor((deep - margins) / line));
  const lines = wrapLines(name, wide, most, measure);
  return lines.every((each) => measure(each) <= wide) ? lines : [];
};

/** What the words lie on where there is no Platform: a colour, and a picture over it if there is one. */
export interface Ground {
  readonly colour: Color;
  readonly picture?: CanvasImageSource | undefined;
  /** Whether the objects are tipped to face up. */
  readonly flipped?: boolean;
}

/** What an SVG needs of a text, as its surface's `userData.words`: its box, in CSS px at zoom 1, and what paints it. */
export interface Written {
  readonly width: number;
  readonly height: number;
  paint(context: CanvasRenderingContext2D): void;
}

interface FlatText {
  readonly id: string;
  /** All that its box was made from: while this is the same, so is what is painted. */
  readonly made: string;
  /** The words as the browser lays them out; a top label has none, as the Platform's Label says its name. */
  readonly box?: HTMLElement;
  /** Of the box, in CSS px at zoom 1. */
  width: number;
  height: number;
  /** Paints them at zoom 1, and returns whether they had to be cut short. */
  write(context: CanvasRenderingContext2D): boolean;
  /** Lays a top label along the edge this view has it on. */
  orient?(camera: Camera): void;
  readonly surface: Mesh;
  readonly ink: ShaderMaterial;
  readonly texture: CanvasTexture<HTMLCanvasElement>;
  /** Painted px for each CSS px at zoom 1; 0 when it is still to be painted as it now is. */
  density: number;
  /** Whether some of its words don't fit. */
  cut: boolean;
}

/** Steps of half a doubling, so that zooming paints only now and then. Never less than 1, which costs little. */
const stepUp = (density: number) => Math.max(1, 2 ** (Math.ceil(2 * Math.log2(density)) / 2));

export const createWords = (
  document: Document,
  own?: LabelStyle,
  opened?: (name: string) => void,
  /** Whether platforms have their names written on them. */
  named = true,
) => {
  const element = document.createElement("div");
  // Unseen but there: the browser lays it out, and a screen reader reads it.
  element.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none";
  element.dataset.mariner = "words";
  const style = element.appendChild(document.createElement("style"));
  let texts: FlatText[] = [];
  const grounds = createRecall<Color[]>();
  /** What is drawn of them. */
  let shown: "words" | "solid" | "nothing" = "words";
  const solid = new MeshBasicMaterial({ color: "#fd02fe" });

  const dot = Object.assign(document.createElement("canvas"), { width: 1, height: 1 });
  /** `under` with something painted over it, in any colour CSS can write. */
  const over = (under: Color, paint: (context: CanvasRenderingContext2D) => void): Color => {
    const context = dot.getContext("2d", { willReadFrequently: true })!;
    context.fillStyle = `#${under.getHexString()}`;
    context.fillRect(0, 0, 1, 1);
    // What the browser can't read as a colour is no colour, as in CSS.
    context.fillStyle = "transparent";
    paint(context);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return new Color(`rgb(${r},${g},${b})`);
  };

  /** The CSS colours of a text's words and background. `under` gives what it lies on. */
  const coloursOf = (look: LabelLook, theme: Theme, under: () => Color[]) => {
    const background = look.background && colourIn(theme, look.background);
    const colour = look.color
      ? colourIn(theme, look.color)
      : readableOn(
          under().map((ground) =>
            over(ground, (context) => {
              if (background) context.fillStyle = background;
              context.fillRect(0, 0, 1, 1);
            }),
          ),
          theme,
        );
    return { background, colour };
  };

  const boxOf = (
    { id, label, size }: MapNode,
    look: LabelLook,
    { background, colour }: ReturnType<typeof coloursOf>,
    centred = false,
  ): HTMLElement => {
    const box = document.createElement("div");
    box.dataset.mariner = "label";
    box.style.cssText =
      "position:absolute;top:0;left:0;box-sizing:border-box;overflow:hidden;text-align:left;opacity:0;" +
      `overflow-wrap:break-word;width:${size.width * UNIT_PX}px;height:${size.depth * UNIT_PX}px`;
    box.style.font = fontOf(look, own);
    box.style.padding = paddingOf(look);
    // Too many words start at the top, so that the ones cut off are the last.
    if (centred)
      box.style.cssText += ";display:grid;grid-template-columns:100%;align-content:safe center;text-align:center";
    if (background) box.style.background = background;
    box.style.color = colour;
    const linked = Boolean(look.href || look.opens);
    const body = bodyOf(document, look, opened);
    if (label === undefined) body.textContent = id;
    else body.append(richText(document, label, linked, true));
    box.append(body);
    if (linked) return box;
    // Seen but not followed: a click on the text is a click on the Object.
    for (const anchor of box.querySelectorAll("a[href]")) {
      const underlined = document.createElement("u");
      underlined.append(...anchor.childNodes);
      anchor.replaceWith(underlined);
    }
    return box;
  };

  /** Paints a text's words, at zoom 1. Returns whether they had to be cut short. */
  const write = (context: CanvasRenderingContext2D, box: HTMLElement): boolean => {
    // Cut only in a copy: a screen reader has them all, and at another size or in another font more may fit.
    const copy = box.cloneNode(true) as HTMLElement;
    box.after(copy);
    const cut = shorten(copy);
    paintText(context, copy, { left: 0, top: 0 });
    copy.remove();
    return cut;
  };

  /** A Label's name as plain words, keeping its line breaks. */
  const nameOf = ({ id, label }: MapNode): string => {
    if (label === undefined) return id;
    const made = richText(document, label, true, true);
    for (const line of made.querySelectorAll("br")) line.replaceWith("\n");
    return made.textContent!;
  };

  /** Counted up as fonts load, by which names may break elsewhere. */
  let fonts = 0;

  /** The top label of a Platform, not yet laid on any edge. */
  const topLabelOf = (
    node: MapNode,
    look: LabelLook,
    colours: readonly Color[],
    letters: number,
    align: NonNullable<MapNode["topLabelAlign"]>,
    colour: string | undefined,
    before: FlatText | undefined,
  ): FlatText => {
    const { size } = node;
    const name = nameOf(node);
    // As the Platform is drawn, and as a canvas darkens and lightens: in sRGB.
    const seen = colours.reduce((sum, colour) => sum.add(colour.clone().convertLinearToSRGB()), new Color(0, 0, 0));
    seen.multiplyScalar(1 / colours.length);
    const css = (colour: Color) => `rgb(${[colour.r, colour.g, colour.b].map((c) => Math.round(c * 255)).join(",")})`;
    // Darker than its Platform, or lighter on one too dark for that to be seen.
    const dark = 0.2126 * seen.r + 0.7152 * seen.g + 0.0722 * seen.b < 0.25;
    const shade = css(dark ? seen.clone().lerp(new Color(1, 1, 1), 0.6) : seen.clone().multiplyScalar(0.55));
    const face = colour ?? shade;
    const px = letters * UNIT_PX;
    const lineHeight = LINE * px;
    const bold = { font: own?.font ?? PIXEL_FAMILY, size: px, weight: 700 };
    const styled = fontOf({ size: px, ...(look.font && { font: look.font }) }, bold);
    // As an SVG's writer reads a font: with its style, and without a line height.
    const font = `normal ${styled.replace(/\/\d+px/, "")}`;
    const made = JSON.stringify([name, size.width, size.depth, letters, align, font, face]);
    // All of it, as laid and painted: the same Mesh goes into the new drawing.
    if (before?.made === made) return before;
    const texture = textureOf(document.createElement("canvas"));
    const { surface, ink } = surfaceOf(new PlaneGeometry(0, 0), texture, 0.5);
    surface.raycast = () => {};
    // Of its floor's slope, in large pixels: what it needs to show, and less than the Links have.
    surface.userData.slope = 0.6;
    const corners = [
      [0, 0],
      [size.width, 0],
      [size.width, size.depth],
      [0, size.depth],
    ].map(([x, z]) => new Vector3(x, TOP_LABEL_LIFT, z));

    let lines: string[] = [];
    let laid = "";
    const measure = (text: string) => {
      const context = dot.getContext("2d")!;
      context.font = font;
      return context.measureText(text).width;
    };
    const write = (context: CanvasRenderingContext2D) => {
      context.font = font;
      context.textBaseline = "alphabetic";
      context.fillStyle = face;
      lines.forEach((line, i) => {
        const spare = text.width - context.measureText(line).width;
        context.fillText(
          line,
          align === "left" ? 0 : align === "center" ? spare / 2 : spare,
          i * lineHeight + px * BASELINE,
        );
      });
      return false;
    };

    const orient = (camera: Camera) => {
      const { right, top: up } = camera as OrthographicCamera;
      // Wherever the Platform is, its edges go the same way on screen.
      const onScreen = corners.map((corner) => {
        const { x, y } = corner.clone().project(camera);
        return { x: x * right * UNIT_PX, y: -y * up * UNIT_PX };
      });
      const { from, to } = topLabelEdge(onScreen);
      const next = `${from},${to},${fonts}`;
      if (next === laid) return;
      laid = next;

      const end = corners[to]!;
      const along = end.clone().sub(corners[from]!);
      const length = along.length();
      along.normalize();
      // Towards the edge, from above: down, to the letters.
      const out = new Vector3(-along.z, 0, along.x);
      // The other side of the face: a rectangle's sides add up to half its way round.
      const deep = size.width + size.depth - length;
      lines = topLabelLines(name, length, deep, measure, letters);
      text.width = lines.length ? Math.ceil(Math.max(...lines.map(measure))) : 0;
      text.height = lines.length ? lines.length * lineHeight : 0;
      text.density = 0;
      const [width, height] = [text.width / UNIT_PX, text.height / UNIT_PX];
      // How far the block's middle is from the right corner.
      const inset = Math.min(MARGIN, (length - width) / 2) + width / 2;
      const back = align === "left" ? length - inset : align === "center" ? length / 2 : inset;
      // The line box is taller than the letters below their baseline, so the block moves that far towards the edge.
      const below = (LINE - BASELINE) * letters;
      const middle = end
        .clone()
        .addScaledVector(along, -back)
        .addScaledVector(out, below - Math.min(MARGIN, (deep - height) / 2) - height / 2);
      surface.geometry.dispose();
      surface.geometry = new PlaneGeometry(width, height)
        .rotateX(-Math.PI / 2)
        .rotateY(Math.atan2(-along.z, along.x))
        .translate(middle.x, middle.y, middle.z);
      surface.userData.words = lines.length
        ? ({ width: text.width, height: text.height, paint: (context) => void write(context) } satisfies Written)
        : undefined;
    };

    const text: FlatText = {
      id: node.id,
      made,
      width: 0,
      height: 0,
      surface,
      ink,
      texture,
      write,
      orient,
      density: 0,
      cut: false,
    };
    return text;
  };

  const repaint = (text: FlatText, density: number) => {
    const { width, height, texture } = text;
    const canvas = texture.image;
    const [columns, rows] = [width, height].map((side) => Math.max(1, Math.round(side * density))) as [number, number];
    // A texture can't change size: the next one is made anew.
    if (canvas.width !== columns || canvas.height !== rows) texture.dispose();
    // This clears it too.
    Object.assign(canvas, { width: columns, height: rows });
    const context = canvas.getContext("2d")!;
    context.scale(columns / width, rows / height);
    text.cut = text.write(context);
    texture.needsUpdate = true;
    text.density = density;
  };

  const free = ({ box, texture }: FlatText) => {
    box?.remove();
    texture.dispose();
  };

  /** The link that a text is, if it has an address or a diagram to lead to. */
  const linkOf = (id: string) =>
    texts.find((text) => text.id === id)?.box?.querySelector<HTMLElement>('[data-mariner="label-link"]') ?? undefined;

  return {
    element,
    linkOf,

    /** Whether any text is drawn. */
    any: () => shown !== "nothing" && texts.length > 0,

    /** Whether some of a text's words don't fit its box. `undefined` if it isn't flat text. */
    isCut: (id: string) => texts.find((text) => text.id === id && text.box)?.cut,

    /** Draws only the words' boxes, `solid`, or nothing of them, until told otherwise. */
    show(next: typeof shown) {
      shown = next;
      for (const { surface, ink } of texts) {
        surface.visible = next !== "nothing";
        surface.material = next === "solid" ? solid : ink;
      }
    },

    /** Adds the Map's texts to what a Renderer `built` of the rest, which must be in place. */
    add(map: MarinerMap, built: Object3D, theme: Theme, { colour, picture, flipped }: Ground) {
      const nodes = map.nodes.filter((node) => isWords(map, node) || (named && isWrittenOn(map, node)));
      const topLabelled = map.nodes.filter(
        (node) => named && node.childCount === undefined && isPlatform(map, node) && topLabelOn(map.header, node),
      );
      const before = new Map(texts.map((text) => [text.id, text]));
      texts = [];
      if (!nodes.length && !topLabelled.length) return before.forEach(free);
      // A link reached by keyboard comes into view, over the diagram, as it can't be seen to have the focus there.
      const focused =
        `[data-mariner="words"] :has(> :focus-visible){opacity:1!important;z-index:1;color:${theme.text}!important;` +
        `background:${theme.textBackground}!important}[data-mariner="words"] pre{white-space:pre-wrap}`;
      if (style.textContent !== RICH_CSS + focused) style.textContent = RICH_CSS + focused;
      const ground = picture ? over(colour, (context) => context.drawImage(picture, 0, 0, 1, 1)) : colour;
      built.updateMatrixWorld(true);
      grounds.turn();
      const holding = new Set(map.nodes.map(({ parent }) => parent));
      const all = JSON.stringify([map.header, theme, ground.getHex(), flipped, registryRevision()]);
      const under = (node: MapNode) =>
        grounds.get(`${all}${underKey(map, node, holding)}${JSON.stringify(node.size)}`, () =>
          coloursUnder(map, node, built, ground),
        );
      const objects = nodes.map((placed) => {
        const node = unturned(placed);
        /** Where they go on a flat shape; `text` is all words. */
        const face = getEntityType(node.type)?.flat?.(node.size).words;
        const { x, y, width, depth, height } = face ?? { x: 0, y: 0, ...node.size, height: 0 };
        const look = { ...map.header?.look, ...node.look };
        const spot = turnRect({ x, y, width, depth }, node.size, (placed.rotate ?? 0) / 90);
        const { position } = placed;
        const colours = coloursOf(look, theme, () =>
          under({
            ...placed,
            position: { x: position.x + spot.x, y: position.y + spot.y, z: position.z + height },
            size: { ...placed.size, width: spot.width, depth: spot.depth },
          }),
        );
        const made = JSON.stringify([node.label, width, depth, look, colours, Boolean(face)]);
        const was = before.get(node.id);
        const kept = was?.made === made ? was : undefined;
        if (kept) before.delete(node.id);
        const box = kept?.box ?? boxOf({ ...node, size: { ...node.size, width, depth } }, look, colours, Boolean(face));
        const texture = kept?.texture ?? textureOf(document.createElement("canvas"));

        const flat = new PlaneGeometry(width, depth)
          .rotateX(-Math.PI / 2)
          .translate(x + width / 2, height + LIFT, y + depth / 2);
        const { surface, ink } = surfaceOf(flat, texture, 1);
        // Over a Link that crosses it, at any zoom, as a Link is pulled towards the camera by as much.
        Object.assign(ink, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
        const size = { width: width * UNIT_PX, height: depth * UNIT_PX };
        surface.userData.words = { ...size, paint: (context) => void write(context, box) } satisfies Written;
        const { density, cut } = kept ?? { density: 0, cut: false };
        const paint = (context: CanvasRenderingContext2D) => write(context, box);
        texts.push({ id: placed.id, made, box, ...size, surface, ink, texture, write: paint, density, cut });
        const whole = new Group();
        whole.add(surface);
        // The shape itself is what is picked and traced.
        if (face) surface.raycast = () => {};
        else whole.userData.outline = flat;
        const object = new Group();
        object.add(turned(placed, whole));
        object.position.set(placed.position.x, placed.position.z, placed.position.y);
        object.userData.ref = { kind: "node", id: placed.id };
        return object;
      });
      const topLabels = topLabelled.map((node) => {
        const look = { ...map.header?.look, ...node.look };
        const { position, size } = node;
        const top = position.z + size.height;
        const raised = { ...node, position: { ...position, z: top } };
        const was = before.get(node.id);
        const colours = under(raised);
        const colour = node.topLabelColor ?? map.header?.topLabelColor;
        const text = topLabelOf(
          node,
          look,
          colours,
          node.topLabelSize ?? map.header?.topLabelSize ?? LETTERS,
          node.topLabelAlign ?? map.header?.topLabelAlign ?? "right",
          colour && colourIn(theme, colour),
          was,
        );
        if (was === text) before.delete(node.id);
        texts.push(text);
        const object = new Group();
        object.add(text.surface);
        object.position.set(position.x, top, position.y);
        object.userData.ref = { kind: "node", id: node.id };
        return object;
      });
      // Not before the colours are all read, which look through what is built.
      if (topLabels.length)
        for (const { position, userData } of built.children) if (userData.ref?.kind === "link") position.y += LINK_LIFT;
      for (const object of [...objects, ...topLabels]) built.add(object);
      before.forEach(free);
      // In the Map's order, after the style. One already in its place isn't touched, or a link in it would lose the focus.
      texts
        .flatMap(({ box }) => box ?? [])
        .forEach((box, i) => {
          const there = element.children[i + 1];
          if (there !== box) element.insertBefore(box, there ?? null);
        });
    },

    /** Call when the words would be laid out otherwise than they were, such as once a font has loaded. */
    outdate() {
      fonts++;
      for (const text of texts) text.density = 0;
    },

    /**
     * Paints the words that need it, for a drawing by `camera` with this many px to a CSS px at zoom 1. Call before
     * drawing: only what is on the page has a layout to paint.
     */
    paint(camera: Camera, density: number) {
      if (!texts.length) return;
      for (const text of texts) text.orient?.(camera);
      const sight = new Frustum().setFromProjectionMatrix(
        new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      );
      const fine = stepUp(density);
      const wanted = texts.map(({ surface, width, height }) => {
        surface.updateWorldMatrix(true, false);
        return Math.min(sight.intersectsObject(surface) ? fine : 1, LARGEST / Math.max(width, height));
      });
      let most = fine;
      const area = () =>
        texts.reduce((sum, { width, height }, i) => sum + width * height * Math.min(wanted[i]!, most) ** 2, 0);
      while (area() > MOST) most /= Math.SQRT2;
      texts.forEach((text, i) => {
        const next = Math.min(wanted[i]!, most);
        if (text.density !== next && element.offsetWidth) repaint(text, next);
      });
    },

    dispose() {
      texts.forEach(free);
      texts = [];
      element.remove();
    },
  };
};
