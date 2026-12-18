/**
 * The Map: the public, renderer-agnostic JSON model of a laid-out diagram.
 * These are plain types (no Effect); `schema.ts` validates against them.
 *
 * All positions and sizes are integer units. `x`/`y` lie on the ground plane
 * and `z` is elevation. A node's position is its minimum corner in diagram
 * (not parent-relative) coordinates.
 */
export interface InfraMap {
  readonly version: 1;
  /** Flat list; containment is expressed by `MapNode.parent`. */
  readonly nodes: readonly MapNode[];
  readonly links: readonly MapLink[];
}

export interface MapNode {
  /** Unique across the whole diagram. */
  readonly id: string;
  /** Entity type name, e.g. `server`. */
  readonly type: string;
  readonly label?: string;
  /** Id of the containing node. Absent at the top level. */
  readonly parent?: string;
  readonly position: Position;
  readonly size: Size;
}

export interface MapLink {
  readonly id: string;
  readonly from: string;
  readonly to: string;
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
