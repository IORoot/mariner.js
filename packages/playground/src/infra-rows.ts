/** A Map as the Infra tab's rows: Nodes as a tree under their Homes, then Links, each level in Source order. */
import type { ElementRef, MarinerMap } from "mariner";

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
}

export interface LinkRow extends InfraRow {
  readonly from: string;
  /** An id, or the spot of a Loose end as the Source writes it. */
  readonly to: string;
}

/** `query` filters by id, Entity type or Label, ignoring case. A Node it finds keeps its Platforms listed. */
export const infraRows = (map: MarinerMap, query = ""): { nodes: NodeRow[]; links: LinkRow[] } => {
  const wanted = query.toLowerCase();
  const found = (...written: (string | undefined)[]) => written.some((text) => text?.toLowerCase().includes(wanted));
  const under = new Map<string | undefined, MarinerMap["nodes"][number][]>();
  for (const node of map.nodes) under.set(node.parent, [...(under.get(node.parent) ?? []), node]);

  const tree = (parent: string | undefined, depth: number): NodeRow[] =>
    (under.get(parent) ?? []).flatMap(({ id, type, label }) => {
      const inside = tree(id, depth + 1);
      const shown = found(id, type, label) || inside.some((row) => row.shown);
      return [{ ref: { kind: "node", id }, id, depth, type, ...(label !== undefined && { label }), shown }, ...inside];
    });

  const links = map.links.map(
    ({ id, from, to, toPoint, label }): LinkRow => ({
      ref: { kind: "link", id },
      id,
      depth: 0,
      from,
      to: to ?? `${toPoint!.x},${toPoint!.y}`,
      ...(label !== undefined && { label }),
      shown: found(id, label),
    }),
  );
  return { nodes: tree(undefined, 0), links };
};
