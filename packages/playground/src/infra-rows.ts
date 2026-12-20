/**
 * A Map as the Infra tab's rows: Nodes as a tree under their Homes, then Links, each level in Source
 * order. Also what a click on a row selects, and what has to open for it to be seen.
 */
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

export const rowKey = ({ kind, id }: ElementRef) => `${kind}:${id}`;

/**
 * What is selected after a click on the row of `clicked`: `toggle` (⌘ or Ctrl) adds or removes it,
 * `range` (Shift) takes every row from `anchor`, the last one clicked, to it, as `listed`.
 */
export const clickedRows = (
  selected: readonly ElementRef[],
  listed: readonly ElementRef[],
  anchor: ElementRef | undefined,
  clicked: ElementRef,
  { toggle, range }: { readonly toggle: boolean; readonly range: boolean },
): ElementRef[] => {
  const at = (ref: ElementRef | undefined) => listed.findIndex((row) => ref && rowKey(row) === rowKey(ref));
  if (range) {
    const [from, to] = [at(anchor), at(clicked)];
    return from < 0 || to < 0 ? [clicked] : listed.slice(Math.min(from, to), Math.max(from, to) + 1);
  }
  if (!toggle) return [clicked];
  const others = selected.filter((ref) => rowKey(ref) !== rowKey(clicked));
  return others.length < selected.length ? others : [...selected, clicked];
};

/** The Collapsed Platforms hiding any of these: those above a Node, or above either end of a Link. */
export const platformsHiding = (
  map: MarinerMap,
  refs: readonly ElementRef[],
  collapsed: readonly string[],
): string[] => {
  const parents = new Map(map.nodes.map((node) => [node.id, node.parent]));
  const hiding = new Set<string>();
  const ends = refs.flatMap(({ kind, id }) => {
    if (kind === "node") return [id];
    const link = map.links.find((link) => link.id === id);
    return link ? [link.from, ...(link.to === undefined ? [] : [link.to])] : [];
  });
  for (const end of ends) {
    for (let above = parents.get(end); above !== undefined; above = parents.get(above)) {
      if (collapsed.includes(above)) hiding.add(above);
    }
  }
  return [...hiding];
};
