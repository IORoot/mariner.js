/**
 * The search for a cable's way over the unit grid: A* over the grid's points,
 * each taken with the direction it was entered in. The arrays it needs have a
 * place for every point of the ground, so they are made once for a layout, and
 * a search clears only what the last one touched.
 *
 * A link gets its best way, unless finding it takes too long: then it is searched
 * again for a way that is only near the best, which is found much sooner, and
 * that way is straightened.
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
 * How far a search goes, in states and not in time, so that every computer finds
 * the same ways. `weight` multiplies the estimate of the distance left: at 1 the
 * way found is the best, and the higher it is, the sooner one is found and the
 * more corners it has. It has one decimal at most (see `PARTS`).
 */
interface Pass {
  readonly weight: number;
  readonly limit: number;
}
/** Every example diagram's links stay under this limit, and so keep to the best way. */
const EXACT: Pass = { weight: 1, limit: 40_000 };
/**
 * For a link past that limit, each for when the one before reached its own.
 * Chosen by measuring: the last limit is over three times what any link of a
 * 3,400-line diagram needed. A link that reaches it is taken to be walled in.
 */
const NEAR_BEST: readonly Pass[] = [
  { weight: 1.1, limit: 100_000 },
  { weight: 3, limit: 1_000_000 },
];
/**
 * A near-best way takes needless steps to the side. So it gets a search for the
 * best way that turns only on the lines it turns on itself, which are few. That
 * finds the same way or a better one. Past the limit, it is left as it is.
 */
const STRAIGHTEN: Pass = { weight: 1, limit: 100_000 };
/** Priorities are whole numbers of these parts of a unit, whatever the weight. */
const PARTS = 10;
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
  /** The corners from a start to a goal, both included. Absent if the link is walled in. */
  readonly points?: readonly Point[];
  /** Over all the searches the link was given. */
  readonly statesSearched: number;
}

/** Finds one link's way. */
export type Search = (trip: Trip) => Found;

const beyond = ({ x, y, out, lead }: End) =>
  lead ? ([x + STEPS[out]![0] * lead, y + STEPS[out]![1] * lead] as const) : ([x, y] as const);

/** Gives back the value of lowest priority first. Priorities are whole numbers from 0. */
interface Queue {
  clear(): void;
  push(priority: number, value: number): void;
  pop(): number | undefined;
}

/** A longer array that starts with what is in this one. */
const grown = (array: Int32Array<ArrayBuffer>, length: number) => {
  const longer = new Int32Array(length);
  longer.set(array);
  return longer;
};

/**
 * A binary min-heap, its priorities and values in two flat arrays that grow as
 * needed. The order it gives equal priorities decides between equally good
 * routes, so another kind of queue would change them.
 */
const createHeap = (): Queue => {
  let priorities = new Int32Array(1024);
  let values = new Int32Array(1024);
  let length = 0;
  return {
    clear() {
      length = 0;
    },
    push(priority: number, value: number) {
      if (length === values.length) {
        priorities = grown(priorities, length * 2);
        values = grown(values, length * 2);
      }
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

/**
 * A list for each priority, the newest of equals first. Faster than the heap,
 * for when which of two equally good routes is found doesn't matter.
 */
const createBuckets = (): Queue => {
  /** By priority: one more than the index of its newest entry, or 0 for none. */
  let newest = new Int32Array(1024);
  let values = new Int32Array(1024);
  /** By entry: the one before it in its list, as in `newest`. */
  let older = new Int32Array(1024);
  let entries = 0;
  let left = 0;
  let least = 0;
  let most = 0;
  return {
    clear() {
      newest.fill(0, 0, most + 1);
      entries = left = least = most = 0;
    },
    push(priority: number, value: number) {
      if (priority >= newest.length) newest = grown(newest, priority * 2);
      if (entries === values.length) {
        values = grown(values, entries * 2);
        older = grown(older, entries * 2);
      }
      values[entries] = value;
      older[entries] = newest[priority]!;
      newest[priority] = ++entries;
      left++;
      if (priority < least) least = priority;
      if (priority > most) most = priority;
    },
    pop(): number | undefined {
      if (left === 0) return undefined;
      while (newest[least] === 0) least++;
      const entry = newest[least]! - 1;
      newest[least] = older[entry]!;
      left--;
      return values[entry]!;
    },
  };
};

/** A link's way: its corners, as cells, between the two ends it uses. */
interface Way {
  readonly cells: readonly number[];
  readonly start: End;
  readonly goal: End;
}

/** One pass of a link's search. */
interface Attempt {
  /** Absent if it found no way. Only good until the next attempt. */
  readonly way?: () => Way;
  readonly statesSearched: number;
}

/** The cost of a state no path has reached yet. As new arrays are 0, ground no search comes to takes no memory. */
const UNREACHED = 0;
/** Put in place of the cost of a state already searched from, so that no path reaches it again. */
const SEARCHED = -1;

/** In place of a direction, for a state that a path starts in. */
const START = 4;

/** What lies along a grid segment, as flags. */
const EDGE = 1;
const USED = 2;
/** On the way that is being straightened. */
const OWN = 4;
/** In place of a cost, for a segment that can't be taken. */
const BARRED = -1;
const FLAGS = [0, 1, 2, 3, 4, 5, 6, 7];
/** Extra cost of a segment, by its flags. */
const SEGMENT_COST = FLAGS.map((flags) => (flags & EDGE ? EDGE_COST : 0) + (flags & USED ? SHARED_COST : 0));
/** The same for straightening, which may not lay a link along another that it was clear of. */
const STRAIGHTEN_COST = SEGMENT_COST.map((cost, flags) => (flags & USED && !(flags & OWN) ? BARRED : cost));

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
  const cost = new Int32Array(columns * rows * 4);
  /** The way the state before was heading, or `START`. That state's cell is one step back. */
  const previous = new Uint8Array(columns * rows * 4);
  /** From a cell to the next, by direction. */
  const strides = [1, columns, -1, -columns] as const;
  /** From twice a cell to the segment that leaves it, by direction: as `segment` has it. */
  const leaving = [0, 1, -2, 1 - 2 * columns] as const;
  /** The states to clear before the next search. */
  const reached: number[] = [];
  const heap = createHeap();
  const buckets = createBuckets();
  const reach = (state: number, total: number, from: number) => {
    if (cost[state] === UNREACHED) reached.push(state);
    cost[state] = total;
    previous[state] = from;
  };

  /** The corners of the path to a state, as cells, and the end it starts from. */
  const trace = (last: number, starting: ReadonlyMap<number, End>) => {
    const cells = [last >> 2];
    let state = last;
    for (let before = previous[state]!; before !== START; before = previous[state]!) {
      const from = (state >> 2) - strides[state & 3]!;
      if (before !== (state & 3)) cells.push(from);
      state = from * 4 + before;
    }
    cells.push(state >> 2);
    return { cells: cells.reverse(), start: starting.get(state)! };
  };

  /** Calls `visit` with each segment along the way. */
  const along = (cells: readonly number[], visit: (at: number) => void) => {
    for (let index = 1; index < cells.length; index++) {
      const [from, to] = [cells[index - 1]!, cells[index]!];
      if (from === to) continue;
      const apart = to - from;
      const stride = Math.abs(apart) < columns ? Math.sign(apart) : Math.sign(apart) * columns;
      for (let cell = from; cell !== to; cell += stride) visit(segment(cell, cell + stride));
    }
  };

  /** Where a way may turn while it is straightened: to run along a column, and along a row. */
  const openColumns = new Uint8Array(columns);
  const openRows = new Uint8Array(rows);

  const attempt = ({ starts, goals, solid, trespassed }: Trip, pass: Pass, queue: Queue): Attempt => {
    const { weight, limit } = pass;
    const straightening = pass === STRAIGHTEN;
    const segmentCost = straightening ? STRAIGHTEN_COST : SEGMENT_COST;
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
    const weightParts = Math.round(weight * PARTS);
    const priorityOf = (total: number, x: number, y: number) => {
      let least = Infinity;
      for (let index = 0; index < goalXs.length; index++) {
        const away = Math.abs(goalXs[index]! - x) + Math.abs(goalYs[index]! - y);
        if (away < least) least = away;
      }
      return total * PARTS + least * weightParts;
    };
    const near = [starts, goals].map((ends) => ({
      ends,
      left: Math.min(...ends.map((end) => end.x)) - END_CLEARANCE,
      right: Math.max(...ends.map((end) => end.x)) + END_CLEARANCE,
      top: Math.min(...ends.map((end) => end.y)) - END_CLEARANCE,
      bottom: Math.max(...ends.map((end) => end.y)) + END_CLEARANCE,
    }));
    const turnCost = (x: number, y: number) => {
      for (const box of near) {
        // Most of the ground is nowhere near either end, which this finds out at once.
        if (x < box.left || x > box.right || y < box.top || y > box.bottom) continue;
        for (const end of box.ends) {
          if (Math.abs(end.x - x) + Math.abs(end.y - y) < END_CLEARANCE) return TURN_COST + CRAMPED_TURN_COST;
        }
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
      reach(state, 1, START);
      starting.set(state, end);
      queue.push(priorityOf(1, x, y), state);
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
        queue.push(priorityOf(cost[state]! + turnCost(x, y), x, y), ~state);
      } else if (goal && (anyWay || goal.out !== heading)) {
        return { way: () => ({ ...trace(state, starting), goal }), statesSearched };
      }

      if (turned) continue;
      const straight = cost[state]! + 1;
      const bent = straight + turnCost(x, y);
      // Not at a goal: there a second arrival counts, as it decides between equally good ways.
      if (!goal) cost[state] = SEARCHED;
      for (let direction = 0; direction < 4; direction++) {
        if (direction === (heading ^ 2)) continue;
        if (straightening && direction !== heading && !(direction & 1 ? openColumns[column] : openRows[y - top]))
          continue;
        const step = STEPS[direction]!;
        const [nextX, nextY] = [x + step[0], y + step[1]];
        if (nextX < left || nextY < top || nextX >= left + columns || nextY >= top + rows) continue;
        const beside = cell + strides[direction]!;
        const over = passage[covering[beside]!]!;
        if (over === SOLID) continue;
        const extra = segmentCost[segments[cell * 2 + leaving[direction]!]!]!;
        if (extra === BARRED) continue;
        const total = (direction === heading ? straight : bent) + extra + (over === TRESPASS ? TRESPASS_COST : 0);
        const reaching = beside * 4 + direction;
        const known = cost[reaching]!;
        if (known !== UNREACHED && total >= known) continue;
        reach(reaching, total, heading);
        queue.push(priorityOf(total, nextX, nextY), reaching);
      }
    }
    return { statesSearched };
  };

  return (trip) => {
    let statesSearched = 0;
    const search = (pass: Pass, queue: Queue) => {
      const found = attempt(trip, pass, queue);
      statesSearched += found.statesSearched;
      return found;
    };
    /** Links after this one keep off its way. */
    const take = ({ cells, start, goal }: Way): Found => {
      along(cells, (at) => (segments[at]! |= USED));
      return { points: [start, ...cells.map(pointAt), goal], statesSearched };
    };
    const straightened = (way: Way): Way => {
      openColumns.fill(0);
      openRows.fill(0);
      const ends = [...trip.starts, ...trip.goals].map((end) => cellAt(...beyond(end)));
      for (const cell of [...way.cells, ...ends]) {
        openColumns[cell % columns] = 1;
        openRows[Math.floor(cell / columns)] = 1;
      }
      along(way.cells, (at) => (segments[at]! |= OWN));
      const straighter = search(STRAIGHTEN, buckets).way?.();
      along(way.cells, (at) => (segments[at]! &= ~OWN));
      return straighter ?? way;
    };

    // Whether the best way is within the limit is learnt from the faster queue. The heap then picks between equals.
    const quick = search(EXACT, buckets);
    const exact = quick.way && search(EXACT, heap);
    if (exact?.way) return take(exact.way());
    // Under the limit without a way, it has been everywhere the link can go.
    if (!quick.way && quick.statesSearched < EXACT.limit) return { statesSearched };
    for (const pass of NEAR_BEST) {
      const { way } = search(pass, buckets);
      if (way) return take(straightened(way()));
    }
    return { statesSearched };
  };
};
