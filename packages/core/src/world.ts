/**
 * The diagram as boxes on the ground, which is what a view edit changes: the
 * world is the anchor, and who stands on which platform follows from it.
 */
import { getEntityType, isWordsType } from "./entities.ts";
import type { MarinerMap } from "./map.ts";
import { NODE_SIDES, type NodeSide } from "./renderer.ts";
import { type Rect, turnRect, turnSize, turnsOf } from "./turn.ts";

export interface Item extends Rect {
  readonly id: string;
  readonly parent?: string;
  readonly alsoIn: readonly string[];
  /** Quarter turns clockwise, ancestors' included. */
  readonly turns: number;
  readonly platform: boolean;
  /** Flat text or a flat shape: an object, but each of its sides moves alone. */
  readonly flat?: boolean;
  /** Closed: nothing can be dropped into it. */
  readonly closed: boolean;
  /** An object's footprint as its type has it, before it is turned. */
  readonly natural?: { readonly width: number; readonly depth: number };
}

export const itemsOf = ({ nodes }: MarinerMap): Item[] => {
  const parents = new Set(nodes.map((node) => node.parent));
  return nodes.map((node) => ({
    ...(getEntityType(node.type) && { natural: getEntityType(node.type)!.size }),
    id: node.id,
    ...(node.parent !== undefined && { parent: node.parent }),
    alsoIn: node.alsoIn ?? [],
    x: node.position.x,
    y: node.position.y,
    width: node.size.width,
    depth: node.size.depth,
    turns: turnsOf(node),
    platform: parents.has(node.id) || Boolean(getEntityType(node.type)?.platform),
    flat: isWordsType(getEntityType(node.type)) || Boolean(getEntityType(node.type)?.flat),
    closed: Boolean(node.collapsed),
  }));
};

/** The ids of `id` and everything written inside it. */
export const subtree = (items: readonly Item[], id: string): Set<string> => {
  const ids = new Set([id]);
  for (let size = 0; size !== ids.size; ) {
    size = ids.size;
    for (const item of items) if (item.parent !== undefined && ids.has(item.parent)) ids.add(item.id);
  }
  return ids;
};

/** Units two objects are kept apart when one is dropped. */
const APART = 1;
/** Units an edge stops short of what it meets. */
const MARGIN = 1;
/** The least that anything can be across, and the most that an object can. */
export const SMALLEST = 2;
export const LARGEST = 64;

/**
 * How far to shift the `moving` objects, together, so that none sits on another:
 * each candidate puts one of them flush against one of the others. `forwards`
 * keeps to shifts right and down, for what must not leave a platform by its corner.
 */
export const clearShift = (
  items: readonly Item[],
  moving: ReadonlySet<string>,
  forwards = false,
): { x: number; y: number } => {
  const objects = items.filter((item) => !item.platform);
  const group = objects.filter((item) => moving.has(item.id));
  const others = objects.filter((item) => !moving.has(item.id));
  const free = (x: number, y: number) =>
    group.every((a) =>
      others.every(
        (b) =>
          a.x + x >= b.x + b.width + APART ||
          b.x >= a.x + x + a.width + APART ||
          a.y + y >= b.y + b.depth + APART ||
          b.y >= a.y + y + a.depth + APART,
      ),
    );
  if (free(0, 0)) return { x: 0, y: 0 };
  const candidates = (axis: "x" | "y", extent: "width" | "depth") => [
    ...new Set([
      0,
      ...group.flatMap((a) =>
        others.flatMap((b) => [b[axis] - a[axis] - a[extent] - APART, b[axis] + b[extent] + APART - a[axis]]),
      ),
    ]),
  ];
  const ys = candidates("y", "depth");
  const spots = candidates("x", "width")
    .flatMap((x) => ys.map((y) => ({ x, y })))
    .sort((a, b) => Math.abs(a.x) + Math.abs(a.y) - (Math.abs(b.x) + Math.abs(b.y)));
  return spots.find(({ x, y }) => (!forwards || (x >= 0 && y >= 0)) && free(x, y))!;
};

export const shifted = (items: readonly Item[], ids: ReadonlySet<string>, x: number, y: number): Item[] =>
  items.map((item) => (ids.has(item.id) ? { ...item, x: item.x + x, y: item.y + y } : item));

/** Turns a node a quarter turn or more about its corner, and its contents with it. */
export const turnedBy = (items: readonly Item[], id: string, turns: number): Item[] => {
  const frame = items.find((item) => item.id === id)!;
  const ids = subtree(items, id);
  return items.map((item) => {
    if (!ids.has(item.id)) return item;
    const rect =
      item.id === id
        ? turnSize(item, turns & 3)
        : turnRect({ x: item.x - frame.x, y: item.y - frame.y, width: item.width, depth: item.depth }, frame, turns);
    const spot = item.id === id ? { x: item.x, y: item.y } : { x: frame.x + rect.x, y: frame.y + rect.y };
    return { ...item, ...spot, width: rect.width, depth: rect.depth, turns: (item.turns + turns + 4) % 4 };
  });
};

const overlap = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.depth, b.y + b.depth) - Math.max(a.y, b.y));

const area = ({ width, depth }: Rect) => width * depth;

/**
 * Who is in what, from where everything is. A platform is inside the smallest
 * one wholly round it; an object is on every platform it overlaps, its home
 * being the one with most of it.
 */
export const settle = (items: readonly Item[]): Item[] => {
  const platforms = items.filter((item) => item.platform && !item.closed);
  const parentOf = new Map<string, string | undefined>();
  for (const item of items.filter((i) => i.platform)) {
    const round = platforms
      .filter(
        (p) =>
          p.id !== item.id &&
          overlap(p, item) === area(item) &&
          // Equals can't hold each other.
          (area(p) > area(item) || p.id === item.parent),
      )
      .sort((a, b) => area(a) - area(b) || Number(b.id === item.parent) - Number(a.id === item.parent));
    parentOf.set(item.id, round[0]?.id);
  }
  const ancestors = (id: string): Set<string> => {
    const found = new Set<string>();
    for (let at = parentOf.get(id); at !== undefined && !found.has(at); at = parentOf.get(at)) found.add(at);
    return found;
  };

  return items.map((item) => {
    const { parent: was, ...rest } = item;
    if (item.platform) {
      const parent = parentOf.get(item.id);
      return { ...rest, ...(parent !== undefined && { parent }) };
    }
    // What is inside a closed platform stays there.
    if (was !== undefined && items.some((p) => p.id === was && p.closed)) return item;
    const under = platforms.filter((p) => overlap(p, item) > 0);
    const implied = new Set(under.flatMap((p) => [...ancestors(p.id)]));
    const deepest = under
      .filter((p) => !implied.has(p.id))
      .sort((a, b) => overlap(b, item) - overlap(a, item) || Number(b.id === was) - Number(a.id === was));
    const home = deepest[0]?.id;
    const around = home === undefined ? new Set<string>() : ancestors(home);
    const alsoIn = deepest.slice(1).flatMap((p) => (around.has(p.id) ? [] : [p.id]));
    return { ...rest, alsoIn, ...(home !== undefined && { parent: home }) };
  });
};

/** The axis a side moves along, the one it lies along, and whether it is at the high end of its own. */
const axesOf = (side: NodeSide) => {
  const [x, y] = [["x", "width"] as const, ["y", "depth"] as const];
  const [along, across] = side === "left" || side === "right" ? [x, y] : [y, x];
  return { along, across, high: side === "right" || side === "bottom" };
};

const roomOn = (items: readonly Item[], id: string, side: NodeSide): number => {
  const platform = items.find((item) => item.id === id)!;
  const {
    along: [axis, extent],
    high,
  } = axesOf(side);
  // Measured inwards from the side being dragged.
  const inwards = (item: Rect) =>
    high ? platform[axis] + platform[extent] - item[axis] - item[extent] : item[axis] - platform[axis];
  const room = items
    .filter((item) => item.parent === id || item.alsoIn.includes(id))
    .map((item) => {
      const gap = inwards(item);
      // Already across the edge: it may close until 1 unit of the object is left on.
      return gap < 0 ? gap + item[extent] - 1 : gap - MARGIN;
    });
  return Math.max(0, Math.min(platform[extent] - SMALLEST, ...room));
};

/** How far text's side can go out: until it is as large as it can be, or next to another object. */
const roomBeyond = (items: readonly Item[], id: string, side: NodeSide): number => {
  const text = items.find((item) => item.id === id)!;
  if (text.platform) return Infinity;
  const {
    along: [axis, extent],
    across: [across, breadth],
    high,
  } = axesOf(side);
  const room = items
    .filter(
      (item) =>
        item.id !== id &&
        !item.platform &&
        item[across] < text[across] + text[breadth] + APART &&
        text[across] < item[across] + item[breadth] + APART,
    )
    .flatMap((item) => {
      const gap = high ? item[axis] - text[axis] - text[extent] : text[axis] - item[axis] - item[extent];
      // What doesn't reach past the side isn't in its way.
      return gap + item[extent] > 0 ? [gap - APART] : [];
    });
  return Math.max(0, Math.min(LARGEST - text[extent], ...room));
};

const limitsOf = (items: readonly Item[], id: string, side: NodeSide) => ({
  least: 0 - roomOn(items, id, side),
  most: roomBeyond(items, id, side),
});

/** The furthest a platform's or text's side can come in and go out, as a `resize` edit's `by`: 0 or less, and 0 or more. */
export const resizeLimits = (map: MarinerMap, id: string, side: NodeSide): { least: number; most: number } =>
  limitsOf(itemsOf(map), id, side);

/** Moves one side of a platform or text `by` units outwards, stopping at what it meets. */
export const resized = (items: readonly Item[], id: string, side: NodeSide, by: number): Item[] => {
  const { least, most } = limitsOf(items, id, side);
  const step = Math.min(most, Math.max(least, by));
  const index = NODE_SIDES.indexOf(side);
  return items.map((item) => {
    if (item.id !== id) return item;
    const x = index === 0 ? item.x - step : item.x;
    const y = index === 1 ? item.y - step : item.y;
    const horizontal = index % 2 === 0;
    return { ...item, x, y, width: item.width + (horizontal ? step : 0), depth: item.depth + (horizontal ? 0 : step) };
  });
};
