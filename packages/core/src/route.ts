/**
 * Right-angle cable routing on the unit grid: an A* search over the grid's
 * points that keeps clear of every entity's footprint, edges included.
 * Containers are platforms, not obstacles: a cable lies on whatever is under it
 * and climbs or drops where it crosses a platform's edge.
 */
import { type Anchor, getEntityType, type Side } from "./entities.ts";
import type { MapLink, MapNode, Position } from "./map.ts";
import { axisOf, sideOf, sidePoint, squared } from "./lines.ts";
import type { NodeSide } from "./renderer.ts";
import { turnSize, turnsOf } from "./turn.ts";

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
/** +x, +y, -x, -y. */
const STEPS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;

interface End {
  /** Where the cable meets the node's edge. */
  readonly x: number;
  readonly y: number;
  /** Direction (index into STEPS) the cable leaves in. */
  readonly out: number;
  /** Units from here to where the search starts or stops. */
  readonly lead: 0 | 1;
}

/** The STEPS index pointing away from each side. */
const OUTWARDS: Record<Side, number> = { right: 0, front: 1, left: 2, back: 3 };

/** Anchors for a node whose type names none, and for every platform: the middle of each side. */
const middles = ({ width, depth }: MapNode["size"]): Anchor[] => [
  { side: "right", offset: Math.floor(depth / 2) },
  { side: "front", offset: Math.floor(width / 2) },
  { side: "left", offset: Math.floor(depth / 2) },
  { side: "back", offset: Math.floor(width / 2) },
];

const CLOCKWISE: Record<Side, Side> = { right: "front", front: "left", left: "back", back: "right" };

/** An entity type's anchors as they lie once the node is turned. */
const turnAnchors = (anchors: readonly Anchor[], node: MapNode): readonly Anchor[] => {
  let size = turnSize(node.size, turnsOf(node));
  let next = anchors;
  for (let i = turnsOf(node); i > 0; i--) {
    const { depth } = size;
    next = next.map(({ side, offset }) => ({
      side: CLOCKWISE[side],
      offset: side === "right" || side === "left" ? depth - offset : offset,
    }));
    size = turnSize(size, 1);
  }
  return next;
};

/**
 * Where a cable may meet the node. It leaves outwards, except when it joins a
 * container to something inside it: then it heads inwards, over the platform,
 * starting on the edge itself (a child may be only one unit in).
 */
const ends = ({ position: { x, y }, size }: MapNode, anchors: readonly Anchor[], inward: boolean): End[] => {
  const [turn, lead] = inward ? ([2, 0] as const) : ([0, 1] as const);
  return anchors.map(({ side, offset }) => ({
    x: side === "right" ? x + size.width : side === "left" ? x : x + offset,
    y: side === "front" ? y + size.depth : side === "back" ? y : y + offset,
    out: OUTWARDS[side] ^ turn,
    lead,
  }));
};

const beyond = ({ x, y, out, lead }: End) =>
  lead ? ([x + STEPS[out]![0] * lead, y + STEPS[out]![1] * lead] as const) : ([x, y] as const);

const FACING: Record<NodeSide, Side> = { left: "left", top: "back", right: "right", bottom: "front" };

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
const reach = (path: Position[], from: Position | undefined, to: MapNode | undefined): Position[] => {
  const [first, last] = [path[0]!, path.at(-1)!];
  return corners([
    ...(from && from.z > first.z ? [{ ...first, z: from.z }] : []),
    ...path,
    ...(to && to.position.z > last.z ? [{ ...last, z: to.position.z }] : []),
  ]);
};

/** What of a link decides where it runs. */
export type Routed = Pick<
  MapLink,
  | "id"
  | "from"
  | "fromPoint"
  | "fromUnits"
  | "to"
  | "toUnits"
  | "toPoint"
  | "fromSide"
  | "toSide"
  | "fromAt"
  | "toAt"
  | "via"
>;

/** The grid steps between two points, counting vertical ones. */
const stepsBetween = (from: Position, to: Position): number =>
  Math.abs(to.x - from.x) + Math.abs(to.y - from.y) + Math.abs(to.z - from.z);

/** How many grid steps a path is, counting vertical ones. */
export const unitsIn = (path: readonly Position[]): number =>
  path.slice(1).reduce((total, to, index) => total + stepsBetween(path[index]!, to), 0);

/** The point `units` grid steps along a path, counting vertical steps. */
const pointAlong = (path: readonly Position[], units: number): Position => {
  let left = units;
  for (let index = 1; index < path.length; index++) {
    const [from, to] = [path[index - 1]!, path[index]!];
    const length = stepsBetween(from, to);
    if (left <= length) {
      const step = (axis: "x" | "y" | "z") =>
        from[axis] + Math.sign(to[axis] - from[axis]) * Math.min(Math.abs(to[axis] - from[axis]), left);
      return { x: step("x"), y: step("y"), z: step("z") };
    }
    left -= length;
  }
  return path.at(-1)!;
};

/** Every grid point along a path, the start and the end included: the one at `n` is `n` steps along it. */
export const unitPointsIn = (path: readonly Position[]): Position[] =>
  Array.from({ length: unitsIn(path) + 1 }, (_, units) => pointAlong(path, units));

/**
 * The unit along `path` whose point is nearest `pointer`, as `to` puts each of
 * its points on the screen. Ties go to the earlier unit.
 */
export const unitNearest = (path: readonly Position[], to: (at: Position) => Point, pointer: Point): number => {
  let units = 0;
  let nearest = Infinity;
  unitPointsIn(path).forEach((at, index) => {
    const { x, y } = to(at);
    const reach = Math.hypot(x - pointer.x, y - pointer.y);
    if (reach < nearest) [units, nearest] = [index, reach];
  });
  return units;
};

/** One path per link, in order. */
export const route = (
  nodes: readonly MapNode[],
  links: readonly Routed[],
  anchorsOf: (type: string) => readonly Anchor[] | undefined,
): Position[][] => {
  if (links.length === 0) return [];

  const byId = new Map(nodes.map((node) => [node.id, node]));
  const loose = links.flatMap(({ fromPoint, toPoint }) => [fromPoint, toPoint].flatMap((p) => (p ? [p] : [])));
  const left = Math.min(...nodes.map((n) => n.position.x), ...loose.map((p) => p.x)) - MARGIN;
  const top = Math.min(...nodes.map((n) => n.position.y), ...loose.map((p) => p.y)) - MARGIN;
  const columns =
    Math.max(...nodes.map((n) => n.position.x + n.size.width), ...loose.map((p) => p.x)) + MARGIN - left + 1;
  const rows = Math.max(...nodes.map((n) => n.position.y + n.size.depth), ...loose.map((p) => p.y)) + MARGIN - top + 1;
  const cellAt = (x: number, y: number) => (y - top) * columns + (x - left);

  const parents = new Set(nodes.map((node) => node.parent));
  const containers = nodes.filter((node) => parents.has(node.id));
  // A platform is sized by its contents, so its type's anchors don't apply.
  const anchors = (node: MapNode) => {
    // Nor to the block of a collapsed container, which is not its type's size.
    const own = parents.has(node.id) || node.childCount !== undefined ? undefined : anchorsOf(node.type);
    if (!own?.length) return middles(node.size);
    // A resized object's anchors go where they were along each side.
    const natural = turnSize(getEntityType(node.type)?.size ?? node.size, turnsOf(node));
    const scaled = turnAnchors(own, { ...node, size: { ...node.size, ...natural } }).map(({ side, offset }) => {
      const length = side === "front" || side === "back" ? "width" : "depth";
      return { side, offset: Math.round((offset * node.size[length]) / natural[length]) };
    });
    return scaled;
  };
  const isInside = (id: string | undefined, container: string | undefined) => {
    if (id === undefined) return false;
    for (let at = byId.get(id)?.parent; at !== undefined; at = byId.get(at)?.parent) if (at === container) return true;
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
  for (const {
    position: { x, y },
    size: { width, depth },
  } of containers) {
    for (let at = x; at < x + width; at++) {
      for (const side of [y, y + depth]) edges.add(segment(cellAt(at, side), cellAt(at + 1, side)));
    }
    for (let at = y; at < y + depth; at++) {
      for (const side of [x, x + width]) edges.add(segment(cellAt(side, at), cellAt(side, at + 1)));
    }
  }

  /** The node's ends, or just those on `side` if the link says, at `at` along it if it says that too. */
  const endsOf = (node: MapNode, side: NodeSide | undefined, inward: boolean, at?: number) => {
    if (!side) return ends(node, anchors(node), inward);
    const facing = anchors(node).filter((anchor) => anchor.side === FACING[side]);
    let own: readonly Anchor[] = facing.length
      ? facing
      : middles(node.size).filter((anchor) => anchor.side === FACING[side]);
    if (at !== undefined) {
      const length = side === "left" || side === "right" ? node.size.depth : node.size.width;
      own = [{ side: FACING[side], offset: Math.max(0, Math.min(length, at)) }];
    }
    return ends(node, own, inward);
  };
  const rectOf = ({ position, size }: MapNode) => ({ ...position, width: size.width, depth: size.depth });

  /** A branch may leave its parent's path in any direction, so the search tries each. */
  const branchEnds = (at: Position): End[] => [0, 1, 2, 3].map((out) => ({ x: at.x, y: at.y, out, lead: 0 }));

  /** Right angles through the corners as written, from the side of one node to the other end. */
  const shaped = (
    { fromSide, toSide, fromAt, toAt, toPoint, via = [] }: Routed,
    source: MapNode,
    target: MapNode | undefined,
  ) => {
    const leaving = fromSide ?? sideOf(rectOf(source), via[0]!);
    const arriving = target && (toSide ?? sideOf(rectOf(target), via.at(-1)!));
    const start = endsOf(source, leaving, false, fromAt)[0] ?? sidePoint(rectOf(source), leaving);
    const goal = target ? (endsOf(target, arriving, false, toAt)[0] ?? sidePoint(rectOf(target), arriving!)) : toPoint!;
    const corners = squared([start, ...via, goal], axisOf(leaving), arriving && axisOf(arriving));
    return reach(drape(corners, containers), source?.position, target);
  };

  // Paths already routed, by link id: a branch starts on one of them.
  const pathOf = new Map<string, Position[]>();
  const routeLink = (link: Routed): Position[] => {
    const { from, fromPoint, fromUnits, to, toUnits, toPoint, fromSide, toSide, fromAt, toAt } = link;
    const parent = from === undefined || byId.has(from) ? undefined : pathOf.get(from);
    // A branch leaves its parent's path at the unit, or at its end; a loose start leaves from its point.
    const origin =
      fromPoint !== undefined
        ? { ...fromPoint, z: 0 }
        : parent && (fromUnits === undefined ? parent.at(-1)! : pointAlong(parent, fromUnits));
    // A merge ends at a unit along another link's path.
    const trunk = to === undefined || byId.has(to) ? undefined : pathOf.get(to);
    const meet = trunk && toUnits !== undefined ? pointAlong(trunk, toUnits) : undefined;
    const [source, target] = [
      from === undefined ? undefined : byId.get(from),
      to === undefined || meet ? undefined : byId.get(to)!,
    ];
    if (link.via?.length && source) return shaped(link, source, target);
    // A branch leaves its parent's path at the unit, or at its end; a self link leaves by one side and comes back by another.
    const sourceEnds = origin
      ? branchEnds(origin)
      : endsOf(source!, fromSide, to !== undefined && isInside(to, from), fromAt);
    // A loose end, or a merge, is a spot to arrive at from anywhere.
    const spot = meet ?? toPoint!;
    const targetEnds: End[] = target
      ? endsOf(target, toSide, isInside(from, target.id), toAt)
      : [{ x: spot.x, y: spot.y, out: -1, lead: 0 }];
    const starts = from === to ? [sourceEnds[0]!] : sourceEnds;
    const goals = from === to ? [targetEnds[1] ?? targetEnds[0]!] : targetEnds;
    const goalAt = new Map(goals.map((end) => [cellAt(...beyond(end)), end]));

    // A container this link meets from outside is solid to it, and no platform to climb.
    const solid = containers.filter(
      ({ id }) => (id === from && !(to !== undefined && isInside(to, from))) || (id === to && !isInside(from, id)),
    );
    const platforms = containers.filter((container) => !solid.includes(container));
    const blocked = entities.slice();
    for (const node of solid) footprint(node, (cell) => (blocked[cell] = 1));
    const trespass = new Uint8Array(columns * rows);
    for (const container of platforms) {
      const { id } = container;
      if (id === from || id === to || isInside(from, id) || (to !== undefined && isInside(to, id))) continue;
      footprint(container, (cell) => (trespass[cell] = 1));
    }
    const estimate = (x: number, y: number) =>
      Math.min(...goals.map((end) => Math.abs(end.x - x) + Math.abs(end.y - y)));

    const turnCost = (x: number, y: number) =>
      TURN_COST +
      ([...starts, ...goals].some((end) => Math.abs(end.x - x) + Math.abs(end.y - y) < END_CLEARANCE)
        ? CRAMPED_TURN_COST
        : 0);

    // A search state is a cell plus the direction it was entered from. Queued as
    // `~state`, it is a path ready to turn into its goal.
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

    for (let next = queue.pop(); next !== undefined; next = queue.pop()) {
      const turned = next < 0;
      const state = turned ? ~next : next;
      const cell = state >> 2;
      const heading = state & 3;
      const goal = goalAt.get(cell);
      // Arriving must not mean doubling back into the node.
      const [x, y] = [(cell % columns) + left, Math.floor(cell / columns) + top];
      // The turn into the node is a turn too, so such a path waits its turn.
      const anyWay = goal?.out === -1;
      if (goal && !anyWay && !turned && goal.out !== heading && heading !== (goal.out ^ 2)) {
        queue.push(cost[state]! + turnCost(x, y) + estimate(x, y), ~state);
      } else if (goal && (anyWay || goal.out !== heading)) {
        const cells = [cell];
        let first = state;
        for (; previous[first]! >= 0; first = previous[first]!) cells.push(previous[first]! >> 2);
        cells.reverse();
        cells.slice(1).forEach((next, index) => used.add(segment(cells[index]!, next)));
        const start = starting.get(first)!;
        const between = cells.map((c) => ({ x: (c % columns) + left, y: Math.floor(c / columns) + top }));
        return reach(drape([start, ...between, goal], platforms), origin ?? source?.position, target);
      }

      if (turned) continue;
      STEPS.forEach(([dx, dy], direction) => {
        const [nextX, nextY] = [x + dx, y + dy];
        if (direction === (heading ^ 2)) return;
        if (nextX < left || nextY < top || nextX >= left + columns || nextY >= top + rows) return;
        const beside = cellAt(nextX, nextY);
        if (blocked[beside]) return;
        const step = segment(cell, beside);
        const total =
          cost[state]! +
          1 +
          (direction === heading ? 0 : turnCost(x, y)) +
          (used.has(step) ? SHARED_COST : 0) +
          (edges.has(step) ? EDGE_COST : 0) +
          (trespass[beside] ? TRESPASS_COST : 0);
        if (total >= cost[beside * 4 + direction]!) return;
        cost[beside * 4 + direction] = total;
        previous[beside * 4 + direction] = state;
        queue.push(total + estimate(nextX, nextY), beside * 4 + direction);
      });
    }

    // Walled in (only possible once nodes can be placed by hand): one bend, through whatever is there.
    const [start, end] = [starts[0]!, goals[0]!];
    return reach(drape([start, { x: end.x, y: start.y }, end], platforms), origin ?? source?.position, target);
  };

  const paths: Position[][] = [];
  for (const link of links) {
    const path = routeLink(link);
    paths.push(path);
    pathOf.set(link.id, path);
  }
  return paths;
};
