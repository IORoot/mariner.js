/**
 * Manual placement: lays the hand-written overrides over elk's automatic
 * positions, one container at a time from the deepest up, so that each
 * container's size is known before it is placed itself. Given where nodes were
 * last time, they stay there and only new ones take automatic layout's word.
 */
import type { MapNode, Position, Size } from "./map.ts";
import type { NodeStatement, Offset, Placement } from "./syntax.ts";

/** A container's platform is this thick, and reaches this far beyond its children. */
const PLATFORM = { height: 1, padding: 4 };
/** How close automatic layout lets a node come to one placed by hand. */
const CLEARANCE = 2;

interface Rect extends Offset {
  readonly width: number;
  readonly depth: number;
}

const near = (a: Rect, b: Rect) =>
  a.x < b.x + b.width + CLEARANCE &&
  b.x < a.x + a.width + CLEARANCE &&
  a.y < b.y + b.depth + CLEARANCE &&
  b.y < a.y + a.depth + CLEARANCE;

/** Where `side` and `gap` put a node of this size, in line with its target. */
const beside = ({ side, gap }: NonNullable<Placement["beside"]>, size: Size, target: Rect): Offset => {
  switch (side) {
    case "right-of":
      return { x: target.x + target.width + gap, y: target.y };
    case "left-of":
      return { x: target.x - gap - size.width, y: target.y };
    case "below":
      return { x: target.x, y: target.y + target.depth + gap };
    case "above":
      return { x: target.x, y: target.y - gap - size.depth };
  }
};

/**
 * The spot nearest to `node` that is clear of all `others`. The nearest one is
 * either where it already is or flush (at `CLEARANCE`) against some of them.
 */
const clearSpot = (node: Rect, others: readonly Rect[], least: number): Offset => {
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
    children.map(({ id, size, auto, placement: { at, nudge } }) => {
      const spot = at ?? { x: auto.x + (nudge?.x ?? 0), y: auto.y + (nudge?.y ?? 0) };
      return [id, { ...spot, width: size.width, depth: size.depth }];
    }),
  );

  const settled = new Set(children.filter(({ placement: p }) => p.at || (p.nudge && !p.beside)).map((c) => c.id));
  const settle = (id: string) => {
    if (settled.has(id)) return;
    const { placement, size } = byId.get(id)!;
    const rect = rects.get(id)!;
    if (placement.beside) {
      const target = placement.beside.target.text;
      settle(target);
      const spot = beside(placement.beside, size, rects.get(target)!);
      const { x, y } = placement.nudge ?? { x: 0, y: 0 };
      rects.set(id, { ...rect, x: spot.x + x, y: spot.y + y });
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

interface Contents {
  readonly size: Size;
  /** From the container's corner as automatic layout had it to where the contents now need it. */
  readonly shift: Offset;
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
 * entity) into final boxes. `sizeOf` gives each node's size as an entity. A node
 * found in `previous` (in the same container) starts from there instead.
 */
export const place = (
  nodes: readonly NodeStatement[],
  corners: ReadonlyMap<string, Offset>,
  sizeOf: ReadonlyMap<string, Size>,
  previous?: ReadonlyMap<string, Resting>,
): { boxes: Map<string, Pick<MapNode, "position" | "size">>; shifts: Map<string, Offset> } => {
  const childrenOf = new Map<string | undefined, NodeStatement[]>();
  for (const node of nodes) childrenOf.set(node.parent, [...(childrenOf.get(node.parent) ?? []), node]);

  const autos = new Map<string, Offset>();
  const auto = (id: string): Offset => {
    const known = autos.get(id);
    if (known) return known;
    const children = childrenOf.get(id);
    const corner = children ? autoCorner(children.map((c) => auto(c.id.text))) : corners.get(id)!;
    autos.set(id, corner);
    return corner;
  };
  const autoSizes = new Map<string, Size>();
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
      return {
        id: child,
        placement,
        size: inner?.size ?? sizeOf.get(child)!,
        auto: { x: spot.x + (inner?.shift.x ?? 0), y: spot.y + (inner?.shift.y ?? 0) },
        rank: !was ? RANK.new : inner ? RANK.keptContainer : RANK.keptEntity,
      };
    });
    const rects = arrange(children, least);
    if (id === undefined) {
      const none = { x: 0, y: 0 };
      contents.set("", { size: { width: 0, depth: 0, height: 0 }, shift: none, rects });
      return contents.get("")!;
    }

    // The platform shrinks to fit, except that `at` counts from its corner,
    // which therefore stays put unless something else reaches beyond it.
    const pinned = children.some((c) => c.placement.at);
    const boxes = children.map((c) => ({ ...rects.get(c.id)!, at: c.placement.at }));
    const low = (axis: "x" | "y") => {
      const needed = boxes.filter((b) => !b.at).map((b) => b[axis] - PLATFORM.padding);
      return Math.min(...needed, ...(pinned ? [0] : []));
    };
    const shift = { x: low("x"), y: low("y") };
    const size = {
      width: Math.max(...boxes.map((b) => b.x + b.width)) + PLATFORM.padding - shift.x,
      depth: Math.max(...boxes.map((b) => b.y + b.depth)) + PLATFORM.padding - shift.y,
      height: PLATFORM.height,
    };
    const inner = { size, shift, rects: new Map([...rects].map(([child, r]) => [child, { ...r, x: r.x - shift.x, y: r.y - shift.y }])) };
    contents.set(id, inner);
    return inner;
  };
  fill(undefined);

  const shifts = new Map([...contents].map(([id, { shift }]) => [id, shift]));

  // Source order lists a container before its contents, so parents are placed first.
  const positions = new Map<string, Position>();
  const boxes = new Map(
    nodes.map(({ id: { text: id }, parent, placement }) => {
      const rect = contents.get(parent ?? "")!.rects.get(id)!;
      const origin = parent === undefined ? { x: 0, y: 0, z: -PLATFORM.height } : positions.get(parent)!;
      const position = {
        x: origin.x + rect.x,
        y: origin.y + rect.y,
        z: origin.z + PLATFORM.height + (placement.z ?? 0),
      };
      positions.set(id, position);
      return [id, { position, size: contents.get(id)?.size ?? sizeOf.get(id)! }];
    }),
  );
  return { boxes, shifts };
};
