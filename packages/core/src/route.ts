/**
 * Right-angle cable routing on the unit grid: an A* search over the grid's
 * points that keeps clear of every node's footprint, edges included.
 */
import type { MapNode, Position } from "./map.ts";

/** How far outside the outermost nodes a cable may run. */
const MARGIN = 2;
const TURN_COST = 2;
/** Extra cost for running along another cable, so parallel links separate. */
const SHARED_COST = 3;
/** +x, +y, -x, -y. */
const STEPS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

interface End {
  /** Where the cable meets the node's edge. */
  readonly x: number;
  readonly y: number;
  /** Direction (index into STEPS) pointing away from the node. */
  readonly out: number;
}

const ends = ({ position: { x, y }, size: { width, depth } }: MapNode): End[] => {
  const [midX, midY] = [x + Math.floor(width / 2), y + Math.floor(depth / 2)];
  return [
    { x: x + width, y: midY, out: 0 },
    { x: midX, y: y + depth, out: 1 },
    { x, y: midY, out: 2 },
    { x: midX, y, out: 3 },
  ];
};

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

/** Drops the points where the cable carries straight on. */
const corners = (points: Position[]) =>
  points.filter((point, index) => {
    const [before, after] = [points[index - 1], points[index + 1]];
    return !before || !after || !((before.x === point.x && point.x === after.x) || (before.y === point.y && point.y === after.y));
  });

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

  const blocked = new Uint8Array(columns * rows);
  for (const { position, size } of nodes) {
    for (let y = position.y; y <= position.y + size.depth; y++) {
      blocked.fill(1, cellAt(position.x, y), cellAt(position.x + size.width, y) + 1);
    }
  }

  /** Grid segments already carrying a cable, keyed by their two cells. */
  const used = new Set<number>();
  const segment = (a: number, b: number) => Math.min(a, b) * 2 + (Math.abs(a - b) === 1 ? 0 : 1);

  return links.map(({ from, to }) => {
    const [source, target] = [byId.get(from)!, byId.get(to)!];
    // A self link leaves by one side and comes back by another.
    const starts = from === to ? [ends(source)[0]!] : ends(source);
    const goals = from === to ? [ends(target)[1]!] : ends(target);
    const goalAt = new Map(goals.map((end) => [cellAt(end.x + STEPS[end.out]![0], end.y + STEPS[end.out]![1]), end]));
    const estimate = (x: number, y: number) =>
      Math.min(...goals.map((end) => Math.abs(end.x - x) + Math.abs(end.y - y)));

    // A search state is a cell plus the direction it was entered from.
    const cost = new Float64Array(columns * rows * 4).fill(Infinity);
    const previous = new Int32Array(columns * rows * 4).fill(-1);
    const queue = createQueue();
    const starting = new Map<number, End>();
    for (const end of starts) {
      const [x, y] = [end.x + STEPS[end.out]![0], end.y + STEPS[end.out]![1]];
      if (blocked[cellAt(x, y)]) continue;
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
        return corners(
          [start, ...cells.map((c) => ({ x: (c % columns) + left, y: Math.floor(c / columns) + top })), goal].map(
            ({ x, y }) => ({ x, y, z: 0 }),
          ),
        );
      }

      const [x, y] = [(cell % columns) + left, Math.floor(cell / columns) + top];
      STEPS.forEach(([dx, dy], direction) => {
        const [nextX, nextY] = [x + dx, y + dy];
        if (direction === (heading ^ 2)) return;
        if (nextX < left || nextY < top || nextX >= left + columns || nextY >= top + rows) return;
        const next = cellAt(nextX, nextY);
        if (blocked[next]) return;
        const total =
          cost[state]! + 1 + (direction === heading ? 0 : TURN_COST) + (used.has(segment(cell, next)) ? SHARED_COST : 0);
        if (total >= cost[next * 4 + direction]!) return;
        cost[next * 4 + direction] = total;
        previous[next * 4 + direction] = state;
        queue.push(total + estimate(nextX, nextY), next * 4 + direction);
      });
    }

    // Walled in (only possible once nodes can be placed by hand): one bend, through whatever is there.
    const [start, end] = [starts[0]!, goals[0]!];
    return corners([start, { x: end.x, y: start.y }, end].map(({ x, y }) => ({ x, y, z: 0 })));
  });
};
