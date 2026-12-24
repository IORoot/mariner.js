/**
 * Flat text: an Object that is only words (`EntityType.words`), its Label, lying on what it stands on. The
 * browser lays the words out, unseen, in a box of the Object's size, and they are painted from there onto a
 * surface in the scene. Every Renderer has them from here, so none draws these Objects itself.
 */
import { type LabelLook, type MapNode, type MarinerMap, type Theme, UNIT_PX } from "@mariner/core";
import {
  type BufferAttribute,
  CanvasTexture,
  Color,
  Group,
  LinearMipmapLinearFilter,
  type Material,
  Mesh,
  type MeshBasicMaterial,
  type Object3D,
  PlaneGeometry,
  Raycaster,
  ShaderMaterial,
  Vector3,
} from "three";
import { colourIn, fontOf, type LabelStyle, paddingOf } from "./labels.ts";
import { isWords } from "./overlaps.ts";
import { refOf } from "./picking.ts";
import { paintText, RICH_CSS, richText } from "./rich-text.ts";
import { turned, unturned } from "./turned.ts";

/** The camera layer the words are on, so that a drawing in large pixels can leave them out of those. */
export const WORDS_LAYER = 1;

/** Units above what it stands on: over the tiles and borders of a Platform. */
const LIFT = 0.1;
/** Painted px for each CSS px at zoom 1. shortcut: soft when zoomed in past this, until the zoom decides it (#132). */
const DENSITY = 4;
/** The most px a side to paint. */
const LARGEST = 4096;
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

export const createWords = (document: Document, own?: LabelStyle) => {
  const element = document.createElement("div");
  // Unseen but there: the browser lays it out, and a screen reader reads it.
  element.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none;opacity:0";
  /** Paints each of the texts showing. */
  let paints: (() => void)[] = [];
  /** Whether they are still to be painted as they now are. */
  let stale = false;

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

  const boxOf = ({ id, label, size }: MapNode, look: LabelLook, theme: Theme, under: () => Color[]) => {
    const box = document.createElement("div");
    box.dataset.mariner = "label";
    box.style.cssText =
      "position:absolute;top:0;left:0;box-sizing:border-box;overflow:hidden;text-align:left;" +
      `overflow-wrap:break-word;width:${size.width * UNIT_PX}px;height:${size.depth * UNIT_PX}px`;
    box.style.font = fontOf(look, own);
    box.style.padding = paddingOf(look);
    const background = look.background && colourIn(theme, look.background);
    if (background) box.style.background = background;
    box.style.color = look.color
      ? colourIn(theme, look.color)
      : readableOn(
          under().map((colour) =>
            over(colour, (context) => {
              if (background) context.fillStyle = background;
              context.fillRect(0, 0, 1, 1);
            }),
          ),
          theme,
        );
    if (label === undefined) box.textContent = id;
    else box.append(richText(document, label, false));
    // Seen but not followed: a click on the text is a click on the Object.
    for (const anchor of box.querySelectorAll("a[href]")) {
      const underlined = document.createElement("u");
      underlined.append(...anchor.childNodes);
      anchor.replaceWith(underlined);
    }
    return box;
  };

  return {
    element,

    /** Whether any text is showing. */
    any: () => paints.length > 0,

    /** Adds the Map's texts to what a Renderer `built` of the rest, which must be in place. */
    add(map: MarinerMap, built: Object3D, theme: Theme, { colour, picture }: Ground) {
      const nodes = map.nodes.filter((node) => isWords(map, node));
      element.textContent = "";
      paints = [];
      if (!nodes.length) return;
      element.append(Object.assign(document.createElement("style"), { textContent: RICH_CSS }));
      const ground = picture ? over(colour, (context) => context.drawImage(picture, 0, 0, 1, 1)) : colour;
      built.updateMatrixWorld(true);
      const made = nodes.map((placed) => {
        const node = unturned(placed);
        const { width, depth } = node.size;
        const box = boxOf(node, { ...map.header?.look, ...node.look }, theme, () =>
          coloursUnder(map, placed, built, ground),
        );
        element.append(box);
        const canvas = document.createElement("canvas");
        const density = Math.min(DENSITY, LARGEST / (Math.max(width, depth) * UNIT_PX));
        canvas.width = Math.round(width * UNIT_PX * density);
        canvas.height = Math.round(depth * UNIT_PX * density);
        const texture = new CanvasTexture(canvas);
        texture.premultiplyAlpha = true;
        texture.minFilter = LinearMipmapLinearFilter;
        // It is always seen at a slant.
        texture.anisotropy = 16;
        paints.push(() => {
          const context = canvas.getContext("2d")!;
          context.setTransform(1, 0, 0, 1, 0, 0);
          context.clearRect(0, 0, canvas.width, canvas.height);
          context.scale(density, density);
          paintText(context, box, { left: 0, top: 0 });
          texture.needsUpdate = true;
        });

        const flat = new PlaneGeometry(width, depth).rotateX(-Math.PI / 2).translate(width / 2, LIFT, depth / 2);
        const material: Material = inkOf(texture);
        material.addEventListener("dispose", () => texture.dispose());
        const surface = new Mesh(flat, material);
        surface.layers.set(WORDS_LAYER);
        // After whatever else is see-through, or a faded Platform would be drawn over its words.
        surface.renderOrder = 1;
        // Its material is changed, not copied, as it is painted again.
        surface.userData.decal = true;
        const whole = new Group();
        whole.add(surface);
        whole.userData.outline = flat;
        const object = new Group();
        object.add(turned(placed, whole));
        object.position.set(placed.position.x, placed.position.z, placed.position.y);
        object.userData.ref = { kind: "node", id: placed.id };
        return object;
      });
      built.add(...made);
      stale = true;
    },

    /** Call when the words would be laid out otherwise than they were, such as once a font has loaded. */
    outdate() {
      stale = true;
    },

    /** Paints the words if they need it. Call before drawing: only what is on the page has a layout to paint. */
    paint() {
      if (!stale || !element.offsetWidth) return;
      stale = false;
      for (const paint of paints) paint();
    },
  };
};
