/**
 * The search for a cable's way over the unit grid: A* over the grid's points,
 * each taken with the direction it was entered in. The arrays it needs have a
 * place for every point of the ground, so they are made once for a layout, and
 * a search clears only what the last one touched.
 *
 * The best way is looked for first. A link for which that takes too long is
 * searched again for a way that is only near the best, which is found much sooner.
 */
import type { MapNode, Position } from "./map.ts";

/** How far outside the outermost nodes a cable may run. */
const MARGIN = 2;
const TURN_COST = 2;
/**
 * Extra cost for turning this close to an end. A jog has to go somewhere, and
 * against a node it reads as a zigzag past the arrowhead.
 */
const END_CLEARANCE = 4;
const CRAMPED_TURN_COST = 3;
/** Extra cost for running along another cable, so parallel links separate. */
const SHARED_COST = 3;
/** Extra cost for running along a platform's edge, half hanging off it. */
const EDGE_COST = 3;
/** Extra cost per unit over a container that neither end of the link is in. */
const TRESPASS_COST = 4;
/**
 * The searches a link is given in turn, each for when the one before reached its
 * limit. The first is exact. The others multiply the estimate of the distance
 * left by `weight`: the higher it is, the sooner a way is found and the more
 * corners it has. Limits count states, not time, so that every computer finds
 * the same ways. Chosen by measuring: every example diagram stays under the
 * first limit, and the last is over twice what any link of a 3,400-line diagram
 * needed. A link that reaches that one is taken to be walled in.
 */
const PASSES = [
  { weight: 1, limit: 40_000 },
  { weight: 1.1, limit: 100_000 },
  { weight: 3, limit: 1_000_000 },
] as const;
/** +x, +y, -x, -y. */
const STEPS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;

export type Point = Pick<Position, "x" | "y">;

export interface End {
  /** Where the cable meets the node's edge. */
  readonly x: number;
  readonly y: number;
  /** Direction (index into STEPS) the cable leaves in; -1 for any. */
  readonly out: number;
  /** Units from here to where the search starts or stops. */
  readonly lead: 0 | 1;
}

/** What the search is over: what stands on the ground, and the ground points that links start or end at. */
export interface Ground {
  readonly entities: readonly MapNode[];
  readonly containers: readonly MapNode[];
  readonly loose: readonly Point[];
}

/** One link's search. A container in neither set is free to cross. */
export interface Trip {
  readonly starts: readonly End[];
  readonly goals: readonly End[];
  /** Containers it may not cross. */
  readonly solid: ReadonlySet<MapNode>;
  /** Containers it crosses at `TRESPASS_COST`. */
  readonly trespassed: ReadonlySet<MapNode>;
}

export interface Found {
  /** Every unit point from a start to a goal. Absent if the link is walled in. */
  readonly points?: readonly Point[];
  /** Over all the searches the link was given. */
  readonly statesSearched: number;
}

/** Finds one link's way. */
export type Search = (trip: Trip) => Found;

const beyond = ({ x, y, out, lead }: End) =>
  lead ? ([x + STEPS[out]![0] * lead, y + STEPS[out]![1] * lead] as const) : ([x, y] as const);

/**
 * A binary min-heap, its priorities and values in two flat arrays that grow as
 * needed. The order it gives equal priorities decides between equally good
 * routes, so another kind of queue would change them.
 */
const createQueue = () => {
  let priorities = new Float64Array(1024);
  let values = new Int32Array(1024);
  let length = 0;
  const grow = () => {
    const [before, held] = [priorities, values];
    priorities = new Float64Array(length * 2);
    priorities.set(before);
    values = new Int32Array(length * 2);
    values.set(held);
  };
  return {
    clear() {
      length = 0;
    },
    push(priority: number, value: number) {
      if (length === values.length) grow();
      let at = length++;
      while (at > 0) {
        const parent = (at - 1) >> 1;
        const above = priorities[parent]!;
        if (above <= priority) break;
        priorities[at] = above;
        values[at] = values[parent]!;
        at = parent;
      }
      priorities[at] = priority;
      values[at] = value;
    },
    pop(): number | undefined {
      if (length === 0) return undefined;
      const top = values[0]!;
      length--;
      const priority = priorities[length]!;
      const value = values[length]!;
      let at = 0;
      for (;;) {
        let least = 2 * at + 1;
        if (least >= length) break;
        if (least + 1 < length && priorities[least + 1]! < priorities[least]!) least++;
        const below = priorities[least]!;
        if (below >= priority) break;
        priorities[at] = below;
        values[at] = values[least]!;
        at = least;
      }
      priorities[at] = priority;
      values[at] = value;
      return top;
    },
  };
};

/** The cost of a state no path has reached yet. */
const UNREACHED = 2 ** 31 - 1;
/** Put in place of the cost of a state already searched from, so that no path reaches it again. */
const SEARCHED = -1;

/** What lies along a grid segment, as flags. */
const EDGE = 1;
const USED = 2;
/** Extra cost of a segment, by its flags. */
const SEGMENT_COST = [0, EDGE_COST, SHARED_COST, EDGE_COST + SHARED_COST];

/** What a set of containers is to one link. */
const FREE = 0;
const TRESPASS = 1;
const SOLID = 2;

/** Searches the ground for one link after another. Each keeps off the ways found before it. */
export const createSearch = ({ entities, containers, loose }: Ground): Search => {
  // Every ground point of a link is in the grid, a start as much as an end, or the search starts outside it.
  const corners = [
    ...[...entities, ...containers].flatMap(({ position: { x, y }, size }) => [
      { x, y },
      { x: x + size.width, y: y + size.depth },
    ]),
    ...loose,
  ];
  const [xs, ys] = [corners.map(({ x }) => x), corners.map(({ y }) => y)];
  const [left, top] = [Math.min(...xs) - MARGIN, Math.min(...ys) - MARGIN];
  const columns = Math.max(...xs) + MARGIN - left + 1;
  const rows = Math.max(...ys) + MARGIN - top + 1;
  const cellAt = (x: number, y: number) => (y - top) * columns + (x - left);
  const pointAt = (cell: number): Point => ({ x: (cell % columns) + left, y: Math.floor(cell / columns) + top });
  /** A segment is known by its two cells. */
  const segment = (a: number, b: number) => Math.min(a, b) * 2 + (Math.abs(a - b) === 1 ? 0 : 1);

  /** Calls `visit` with each cell on a node's footprint. */
  const footprint = ({ position, size }: MapNode, visit: (cell: number) => void) => {
    for (let y = position.y; y <= position.y + size.depth; y++) {
      for (let x = position.x; x <= position.x + size.width; x++) visit(cellAt(x, y));
    }
  };

  const segments = new Uint8Array(columns * rows * 2);
  for (const {
    position: { x, y },
    size: { width, depth },
  } of containers) {
    for (let at = x; at < x + width; at++) {
      for (const side of [y, y + depth]) segments[segment(cellAt(at, side), cellAt(at + 1, side))] = EDGE;
    }
    for (let at = y; at < y + depth; at++) {
      for (const side of [x, x + width]) segments[segment(cellAt(side, at), cellAt(side, at + 1))] = EDGE;
    }
  }

  // The containers over a cell are one of a few sets, so a link looks at each set once and not at each cell.
  const sets: (readonly MapNode[])[] = [[]];
  /** Index into `sets`, by cell. */
  const covering = new Int32Array(columns * rows);
  for (const container of containers) {
    /** From a set's index to that of the same set with this container in it. */
    const joined = new Map<number, number>();
    footprint(container, (cell) => {
      const set = covering[cell]!;
      if (!joined.has(set)) joined.set(set, sets.push([...sets[set]!, container]) - 1);
      covering[cell] = joined.get(set)!;
    });
  }
  /** The index of what covers a cell an entity stands on, whatever is under it. */
  const occupied = sets.length;
  for (const entity of entities) footprint(entity, (cell) => (covering[cell] = occupied));

  // A search state is a cell plus the direction it was entered from.
  const cost = new Int32Array(columns * rows * 4).fill(UNREACHED);
  const previous = new Int32Array(columns * rows * 4);
  /** The states to clear before the next search. */
  const reached: number[] = [];
  const queue = createQueue();
  const reach = (state: number, total: number, from: number) => {
    if (cost[state] === UNREACHED) reached.push(state);
    cost[state] = total;
    previous[state] = from;
  };

  const attempt = ({ starts, goals, solid, trespassed }: Trip, { weight, limit }: (typeof PASSES)[number]): Found => {
    for (const state of reached) cost[state] = UNREACHED;
    reached.length = 0;
    queue.clear();

    const passage = Uint8Array.from([
      ...sets.map((set) =>
        set.some((one) => solid.has(one)) ? SOLID : set.some((one) => trespassed.has(one)) ? TRESPASS : FREE,
      ),
      SOLID, // At `occupied`.
    ]);

    const goalXs = Int32Array.from(goals, (goal) => goal.x);
    const goalYs = Int32Array.from(goals, (goal) => goal.y);
    const estimate = (x: number, y: number) => {
      let least = UNREACHED;
      for (let index = 0; index < goalXs.length; index++) {
        const away = Math.abs(goalXs[index]! - x) + Math.abs(goalYs[index]! - y);
        if (away < least) least = away;
      }
      return weight * least;
    };
    const ends = [...starts, ...goals];
    const endXs = Int32Array.from(ends, (end) => end.x);
    const endYs = Int32Array.from(ends, (end) => end.y);
    const turnCost = (x: number, y: number) => {
      for (let index = 0; index < endXs.length; index++) {
        if (Math.abs(endXs[index]! - x) + Math.abs(endYs[index]! - y) < END_CLEARANCE)
          return TURN_COST + CRAMPED_TURN_COST;
      }
      return TURN_COST;
    };

    const goalAt = new Map(goals.map((end) => [cellAt(...beyond(end)), end]));
    const starting = new Map<number, End>();
    for (const end of starts) {
      const [x, y] = beyond(end);
      // An end on the edge itself is on the node's own footprint, not in an entity's way.
      if (end.lead && passage[covering[cellAt(x, y)]!] === SOLID) continue;
      const state = cellAt(x, y) * 4 + end.out;
      reach(state, 1, -1);
      starting.set(state, end);
      queue.push(1 + estimate(x, y), state);
    }

    let statesSearched = 0;
    // Queued as `~state`, a state is a path ready to turn into its goal.
    for (let next = queue.pop(); next !== undefined; next = queue.pop()) {
      // Queued again at a lower cost, and searched from then.
      if (next >= 0 && cost[next] === SEARCHED) continue;
      if (statesSearched === limit) break;
      statesSearched++;
      const turned = next < 0;
      const state = turned ? ~next : next;
      const cell = state >> 2;
      const heading = state & 3;
      const goal = goalAt.get(cell);
      const column = cell % columns;
      const [x, y] = [column + left, (cell - column) / columns + top];
      // The turn into the node is a turn too, so such a path waits its turn.
      const anyWay = goal?.out === -1;
      // Arriving must not mean doubling back into the node.
      if (goal && !anyWay && !turned && goal.out !== heading && heading !== (goal.out ^ 2)) {
        queue.push(cost[state]! + turnCost(x, y) + estimate(x, y), ~state);
      } else if (goal && (anyWay || goal.out !== heading)) {
        const cells = [cell];
        let first = state;
        for (; previous[first]! >= 0; first = previous[first]!) cells.push(previous[first]! >> 2);
        cells.reverse();
        for (const [index, to] of cells.slice(1).entries()) segments[segment(cells[index]!, to)]! |= USED;
        return { points: [starting.get(first)!, ...cells.map(pointAt), goal], statesSearched };
      }

      if (turned) continue;
      const straight = cost[state]! + 1;
      const bent = straight + turnCost(x, y);
      // Not at a goal: there a second arrival counts, as it decides between equally good ways.
      if (!goal) cost[state] = SEARCHED;
      for (let direction = 0; direction < 4; direction++) {
        if (direction === (heading ^ 2)) continue;
        const step = STEPS[direction]!;
        const [nextX, nextY] = [x + step[0], y + step[1]];
        if (nextX < left || nextY < top || nextX >= left + columns || nextY >= top + rows) continue;
        const beside = cellAt(nextX, nextY);
        const over = passage[covering[beside]!]!;
        if (over === SOLID) continue;
        const total =
          (direction === heading ? straight : bent) +
          SEGMENT_COST[segments[segment(cell, beside)]!]! +
          (over === TRESPASS ? TRESPASS_COST : 0);
        const reaching = beside * 4 + direction;
        if (total >= cost[reaching]!) continue;
        reach(reaching, total, state);
        queue.push(total + estimate(nextX, nextY), reaching);
      }
    }
    return { statesSearched };
  };

  return (trip) => {
    let statesSearched = 0;
    for (const pass of PASSES) {
      const found = attempt(trip, pass);
      statesSearched += found.statesSearched;
      // Under its limit without a way, it has been everywhere the link can go.
      if (found.points || found.statesSearched < pass.limit) return { ...found, statesSearched };
    }
    return { statesSearched };
  };
};
