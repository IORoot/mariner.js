/** What the parser produces: the Source's statements, before layout. */
import type {
  ArrowHeads,
  HeadShape,
  ArrowSize,
  Camera,
  LinkOutline,
  LineStyle,
  NodeSide,
  Thickness,
  Traffic,
  TrafficWidth,
} from "./renderer.ts";

export interface Document {
  readonly header?: Header;
  readonly nodes: readonly NodeStatement[];
  readonly links: readonly LinkStatement[];
}

/** The settings of `%%{ ... }%%`. */
export interface Header {
  readonly renderer?: Token;
  /** `stale-after: seconds`, checked. */
  readonly "stale-after"?: Token;
  /** `top-label: on` or `off`, checked. */
  readonly "top-label"?: Token;
  /** A top label's settings, checked. */
  readonly "top-label-size"?: Token;
  readonly "top-label-align"?: Token;
  readonly "top-label-color"?: Token;
  readonly "platform-depth"?: Token;
  readonly "platform-radius"?: Token;
  /** `camera: panX,panY,zoom,yaw`, checked. */
  readonly camera?: Token & { readonly value: Camera };
  /** Label attributes for every label, by attribute name. */
  readonly look?: Readonly<Record<string, Token>>;
  /** Each setting in order: where its name starts, and its value. */
  readonly entries: readonly { readonly name: string; readonly start: number; readonly value: Token }[];
  /** Where `%%{` starts and `}%%` ends. */
  readonly span: { readonly start: number; readonly end: number };
  /** Where another setting would be written: after the last one, or just inside an empty header. */
  readonly end: number;
}

export interface NodeStatement {
  readonly type: Token;
  readonly id: Token;
  /** `text` is the label without its quotes; the span includes them. */
  readonly label?: Token;
  /** Id of the node whose braces this statement sits in. */
  readonly parent?: string;
  /** Everything between the `[ ]`, as written. */
  readonly attributes: readonly Attribute[];
  /** The span of the `[ ]` themselves, when there are any. */
  readonly brackets?: Token;
  /** The hand-placement attributes' values, checked. */
  readonly placement: Placement;
  /** `color` and `color.<role>` values by role, checked. */
  readonly colors?: Readonly<Record<string, Token>>;
  /** The `icon` attributes, checked. */
  readonly icons: readonly Icon[];
  /** `also-in`: the other platforms an object stands on. */
  readonly alsoIn?: readonly Token[];
  /** Where the node's `{` and `}` are, when it has them. */
  readonly braces?: { readonly open: number; readonly close: number };
}

export interface Icon {
  readonly source: string;
  readonly on: string;
}

/** `key: value`, or a bare `key` flag. The value is the Source text up to the next attribute. */
export interface Attribute {
  readonly key: Token;
  readonly value?: Token;
}

/** `at` comes alone; `beside` and `nudge` may come together. */
export interface Placement {
  readonly at?: Offset;
  readonly beside?: { readonly side: Side; readonly target: Token; readonly gap: number };
  readonly nudge?: Offset;
  readonly z?: number;
  /** Quarter turns clockwise from above. */
  readonly turns?: number;
  /** A platform's footprint as written, before it is turned; absent to fit its contents. */
  readonly size?: { readonly width: number; readonly depth: number };
}

export interface Offset {
  readonly x: number;
  readonly y: number;
}

/** Sides as seen in the default view: right is +x, below is +y. */
export type Side = "right-of" | "left-of" | "above" | "below";

export interface LinkStatement {
  /** The node at the near end; for a ground point, the `x,y` as written, with `fromPoint` where it is. */
  readonly from: Token;
  readonly fromPoint?: Offset;
  readonly operator: Token & { readonly text: LinkOperator };
  /** The node at the far end; absent for a loose end, which `point` places. */
  readonly to?: Token;
  readonly point?: Offset;
  /** Where the `x,y` of a loose end is written. */
  readonly pointAt?: Token;
  /** As for `NodeStatement.label`; the quotes are optional on links. */
  readonly label?: Token;
  /** Everything between the `[ ]`, as written. */
  readonly attributes: readonly Attribute[];
  /** The span of the `[ ]` themselves, when there are any. */
  readonly brackets?: Token;
  /** The link's own `id`, unique across the diagram, if it has one. */
  readonly id?: string;
  /** Label attributes as written, by attribute name. */
  readonly look?: Readonly<Record<string, Token>>;
  readonly color?: Token;
  readonly traffic?: Traffic;
  /** The colour and opacity of what moves. */
  readonly trafficColor?: Token;
  readonly trafficOpacity?: Token;
  /** The colour and opacity of the border round the line. */
  readonly outlineColor?: Token;
  readonly outlineOpacity?: Token;
  /** Width of moving traffic, in units. */
  readonly trafficWidth?: TrafficWidth;
  readonly fromSide?: NodeSide;
  readonly toSide?: NodeSide;
  /** Units along that side from its minimum corner; the middle if absent. */
  readonly fromAt?: number;
  readonly toAt?: number;
  /** The corners of a hand-shaped route. */
  readonly via?: readonly Offset[];
  readonly arrowheads?: ArrowHeads;
  readonly startHead?: HeadShape;
  readonly endHead?: HeadShape;
  readonly startHeadColor?: Token;
  readonly endHeadColor?: Token;
  /** In units. */
  readonly arrowSize?: ArrowSize;
  readonly startHeadSize?: ArrowSize;
  readonly endHeadSize?: ArrowSize;
  readonly line?: LineStyle;
  readonly outline?: LinkOutline;
  /** In units. */
  readonly thickness?: Thickness;
  /** Where the statement ends, ahead of any comment. */
  readonly end: number;
}

/** Mermaid's relationship markers, as written at each end, and the head each one draws. */
export const RELATION_STARTS = {
  "|o": "zero-or-one",
  "||": "only-one",
  "}o": "zero-or-many",
  "}|": "one-or-many",
} as const;
export const RELATION_ENDS = {
  "o|": "zero-or-one",
  "||": "only-one",
  "o{": "zero-or-many",
  "|{": "one-or-many",
} as const;
/** `||--o{` and the like: a start marker, a solid or dashed line, an end marker. */
export type RelationOperator = `${keyof typeof RELATION_STARTS}${"--" | ".."}${keyof typeof RELATION_ENDS}`;
export type LinkOperator = "-->" | "<-->" | "---" | "-.->" | "==>" | RelationOperator;

export interface Token {
  readonly text: string;
  /** Character offsets into the Source, end exclusive. View edits need these. */
  readonly start: number;
  readonly end: number;
}
