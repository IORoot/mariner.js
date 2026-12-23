/**
 * Right-angle cable routes on the unit grid: which ends each link may use and
 * what stands in its way, the search between them (`search.ts`), and the path
 * that makes. Containers are platforms, not obstacles: a cable lies on whatever
 * is under it and climbs or drops where it crosses a platform's edge. The last
 * few results asked for by `routeAgain` are kept, for Maps drawn over and over.
 */
import { type Anchor, getEntityType, type Side } from "./entities.ts";
import type { MapLink, MapNode, Position } from "./map.ts";
import { axisOf, sideOf, sidePoint, squared } from "./lines.ts";
import type { NodeSide } from "./renderer.ts";
import { createSearch, type End, type Point, type Search } from "./search.ts";
import { turnSize, turnsOf } from "./turn.ts";

/** The direction pointing away from each side, as an `End` has it. */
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

const FACING: Record<NodeSide, Side> = { left: "left", top: "back", right: "right", bottom: "front" };

const covers = ({ position, size }: MapNode, x: number, y: number) =>
  x >= position.x && x <= position.x + size.width && y >= position.y && y <= position.y + size.depth;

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

/**
 * Raises a ground-plane path onto the platforms under it. Where the height
 * changes, the vertical leg stands at the higher point: on the platform's edge.
 */
const drape = (points: readonly Point[], platforms: readonly MapNode[]): Position[] => {
  const lifted = points.flatMap((to, index) => {
    const from = points[index - 1] ?? to;
    const [left, right, back, front] = [
      Math.min(from.x, to.x),
      Math.max(from.x, to.x),
      Math.min(from.y, to.y),
      Math.max(from.y, to.y),
    ];
    const under = platforms.filter(
      ({ position: { x, y }, size }) => right >= x && left <= x + size.width && front >= y && back <= y + size.depth,
    );
    const raise = (x: number, y: number) => {
      let z = 0;
      for (const platform of under) {
        if (covers(platform, x, y)) z = Math.max(z, platform.position.z + platform.size.height);
      }
      return { x, y, z };
    };
    if (index === 0) return [raise(to.x, to.y)];
    // Every unit point of the leg after its first, which ends the leg before.
    return Array.from({ length: right - left + front - back }, (_, step) =>
      raise(from.x + Math.sign(to.x - from.x) * (step + 1), from.y + Math.sign(to.y - from.y) * (step + 1)),
    );
  });
  return corners(
    lifted.flatMap((point, index) => {
      const before = lifted[index - 1];
      if (!before || before.z === point.z) return [point];
      return point.z > before.z ? [{ ...point, z: before.z }, point] : [{ ...before, z: point.z }, point];
    }),
  );
};

/** A node raised above what the cable lies on is reached by climbing at its edge. */
const reach = (path: Position[], from: MapNode | undefined, to: MapNode | undefined): Position[] => {
  const [first, last] = [path[0]!, path.at(-1)!];
  return corners([
    ...(from && from.position.z > first.z ? [{ ...first, z: from.position.z }] : []),
    ...path,
    ...(to && to.position.z > last.z ? [{ ...last, z: to.position.z }] : []),
  ]);
};

/** What of a link decides where it runs. */
const ROUTED = ["from", "fromPoint", "to", "toPoint", "fromSide", "toSide", "fromAt", "toAt", "via"] as const;
export type Routed = Pick<MapLink, (typeof ROUTED)[number]>;

/**
 * What decides these links' routes, to be compared as JSON. Nodes go by their
 * place in the list, so that a new name alone is no difference.
 */
export const decidingLinks = (links: readonly Routed[], indexOf: ReadonlyMap<string, number>): unknown[] =>
  links.map((link) =>
    ROUTED.map((key) => (key === "from" || key === "to" ? indexOf.get(link[key] ?? "") : link[key]) ?? null),
  );

export interface Routes {
  /** One per link, in order. */
  readonly paths: readonly Position[][];
  /** What finding them took, in steps of the search: the same on any computer, where a time is not. */
  readonly statesSearched: number;
}

/** Finds every link's path. Earlier links have first choice of the way. */
export const route = (
  nodes: readonly MapNode[],
  links: readonly Routed[],
  anchorsOf: (type: string) => readonly Anchor[] | undefined,
): Routes => {
  if (links.length === 0) return { paths: [], statesSearched: 0 };

  const byId = new Map(nodes.map((node) => [node.id, node]));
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
    for (let at = byId.get(id)!.parent; at !== undefined; at = byId.get(at)!.parent) if (at === container) return true;
    return false;
  };

  // Made for the first link that needs it: its arrays are large, and links shaped by hand need no search.
  let made: Search | undefined;
  const search: Search = (trip) => {
    made ??= createSearch({
      entities: nodes.filter((node) => !parents.has(node.id)),
      containers,
      loose: links.flatMap(({ fromPoint, toPoint }) => [fromPoint, toPoint].flatMap((p) => (p ? [p] : []))),
    });
    return made(trip);
  };
  let statesSearched = 0;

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

  /** Right angles through the corners as written, from the side of one node to the other end. */
  const shaped = (
    { fromSide, toSide, fromAt, toAt, fromPoint, toPoint, via = [] }: Routed,
    source: MapNode | undefined,
    target: MapNode | undefined,
  ) => {
    const leaving = fromSide ?? sideOf(source ? rectOf(source) : { ...fromPoint!, width: 0, depth: 0 }, via[0]!);
    const arriving = target && (toSide ?? sideOf(rectOf(target), via.at(-1)!));
    const start = source
      ? (endsOf(source, leaving, false, fromAt)[0] ?? sidePoint(rectOf(source), leaving))
      : fromPoint!;
    const goal = target ? (endsOf(target, arriving, false, toAt)[0] ?? sidePoint(rectOf(target), arriving!)) : toPoint!;
    const corners = squared([start, ...via, goal], axisOf(leaving), arriving && axisOf(arriving));
    return reach(drape(corners, containers), source, target);
  };

  const paths = links.map((link) => {
    const { from, fromPoint, to, toPoint, fromSide, toSide, fromAt, toAt } = link;
    const [source, target] = [
      from === undefined ? undefined : byId.get(from)!,
      to === undefined ? undefined : byId.get(to)!,
    ];
    if (link.via?.length) return shaped(link, source, target);
    // A self link leaves by one side and comes back by another.
    // A line from a ground point may leave in any direction.
    const sourceEnds = source
      ? endsOf(source, fromSide, to !== undefined && isInside(to, from), fromAt)
      : [0, 1, 2, 3].map((out) => ({ x: fromPoint!.x, y: fromPoint!.y, out, lead: 0 }) as End);
    // A loose end is a spot to arrive at from anywhere.
    const targetEnds: End[] = target
      ? endsOf(target, toSide, isInside(from, target.id), toAt)
      : [{ x: toPoint!.x, y: toPoint!.y, out: -1, lead: 0 }];
    const selfLink = from !== undefined && from === to;
    const starts = selfLink ? [sourceEnds[0]!] : sourceEnds;
    const goals = selfLink ? [targetEnds[1] ?? targetEnds[0]!] : targetEnds;

    // A container this link meets from outside is solid to it, and no platform to climb.
    const solid = new Set(
      containers.filter(
        ({ id }) => (id === from && !(to !== undefined && isInside(to, from))) || (id === to && !isInside(from, id)),
      ),
    );
    const platforms = containers.filter((container) => !solid.has(container));
    const trespassed = new Set(
      platforms.filter(
        ({ id }) => id !== from && id !== to && !isInside(from, id) && !(to !== undefined && isInside(to, id)),
      ),
    );
    const found = search({ starts, goals, solid, trespassed });
    statesSearched += found.statesSearched;
    if (found.points) return reach(drape(found.points, platforms), source, target);

    // Walled in (only possible once nodes can be placed by hand), or taken to be: one bend, through whatever is there.
    const [start, end] = [starts[0]!, goals[0]!];
    return reach(drape([start, { x: end.x, y: start.y }, end], platforms), source, target);
  });
  return { paths, statesSearched };
};

const registeredAnchors = (type: string) => getEntityType(type)?.anchors;

/** All that `route` reads, as text. */
const decidingRoutes = (nodes: readonly MapNode[], links: readonly Routed[]): string => {
  const indexOf = new Map(nodes.map(({ id }, index) => [id, index]));
  const types = [...new Set(nodes.map(({ type }) => type))];
  return JSON.stringify([
    // Packs can arrive at any time, and replace a type.
    types.map((type) => [type, getEntityType(type)?.size, registeredAnchors(type)]),
    nodes.map(({ type, parent, position: { x, y, z }, size: { width, depth, height }, rotate, childCount }) => [
      type,
      parent === undefined ? null : indexOf.get(parent),
      [x, y, z, width, depth, height],
      rotate,
      childCount !== undefined,
    ]),
    decidingLinks(links, indexOf),
  ]);
};

/** Enough for a diagram with a Platform opened and closed in a renderer or two. */
const REMEMBERED = 8;
/** The paths found lately by what decided them, the latest used last. */
const recent = new Map<string, Routes["paths"]>();

/** `route` for a Map changed only for show: the same again costs no search. */
export const routeAgain = (nodes: readonly MapNode[], links: readonly Routed[]): Routes => {
  if (links.length === 0) return { paths: [], statesSearched: 0 };
  const key = decidingRoutes(nodes, links);
  const known = recent.get(key);
  const found = known ? { paths: known, statesSearched: 0 } : route(nodes, links, registeredAnchors);
  recent.delete(key);
  recent.set(key, found.paths);
  if (recent.size > REMEMBERED) recent.delete(recent.keys().next().value!);
  return found;
};
