/**
 * Flat text: an Object that is only words (`EntityType.words`), its Label, lying on what it stands on. The
 * browser lays the words out, unseen, in a box of the Object's size, and they are painted from there onto a
 * surface in the scene. Every Renderer has them from here, so none draws these Objects itself.
 *
 * They are painted as finely as the view shows them, again only when that, the words or how they look changes, and
 * with an ellipsis where they don't all fit. A new Map keeps what is painted of the texts it leaves as they were.
 */
import { type LabelLook, type MapNode, type MarinerMap, type Theme, UNIT_PX } from "@mariner/core";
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
  PlaneGeometry,
  Raycaster,
  ShaderMaterial,
  Vector3,
} from "three";
import { bodyOf, colourIn, fontOf, type LabelStyle, paddingOf } from "./labels.ts";
import { isWords } from "./overlaps.ts";
import { refOf } from "./picking.ts";
import { paintText, RICH_CSS, richText, shorten } from "./rich-text.ts";
import { turned, unturned } from "./turned.ts";

/** The camera layer the words are on, so that a drawing in large pixels can leave them out of those. An SVG uses 1 and 2. */
export const WORDS_LAYER = 3;

/** Units above what it stands on: over the tiles and borders of a Platform. */
const LIFT = 0.1;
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

/** What the words lie on where there is no Platform: a colour, and a picture over it if there is one. */
export interface Ground {
  readonly colour: Color;
  readonly picture?: CanvasImageSource | undefined;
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
  readonly box: HTMLElement;
  /** Of the box, in CSS px at zoom 1. */
  readonly width: number;
  readonly height: number;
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

export const createWords = (document: Document, own?: LabelStyle, opened?: (name: string) => void) => {
  const element = document.createElement("div");
  // Unseen but there: the browser lays it out, and a screen reader reads it.
  element.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none";
  element.dataset.mariner = "words";
  const style = element.appendChild(document.createElement("style"));
  let texts: FlatText[] = [];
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
  ): HTMLElement => {
    const box = document.createElement("div");
    box.dataset.mariner = "label";
    box.style.cssText =
      "position:absolute;top:0;left:0;box-sizing:border-box;overflow:hidden;text-align:left;opacity:0;" +
      `overflow-wrap:break-word;width:${size.width * UNIT_PX}px;height:${size.depth * UNIT_PX}px`;
    box.style.font = fontOf(look, own);
    box.style.padding = paddingOf(look);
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

  const repaint = (text: FlatText, density: number) => {
    const { box, width, height, texture } = text;
    const canvas = texture.image;
    const [columns, rows] = [width, height].map((side) => Math.max(1, Math.round(side * density))) as [number, number];
    // A texture can't change size: the next one is made anew.
    if (canvas.width !== columns || canvas.height !== rows) texture.dispose();
    // This clears it too.
    Object.assign(canvas, { width: columns, height: rows });
    const context = canvas.getContext("2d")!;
    context.scale(columns / width, rows / height);
    text.cut = write(context, box);
    texture.needsUpdate = true;
    text.density = density;
  };

  const free = ({ box, texture }: FlatText) => {
    box.remove();
    texture.dispose();
  };

  /** The link that a text is, if it has an address or a diagram to lead to. */
  const linkOf = (id: string) =>
    texts.find((text) => text.id === id)?.box.querySelector<HTMLElement>('[data-mariner="label-link"]') ?? undefined;

  return {
    element,
    linkOf,

    /** Whether any text is drawn. */
    any: () => shown !== "nothing" && texts.length > 0,

    /** Whether some of a text's words don't fit its box. `undefined` if it isn't flat text. */
    isCut: (id: string) => texts.find((text) => text.id === id)?.cut,

    /** Draws only the words' boxes, `solid`, or nothing of them, until told otherwise. */
    show(next: typeof shown) {
      shown = next;
      for (const { surface, ink } of texts) {
        surface.visible = next !== "nothing";
        surface.material = next === "solid" ? solid : ink;
      }
    },

    /** Adds the Map's texts to what a Renderer `built` of the rest, which must be in place. */
    add(map: MarinerMap, built: Object3D, theme: Theme, { colour, picture }: Ground) {
      const nodes = map.nodes.filter((node) => isWords(map, node));
      const before = new Map(texts.map((text) => [text.id, text]));
      texts = [];
      if (!nodes.length) return before.forEach(free);
      // A link reached by keyboard comes into view, over the diagram, as it can't be seen to have the focus there.
      const focused =
        `[data-mariner="words"] :has(> :focus-visible){opacity:1!important;z-index:1;color:${theme.text}!important;` +
        `background:${theme.textBackground}!important}[data-mariner="words"] pre{white-space:pre-wrap}`;
      if (style.textContent !== RICH_CSS + focused) style.textContent = RICH_CSS + focused;
      const ground = picture ? over(colour, (context) => context.drawImage(picture, 0, 0, 1, 1)) : colour;
      built.updateMatrixWorld(true);
      const objects = nodes.map((placed) => {
        const node = unturned(placed);
        const { width, depth } = node.size;
        const look = { ...map.header?.look, ...node.look };
        const colours = coloursOf(look, theme, () => coloursUnder(map, placed, built, ground));
        const made = JSON.stringify([node.label, width, depth, look, colours]);
        const was = before.get(node.id);
        const kept = was?.made === made ? was : undefined;
        if (kept) before.delete(node.id);
        const box = kept?.box ?? boxOf(node, look, colours);
        const texture = kept?.texture ?? textureOf(document.createElement("canvas"));

        const flat = new PlaneGeometry(width, depth).rotateX(-Math.PI / 2).translate(width / 2, LIFT, depth / 2);
        const ink = inkOf(texture);
        const surface = new Mesh(flat, ink);
        surface.layers.set(WORDS_LAYER);
        // After whatever else is see-through, or a faded Platform would be drawn over its words.
        surface.renderOrder = 1;
        // Its material is changed, not copied, as it is painted again.
        surface.userData.decal = true;
        const size = { width: width * UNIT_PX, height: depth * UNIT_PX };
        surface.userData.words = { ...size, paint: (context) => void write(context, box) } satisfies Written;
        const { density, cut } = kept ?? { density: 0, cut: false };
        texts.push({ id: placed.id, made, box, ...size, surface, ink, texture, density, cut });
        const whole = new Group();
        whole.add(surface);
        whole.userData.outline = flat;
        const object = new Group();
        object.add(turned(placed, whole));
        object.position.set(placed.position.x, placed.position.z, placed.position.y);
        object.userData.ref = { kind: "node", id: placed.id };
        return object;
      });
      built.add(...objects);
      before.forEach(free);
      // In the Map's order, after the style. One already in its place isn't touched, or a link in it would lose the focus.
      texts.forEach(({ box }, i) => {
        const there = element.children[i + 1];
        if (there !== box) element.insertBefore(box, there ?? null);
      });
    },

    /** Call when the words would be laid out otherwise than they were, such as once a font has loaded. */
    outdate() {
      for (const text of texts) text.density = 0;
    },

    /**
     * Paints the words that need it, for a drawing by `camera` with this many px to a CSS px at zoom 1. Call before
     * drawing: only what is on the page has a layout to paint.
     */
    paint(camera: Camera, density: number) {
      if (!texts.length) return;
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
