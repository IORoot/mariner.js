/**
 * Manual placement: lays the hand-written overrides over elk's automatic
 * positions, one container at a time from the deepest up, so that each
 * container's size is known before it is placed itself. Given where nodes were
 * last time, they stay there and only new ones take automatic layout's word.
 */
import type { MapNode, Position, Size } from "./map.ts";
import type { NodeStatement, Offset, Placement, Sides } from "./syntax.ts";
import { NO_GROWTH, type Rect, turnRect, turnSides, turnSize } from "./turn.ts";

/** A container's platform is this thick, and reaches this far beyond its children. */
const PLATFORM = { height: 1, padding: 4 };
/** How close automatic layout lets a node come to one placed by hand. */
const CLEARANCE = 2;

const near = (a: Rect, b: Rect) =>
  a.x < b.x + b.width + CLEARANCE &&
  b.x < a.x + a.width + CLEARANCE &&
  a.y < b.y + b.depth + CLEARANCE &&
  b.y < a.y + a.depth + CLEARANCE;

/**
 * Where `side` and `gap` put a node, in line with `target`. `size` leaves out
 * how far its platform reaches past what it is placed by, and `origin` is where
 * the target is placed by: growing either one moves only the side that grew.
 */
const beside = (
  { side, gap }: NonNullable<Placement["beside"]>,
  size: { readonly width: number; readonly depth: number },
  target: Rect,
  origin: Offset,
): Offset => {
  switch (side) {
    case "right-of":
      return { x: target.x + target.width + gap, y: origin.y };
    case "left-of":
      return { x: target.x - gap - size.width, y: origin.y };
    case "below":
      return { x: origin.x, y: target.y + target.depth + gap };
    case "above":
      return { x: origin.x, y: target.y - gap - size.depth };
  }
};

/**
 * The spot nearest to `node` that is clear of all `others`. The nearest one is
 * either where it already is or flush (at `CLEARANCE`) against some of them.
 */
export const clearSpot = (node: Rect, others: readonly Rect[], least: number): Offset => {
  const candidates = (from: "x" | "y", extent: "width" | "depth") =>
    [node[from], ...others.flatMap((o) => [o[from] - node[extent] - CLEARANCE, o[from] + o[extent] + CLEARANCE])].filter(
      (value) => value >= least,
    );
  const distance = (spot: Offset) => Math.abs(spot.x - node.x) + Math.abs(spot.y - node.y);
  const ys = candidates("y", "depth");
  const spots = candidates("x", "width").flatMap((x) => ys.map((y) => ({ x, y })));
  return spots.sort((a, b) => distance(a) - distance(b)).find((spot) => !others.some((o) => near({ ...node, ...spot }, o)))!;
};

interface Child {
  readonly id: string;
  readonly placement: Placement;
  readonly size: Size;
  /**
   * How far its platform has been pushed out by `grow`, its own or one inside
   * it: left and top, then right and bottom. Zero for an entity.
   */
  readonly near: Offset;
  readonly far: Offset;
  /** Where automatic layout put it, or where it was last time, from the parent's corner. */
  readonly auto: Offset;
  /** When to settle it if `auto` is in the way of others: lower goes first, so moves less. */
  readonly rank: number;
}

/** Where a node was in the previous layout, before any nudge, from its parent's corner. */
export interface Resting extends Offset {
  readonly parent?: string;
}

/** Nodes that were already there hold their ground, containers (which may have grown) first. */
const RANK = { keptContainer: 0, keptEntity: 1, new: 2 };

/**
 * Final positions of one container's children, from its corner. `at` and sides
 * go exactly where they say, as does a nudge (from the side, if there is one); the rest stay where automatic
 * layout had them unless that is now in the way, when they move as little as
 * they can.
 */
const arrange = (children: readonly Child[], least: number): Map<string, Rect> => {
  const byId = new Map(children.map((child) => [child.id, child]));
  const rects = new Map<string, Rect>(
    children.map(({ id, size, auto, near: out, placement: { at, nudge } }) => {
      const spot = at
        ? { x: at.x - out.x, y: at.y - out.y }
        : { x: auto.x + (nudge?.x ?? 0), y: auto.y + (nudge?.y ?? 0) };
      return [id, { ...spot, width: size.width, depth: size.depth }];
    }),
  );

  const settled = new Set(children.filter(({ placement: p }) => p.at || (p.nudge && !p.beside)).map((c) => c.id));
  const settle = (id: string) => {
    if (settled.has(id)) return;
    const { placement, size, near: out, far } = byId.get(id)!;
    const rect = rects.get(id)!;
    if (placement.beside) {
      const target = placement.beside.target.text;
      settle(target);
      const bare = { width: size.width - out.x - far.x, depth: size.depth - out.y - far.y };
      const at = rects.get(target)!;
      const moved = byId.get(target)!.near;
      const spot = beside(placement.beside, bare, at, { x: at.x + moved.x, y: at.y + moved.y });
      const { x, y } = placement.nudge ?? { x: 0, y: 0 };
      rects.set(id, { ...rect, x: spot.x + x - out.x, y: spot.y + y - out.y });
    } else if ([...settled].some((other) => near(rect, rects.get(other)!))) {
      // A node still waiting for its side isn't anywhere yet, so it isn't in the way.
      const others = children.filter((c) => c.id !== id && (settled.has(c.id) || !c.placement.beside));
      rects.set(id, { ...rect, ...clearSpot(rect, others.map((c) => rects.get(c.id)!), least) });
    }
    settled.add(id);
  };

  // Nodes that others are placed beside must be where they'll stay first.
  for (const { placement } of children) {
    const target = placement.beside && byId.get(placement.beside.target.text)!;
    if (target && !target.placement.beside) settle(target.id);
  }
  for (const { id, placement } of children) if (placement.beside) settle(id);
  for (const { id } of [...children].sort((a, b) => a.rank - b.rank)) settle(id);
  return rects;
};

/**
 * A platform that grew left or up pushes what was on that side of it further
 * out, as a `right-of` or `below` does for the other two sides. Returns how far
 * each child goes, left and up.
 */
const pushes = (children: readonly Child[], rects: ReadonlyMap<string, Rect>): Map<string, Offset> =>
  new Map(
    children.map((child) => {
      const rect = rects.get(child.id)!;
      const along = (axis: "x" | "y", extent: "width" | "depth") => {
        // Where each would end and start had nothing grown.
        const end = rect[axis] + rect[extent] - child.far[axis];
        return children
          .filter((other) => other !== child && end <= rects.get(other.id)![axis] + other.near[axis])
          .reduce((sum, other) => sum + other.near[axis], 0);
      };
      return [child.id, { x: along("x", "width"), y: along("y", "depth") }];
    }),
  );

interface Contents {
  readonly size: Size;
  /** From the container's corner as automatic layout had it to the platform's, unturned. */
  readonly shift: Offset;
  /** The same for where it stands in its parent, whose axes its own turn doesn't share. */
  readonly anchor: Offset;
  /** How far `grow`, here or inside, pushes each side out, unturned. */
  readonly stretch: Sides;
  /**
   * How far inside its platform's corner the point `at` counts from fell, as the
   * platform closed up round contents that sit further in.
   */
  readonly slack: Offset;
  /** Children's positions from the container's final corner. */
  readonly rects: ReadonlyMap<string, Rect>;
}

/** The corner of the platform that automatic layout would draw round these. */
const autoCorner = (corners: readonly Offset[]): Offset => ({
  x: Math.min(...corners.map((c) => c.x)) - PLATFORM.padding,
  y: Math.min(...corners.map((c) => c.y)) - PLATFORM.padding,
});

/**
 * Turns automatic positions (`corners`, in diagram coordinates, of every
 * entity) into final boxes. `sizeOf` gives each node's footprint as an entity,
 * after its own turn. Each container is arranged unturned, and turned at the end. A node
 * found in `previous` (in the same container) starts from there instead.
 */
export const place = (
  nodes: readonly NodeStatement[],
  corners: ReadonlyMap<string, Offset>,
  sizeOf: ReadonlyMap<string, Size>,
  previous?: ReadonlyMap<string, Resting>,
): {
  boxes: Map<string, Pick<MapNode, "position" | "size" | "rotate">>;
  shifts: Map<string, Offset>;
  anchors: Map<string, Offset>;
  moves: Map<string, Offset>;
} => {
  const childrenOf = new Map<string | undefined, NodeStatement[]>();
  for (const node of nodes) childrenOf.set(node.parent, [...(childrenOf.get(node.parent) ?? []), node]);

  const ownTurns = new Map(nodes.map(({ id, placement }) => [id.text, placement.turns ?? 0]));
  const autos = new Map<string, Offset>();
  const auto = (id: string): Offset => {
    const known = autos.get(id);
    if (known) return known;
    const children = childrenOf.get(id);
    const corner = children ? autoCorner(children.map((c) => auto(c.id.text))) : corners.get(id)!;
    autos.set(id, corner);
    return corner;
  };
  /** By node, how far a neighbour's growth has pushed it left and up. */
  const shoved = new Map<string, Offset>();
  const contents = new Map<string, Contents>();

  /** Arranges a container's children (the diagram's, for `undefined`). */
  const fill = (id: string | undefined): Contents => {
    const origin = id === undefined ? { x: 0, y: 0 } : auto(id);
    const drafts = (childrenOf.get(id) ?? []).map(({ id: { text }, parent, placement }) => {
      const inner = childrenOf.has(text) ? fill(text) : undefined;
      const corner = auto(text);
      const was = previous?.get(text);
      return {
        id: text,
        placement,
        inner,
        fresh: { x: corner.x - origin.x, y: corner.y - origin.y },
        was: was && was.parent === parent ? was : undefined,
      };
    });
    const kept = drafts.filter((draft) => draft.was);
    // Positions inside a container start at its padding; the diagram has no edge.
    const least = id === undefined ? -Infinity : PLATFORM.padding;
    const children = drafts.map(({ id: child, placement, inner, fresh, was }, index): Child => {
      let spot: Offset = was ?? fresh;
      // A new node goes where automatic layout had it relative to a node that
      // was already there: the nearest one before it in the Source, if any.
      // Inside a container it stays right of and below the corner, so that the
      // platform grows away from it and the children already there don't shift.
      const anchor = drafts.slice(0, index).findLast((draft) => draft.was) ?? kept[0];
      if (!was && anchor) {
        const beside = (axis: "x" | "y") => Math.max(least, anchor.was![axis] + fresh[axis] - anchor.fresh[axis]);
        spot = { x: beside("x"), y: beside("y") };
      }
      const out = turnSides(inner?.stretch ?? NO_GROWTH, ownTurns.get(child)!);
      return {
        id: child,
        placement,
        near: { x: out[0], y: out[1] },
        far: { x: out[2], y: out[3] },
        size: inner ? turnSize(inner.size, ownTurns.get(child)!) : sizeOf.get(child)!,
        auto: { x: spot.x + (inner?.anchor.x ?? 0), y: spot.y + (inner?.anchor.y ?? 0) },
        rank: !was ? RANK.new : inner ? RANK.keptContainer : RANK.keptEntity,
      };
    });
    const rects = arrange(children, least);
    const pushed = pushes(children, rects);
    for (const [child, by] of pushed) {
      const rect = rects.get(child)!;
      rects.set(child, { ...rect, x: rect.x - by.x, y: rect.y - by.y });
      if (by.x || by.y) shoved.set(child, by);
    }
    if (id === undefined) {
      const none = { x: 0, y: 0 };
      contents.set("", { size: { width: 0, depth: 0, height: 0 }, shift: none, anchor: none, stretch: NO_GROWTH, slack: none, rects });
      return contents.get("")!;
    }

    // The platform shrinks to fit, except that `at` counts from its corner,
    // which therefore stays put unless something else reaches beyond it.
    const pinned = children.some((c) => c.placement.at);
    const boxes = children.map((c) => {
      const by = pushed.get(c.id)!;
      const near = { x: c.near.x + by.x, y: c.near.y + by.y };
      return { ...rects.get(c.id)!, at: c.placement.at, near, far: c.far };
    });
    const grow = nodes.find((n) => n.id.text === id)!.placement.grow ?? NO_GROWTH;
    // Each side as it is, and as it would be had nothing inside grown.
    const low = (axis: "x" | "y", grown: boolean) => {
      const needed = boxes
        .filter((b) => !b.at || (grown && b.near[axis] > 0))
        .map((b) => b[axis] + (grown ? 0 : b.near[axis]) - PLATFORM.padding);
      return Math.min(...needed, ...(pinned ? [0] : []));
    };
    const high = (axis: "x" | "y", extent: "width" | "depth", grown: boolean) =>
      Math.max(...boxes.map((b) => b[axis] + b[extent] - (grown ? 0 : b.far[axis]))) + PLATFORM.padding;
    const fit = { x: low("x", true), y: low("y", true) };
    const stretch: Sides = [
      low("x", false) - fit.x + grow[0],
      low("y", false) - fit.y + grow[1],
      high("x", "width", true) - high("x", "width", false) + grow[2],
      high("y", "depth", true) - high("y", "depth", false) + grow[3],
    ];
    const shift = { x: fit.x - grow[0], y: fit.y - grow[1] };
    const grown = turnSides(grow, ownTurns.get(id)!);
    const anchor = { x: fit.x - grown[0], y: fit.y - grown[1] };
    const size = {
      width: high("x", "width", true) - shift.x + grow[2],
      depth: high("y", "depth", true) - shift.y + grow[3],
      height: PLATFORM.height,
    };
    const slack = { x: Math.max(0, fit.x), y: Math.max(0, fit.y) };
    const inner = { size, shift, anchor, stretch, slack, rects: new Map([...rects].map(([child, r]) => [child, { ...r, x: r.x - shift.x, y: r.y - shift.y }])) };
    contents.set(id, inner);
    return inner;
  };
  fill(undefined);

  // Remembered without the slack, so that `at` counts from the corner on screen:
  // else the first node placed by hand would jump, and so would everything else.
  const less = (by: Offset, slack: Offset) => ({ x: by.x - slack.x, y: by.y - slack.y });
  const shifts = new Map([...contents].map(([id, { shift, slack }]) => [id, less(shift, slack)]));
  const anchors = new Map([...contents].map(([id, { anchor, slack }]) => [id, less(anchor, slack)]));
  /** By container: how far `grow` has moved its corner, as its parent sees it. */
  const moves = new Map(
    [...contents].map(([id, { stretch }]) => {
      const [left, top] = turnSides(stretch, ownTurns.get(id) ?? 0);
      return [id, { x: 0 - left, y: 0 - top }];
    }),
  );

  // Source order lists a container before its contents, so parents are placed first.
  const positions = new Map<string, Position>();
  /** Each node's turns, its ancestors' included. */
  const turned = new Map<string, number>();
  const boxes = new Map(
    nodes.map(({ id: { text: id }, parent, placement }) => {
      const rect = contents.get(parent ?? "")!.rects.get(id)!;
      const origin = parent === undefined ? { x: 0, y: 0, z: -PLATFORM.height } : positions.get(parent)!;
      const above = parent === undefined ? 0 : turned.get(parent)!;
      const turns = (above + ownTurns.get(id)!) % 4;
      turned.set(id, turns);
      // Nothing turns the diagram itself, so its size is never asked for.
      const spot = turnRect(rect, contents.get(parent ?? "")!.size, above);
      const position = {
        x: origin.x + spot.x,
        y: origin.y + spot.y,
        z: origin.z + PLATFORM.height + (placement.z ?? 0),
      };
      positions.set(id, position);
      const inner = contents.get(id)?.size;
      const size = inner ? turnSize(inner, turns) : turnSize(sizeOf.get(id)!, above);
      return [id, { position, size, ...(turns && { rotate: (turns * 90) as 90 | 180 | 270 }) }];
    }),
  );
  // A push is undone before the next layout, or it would add up.
  for (const [id, by] of shoved) {
    for (const map of [anchors, moves]) {
      const was = map.get(id) ?? { x: 0, y: 0 };
      map.set(id, { x: was.x - by.x, y: was.y - by.y });
    }
  }
  return { boxes, shifts, anchors, moves };
};
