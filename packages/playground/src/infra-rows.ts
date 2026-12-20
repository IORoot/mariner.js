/**
 * A Map as the Infra tab's rows: Nodes as a tree under their Homes, then Links, each level in Source
 * order. A row says what its picture or line sample is of. Also what a click on a row selects, what
 * has to open for it to be seen, and whether a redraw has left its id meaning the same thing.
 */
import { type ElementRef, getEntityType, type MapLink, type MapNode, type MarinerMap } from "mariner-js";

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
  /** How many Nodes sit under it, at any depth. */
  readonly holds: number;
  /** What its picture is of: the Node alone, stripped of all that doesn't show. Alike Nodes give equal ones. */
  readonly picture: MapNode;
}

export interface LinkRow extends InfraRow {
  readonly from: string;
  /** An id, or the spot of a Loose end as the Source writes it. */
  readonly to: string;
  /** What its line sample shows. */
  readonly sample: Pick<MapLink, "style" | "arrows" | "color">;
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

/**
 * `query` filters by id, Entity type or Label, ignoring case. A Node it finds keeps its Platforms listed.
 * `collapsed` are the Platforms whose rows hide what is under them, unless a query is typed: then every match shows.
 */
export const infraRows = (
  map: MarinerMap,
  query = "",
  collapsed: ReadonlySet<string> = new Set(),
): { nodes: NodeRow[]; links: LinkRow[] } => {
  const wanted = query.toLowerCase();
  const found = (...written: (string | undefined)[]) => written.some((text) => text?.toLowerCase().includes(wanted));
  const under = new Map<string | undefined, MarinerMap["nodes"][number][]>();
  for (const node of map.nodes) under.set(node.parent, [...(under.get(node.parent) ?? []), node]);

  const tree = (parent: string | undefined, depth: number, hidden: boolean): NodeRow[] =>
    (under.get(parent) ?? []).flatMap((node) => {
      const { id, type, label } = node;
      const inside = tree(id, depth + 1, hidden || (!wanted && collapsed.has(id)));
      const shown = !hidden && (found(id, type, label) || inside.some((row) => row.shown));
      const row: NodeRow = {
        ref: { kind: "node", id },
        id,
        depth,
        type,
        holds: inside.length,
        picture: likeness(node, under.has(id)),
        ...(label !== undefined && { label }),
        shown,
      };
      return [row, ...inside];
    });

  const links = map.links.map(
    ({ id, from, fromPoint, to, toPoint, label, style, arrows, color }): LinkRow => ({
      ref: { kind: "link", id },
      id,
      depth: 0,
      from: from ?? `${fromPoint!.x},${fromPoint!.y}`,
      to: to ?? `${toPoint!.x},${toPoint!.y}`,
      sample: { style, arrows, ...(color !== undefined && { color }) },
      ...(label !== undefined && { label }),
      shown: found(id, label),
    }),
  );
  return { nodes: tree(undefined, 0, false), links };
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
    return link ? [link.from, link.to].filter((end) => end !== undefined) : [];
  });
  for (const end of ends) {
    for (let above = parents.get(end); above !== undefined; above = parents.get(above)) {
      if (collapsed.includes(above)) hiding.add(above);
    }
  }
  return [...hiding];
};

/**
 * Whether `ref` in `after` can be trusted to be what it was in `before`. A Node keeps its id and
 * type. A Link's default id only counts the statements between its pair, so there must be as many as
 * there were, and where there are several, the one with this id must read as it did.
 */
export const sameThing = (before: MarinerMap, after: MarinerMap, { kind, id }: ElementRef): boolean => {
  if (kind === "node") {
    const type = (map: MarinerMap) => map.nodes.find((node) => node.id === id)?.type;
    return type(after) !== undefined && type(after) === type(before);
  }
  const read = (map: MarinerMap) => {
    const link = map.links.find((link) => link.id === id);
    if (!link) return;
    const { path: _, ...written } = link;
    const pair = map.links.filter(({ from, to }) => from === link.from && to === link.to).length;
    return { pair, ends: `${link.from}>${link.to}`, text: JSON.stringify(written) };
  };
  const [was, is] = [read(before), read(after)];
  // Ids no longer say where a link runs, so its ends are compared too.
  return (
    was !== undefined &&
    is !== undefined &&
    was.pair === is.pair &&
    was.ends === is.ends &&
    (is.pair === 1 || was.text === is.text)
  );
};
