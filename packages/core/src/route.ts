/**
 * Right-angle cable routing on the unit grid: an A* search over the grid's
 * points that keeps clear of every entity's footprint, edges included.
 * Containers are platforms, not obstacles: a cable lies on whatever is under it
 * and climbs or drops where it crosses a platform's edge.
 */
import type { MapNode, Position } from "./map.ts";

/** How far outside the outermost nodes a cable may run. */
const MARGIN = 2;
const TURN_COST = 2;
/** Extra cost for running along another cable, so parallel links separate. */
const SHARED_COST = 3;
/** Extra cost for running along a platform's edge, half hanging off it. */
const EDGE_COST = 3;
/** Extra cost per unit over a container that neither end of the link is in. */
const TRESPASS_COST = 4;
/** +x, +y, -x, -y. */
const STEPS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

interface End {
  /** Where the cable meets the node's edge. */
  readonly x: number;
  readonly y: number;
  /** Direction (index into STEPS) the cable leaves in. */
  readonly out: number;
  /** Units from here to where the search starts or stops. */
  readonly lead: 0 | 1;
}

/**
 * The middle of each side. A cable leaves outwards, except when it joins a
 * container to something inside it: then it heads inwards, over the platform,
 * starting on the edge itself (a child may be only one unit in).
 */
const ends = ({ position: { x, y }, size: { width, depth } }: MapNode, inward: boolean): End[] => {
  const [midX, midY] = [x + Math.floor(width / 2), y + Math.floor(depth / 2)];
  const [turn, lead] = inward ? ([2, 0] as const) : ([0, 1] as const);
  return [
    { x: x + width, y: midY, out: 0 },
    { x: midX, y: y + depth, out: 1 },
    { x, y: midY, out: 2 },
    { x: midX, y, out: 3 },
  ].map((end) => ({ ...end, out: end.out ^ turn, lead }));
};

const beyond = ({ x, y, out, lead }: End) => [x + STEPS[out]![0] * lead, y + STEPS[out]![1] * lead] as const;

const covers = ({ position, size }: MapNode, x: number, y: number) =>
  x >= position.x && x <= position.x + size.width && y >= position.y && y <= position.y + size.depth;

/** A binary min-heap of [priority, value] pairs. */
const createQueue = () => {
  const items: [number, number][] = [];
  const swap = (a: number, b: number) => ([items[a], items[b]] = [items[b]!, items[a]!]);
  return {
    push(priority: number, value: number) {
      let at = items.push([priority, value]) - 1;
      for (let parent = (at - 1) >> 1; at > 0 && items[parent]![0] > priority; parent = (at - 1) >> 1) {
        swap(at, parent);
        at = parent;
      }
    },
    pop(): number | undefined {
      const top = items[0];
      const last = items.pop();
      if (!top || !last || items.length === 0) return top?.[1];
      items[0] = last;
      for (let at = 0; ; ) {
        let least = at;
        for (const child of [2 * at + 1, 2 * at + 2]) {
          if (child < items.length && items[child]![0] < items[least]![0]) least = child;
        }
        if (least === at) return top[1];
        swap(at, least);
        at = least;
      }
    },
  };
};

type Point = Pick<Position, "x" | "y">;

/** Drops repeated points and those where the cable carries straight on. */
const corners = (points: Position[]) =>
  points
    .filter((p, i) => i === 0 || p.x !== points[i - 1]!.x || p.y !== points[i - 1]!.y || p.z !== points[i - 1]!.z)
    .filter((point, index, distinct) => {
      const [before, after] = [distinct[index - 1], distinct[index + 1]];
      if (!before || !after) return true;
      const same = (axis: keyof Position) => before[axis] === point[axis] && point[axis] === after[axis];
      return [same("x"), same("y"), same("z")].filter(Boolean).length < 2;
    });

/** Every unit point along the legs between these. */
const unitSteps = (points: readonly Point[]): Point[] =>
  points.flatMap((to, index) => {
    const from = points[index - 1];
    if (!from) return [to];
    const length = Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
    return Array.from({ length }, (_, step) => ({
      x: from.x + Math.sign(to.x - from.x) * (step + 1),
      y: from.y + Math.sign(to.y - from.y) * (step + 1),
    }));
  });

/**
 * Raises a ground-plane path onto the platforms under it. Where the height
 * changes, the vertical leg stands at the higher point: on the platform's edge.
 */
const drape = (points: readonly Point[], platforms: readonly MapNode[]): Position[] => {
  const lifted = unitSteps(points).map(({ x, y }) => ({
    x,
    y,
    z: Math.max(0, ...platforms.filter((p) => covers(p, x, y)).map((p) => p.position.z + p.size.height)),
  }));
  return corners(
    lifted.flatMap((point, index) => {
      const before = lifted[index - 1];
      if (!before || before.z === point.z) return [point];
      return point.z > before.z ? [{ ...point, z: before.z }, point] : [{ ...before, z: point.z }, point];
    }),
  );
};

/** A node raised above what the cable lies on is reached by climbing at its edge. */
const reach = (path: Position[], from: MapNode, to: MapNode): Position[] => {
  const [first, last] = [path[0]!, path.at(-1)!];
  return corners([
    ...(from.position.z > first.z ? [{ ...first, z: from.position.z }] : []),
    ...path,
    ...(to.position.z > last.z ? [{ ...last, z: to.position.z }] : []),
  ]);
};

/** One path per link, in order. */
export const route = (
  nodes: readonly MapNode[],
  links: readonly { readonly from: string; readonly to: string }[],
): Position[][] => {
  if (links.length === 0) return [];

  const byId = new Map(nodes.map((node) => [node.id, node]));
  const left = Math.min(...nodes.map((n) => n.position.x)) - MARGIN;
  const top = Math.min(...nodes.map((n) => n.position.y)) - MARGIN;
  const columns = Math.max(...nodes.map((n) => n.position.x + n.size.width)) + MARGIN - left + 1;
  const rows = Math.max(...nodes.map((n) => n.position.y + n.size.depth)) + MARGIN - top + 1;
  const cellAt = (x: number, y: number) => (y - top) * columns + (x - left);

  const parents = new Set(nodes.map((node) => node.parent));
  const containers = nodes.filter((node) => parents.has(node.id));
  const isInside = (id: string, container: string) => {
    for (let at = byId.get(id)!.parent; at !== undefined; at = byId.get(at)!.parent) if (at === container) return true;
    return false;
  };
  /** Calls `visit` with each grid point on a node's footprint. */
  const footprint = ({ position, size }: MapNode, visit: (cell: number) => void) => {
    for (let y = position.y; y <= position.y + size.depth; y++) {
      for (let x = position.x; x <= position.x + size.width; x++) visit(cellAt(x, y));
    }
  };

  const entities = new Uint8Array(columns * rows);
  for (const node of nodes) if (!parents.has(node.id)) footprint(node, (cell) => (entities[cell] = 1));

  /** Grid segments already carrying a cable, keyed by their two cells. */
  const used = new Set<number>();
  const segment = (a: number, b: number) => Math.min(a, b) * 2 + (Math.abs(a - b) === 1 ? 0 : 1);

  /** Grid segments that lie along a platform's edge. */
  const edges = new Set<number>();
  for (const { position: { x, y }, size: { width, depth } } of containers) {
    for (let at = x; at < x + width; at++) {
      for (const side of [y, y + depth]) edges.add(segment(cellAt(at, side), cellAt(at + 1, side)));
    }
    for (let at = y; at < y + depth; at++) {
      for (const side of [x, x + width]) edges.add(segment(cellAt(side, at), cellAt(side, at + 1)));
    }
  }

  return links.map(({ from, to }) => {
    const [source, target] = [byId.get(from)!, byId.get(to)!];
    // A self link leaves by one side and comes back by another.
    const sourceEnds = ends(source, isInside(to, from));
    const targetEnds = ends(target, isInside(from, to));
    const starts = from === to ? [sourceEnds[0]!] : sourceEnds;
    const goals = from === to ? [targetEnds[1]!] : targetEnds;
    const goalAt = new Map(goals.map((end) => [cellAt(...beyond(end)), end]));

    // A container this link meets from outside is solid to it, and no platform to climb.
    const solid = containers.filter(
      ({ id }) => (id === from && !isInside(to, from)) || (id === to && !isInside(from, to)),
    );
    const platforms = containers.filter((container) => !solid.includes(container));
    const blocked = entities.slice();
    for (const node of solid) footprint(node, (cell) => (blocked[cell] = 1));
    const trespass = new Uint8Array(columns * rows);
    for (const container of platforms) {
      const { id } = container;
      if (id === from || id === to || isInside(from, id) || isInside(to, id)) continue;
      footprint(container, (cell) => (trespass[cell] = 1));
    }
    const estimate = (x: number, y: number) =>
      Math.min(...goals.map((end) => Math.abs(end.x - x) + Math.abs(end.y - y)));

    // A search state is a cell plus the direction it was entered from.
    const cost = new Float64Array(columns * rows * 4).fill(Infinity);
    const previous = new Int32Array(columns * rows * 4).fill(-1);
    const queue = createQueue();
    const starting = new Map<number, End>();
    for (const end of starts) {
      const [x, y] = beyond(end);
      // An end on the edge itself is on the node's own footprint, not in an entity's way.
      if (blocked[cellAt(x, y)] && end.lead) continue;
      const state = cellAt(x, y) * 4 + end.out;
      cost[state] = 1;
      starting.set(state, end);
      queue.push(1 + estimate(x, y), state);
    }

    for (let state = queue.pop(); state !== undefined; state = queue.pop()) {
      const cell = state >> 2;
      const heading = state & 3;
      const goal = goalAt.get(cell);
      // Arriving must not mean doubling back into the node.
      if (goal && goal.out !== heading) {
        const cells = [cell];
        let first = state;
        for (; previous[first]! >= 0; first = previous[first]!) cells.push(previous[first]! >> 2);
        cells.reverse();
        cells.slice(1).forEach((next, index) => used.add(segment(cells[index]!, next)));
        const start = starting.get(first)!;
        const between = cells.map((c) => ({ x: (c % columns) + left, y: Math.floor(c / columns) + top }));
        return reach(drape([start, ...between, goal], platforms), source, target);
      }

      const [x, y] = [(cell % columns) + left, Math.floor(cell / columns) + top];
      STEPS.forEach(([dx, dy], direction) => {
        const [nextX, nextY] = [x + dx, y + dy];
        if (direction === (heading ^ 2)) return;
        if (nextX < left || nextY < top || nextX >= left + columns || nextY >= top + rows) return;
        const next = cellAt(nextX, nextY);
        if (blocked[next]) return;
        const step = segment(cell, next);
        const total =
          cost[state]! +
          1 +
          (direction === heading ? 0 : TURN_COST) +
          (used.has(step) ? SHARED_COST : 0) +
          (edges.has(step) ? EDGE_COST : 0) +
          (trespass[next] ? TRESPASS_COST : 0);
        if (total >= cost[next * 4 + direction]!) return;
        cost[next * 4 + direction] = total;
        previous[next * 4 + direction] = state;
        queue.push(total + estimate(nextX, nextY), next * 4 + direction);
      });
    }

    // Walled in (only possible once nodes can be placed by hand): one bend, through whatever is there.
    const [start, end] = [starts[0]!, goals[0]!];
    return reach(drape([start, { x: end.x, y: start.y }, end], platforms), source, target);
  });
};
