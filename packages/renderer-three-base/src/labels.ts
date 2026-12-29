/**
 * The label overlay: HTML text over the canvas, so it stays at full screen
 * resolution however coarsely the scene is rendered.
 *
 * Every node but flat text (`words.ts`) gets a label (its id if it has none): an entity's sits above its
 * top face, a platform's on the edge facing the viewer, clear of what stands on
 * it. A collapsed container's also carries its child count. A renderer
 * can label anything else, e.g. a link, by giving an object in its drawing a
 * `userData.label` string, `userData.parts` (`LabelPart`s), or both; the text
 * sits beside the object's position.
 * Labels that would overlap fade out, node labels outlasting the others. One
 * label, that of what is pointed at or selected, is brought to the front.
 */
import {
  BW_DOWN,
  BW_UP,
  DOWN_COLOUR,
  DEFAULT_TEMPLATE,
  type ElementRef,
  fillTemplate,
  type Highlight,
  type LabelLook,
  type LabelPosition,
  type MapNode,
  type MarinerMap,
  STALE_COLOUR,
  type Theme,
  UP,
  UP_COLOUR,
} from "@mariner/core";
import { type Camera, type Object3D, Vector3 } from "three";
import { FADED } from "./fade.ts";
import { isWords, isWrittenOn } from "./overlaps.ts";
import { paintText, RICH_CSS, richText } from "./rich-text.ts";

/** Installed fonts only, so no file ships; each glyph comes from the first one the machine has. */
export const PIXEL_FAMILY = `"Courier New",Verdana`;
const FADE = "opacity 150ms";

/** CSS px. */
const FONT_SIZE = 11;
const PADDING = { x: 4, y: 1 };
/** Space between a label's text and its badge, which has `PADDING.x` of its own. */
const BADGE_GAP = 4;
/** CSS px a callout's box sits above its anchor unless the Source says, so that its dotted line has room to show. */
const CALLOUT_RISE = 24;
/** How many heights a crowded callout may try before it is hidden. */
const CALLOUT_SPOTS = 8;

/** A drawing's own way of setting names. */
export interface LabelStyle {
  /** A CSS font family list. */
  readonly font: string;
  /** In CSS px. */
  readonly size: number;
  readonly weight?: number;
  /** An object's name goes under its footprint, clear of it, instead of over its top. */
  readonly below?: boolean;
}

const familyOf = (name: string) =>
  ({
    pixel: PIXEL_FAMILY,
    sans: "system-ui,sans-serif",
    serif: "Georgia,serif",
    mono: "ui-monospace,monospace",
  })[name] ?? `"${name}",sans-serif`;

/** A look as CSS's `font`, over the drawing's `own` way of setting names. */
export const fontOf = ({ size, font }: LabelLook, own?: LabelStyle): string => {
  const px = size ?? own?.size ?? FONT_SIZE;
  return `${own?.weight ?? 400} ${px}px/${Math.round(px * 1.3)}px ${font ? familyOf(font) : (own?.font ?? familyOf("pixel"))}`;
};

/** A look as CSS's `padding`. */
export const paddingOf = ({ padding }: LabelLook): string =>
  (padding ?? [PADDING.y, PADDING.x]).map((side) => `${side}px`).join(" ");

/** A palette name stands for the theme's colour of that name. */
export const colourIn = ({ palette }: Theme, colour: string): string => palette[colour] ?? colour;

/** What a label's text goes in: a link if its look leads somewhere. `opened` is told the diagram that one opens. */
export const bodyOf = (
  document: Document,
  { href, opens }: LabelLook,
  opened?: (name: string) => void,
): HTMLElement => {
  const body = document.createElement(href || opens ? "a" : "div");
  if (opens) {
    // Not an address, so a link only in what it does and says.
    Object.assign(body, { title: `Open ${opens}`, tabIndex: 0 });
    body.setAttribute("role", "link");
    body.dataset.mariner = "label-link";
    body.addEventListener("click", () => opened?.(opens));
    body.addEventListener("keydown", (event) => (event as KeyboardEvent).key === "Enter" && opened?.(opens));
  } else if (href) {
    Object.assign(body, { href, target: "_blank", rel: "noopener noreferrer", title: href });
    body.dataset.mariner = "label-link";
  }
  return body;
};

export interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface Candidate {
  /** Where the label may go, best first. */
  readonly spots: readonly Box[];
  /** Where a single anchor is, for a callout's line. */
  readonly anchor?: Point | undefined;
  /** Higher wins a crowded place. */
  readonly priority: number;
  /** The spot it is showing in. Kept if possible, so that labels don't flicker. */
  readonly last: number | undefined;
  /** Put where it is by hand: shown whatever it overlaps. */
  readonly pinned?: boolean;
}

const overlap = (a: Box, b: Box) =>
  a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;

/** The spot to show each label in so that no two overlap; `undefined` hides it. */
export const uncrowded = (candidates: readonly Candidate[]): (number | undefined)[] => {
  const chosen: (number | undefined)[] = candidates.map(() => undefined);
  const kept: Box[] = [];
  const ranked = [...candidates.entries()].sort(
    ([, a], [, b]) =>
      Number(b.pinned ?? false) - Number(a.pinned ?? false) ||
      b.priority - a.priority ||
      Number(b.last !== undefined) - Number(a.last !== undefined),
  );
  for (const [index, { spots, last, pinned }] of ranked) {
    const order = [...spots.keys()];
    if (last !== undefined) order.unshift(last);
    const spot = pinned ? 0 : order.find((i) => kept.every((other) => !overlap(spots[i]!, other)));
    if (spot === undefined) continue;
    kept.push(spots[spot]!);
    chosen[index] = spot;
  }
  return chosen;
};

/**
 * Which label comes to the front, given what each names: the one under the pointer, else that of what is hovered,
 * else that of what is selected.
 */
export const raisedLabel = (
  refs: readonly (ElementRef | undefined)[],
  under: number | undefined,
  hovered: ElementRef | null,
  selected: ElementRef | null,
): number | undefined => {
  if (under !== undefined) return under;
  for (const wanted of [hovered, selected]) {
    const found = refs.findIndex((ref) => ref && ref.kind === wanted?.kind && ref.id === wanted.id);
    if (found >= 0) return found;
  }
  return undefined;
};

/**
 * Spots as offsets from the anchor, in label widths and heights. A node's label
 * sits above it. Another label may also go to either side, below or above, clear
 * of the node labels along its cable.
 */
const ABOVE = [-0.5, -1] as const;
const NODE_SPOTS = [ABOVE];
const OTHER_SPOTS = [ABOVE, [-1, 0], [0, 0], [-1, -1], [0, -1]] as const;
/** The lowest a node's label ranks; a line's ranks below it. */
const NODE_PRIORITY = 0.5;
/** A line with live values says more than a plain one, so it wins a crowded place from it. */
const LIVE_LINE_PRIORITY = 0.25;

interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * Where a platform's label may go, best first, given its top face's corners on
 * screen (CSS px, y down) in order round the face.
 */
export const platformSpots = (
  corners: readonly Point[],
  size: { readonly width: number; readonly height: number },
): Box[] => {
  const front = corners.reduce((best, corner, index) => (corner.y > corners[best]!.y ? index : best), 0);
  const tip = corners[front]!;
  const centred = ({ x, y }: Point, down = -0.5): Box => ({
    ...size,
    left: x - size.width / 2,
    top: y + down * size.height,
  });
  const edges = [1, 3].map((step) => {
    const end = corners[(front + step) % 4]!;
    return { x: (tip.x + end.x) / 2, y: (tip.y + end.y) / 2, run: Math.abs(tip.x - end.x) };
  });
  // The wider edge is the one more nearly facing us; level ones keep left before right.
  edges.sort((a, b) => (Math.abs(a.run - b.run) > 1 ? b.run - a.run : a.x - b.x));
  return [...edges.map((middle) => centred(middle)), centred(tip, 0)];
};

/**
 * The edge a platform's top label runs along, as indices of its top face's corners on screen (CSS px,
 * y down) in order round the face: from the bottom corner to the neighbour further right, where it ends.
 */
export const topLabelEdge = (corners: readonly Point[]): { from: number; to: number } => {
  // Level to within a px, as seen from above: the left one, so that the bottom edge is taken.
  const lower = (a: Point, b: Point) => (Math.abs(a.y - b.y) > 1 ? a.y > b.y : a.x < b.x);
  const from = corners.reduce((best, corner, index) => (lower(corner, corners[best]!) ? index : best), 0);
  const [before, after] = [(from + 3) % 4, (from + 1) % 4];
  return { from, to: corners[after]!.x > corners[before]!.x ? after : before };
};

/**
 * A callout's dotted line, in its box's own CSS px: from the anchor to the box's
 * near edge, or none where the box covers the anchor.
 */
export const leaderOf = (anchor: Point, box: Box): { left: number; top: number; height: number } => {
  const left = anchor.x - box.left;
  if (box.top + box.height <= anchor.y) return { left, top: box.height, height: anchor.y - box.top - box.height };
  if (box.top >= anchor.y) return { left, top: anchor.y - box.top, height: box.top - anchor.y };
  return { left, top: 0, height: 0 };
};

/** Where a callout's box may go, best first: `rise` above its anchor, then a box higher each time. */
export const calloutSpots = (anchor: Point, size: { readonly width: number; readonly height: number }, rise: number) =>
  Array.from(
    { length: CALLOUT_SPOTS },
    (_, level): Box => ({
      ...size,
      left: anchor.x - size.width / 2,
      top: anchor.y - rise - size.height - level * (size.height + PADDING.x),
    }),
  );

/** A label's place against the screen bounds of what it names. */
export const positioned = (
  position: LabelPosition,
  points: readonly Point[],
  size: { readonly width: number; readonly height: number },
): Box => {
  const across = points.map((point) => point.x);
  const down = points.map((point) => point.y);
  const [left, right, top, bottom] = [Math.min(...across), Math.max(...across), Math.min(...down), Math.max(...down)];
  const centre = { left: (left + right - size.width) / 2, top: (top + bottom - size.height) / 2 };
  const sides = {
    center: centre,
    top: { left: centre.left, top: top - size.height },
    bottom: { left: centre.left, top: bottom },
    left: { left: left - size.width, top: centre.top },
    right: { left: right, top: centre.top },
  };
  return { ...size, ...sides[position] };
};

export { UP_COLOUR };

/** A stretch of a label that is only ever text, in its own colour if it has one. */
export interface LabelPart {
  readonly text: string;
  readonly colour?: string;
}

/** In a Link's label its two percentages go by their direction, up before down. */
const DIRECTIONS: Readonly<Record<string, string>> = { [BW_UP]: "up", [BW_DOWN]: "down" };
const rank = (metric: string) => Object.keys(DIRECTIONS).indexOf(metric) >>> 0;

/** Each live metric's latest value with its unit, such as `cpu 42 %`. `up` is the dot instead. */
export const metricParts = (live: MapNode["live"]): LabelPart[] =>
  Object.entries(live ?? {})
    .filter(([metric]) => metric !== UP)
    .sort(([a], [b]) => rank(a) - rank(b))
    .map(([metric, { value, unit, colour }]) => ({
      text: `${DIRECTIONS[metric] ?? metric} ${value}${unit === undefined ? "" : ` ${unit}`}`,
      ...(colour !== undefined && { colour }),
    }));

/** The dot an Object's `up` value draws: green when up, red when down, grey when stale, none without a boolean one. */
export const statusDot = (live: MapNode["live"], stale = false): string | undefined => {
  const up = live?.[UP]?.value;
  if (typeof up !== "boolean") return undefined;
  return stale ? STALE_COLOUR : up ? UP_COLOUR : DOWN_COLOUR;
};

interface Label {
  readonly element: HTMLElement;
  /** The Node or Link it names, if either. */
  ref?: ElementRef | undefined;
  /** The opacity it is faded to, when a pick or a plain selection leaves it out. */
  faded?: number | undefined;
  /** World position the label belongs to; a platform's top corners, in order round it. */
  readonly anchors: readonly Vector3[];
  readonly priority: number;
  placed?: boolean;
  /** Where the Source puts it, and how far from there. */
  readonly position?: LabelPosition | undefined;
  readonly offset?: LabelLook["offset"] | undefined;
  readonly pinned?: boolean;
  readonly style?: LabelLook["style"];
  readonly lineLength?: number | undefined;
  /** What holds a callout's dotted line, apart from `element` so that it goes under every label. */
  readonly leader?: HTMLElement | undefined;
  /** Where the one anchor is on screen, once placed. */
  anchor?: Point | undefined;
  /** Goes under the lowest of its anchors on screen. */
  readonly below?: boolean;
  /** The spot it is showing in; absent while hidden. */
  spot: number | undefined;
  /** Where it was last drawn, in CSS px from the view's top left. */
  box?: Box;
  size?: { readonly width: number; readonly height: number };
}

/** Where a label goes, in CSS px from the view's top left; with no `spot` there is no room for it. */
export interface Placed {
  readonly box: Box;
  readonly spot: number | undefined;
  /** Where a single anchor is, for a callout's line. */
  readonly anchor?: Point | undefined;
}

export const createLabelOverlay = (
  document: Document,
  /** Called when a font has loaded, by which text may have changed size. */
  redraw: () => void,
  own?: LabelStyle,
  opened?: (name: string) => void,
) => {
  const element = document.createElement("div");
  // Isolated, so that a raised label is only over other labels.
  element.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none;isolation:isolate";
  let raised: Label | undefined;
  let labels: Label[] = [];
  let theme: Theme;
  /** How the Source says every label looks. */
  let shared: LabelLook | undefined;

  const remeasure = () => {
    for (const label of labels) delete label.size;
    redraw();
  };
  // The page may have fonts of its own, which a look can name.
  document.fonts.addEventListener("loadingdone", remeasure);

  const colourOf = (colour: string) => colourIn(theme, colour);

  /** `rich` is a label from the Source, which may hold Markdown or HTML; an id is only ever text. */
  const create = (
    text: string,
    anchors: readonly Vector3[],
    priority: number,
    {
      rich = false,
      look = {},
      badge,
      dot,
      parts = [],
      live,
    }: {
      rich?: boolean;
      look?: LabelLook | undefined;
      badge?: string;
      dot?: string | undefined;
      parts?: readonly LabelPart[];
      /** The values a Live data template is filled with; without one they are `parts`. */
      live?: MapNode["live"];
    } = {},
  ): Label => {
    const pinned = look.position !== undefined || look.offset !== undefined;
    // What the label says for itself wins over what the diagram says for all.
    look = { ...shared, ...look };
    const box = document.createElement("div");
    box.dataset.mariner = "label";
    box.style.cssText =
      `position:absolute;top:0;left:0;width:max-content;white-space:nowrap;` +
      `color:${theme.text};background:${theme.textBackground}`;
    box.style.font = fontOf(look, own);
    if (look.color) box.style.color = colourOf(look.color);
    if (look.background) box.style.background = colourOf(look.background);

    // A link takes the padding, so that the whole box can be clicked.
    const body = bodyOf(document, look, opened);
    body.style.padding = paddingOf(look);
    if (rich) body.append(richText(document, text, Boolean(look.href || look.opens)));
    else body.textContent = text;
    /** Where text that follows the label goes: on its last line. */
    const end = body.querySelector("p:last-child") ?? body;
    // With no template of its own, values that would be listed are laid out by the default one.
    const template = live && (look.template ?? (parts.length ? DEFAULT_TEMPLATE : undefined));
    if (parts.length || template) {
      // Under the name if there is one, or else the whole label.
      let values: Element = body;
      if (text !== "") {
        box.style.textAlign = "center";
        values = body.appendChild(document.createElement("div"));
        values.setAttribute("data-mariner", "values");
      }
      if (template) {
        const filled = fillTemplate(template, live);
        values.append(richText(document, filled, Boolean(look.href || look.opens), true, true));
      }
      // Set as text, so that a value reads as written and is never taken for Markdown.
      (template ? [] : parts).forEach(({ text: part, colour }, index) => {
        if (index > 0) values.append(" · ");
        const span = document.createElement("span");
        span.textContent = part;
        if (colour !== undefined) span.style.color = colour;
        values.append(span);
      });
    }
    if (dot !== undefined) {
      const mark = document.createElement("span");
      mark.textContent = "●";
      mark.style.cssText = `color:${dot};margin-right:${BADGE_GAP}px`;
      body.prepend(mark);
    }
    if (badge !== undefined) {
      const mark = document.createElement("span");
      mark.textContent = badge;
      mark.style.cssText =
        `display:inline-block;margin-left:${BADGE_GAP}px;padding:0 ${PADDING.x}px;` +
        `color:${theme.textBackground};background:${theme.text}`;
      end.append(mark);
    }
    const callout = look.style === "callout";
    const ink = look.color ? colourOf(look.color) : theme.text;
    if (callout) {
      // The background goes on what is rounded, or its square corners would show round the border.
      // A link is inline unless told otherwise, which would break its box up.
      Object.assign(body.style, { display: "block", borderRadius: "6px", background: box.style.background });
      // Mixed with the theme's background, not the label's, so that changing that leaves the border be.
      body.style.border = `1px solid color-mix(in srgb, ${ink} 40%, ${theme.textBackground})`;
      box.style.background = "none";
    }
    box.append(body);
    // Moved as the box is, with the line in it placed in the box's own px.
    // shortcut: the dotted line is HTML, so a picture export leaves it out, upgrade: paint it in paintText
    const leader = callout ? document.createElement("div") : undefined;
    // Drawn as dots, as a `dotted` border's are too close to tell from a solid line. Spaced up from the object.
    if (leader) {
      leader.style.cssText = "position:absolute;top:0;left:0";
      leader.appendChild(document.createElement("div")).style.cssText =
        `position:absolute;width:3px;margin-left:-1.5px;display:none;` +
        `background:radial-gradient(circle closest-side,${ink} 80%,transparent) bottom/3px 6px repeat-y`;
    }
    return {
      element: box,
      anchors,
      priority,
      position: look.position,
      offset: look.offset,
      pinned,
      style: look.style,
      lineLength: look.lineLength,
      leader,
      spot: undefined,
    };
  };

  /**
   * Where each label goes in a view of `width` by `height` CSS px, on whole pixels at `ratio` of them to
   * each. With `steady`, those showing keep their spots if they can.
   */
  const place = (camera: Camera, width: number, height: number, ratio: number, steady: boolean): Placed[] => {
    // Whole device pixels, or the pixel font blurs.
    const snap = (value: number) => Math.round(value * ratio) / ratio;
    const candidates = labels.map((label) => {
      label.size ??= { width: label.element.offsetWidth, height: label.element.offsetHeight };
      const size = label.size;
      const points = label.anchors.map((anchor) => {
        const { x, y } = anchor.clone().project(camera);
        return { x: ((x + 1) * width) / 2, y: ((1 - y) * height) / 2 };
      });
      const { x, y } = points[0]!;
      /** Under a footprint: centred on it, just past its near edge there, or a line lower. */
      const under = () => {
        const middle = points.reduce((sum, point) => sum + point.x, 0) / points.length;
        const edge = Math.max(
          ...points.map((from, i) => {
            const to = points[(i + 1) % points.length]!;
            const t = (middle - from.x) / (to.x - from.x);
            return t >= 0 && t <= 1 ? from.y + (to.y - from.y) * t : -Infinity;
          }),
        );
        return [0.05, 1.15].map((down) => ({
          ...size,
          left: middle - size.width / 2,
          top: edge + down * size.height,
        }));
      };
      const automatic = label.position
        ? [positioned(label.position, points, size)]
        : label.below
          ? under()
          : points.length > 1
            ? platformSpots(points, size)
            : label.style === "callout"
              ? calloutSpots(points[0]!, size, label.lineLength ?? CALLOUT_RISE)
              : (label.priority >= NODE_PRIORITY ? NODE_SPOTS : OTHER_SPOTS).map(([across, down]) => ({
                  ...size,
                  left: x + across * size.width,
                  top: y + down * size.height,
                }));
      const [dx, dy] = label.offset ?? [0, 0];
      const boxes = automatic.map((box) => ({ ...box, left: box.left + dx, top: box.top + dy }));
      const spots = boxes.map((box) => ({ ...box, left: snap(box.left), top: snap(box.top) }));
      return {
        spots,
        ...(points.length === 1 && { anchor: points[0] }),
        priority: label.priority,
        // A callout doesn't stay high once there is room lower down.
        last: steady && label.style !== "callout" ? label.spot : undefined,
        // A callout's line is as long as the Source says, so it doesn't climb out of another's way.
        ...((label.pinned || (label.style === "callout" && label.lineLength !== undefined && points.length === 1)) && {
          pinned: true,
        }),
      };
    });
    // A hidden label fades out in its best spot.
    return uncrowded(candidates).map((spot, index) => {
      const { spots, anchor } = candidates[index]!;
      return { spot, box: spots[spot ?? 0]!, anchor };
    });
  };

  /** Whether a label can be seen: it has room, or is raised. */
  const showing = (label: Label) => label === raised || label.spot !== undefined;

  /** Shows, hides and shades one label as it was last placed, or in full at the front if raised. */
  const show = (label: Label) => {
    const up = label === raised;
    const hidden = !showing(label);
    const faded = up || label.faded === undefined ? "" : String(label.faded);
    // A hidden label's links can't be clicked.
    label.element.inert = hidden;
    for (const part of [label.element, label.leader]) {
      if (!part) continue;
      // The line too, or other labels cover it. It is earlier in the DOM, so stays under its own box.
      part.style.zIndex = up ? "1" : "";
      // No fade the first time, or a re-parse would blink every label. Raising is immediate.
      part.style.transition = up || !label.placed ? "none" : FADE;
      part.style.opacity = hidden ? "0" : "1";
      // Inside the box, whose own opacity says whether there is room for it.
      for (const child of part.children) (child as HTMLElement).style.opacity = faded;
    }
  };

  /** The label showing at a point in the view, the one on top where they overlap. */
  const labelAt = ({ x, y }: Point) => {
    const found = [raised, ...labels.toReversed()].find(
      (label) => label?.box && showing(label) && overlap(label.box, { left: x, top: y, width: 0, height: 0 }),
    );
    return found && labels.indexOf(found);
  };

  return {
    element,
    place,

    /**
     * Brings one label to the front (`raisedLabel`), given where the pointer is in the view in CSS px. Call after
     * `draw`, and when any of these changes.
     */
    raise(pointer: Point | undefined, hovered: ElementRef | null, selected: ElementRef | null) {
      const under = pointer && labelAt(pointer);
      const next =
        labels[
          raisedLabel(
            labels.map(({ ref }) => ref),
            under,
            hovered,
            selected,
          ) ?? -1
        ];
      if (next === raised) return;
      const last = raised;
      raised = next;
      if (last) show(last);
      if (next) show(next);
    },

    /**
     * Call when the Map or its drawing changes, then `draw`. Returns each node
     * label's anchors, to move it with its node.
     */
    update(map: MarinerMap, content: Object3D, nextTheme: Theme) {
      theme = nextTheme;
      raised = undefined;
      shared = map.header?.look;
      // What a label with no colour of its own is drawn in, for a host that offers to change it.
      Object.assign(element.dataset, {
        mariner: "labels",
        color: colourOf(shared?.color ?? theme.text),
        background: colourOf(shared?.background ?? theme.textBackground),
      });
      const platforms = new Set(map.nodes.map((node) => node.parent));
      const written = new Set(map.nodes.filter((node) => isWrittenOn(map, node)).map(({ id }) => id));
      // Flat text is its label already, and so are the words on a flat shape, but its live values float.
      const named = map.nodes.filter(
        (node) => !isWords(map, node) && (!written.has(node.id) || node.live || node.stale),
      );
      labels = named.map(({ id, label, look, position, size, childCount, live, stale }) => {
        const [text, parts] = [written.has(id) ? "" : (label ?? id), metricParts(live)];
        const [x, y, z] = [position.x, position.z + size.height, position.y];
        // A callout always sits above its object, where its line can reach it.
        const callout = (look?.style ?? shared?.style) === "callout";
        const below = own?.below === true && !platforms.has(id) && !callout;
        const floor = below ? position.z : y;
        // A label placed against the object needs all of its box.
        const boxed = (look?.position ?? shared?.position) !== undefined;
        const anchors = boxed
          ? [position.z, y].flatMap((up) =>
              [x, x + size.width].flatMap((across) => [z, z + size.depth].map((deep) => new Vector3(across, up, deep))),
            )
          : platforms.has(id) || below
            ? [
                new Vector3(x, floor, z),
                new Vector3(x + size.width, floor, z),
                new Vector3(x + size.width, floor, z + size.depth),
                new Vector3(x, floor, z + size.depth),
              ]
            : [new Vector3(x + size.width / 2, y, z + size.depth / 2)];
        // A collapsed container's label says what it is hiding, so it outranks the
        // rest. A platform has other spots to go to, so it gives way to entities.
        const dot = statusDot(live, stale);
        const ref: ElementRef = { kind: "node", id };
        if (childCount !== undefined)
          return {
            ...create(text, anchors, 2, {
              rich: label !== undefined,
              look,
              badge: String(childCount),
              dot,
              parts,
              live,
            }),
            below,
            ref,
          };
        return {
          ...create(text, anchors, platforms.has(id) ? 0.5 : 1, {
            rich: text !== "" && label !== undefined,
            look,
            dot,
            parts,
            live,
          }),
          below,
          ref,
        };
      });
      content.updateMatrixWorld();
      content.traverse((object) => {
        const { label: text = "", parts } = object.userData as { label?: string; parts?: readonly LabelPart[] };
        if (!text && !parts?.length) return;
        // A line's label hangs somewhere inside the object that says which line it is.
        let owner: Object3D | null = object;
        while (owner && !owner.userData.ref) owner = owner.parent;
        const ref = owner?.userData.ref as ElementRef | undefined;
        const link = ref?.kind === "link" ? map.links.find(({ id }) => id === ref.id) : undefined;
        labels.push({
          ...create(text, [object.getWorldPosition(new Vector3())], parts ? LIVE_LINE_PRIORITY : 0, {
            rich: text !== "",
            look: link?.look,
            ...(parts && { parts }),
            live: link?.live,
          }),
          ref,
        });
      });
      const style = document.createElement("style");
      style.textContent = RICH_CSS;
      element.replaceChildren(
        style,
        ...labels.flatMap(({ leader }) => leader ?? []),
        ...labels.map((label) => label.element),
      );
      return new Map(named.map(({ id }, index) => [id, labels[index]!.anchors]));
    },

    /** Fades the labels of whatever isn't `lit`, or with nothing given, none. Call after `update`. */
    fade(lit: Highlight | undefined, opacity = FADED) {
      for (const label of labels) {
        const { ref } = label;
        label.faded = lit && ref && !(ref.kind === "node" ? lit.nodes : lit.links).has(ref.id) ? opacity : undefined;
        show(label);
      }
    },

    /**
     * Moves the labels to match the camera. Call in the same task as the render,
     * so both reach the screen in one frame.
     */
    draw(camera: Camera, canvas: HTMLCanvasElement) {
      const placed = place(camera, canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio, true);
      labels.forEach((label, index) => {
        Object.assign(label, placed[index]);
        const { left, top } = placed[index]!.box;
        const { style } = label.element;
        style.transform = `translate(${left}px,${top}px)`;
        show(label);
        const { leader } = label;
        if (leader) {
          leader.style.transform = style.transform;
          const { anchor, box } = placed[index]!;
          const line = anchor && leaderOf(anchor, box);
          Object.assign(
            (leader.firstElementChild as HTMLElement).style,
            line
              ? { display: "block", left: `${line.left}px`, top: `${line.top}px`, height: `${line.height}px` }
              : { display: "none" },
          );
        }
        label.placed = true;
      });
    },

    /** Labels showing within the canvas, as of the last `draw`, out of all of them. */
    count({ clientWidth: width, clientHeight: height }: HTMLCanvasElement) {
      const view = { left: 0, top: 0, width, height };
      const shown = labels.filter(({ spot, box }) => spot !== undefined && box && overlap(box, view)).length;
      return { shown, total: labels.length };
    },

    /**
     * Draws the showing labels, as of the last `draw` or where `placed` has them, and
     * without any fade, onto a context scaled to CSS px.
     */
    paint(context: CanvasRenderingContext2D, placed: readonly Partial<Placed>[] = labels) {
      labels.forEach(({ element, faded }, index) => {
        const { box, spot } = placed[index]!;
        context.globalAlpha = faded ?? 1;
        if (box && spot !== undefined) paintText(context, element, box);
      });
      context.globalAlpha = 1;
    },

    dispose() {
      document.fonts.removeEventListener("loadingdone", remeasure);
      element.remove();
      labels = [];
    },
  };
};
