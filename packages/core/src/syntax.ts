/** What the parser produces: the Source's statements, before layout. */
import type { Traffic } from "./renderer.ts";
import type { Camera, NodeSide } from "./renderer.ts";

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
  readonly from: Token;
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
  readonly fromSide?: NodeSide;
  readonly toSide?: NodeSide;
  /** Units along that side from its minimum corner; the middle if absent. */
  readonly fromAt?: number;
  readonly toAt?: number;
  /**
   * Set when `from` or `to` names a connection rather than a node: the point
   * this many grid steps along that connection's routed path.
   */
  readonly fromUnits?: number;
  readonly toUnits?: number;
  /** The corners of a hand-shaped route. */
  readonly via?: readonly Offset[];
  /** Where the statement ends, ahead of any comment. */
  readonly end: number;
}

/** A link end written as digits names a connection by its id, such as `1` or `1.2`. */
export const isConnectionRef = (text: string) => /^\d+(\.\d+)*$/.test(text);

/**
 * The id of each link, in text order. A diagram that branches numbers its
 * roots 1, 2, ... and each branch takes its parent's id plus its own index
 * among that parent's branches (1.1, 1.2, 1.1.1). Otherwise a root keeps its
 * from>to id, with #n for repeats. An explicit `id` always wins.
 */
export const connectionIds = (links: readonly LinkStatement[]): string[] => {
  const branches = links.some(({ from, to }) => isConnectionRef(from.text) || (to && isConnectionRef(to.text)));
  const children = new Map<string, number>();
  const pairs = new Map<string, number>();
  let roots = 0;
  return links.map(({ id, from, to }) => {
    if (isConnectionRef(from.text)) {
      const index = (children.get(from.text) ?? 0) + 1;
      children.set(from.text, index);
      return id ?? `${from.text}.${index}`;
    }
    roots++;
    if (branches) return id ?? `${roots}`;
    const pair = `${from.text}>${to?.text ?? ""}`;
    const count = (pairs.get(pair) ?? 0) + 1;
    pairs.set(pair, count);
    return id ?? (count === 1 ? pair : `${pair}#${count}`);
  });
};

export type LinkOperator = "-->" | "<-->" | "---" | "-.->" | "==>";

export interface Token {
  readonly text: string;
  /** Character offsets into the Source, end exclusive. View edits need these. */
  readonly start: number;
  readonly end: number;
}
