/**
 * A Map as the Infra tab's rows: Nodes as a tree under their Homes, then Links, each level in Source
 * order. A row says what its picture or line sample is of.
 */
import { type ElementRef, getEntityType, type MapLink, type MapNode, type MarinerMap } from "mariner";

export interface InfraRow {
  readonly ref: ElementRef;
  readonly id: string;
  /** How many Platforms it is under; a Link's is 0. */
  readonly depth: number;
  /** As written; absent if the Source gives none. */
  readonly label?: string;
  /** Whether the search leaves it listed. */
  readonly shown: boolean;
}

export interface NodeRow extends InfraRow {
  readonly type: string;
  /** What its picture is of: the Node alone, stripped of all that doesn't show. Alike Nodes give equal ones. */
  readonly picture: MapNode;
}

export interface LinkRow extends InfraRow {
  readonly from: string;
  /** An id, or the spot of a Loose end as the Source writes it. */
  readonly to: string;
  /** What its line sample shows. */
  readonly line: Pick<MapLink, "style" | "arrows" | "color">;
}

/** A Node pictured alone. One that others stand on stays a Platform, though nothing is on it. */
const likeness = ({ type, size, colors, opacity, rotate, icons }: MapNode, holds: boolean): MapNode => ({
  id: "",
  type,
  position: { x: 0, y: 0, z: 0 },
  size,
  ...(colors && { colors }),
  ...(opacity !== undefined && { opacity }),
  ...(rotate && { rotate }),
  ...(icons && { icons }),
  ...(holds && !getEntityType(type)?.platform && { childCount: 0 }),
});

/** `query` filters by id, Entity type or Label, ignoring case. A Node it finds keeps its Platforms listed. */
export const infraRows = (map: MarinerMap, query = ""): { nodes: NodeRow[]; links: LinkRow[] } => {
  const wanted = query.toLowerCase();
  const found = (...written: (string | undefined)[]) => written.some((text) => text?.toLowerCase().includes(wanted));
  const under = new Map<string | undefined, MarinerMap["nodes"][number][]>();
  for (const node of map.nodes) under.set(node.parent, [...(under.get(node.parent) ?? []), node]);

  const tree = (parent: string | undefined, depth: number): NodeRow[] =>
    (under.get(parent) ?? []).flatMap((node) => {
      const { id, type, label } = node;
      const inside = tree(id, depth + 1);
      const shown = found(id, type, label) || inside.some((row) => row.shown);
      const row: NodeRow = {
        ref: { kind: "node", id },
        id,
        depth,
        type,
        picture: likeness(node, under.has(id)),
        ...(label !== undefined && { label }),
        shown,
      };
      return [row, ...inside];
    });

  const links = map.links.map(
    ({ id, from, to, toPoint, label, style, arrows, color }): LinkRow => ({
      ref: { kind: "link", id },
      id,
      depth: 0,
      from,
      to: to ?? `${toPoint!.x},${toPoint!.y}`,
      line: { style, arrows, ...(color !== undefined && { color }) },
      ...(label !== undefined && { label }),
      shown: found(id, label),
    }),
  );
  return { nodes: tree(undefined, 0), links };
};
