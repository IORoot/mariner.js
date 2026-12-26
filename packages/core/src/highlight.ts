/** What a selection lights up, so that every renderer agrees. */
import type { MarinerMap } from "./map.ts";
import type { ElementRef, ViewState } from "./renderer.ts";

export interface Highlight {
  /** Node ids. */
  readonly nodes: ReadonlySet<string>;
  /** Link ids. */
  readonly links: ReadonlySet<string>;
}

/** How a `ViewState` says what was picked: `alone` for `View.pick`'s, which lights only what it names. */
export type Picked = Pick<ViewState, "alone" | "groupLinks" | "dimming" | "dimReach" | "dimOpacity">;

/** What is on a platform: itself, its children, what is nested in them, and what stands on it (also-in). */
const contentsOf = (map: MarinerMap, platform: string): Set<string> => {
  const on = new Set<string>([platform]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const { id, parent, alsoIn } of map.nodes) {
      if (on.has(id) || !((parent !== undefined && on.has(parent)) || alsoIn?.some((p) => on.has(p)))) continue;
      on.add(id);
      grew = true;
    }
  }
  return on;
};

/**
 * A selected node takes its links and the nodes they connect to with it; a
 * selected link takes the nodes at its ends. A selected platform lights what is
 * on it and the links wholly between those, and nothing else. A group lights the
 * union of each member's own highlight. With `alone`, nothing comes with what was
 * picked. With `chain`, it follows links on from there until none new is reached.
 */
export const highlighted = (
  map: MarinerMap,
  selection: ElementRef | null,
  group?: readonly string[],
  { alone, groupLinks, chain }: Picked & { chain?: boolean } = {},
): Highlight => {
  if (group && !alone) {
    const union = { nodes: new Set<string>(group), links: new Set<string>() };
    for (const id of group) {
      const one = highlighted(map, { kind: "node", id }, undefined, { chain: !!chain });
      for (const node of one.nodes) union.nodes.add(node);
      for (const link of one.links) union.links.add(link);
    }
    return union;
  }
  const nodes = new Set<string>(group);
  const links = new Set<string>(alone ? groupLinks : undefined);
  if (alone) {
    if (selection) (selection.kind === "node" ? nodes : links).add(selection.id);
    return { nodes, links };
  }
  if (selection?.kind === "node") {
    const on = contentsOf(map, selection.id);
    if (on.size > 1) {
      for (const { id, from, to } of map.links)
        if (from !== undefined && to !== undefined && on.has(from) && on.has(to)) links.add(id);
      return { nodes: on, links };
    }
  }
  // A platform takes the objects it shares with another.
  const standingOn = (platform: string) =>
    map.nodes.filter((node) => node.alsoIn?.includes(platform)).map((node) => node.id);
  if (selection?.kind === "node") {
    nodes.add(selection.id);
    for (const id of standingOn(selection.id)) nodes.add(id);
  }
  for (const { id, from, to } of map.links) {
    const lit = group
      ? from !== undefined && group.includes(from) && to !== undefined && group.includes(to)
      : selection?.kind === "node"
        ? from === selection.id || to === selection.id
        : selection?.id === id;
    if (!lit) continue;
    links.add(id);
    if (from !== undefined) nodes.add(from);
    if (to !== undefined) nodes.add(to);
  }
  if (chain && !group) {
    // Each pass takes the links on from every lit node; stop when a pass adds nothing.
    let size = -1;
    while (size !== nodes.size + links.size) {
      size = nodes.size + links.size;
      for (const { id, from, to } of map.links) {
        if (from === undefined || to === undefined || !(nodes.has(from) || nodes.has(to))) continue;
        links.add(id);
        nodes.add(from);
        nodes.add(to);
      }
      for (const id of [...nodes]) for (const sharer of standingOn(id)) nodes.add(sharer);
    }
  }
  return { nodes, links };
};
