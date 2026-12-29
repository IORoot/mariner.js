import type { LayerRef } from "./view.ts";
import type { LabelLook } from "./look.ts";
import type {
  ArrowHeads,
  ArrowSize,
  HeadShape,
  Camera,
  LinkOutline,
  LineStyle,
  NodeSide,
  Thickness,
  Traffic,
  TrafficWidth,
} from "./renderer.ts";

/**
 * The Map: the public, renderer-agnostic JSON model of a laid-out diagram.
 * These are plain types (no Effect); `schema.ts` validates against them.
 *
 * All positions and sizes are integer units. `x`/`y` lie on the ground plane
 * and `z` is elevation. A node's position is its minimum corner in diagram
 * (not parent-relative) coordinates.
 */
export interface MarinerMap {
  readonly version: 1;
  /** The Source's `%%{ ... }%%` settings, as written. */
  readonly header?: MapHeader;
  /** Flat list; containment is expressed by `MapNode.parent`. */
  readonly nodes: readonly MapNode[];
  readonly links: readonly MapLink[];
  /** Every Level of a Source that has them; `nodes` and `links` are then those of the first Layer of the first. */
  readonly levels?: readonly MapLevel[];
}

/** A self-contained part of a diagram, such as a floor. */
export interface MapLevel {
  readonly name: string;
  /** At least one. */
  readonly layers: readonly MapLayer[];
}

/** One set of Links over a Level's Nodes, laid out as a diagram of its own. */
export interface MapLayer {
  /** Absent for the only Layer of a Level with no `layer` blocks. */
  readonly name?: string;
  readonly nodes: readonly MapNode[];
  readonly links: readonly MapLink[];
}

export interface MapHeader extends TopLabelStyle {
  readonly renderer?: string;
  /** How every label looks, unless it says otherwise itself. */
  readonly look?: LabelLook;
  /** `stale-after`: seconds after which a live value is stale. Absent is the default. */
  readonly staleAfter?: number;
  /** `top-label: off` takes every Platform's and flat shape's top label away, unless it says otherwise itself. */
  readonly topLabel?: boolean;
  /** The saved view. */
  readonly camera?: Camera;
}

/** How a top label is set, by the Header for all of them or by a Platform for its own. Absent is the default. */
export interface TopLabelStyle {
  /** `top-label-size`: the letter height, in Units. */
  readonly topLabelSize?: number;
  /** `top-label-align`: where it sits along its edge. */
  readonly topLabelAlign?: "left" | "center" | "right";
  /** `top-label-color`: a palette name, CSS colour name or hex value. */
  readonly topLabelColor?: string;
  // The Platform's own shape is set the same two ways, so it travels with its label.
  /** `platform-depth`: how thick a Platform is, in Units; 0 is flat. Already in its `size.height`. */
  readonly platformDepth?: number;
  /** `platform-radius`: how round its corners are seen from above, in Units. Absent is the renderer's own. */
  readonly platformRadius?: number;
}

/** The attribute that writes each. */
export type TopLabelKey =
  "top-label-size" | "top-label-align" | "top-label-color" | "platform-depth" | "platform-radius";

/** Whether a Platform or a flat shape has a top label: its own say, else the Header's, else it has one. */
export const topLabelOn = (header: MapHeader | undefined, node?: MapNode): boolean =>
  node?.topLabel ?? header?.topLabel ?? true;

/** A Platform's corner radius: its own, else the Header's, else the renderer's own look. */
export const platformRadius = (header: MapHeader | undefined, node: MapNode): number | undefined =>
  node.platformRadius ?? header?.platformRadius;

/** A metric's latest value, with the unit it is shown in. Never a history. */
export interface LiveValue {
  readonly value: number | string | boolean;
  readonly unit?: string;
  /** The colour it is shown in: a percentage's band, or grey once stale. Absent otherwise. */
  readonly colour?: string;
  /** Set once it is older than the stale timeout. Absent otherwise. */
  readonly stale?: boolean;
  /** Not ticked: here only because the Live data template names it. */
  readonly unticked?: boolean;
}

export interface MapNode extends TopLabelStyle {
  /** Unique across the whole diagram. */
  readonly id: string;
  /** Entity type name, e.g. `server`. */
  readonly type: string;
  /** May run to several lines, in Markdown or HTML. */
  readonly label?: string;
  readonly look?: LabelLook;
  /** Id of the containing node. Absent at the top level. */
  readonly parent?: string;
  /** Colour role to a colour name or hex value, as written in the Source. */
  readonly colors?: Readonly<Record<string, string>>;
  readonly position: Position;
  readonly size: Size;
  /** How solid it is drawn, from 0 to 1; absent is solid. */
  readonly opacity?: number;
  /** Degrees clockwise from above, ancestors' turns included. `size` is the footprint after turning. */
  readonly rotate?: 90 | 180 | 270;
  readonly icons?: readonly MapIcon[];
  /** `[collapsed]` in the Source: a container that starts collapsed. */
  readonly collapsed?: boolean;
  /** A Platform's own say on its top label: its name written on its top face. Absent follows the Header's. */
  readonly topLabel?: boolean;
  /** `also-in`: the platforms an object stands on besides its `parent`'s. */
  readonly alsoIn?: readonly string[];
  /** Each live metric's latest value, by metric name. Absent when none has arrived. Not in a parsed Map. */
  readonly live?: Readonly<Record<string, LiveValue>>;
  /** Set when its `up` value is older than the stale timeout: the state is unknown. Absent otherwise. */
  readonly stale?: boolean;
  /**
   * Never in a parsed Map. The Map a renderer is given has it on the block that
   * stands in for a collapsed container: how many nodes that container holds
   * directly.
   */
  readonly childCount?: number;
}

export interface MapIcon {
  /** A registered icon's name, or a path or URL, as written in the Source. */
  readonly source: string;
  /** One of the entity type's icon slots, or the face `top`, `front`, `left` or `right`. */
  readonly on: string;
  /** Kept sharp and in its own colours, rather than pixelated. */
  readonly crisp?: boolean;
}

export interface TrafficStyle {
  /** Absent is the renderer's own. */
  readonly color?: string;
  /** From 0 to 1; absent follows the colour's, or else the line's. */
  readonly opacity?: number;
}

export interface OutlineStyle {
  /** The border's colour; absent is the renderer's own. */
  readonly color?: string;
  /** From 0 to 1; absent follows the colour's, or else is solid. */
  readonly opacity?: number;
}

/** A Link's bandwidth: the percentages in use each way, from its `bw-up` and `bw-down` metrics. Absent until one arrives. */
export interface MapBandwidth {
  /** The `bw-up` percentage, if it has arrived and is not stale. */
  readonly up?: number;
  /** The `bw-down` percentage, if it has arrived and is not stale. */
  readonly down?: number;
  /** The colour of the band the higher percentage falls in, or grey once both are stale. */
  readonly colour?: string;
  /** Set once both are stale. */
  readonly stale?: boolean;
}

export interface MapLink {
  readonly id: string;
  /** Absent for a line that starts on the ground, which `fromPoint` places. */
  readonly from?: string;
  readonly fromPoint?: { readonly x: number; readonly y: number };
  /** Absent for a loose end, which `toPoint` places. */
  readonly to?: string;
  readonly toPoint?: { readonly x: number; readonly y: number };
  /** The sides it attaches to, where the Source says. */
  readonly fromSide?: NodeSide;
  readonly toSide?: NodeSide;
  /** Units along that side from its minimum corner; the middle if absent. */
  readonly fromAt?: number;
  readonly toAt?: number;
  /** The corners of a hand-shaped route. */
  readonly via?: readonly { readonly x: number; readonly y: number }[];
  readonly style: "solid" | "dashed" | "thick";
  /** Which ends are directional and so carry an arrowhead: none, `to`, or both. */
  readonly arrows: "none" | "forward" | "both";
  /** Written with `arrowheads:`, `arrowSize:`, `line:` or `thickness:`; each overrides `arrows` or `style` where set. Sizes are in units. See `linkLook`. */
  readonly arrowheads?: ArrowHeads;
  readonly arrowSize?: ArrowSize;
  /** The size of one end's head, in units, in place of `arrowSize` for that end. */
  readonly startHeadSize?: ArrowSize;
  readonly endHeadSize?: ArrowSize;
  /** The shape of each end, written or from a relationship operator; a plain arrow where `arrows` has a head. */
  readonly startHead?: HeadShape;
  readonly endHead?: HeadShape;
  /** A colour name or hex value; the line's colour if absent. */
  readonly startHeadColor?: string;
  readonly endHeadColor?: string;
  readonly line?: LineStyle;
  /** `none` disables this connection's outline where the renderer uses one. */
  readonly outline?: LinkOutline;
  readonly thickness?: Thickness;
  readonly label?: string;
  readonly look?: LabelLook;
  /** A colour name or hex value, as written in the Source. */
  readonly color?: string;
  /** The values to show in its label, by metric name. Absent when none is shown. Not in a parsed Map. */
  readonly live?: Readonly<Record<string, LiveValue>>;
  /** Live bandwidth, if any has arrived. Not in a parsed Map. */
  readonly bandwidth?: MapBandwidth;
  /** What moves along it, if the text says; else the renderer chooses. */
  readonly traffic?: Traffic;
  /** Moving traffic width in units, independent of line thickness; absent uses the pattern's default. */
  readonly trafficWidth?: TrafficWidth;
  /** How what moves along it looks, where the Source says. */
  readonly trafficStyle?: TrafficStyle;
  /** The border round the line, where the renderer draws one. `outline: none` is the connection's own opt-out. */
  readonly outlineStyle?: OutlineStyle;
  /**
   * The cable's end points and corners, from `from`'s edge to `to`'s edge.
   * Consecutive points differ in exactly one of x, y or z; a z leg is the
   * cable climbing or dropping at a platform's edge.
   */
  readonly path: readonly Position[];
}

export interface Position {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface Size {
  /** Extent along x. */
  readonly width: number;
  /** Extent along y. */
  readonly depth: number;
  /** Extent along z. */
  readonly height: number;
}

export const FIRST_LAYER: LayerRef = { level: 0, layer: 0 };

export const sameLayer = (a: LayerRef, b: LayerRef) => a.level === b.level && a.layer === b.layer;

/** `map` with the Nodes and Links of the Layer at `ref`: itself for the first, and without Levels. */
export const mapOfLayer = (map: MarinerMap, ref: LayerRef = FIRST_LAYER): MarinerMap => {
  const layer = !sameLayer(ref, FIRST_LAYER) && map.levels?.[ref.level]?.layers[ref.layer];
  return layer ? { ...map, nodes: layer.nodes, links: layer.links } : map;
};

/** Every Node and Link on any Level and Layer, repeated where Layers share them. */
export const everyElement = ({ levels, nodes, links }: MarinerMap): readonly (MapNode | MapLink)[] =>
  (levels?.flatMap((level) => level.layers) ?? [{ nodes, links }]).flatMap((layer) => [...layer.nodes, ...layer.links]);
