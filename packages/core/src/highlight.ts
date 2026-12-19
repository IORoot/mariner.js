/** What a selection lights up, so that every renderer agrees. */
import type { MarinerMap } from "./map.ts";
import type { ElementRef } from "./renderer.ts";

export interface Highlight {
  /** Node ids. */
  readonly nodes: ReadonlySet<string>;
  /** Link ids. */
  readonly links: ReadonlySet<string>;
}

/**
 * A selected node takes its links and the nodes they connect to with it; a
 * selected link takes the nodes at its ends. A group lights itself and the
 * links between its members.
 */
export const highlighted = (map: MarinerMap, selection: ElementRef | null, group?: readonly string[]): Highlight => {
  const nodes = new Set<string>(group);
  const links = new Set<string>();
  if (selection?.kind === "node") {
    nodes.add(selection.id);
    // A platform takes the objects it shares with another.
    for (const { id, alsoIn } of map.nodes) if (alsoIn?.includes(selection.id)) nodes.add(id);
  }
  for (const { id, from, to } of map.links) {
    const lit = group
      ? group.includes(from) && to !== undefined && group.includes(to)
      : selection?.kind === "node"
        ? from === selection.id || to === selection.id
        : selection?.id === id;
    if (!lit) continue;
    links.add(id);
    nodes.add(from);
    if (to !== undefined) nodes.add(to);
  }
  return { nodes, links };
};
