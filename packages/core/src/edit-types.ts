import type { DebossKey } from "./map.ts";
/** The shapes of an Edit and of a Change to the Source: types only, so that definitions and the engine can both name them. */
import type { LayerRef } from "./view.ts";
import type { LookKey, SharedLookKey } from "./look.ts";
import type {
  ArrowHeads,
  HeadShape,
  ArrowSize,
  Camera,
  ElementRef,
  LineStyle,
  LinkOutline,
  LinkShape,
  NewLink,
  NodeMove,
  NodeResize,
  NodeScale,
  NodeTurn,
  Thickness,
  Traffic,
  TrafficWidth,
} from "./renderer.ts";
import type { LinkOperator, Offset } from "./syntax.ts";

/** Replaces `start` to `end` of the Source with `text`. */
export interface Change {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

export interface NodePlace extends Offset {
  readonly id: string;
  readonly width: number;
  readonly depth: number;
}

export type PropertyEdit =
  /** Gives a node a new id, everywhere it is referred to, or writes a link's `[id: …]`. */
  | { readonly type: "rename"; readonly id: string; readonly to: string }
  /** Changes a node's entity type. */
  | { readonly type: "entity-type"; readonly id: string; readonly entity: string }
  /** An empty `label` takes it away. */
  | { readonly type: "label"; readonly id: string; readonly label: string }
  /** An empty `color` goes back to the renderer's; without a `role`, every role does. */
  | { readonly type: "color"; readonly id: string; readonly role: string; readonly color: string }
  /** One part of how a node's label is set; an empty `value` takes it away, and without a `key`, all of them. */
  | {
      readonly type: "look";
      readonly kind: "node" | "link";
      readonly id: string;
      readonly key?: LookKey;
      readonly value: string;
    }
  /** Replaces the icon at `index` (counting the node's icons), or takes it away; without `index`, adds one. */
  | {
      readonly type: "icon";
      readonly id: string;
      readonly index?: number;
      readonly icon?: { readonly source: string; readonly on: string };
    }
  | { readonly type: "opacity"; readonly id: string; readonly opacity: number }
  /** Takes away all of a node's colours, and its opacity. */
  | { readonly type: "reset-style"; readonly id: string }
  | { readonly type: "flag"; readonly id: string; readonly flag: "collapsed" | "crisp"; readonly set: boolean }
  /** A Platform's own say on its platform label; without `on` it follows the diagram's. */
  | { readonly type: "deboss"; readonly id: string; readonly on?: boolean }
  /** A Platform's own setting of its platform label; an empty value follows the diagram's. */
  | { readonly type: "deboss-style"; readonly id: string; readonly key: DebossKey; readonly value: string };

export type Edit = EditKind & {
  /** The Level and Layer it was made on, in a diagram with Levels: the first of each if absent. */
  readonly where?: LayerRef;
};

type EditKind =
  | ({ readonly type: "move" } & NodeMove)
  | ({ readonly type: "resize" } & NodeResize)
  | ({ readonly type: "scale" } & NodeScale)
  | ({ readonly type: "rotate" } & NodeTurn)
  /** Nodes' new places from `arrangement`, in the Map's coordinates; those not named stay. What they stand on doesn't change. */
  | {
      readonly type: "arrange";
      readonly places: readonly NodePlace[];
      /** Links keep the sides they were told to leave and arrive by: Nodes are still the same way from each other. */
      readonly keepSides?: boolean;
    }
  /** A new node of an entity type, inside `parent`. `at` is in the Map's coordinates, like a node's position. */
  | { readonly type: "add"; readonly entity: string; readonly parent?: string; readonly at?: Offset }
  /** A copy of the object `id`, two units to its right, with the same text, look and colours. */
  | { readonly type: "duplicate"; readonly id: string }
  /** A new line; a colour, if given, is written as the line's colour. */
  | ({ readonly type: "link"; readonly operator: LinkOperator; readonly color?: string } & NewLink)
  | ({ readonly type: "reshape" } & LinkShape)
  /** A line's type, label, colour and properties; an empty label, colour or property takes it away. */
  | {
      readonly type: "restyle";
      readonly id: string;
      readonly operator?: LinkOperator;
      readonly label?: string;
      readonly color?: string;
      readonly traffic?: Traffic | "";
      readonly trafficColor?: string;
      readonly trafficOpacity?: number | "";
      /** The border round the line: its colour, and how solid it is from 0 to 1. Blank takes it away. */
      readonly outlineColor?: string;
      readonly outlineOpacity?: number | "";
      /** Full width of moving traffic, in units, independent of line thickness. */
      readonly trafficWidth?: TrafficWidth | "";
      readonly arrowheads?: ArrowHeads | "";
      readonly startHead?: HeadShape | "";
      readonly endHead?: HeadShape | "";
      readonly startHeadColor?: string;
      readonly endHeadColor?: string;
      readonly arrowSize?: ArrowSize | "";
      readonly startHeadSize?: ArrowSize | "";
      readonly endHeadSize?: ArrowSize | "";
      readonly line?: LineStyle | "";
      /** `none` disables this connection's renderer outline; blank restores it. */
      readonly outline?: LinkOutline | "";
      readonly thickness?: Thickness | "";
    }
  /** The colours of several nodes at once: each takes those its type has a role for. Without `colors`, all of theirs go. */
  | {
      readonly type: "paint";
      readonly ids: readonly string[];
      readonly colors?: Readonly<Record<string, string>>;
      readonly opacity?: number;
    }
  /** A node goes with its contents and every link to any of them. `also` holds the ids of more Nodes and Links. */
  | ({ readonly type: "delete"; readonly also?: readonly string[] } & ElementRef)
  /** The diagram's platform labels, all on or all off, written in its header. */
  | { readonly type: "deboss-default"; readonly on: boolean }
  /** A setting of every platform label, written in the header. An empty value removes it. */
  | { readonly type: "deboss-default-style"; readonly key: DebossKey; readonly value: string }
  /** How every label looks, written in the header. An empty value removes a setting; without `key`, all go. */
  | { readonly type: "label-defaults"; readonly key?: SharedLookKey; readonly value: string }
  /** Takes each label's own look away, so that all look alike. Links stay. */
  | { readonly type: "clear-label-styles" }
  /** Writes the view state: the camera into the header, `[collapsed]` onto just these nodes. */
  | { readonly type: "save-view"; readonly camera: Camera; readonly collapsed: readonly string[] }
  | PropertyEdit;

/** Replaces `start` to `end` of the Source with `text`. */
export interface Change {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}
