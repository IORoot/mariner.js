/**
 * What the parser produces: the Source's statements, before layout. It also says
 * how connections are named: by id, or by ordinal (`1`, `1.2`), with `@units` for
 * a position along one. Ids are hierarchical (`1`, `1.1`, `1.1.1`), an explicit
 * `id:` overrides the generated one, and a generated id skips any the text writes.
 */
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
  /** The start as written: a connection or node, or the `x,y` of a loose start (see `fromPoint`). */
  readonly from: Token;
  /** Set when the link starts at a point rather than a node or connection. */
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

/** A digits-only end names a connection by its ordinal, such as `1` or `1.2`. */
export const isConnectionRef = (text: string) => /^\d+(\.\d+)*$/.test(text);

/** A link end names a connection when it has units, or when it is a bare ordinal. */
export const isRefEnd = (name: string, units: number | undefined) => units !== undefined || isConnectionRef(name);

export interface Connections {
  /** The id of each link: written, or made from the link it branches from. */
  readonly ids: readonly string[];
  /**
   * For each link, the index of the earlier connection its start names, when
   * it names one. -1 if it names none declared above it.
   */
  readonly from: readonly (number | undefined | -1)[];
  /** As for `from`, for the end of a merge. */
  readonly to: readonly (number | undefined | -1)[];
}

/**
 * Connections are named in text by id, or by ordinal. Roots are numbered 1, 2, ...
 * in declaration order as they are created, and a branch's id is its parent's
 * plus its index (1.1, 1.2, 1.1.1). Ids are never renumbered: an explicit `id`
 * overrides the generated one, and a generated one keeps its number.
 */
export const connectionsOf = (links: readonly LinkStatement[]): Connections => {
  const ids: string[] = [];
  const ordinals: string[] = [];
  // Positions count every connection in the text, for refs.
  const children: number[] = [];
  // The number each child's id is made from: every child counts, and a generated id skips any the text writes.
  const idChildren: number[] = [];
  const written = new Set(links.flatMap(({ id }) => (id === undefined ? [] : [id])));
  let position = 0;
  // Roots are numbered from the highest id given so far: a deleted number is never reused, and a root that
  // keeps its id leaves the others as they are.
  let top = 0;
  const indexOfRef = (name: string, before: number) => {
    for (let index = 0; index < before; index++) {
      if (links[index]!.id === name || ordinals[index] === name) return index;
    }
    return -1;
  };
  const from: (number | undefined | -1)[] = [];
  const to: (number | undefined | -1)[] = [];
  links.forEach(({ id, from: start, fromUnits, to: end, toUnits }, index) => {
    const parent = isRefEnd(start.text, fromUnits) ? indexOfRef(start.text, index) : undefined;
    const target = end && isRefEnd(end.text, toUnits) ? indexOfRef(end.text, index) : undefined;
    from.push(parent);
    to.push(target);
    if (parent !== undefined && parent >= 0) {
      children[parent] = (children[parent] ?? 0) + 1;
      ordinals.push(`${ordinals[parent]}.${children[parent]}`);
      let branch = (idChildren[parent] ?? 0) + 1;
      while (id === undefined && written.has(`${ids[parent]}.${branch}`)) branch++;
      idChildren[parent] = branch;
      ids.push(id ?? `${ids[parent]}.${branch}`);
    } else {
      position++;
      ordinals.push(`${position}`);
      top = /^\d+$/.test(id ?? "") ? Math.max(top + 1, Number(id)) : top + 1;
      while (id === undefined && written.has(`${top}`)) top++;
      ids.push(id ?? `${top}`);
    }
  });
  return { ids, from, to };
};

export type LinkOperator = "-->" | "<-->" | "---" | "-.->" | "==>";

export interface Token {
  readonly text: string;
  /** Character offsets into the Source, end exclusive. View edits need these. */
  readonly start: number;
  readonly end: number;
}
