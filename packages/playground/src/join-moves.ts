/** Makes one of several moves of the same Nodes, as each would have a layout of its own. */
import type { Edit, MarinerMap, MapNode } from "mariner-js";

type Move = Edit & { readonly type: "move" };

/** Units that a Node put down is kept from the next: nearer than this, it is moved away. */
const APART = 1;

const nodesOf = ({ id, also = [] }: Move) => [id, ...also].sort().join("\n");

/**
 * Whether nothing can come of the Nodes stopping on the way: no other Node or Loose end is near any part of it, but
 * for the Platforms they stay wholly inside. Any other could stop them, or be taken along by a Platform.
 */
const clear = (moves: readonly Move[], { nodes, links }: MarinerMap): boolean => {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const moving = new Set([moves[0]!.id, ...(moves[0]!.also ?? [])]);
  // A Platform comes before what is on it.
  for (const { id, parent } of nodes) if (parent !== undefined && moving.has(parent)) moving.add(id);
  let [x, y] = [0, 0];
  const stops = [
    { x, y },
    ...moves.map(({ dx, dy }) => {
      x += dx;
      y += dy;
      return { x, y };
    }),
  ];
  const [xs, ys] = [stops.map((stop) => stop.x), stops.map((stop) => stop.y)];
  /** The ground a Node covers on its way. */
  const swept = ({ position, size }: MapNode) => ({
    left: position.x + Math.min(...xs),
    right: position.x + size.width + Math.max(...xs),
    top: position.y + Math.min(...ys),
    bottom: position.y + size.depth + Math.max(...ys),
  });
  const placed = ({ position: { x, y }, size }: MapNode) => ({
    left: x,
    right: x + size.width,
    top: y,
    bottom: y + size.depth,
  });
  type Area = ReturnType<typeof swept>;
  const inside = (a: Area, b: Area) => a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom;
  const apart = (a: Area, b: Area) =>
    a.left >= b.right + APART || b.left >= a.right + APART || a.top >= b.bottom + APART || b.top >= a.bottom + APART;
  const others = [
    ...nodes.filter(({ id }) => !moving.has(id)).map((node) => ({ id: node.id, area: placed(node) })),
    ...links.flatMap(({ toPoint: end }) =>
      end ? [{ id: undefined, area: { left: end.x, right: end.x, top: end.y, bottom: end.y } }] : [],
    ),
  ];
  return nodes
    .filter(({ id }) => moving.has(id))
    .every((node) => {
      const under = new Set<string | undefined>();
      for (let at = node.parent; at !== undefined; at = byId.get(at)!.parent) under.add(at);
      const area = swept(node);
      const parent = node.parent === undefined ? undefined : byId.get(node.parent)!;
      return (
        // One that isn't on its own Platform would leave it when put down.
        (!parent || inside(placed(node), placed(parent))) &&
        others.every((other) =>
          other.id !== undefined && under.has(other.id) ? inside(area, other.area) : apart(area, other.area),
        )
      );
    });
};

/** The first of `edits`, joined with as many moves after it as end up where they would one at a time, and how many edits that is. */
export const joined = (edits: readonly Edit[], map: MarinerMap): { readonly edit: Edit; readonly count: number } => {
  const first = edits[0]!;
  // With Levels, only what is on the Layer moved on can be in the way.
  const { level, layer } = first.where ?? { level: 0, layer: 0 };
  const on = { ...map, ...map.levels?.[level]?.layers[layer] };
  if (first.type !== "move") return { edit: first, count: 1 };
  const sum = (moves: readonly Move[], by: "dx" | "dy") => moves.reduce((total, move) => total + move[by], 0);
  const moves: Move[] = [first];
  let count = 1;
  for (const next of edits.slice(1)) {
    if (next.type !== "move" || nodesOf(next) !== nodesOf(first)) break;
    moves.push(next);
    if (!clear(moves, on)) break;
    // There and back is no move at all, where the first by itself would write down every Node's place.
    if (sum(moves, "dx") !== 0 || sum(moves, "dy") !== 0) count = moves.length;
  }
  if (count === 1) return { edit: first, count };
  const made = moves.slice(0, count);
  return { edit: { ...first, dx: sum(made, "dx"), dy: sum(made, "dy") }, count };
};
