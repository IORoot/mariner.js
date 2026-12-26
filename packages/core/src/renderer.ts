/**
 * The renderer contract. Every renderer (iso-pixel, and later ones) implements
 * `Renderer`; the shared view layer (`view.ts`) is what drives it.
 */
import type { Picked } from "./highlight.ts";
import type { MarinerMap } from "./map.ts";
import type { Point } from "./lines.ts";

/** Where a line's end is: a node's id, or a point on the ground. */
export type Endpoint = string | Point;

/** Plain numbers, so it can be saved and handed from one renderer to another. */
export interface Camera {
  /** Ground-plane offset of the view target from the diagram's centre, in units. */
  readonly panX: number;
  readonly panY: number;
  /** 1 is the default scale (1 unit = 8 screen px in iso-pixel). */
  readonly zoom: number;
  /** Degrees of spin around the vertical axis from the default 45° view. */
  readonly yaw: number;
  /** Degrees of elevation; absent for the isometric default. */
  readonly pitch?: number;
  /** Degrees of roll round the line of sight; absent for upright. */
  readonly roll?: number;
}

/** How far a plain selection lights: its direct neighbours, or the whole chain of links from it. */
export type DimReach = "neighbours" | "chain";

export interface ViewState {
  readonly camera: Camera;
  /** Where "Reset view" goes; `DEFAULT_CAMERA` without one. */
  readonly home?: Camera;
  /**
   * Ids of collapsed containers. The Map given to `Renderer.update` already
   * shows them collapsed, so a renderer need not act on this.
   */
  readonly collapsed: readonly string[];
  /** The clicked node or link; `null` when nothing is selected. */
  readonly selection: ElementRef | null;
  /** Two or more nodes selected together, in place of `selection`. */
  readonly group?: readonly string[];
  /** Links picked along with others; `group` then holds the Nodes, however many. */
  readonly groupLinks?: readonly string[];
  /** The selection lights only what it names, as `View.pick` leaves it. */
  readonly alone?: boolean;
  /** Whether a plain selection fades what it doesn't light. On unless `false`. */
  readonly dimming?: boolean;
  /** How far a plain selection lights: its direct neighbours, or the whole chain of links from it. */
  readonly dimReach?: DimReach;
  /** The opacity of what a plain selection leaves out, from 0 (invisible) to 1 (unchanged). Left alone, 0.2. */
  readonly dimOpacity?: number;
  /** The global background, when the user has set one; otherwise the theme's. */
  readonly backdrop?: Backdrop;
  /**
   * Objects (not platforms) tipped to face up, so a top view shows what they are. Only ever set while the camera
   * looks straight down: the view clears it otherwise.
   */
  readonly flipped?: boolean;
}

/** What is drawn behind the diagram, for every diagram alike. */
export interface Backdrop {
  /** CSS hex colour behind everything, in place of the theme's. */
  readonly colour?: string;
  readonly grid?: BackdropGrid;
  /** A ground texture under the diagram: grass, fields, sea, sand, forest, snow or tarmac. It is drawn in place of the colour on the ground. */
  readonly texture?: "grass" | "fields" | "sea" | "sand" | "forest" | "snow" | "tarmac";
}

export interface BackdropGrid {
  /** Straight lines, dots or pluses at their crossings, or triangles of three line families. */
  readonly kind: "line" | "dot" | "cross" | "triangle";
  /** The spacing: in map units, or in screen px. */
  readonly size: number;
  readonly unit: "units" | "px";
  /** CSS hex colour of the grid. */
  readonly colour: string;
}

export interface Theme {
  readonly name: string;
  /** Palette-based renderers draw with these colours only: name to CSS hex. */
  readonly palette: Readonly<Record<string, string>>;
  /** For flat shading: palette name to the next darker one. An absent name is not shaded. */
  readonly shades: Readonly<Record<string, string>>;
  /** CSS hex colour behind the diagram. */
  readonly background: string;
  /** CSS hex colour of model outlines. */
  readonly outline: string;
  /** CSS hex colours of text drawn over the diagram (labels, buttons) and of the box behind it. */
  readonly text: string;
  readonly textBackground: string;
  /**
   * Palette name for each colour role, e.g. `body`; `database.body` sets it for
   * one entity type only. `link` is the colour of links.
   */
  readonly roles: Readonly<Record<string, string>>;
  /** Body colours for types drawn as plain boxes that `roles` doesn't name: palette names. */
  readonly boxes: readonly string[];
  /** Draw hex values as written instead of snapping them to the palette. */
  readonly anyColour?: boolean;
}

export interface ElementRef {
  readonly kind: "node" | "link";
  readonly id: string;
}

/** A node dragged by whole units on the ground plane. */
export interface NodeMove {
  readonly id: string;
  readonly dx: number;
  readonly dy: number;
  /** Other nodes moving by the same amount, when several are selected. */
  readonly also?: readonly string[];
}

/** What can move along a line: the names the text's `traffic:` takes. */
export const TRAFFIC = [
  "pulses",
  "comet",
  "gradient",
  "dashes",
  "packets",
  "chevrons",
  "dots",
  "pixels",
  "none",
] as const;
export type Traffic = (typeof TRAFFIC)[number];

/**
 * The per-line properties: which ends carry an arrowhead, and how big, how it is drawn and how thick.
 * Arrow size and thickness are numbers of units; the old words still parse to the fixed sizes below.
 */
export const ARROWHEADS = ["none", "start", "end", "both"] as const;
export type ArrowHeads = (typeof ARROWHEADS)[number];
/** What an end of a line can be drawn as, written `start-head:` and `end-head:`. */
export const HEAD_SHAPES = [
  "none",
  "arrow",
  "open",
  "triangle",
  "diamond",
  "diamond-open",
  "circle",
  "circle-open",
  "square",
  "square-open",
  "cross",
  "one",
  "only-one",
  "zero-or-one",
  "many",
  "one-or-many",
  "zero-or-many",
] as const;
export type HeadShape = (typeof HEAD_SHAPES)[number];
/** A number of units, from 0 up to `MAX_LINK_UNITS`; default 0.5. */
export type ArrowSize = number;
/** Legacy words for arrow size, as units. */
export const ARROW_SIZE_WORDS = { small: 1.05, medium: 1.5, large: 2.1 } as const;
export const DEFAULT_ARROW_SIZE = 0.5;
/** The opacity of what a plain selection leaves out, from 0 to 1. */
export const DEFAULT_DIM_OPACITY = 0.2;
export const LINE_STYLES = ["solid", "dashed"] as const;
export type LineStyle = (typeof LINE_STYLES)[number];
/** Per-connection outline overrides; absent uses the renderer's default. */
export type LinkOutline = "none";
/** A number of units, from 0 up to `MAX_LINK_UNITS`; default 0.1. */
export type Thickness = number;
/** The width of moving traffic, in units. */
export type TrafficWidth = number;
/** The old words for thickness, as units. Normal is retained for compatibility. */
export const THICKNESS_WORDS = { thin: 0.12, normal: 0.25, thick: 0.5 } as const;
export const DEFAULT_THICKNESS = 0.1;
/** The largest arrow size, thickness or traffic width a line may be written with, in units. */
export const MAX_LINK_UNITS = 5;

/** A platform's sides as seen in the default view, clockwise: -x, -y, +x, +y. */
export const NODE_SIDES = ["left", "top", "right", "bottom"] as const;
export type NodeSide = (typeof NODE_SIDES)[number];

/** One side of a container's platform, or of flat text, dragged `by` units outwards (inwards if negative). */
export interface NodeResize {
  readonly id: string;
  readonly side: NodeSide;
  readonly by: number;
}

/** A node turned a quarter: clockwise from above for 90. */
export interface NodeTurn {
  readonly id: string;
  readonly by: 90 | -90;
}

/** An object made bigger or smaller by `by` units across, keeping its proportions. */
export interface NodeScale {
  readonly id: string;
  readonly by: number;
}

/** A new line, from the side of a node to another node or to a loose end. */
export interface NewLink {
  /** A node's id, or a ground point, which draws a line between two ground points when `to` is one too. */
  readonly from: Endpoint;
  readonly fromSide?: NodeSide;
  readonly to: Endpoint;
  readonly toSide?: NodeSide;
}

/** A line with an end moved or its corners changed; no corners makes it route itself again. */
export interface LinkShape {
  readonly id: string;
  readonly from?: Endpoint;
  readonly fromSide?: NodeSide;
  readonly to?: Endpoint;
  readonly toSide?: NodeSide;
  /** Where along each side; with a side and no offset, its middle. */
  readonly fromAt?: number;
  readonly toAt?: number;
  readonly via?: readonly { readonly x: number; readonly y: number }[];
}

/** What is at a point of the view. */
export interface Location {
  /** The topmost node there; absent over the background. */
  readonly node?: string;
  /** The connection a press there would pick, as a click does; absent when there is none. */
  readonly link?: string;
  /** Where that is on the ground plane, in units. Fractional. */
  readonly x: number;
  readonly y: number;
}

export interface RendererEvents {
  /** `null` when the empty background is clicked. */
  click: ElementRef | null;
  /** A click with Cmd or Ctrl held, which adds to the selection or takes away from it. */
  toggle: ElementRef | null;
  /** A Shift + drag box: the ids of the nodes whose middle is in it (possibly none). */
  lasso: readonly string[];
  /** Follows the two `click`s of a double-click. */
  doubleClick: ElementRef | null;
  /** A label that `opens` another diagram was clicked: the name written there. */
  open: string;
  /** Fires when the hovered element changes; `null` when nothing is. */
  hover: ElementRef | null;
  /** The user moved the camera through the renderer's own controls. */
  camera: Camera;
  /**
   * The user dragged a node (only when editable). The view shows it where it was
   * dropped until the next `update`: give it the edited Map, or the same one to
   * put the node back.
   */
  move: NodeMove;
  /** The user dragged a size handle of a selected container or text (only when editable). */
  resize: NodeResize;
  /** The user pressed a selected node's turn button (only when editable). */
  rotate: NodeTurn;
  /** The user pressed a selected object's bigger or smaller button (only when editable). */
  scale: NodeScale;
  /** The user dragged a line out of a node's side (only when editable). */
  connect: NewLink;
  /** The user reshaped the selected line (only when editable). */
  reshape: LinkShape;
}

/**
 * The kinds of image file a picture can be. A browser may not make every one: Safari has not made WebP.
 * An SVG is vector shapes, with Labels as text.
 */
export type PictureFormat = "png" | "jpeg" | "webp" | "svg";

/** A picture made for a file, without the marks of editing, such as the selection. */
export interface PictureOptions {
  /**
   * `screen` is what the view shows. `whole` is everything, from the angle it is seen at now: fitted into
   * the view, no closer than focusing on a Node goes, then trimmed to what is drawn with a small margin.
   */
  readonly area: "screen" | "whole";
  /** Image px for each CSS px. Everything grows with it. An SVG has none, and ignores this. */
  readonly scale: number;
  /** PNG unless given. Rejects where the browser can't make it, and never gives another in its place. */
  readonly format?: PictureFormat;
  /** Of a JPEG or a WebP, from 0 to 1: lower is a smaller file. The browser's own unless given. */
  readonly quality?: number;
  /** Aborted once the picture is no longer wanted. A renderer may then stop, and reject with its reason, or carry on. */
  readonly signal?: AbortSignal;
}

export interface Renderer {
  /** Call once, before anything else. */
  mount(element: HTMLElement): void;
  update(map: MarinerMap, viewState: ViewState, theme: Theme): void;
  getCamera(): Camera;
  /** Lets the user edit the diagram in the view. Off until asked for. */
  setEditable(editable: boolean): void;
  /** `home`, if given, is where "Reset view" now goes. */
  setCamera(camera: Camera, home?: Camera): void;
  /** What is at these client px, e.g. where something is being dropped. `undefined` if nothing is on screen. */
  locate(clientX: number, clientY: number): Location | undefined;
  /** Where a ground point (map x, y) is at client px, or `undefined` if nothing is on screen. */
  project(x: number, y: number): { readonly x: number; readonly y: number } | undefined;
  /** Shows the selection, along with everything `highlighted` says goes with it. */
  setSelection(selection: ElementRef | null, group?: readonly string[], picked?: Picked): void;
  /**
   * The current view as a PNG, labels included, at device resolution; or the picture `options` ask for,
   * which leaves the view as it was. A renderer may ignore them.
   */
  exportPng(options?: PictureOptions): Promise<Blob>;
  /** The most image px a side that it can draw, if there is a most. */
  pictureLimit?(): number;
  /** Returns a function that removes the listener. */
  on<E extends keyof RendererEvents>(event: E, listener: (payload: RendererEvents[E]) => void): () => void;
  dispose(): void;
}
