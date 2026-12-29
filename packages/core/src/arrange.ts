/**
 * Auto arrange: new places for the Nodes of a Level, or for those selected, by a chosen method.
 * Each Platform's contents are laid out by themselves, a Link counting between the two that hold
 * its ends. Only places change, never what a Node stands on, so what overlaps must go on doing so.
 */
import ELK from "elkjs/lib/elk.bundled.js";
import type { Edit } from "./edit-types.ts";
import { FLAT_OPTIONS } from "./layout.ts";
import { mapOfLayer, type MarinerMap } from "./map.ts";
import { clearSpot, near, PLATFORM } from "./place.ts";
import type { Rect } from "./turn.ts";
import type { LayerRef } from "./view.ts";
import { itemsOf } from "./world.ts";

/** `keep` leaves everything as it is laid out, and only changes the gaps. */
export const ARRANGE_METHODS = ["horizontal", "vertical", "tree", "grid", "keep"] as const;
export type ArrangeMethod = (typeof ARRANGE_METHODS)[number];

/** The least gap between things arranged, in Units: how small and large it can be, and what it is if not given. */
export const ARRANGE_SPACING = { least: 2, most: 100, usual: 4 } as const;

export interface ArrangeOptions {
  readonly method: ArrangeMethod;
  /** The Nodes to arrange: one Platform for what is on it, or several for themselves. None is all of them. */
  readonly ids?: readonly string[];
  /** The least gap between them, in Units: see `ARRANGE_SPACING`. */
  readonly spacing?: number;
  /** The Level to arrange, and the Layer whose Links decide: the first of each if absent. */
  readonly where?: LayerRef;
}

/** Siblings that move as one. */
interface Block {
  readonly ids: readonly string[];
  readonly rect: Rect;
}

type Spot = Pick<Rect, "x" | "y">;

const { padding: PADDING } = PLATFORM;
/** Most take two or three. */
const SETTLE_TRIES = 20;

const elkOptions = (method: Exclude<ArrangeMethod, "grid" | "keep">, spacing: number): Record<string, string> => {
  const apart = (units: number) => ({
    "elk.spacing.nodeNode": `${units}`,
    "elk.spacing.componentComponent": `${units}`,
  });
  // Its rounding can come out a unit short.
  if (method === "tree") return { "elk.algorithm": "mrtree", "elk.direction": "DOWN", ...apart(spacing + 1) };
  return {
    ...FLAT_OPTIONS,
    ...apart(spacing),
    // Two with a Link running between them are only kept from the Link.
    "elk.spacing.edgeNode": `${Math.ceil(spacing / 2)}`,
    "elk.direction": method === "horizontal" ? "RIGHT" : "DOWN",
    // Double along the Links, for their Labels and corners.
    "elk.layered.spacing.nodeNodeBetweenLayers": `${2 * spacing}`,
  };
};

const around = (rects: readonly Rect[]): Rect => {
  const x = Math.min(...rects.map((r) => r.x));
  const y = Math.min(...rects.map((r) => r.y));
  return {
    x,
    y,
    width: Math.max(...rects.map((r) => r.x + r.width)) - x,
    depth: Math.max(...rects.map((r) => r.y + r.depth)) - y,
  };
};

const starts = (sizes: readonly number[], gap: number) =>
  sizes.map((_, i) => sizes.slice(0, i).reduce((sum, s) => sum + s + gap, 0));

/** Rows and columns, as many of each as make the whole nearest to square. */
const grid = (rects: readonly Rect[], gap: number): Spot[] => {
  const tries = rects.map((_, i) => {
    const across = i + 1;
    const widths = Array.from({ length: across }, (_, c) =>
      Math.max(...rects.filter((_, j) => j % across === c).map((r) => r.width)),
    );
    const depths = Array.from({ length: Math.ceil(rects.length / across) }, (_, row) =>
      Math.max(...rects.slice(row * across, (row + 1) * across).map((r) => r.depth)),
    );
    const [xs, ys] = [starts(widths, gap), starts(depths, gap)];
    const spots = rects.map((r, j) => {
      const [c, row] = [j % across, Math.floor(j / across)];
      return {
        x: xs[c]! + Math.floor((widths[c]! - r.width) / 2),
        y: ys[row]! + Math.floor((depths[row]! - r.depth) / 2),
      };
    });
    return { spots, longest: Math.max(xs.at(-1)! + widths.at(-1)!, ys.at(-1)! + depths.at(-1)!) };
  });
  return tries.reduce((best, one) => (one.longest < best.longest ? one : best)).spots;
};

/**
 * The same layout with other gaps. The usual gap between neighbours becomes `spacing`, wider ones stay as much
 * wider, and none is less. Along each axis all keep their order, and what shared a middle still does. `was` is
 * where they are; `rects` has the sizes they are to have.
 */
const respaced = (was: readonly Rect[], rects: readonly Rect[], spacing: number): Spot[] => {
  const axes = [
    ["x", "width"],
    ["y", "depth"],
  ] as const;
  const gapOn = (axis: 0 | 1, a: Rect, b: Rect) => {
    const [from, extent] = axes[axis];
    return Math.max(b[from] - a[from] - a[extent], a[from] - b[from] - b[extent]);
  };
  const nearest = was
    .map((a) => Math.min(...was.flatMap((b) => (a === b ? [] : [Math.max(gapOn(0, a, b), gapOn(1, a, b))]))))
    .sort((a, b) => a - b);
  // The middle one, so that a single tight pair doesn't spread all the rest.
  const ratio = spacing / Math.max(1, nearest[Math.floor((nearest.length - 1) / 2)]!);

  const along = (axis: 0 | 1): number[] => {
    const [from, extent] = axes[axis];
    const middle = (i: number) => was[i]![from] + was[i]![extent] / 2;
    const middles = [...new Set(was.map((_, i) => middle(i)))].sort((a, b) => a - b);
    const lines = middles.map((at) => was.flatMap((_, i) => (middle(i) === at ? [i] : [])));

    /** The least there can be between the middles of two. */
    const between = (i: number, j: number) => {
      const gap = gapOn(axis, was[i]!, was[j]!);
      const apart = gap >= gapOn(axis === 0 ? 1 : 0, was[i]!, was[j]!);
      // Side by side the other way, so here they only keep their stagger.
      if (gap < 0 && !apart) return (middle(j) - middle(i)) * Math.min(1, ratio);
      const end = was[i]![from] + was[i]![extent];
      // With another between, the gaps on either side of that one are what count.
      const next = !was.some((k) => k[from] >= end && k[from] + k[extent] <= was[j]![from]);
      const wanted = Math.max(apart ? spacing : 0, next ? gap * ratio : 0);
      return (rects[i]![extent] + rects[j]![extent]) / 2 + wanted;
    };
    const steps = lines.map((line, b) =>
      lines.slice(0, b).map((other) => Math.max(...other.flatMap((i) => line.map((j) => between(i, j))))),
    );
    // The least and the most each can be, with the whole no longer than it must be.
    const after = (spots: readonly number[], step: readonly number[]) =>
      Math.max(0, ...step.map((s, a) => spots[a]! + s));
    const low: number[] = [];
    for (const step of steps) low.push(after(low, step));
    const length = low.at(-1)!;
    const high = low.map(() => length);
    for (let a = lines.length - 1; a >= 0; a--)
      for (let b = a + 1; b < lines.length; b++) high[a] = Math.min(high[a]!, high[b]! - steps[b]![a]!);
    // What has room to choose stays as far along the whole as it was, so that doing this again changes nothing.
    const scale = length / (middles.at(-1)! - middles[0]! || 1);
    const placed: number[] = [];
    for (const [l, step] of steps.entries())
      placed.push(Math.min(high[l]!, Math.max(after(placed, step), (middles[l]! - middles[0]!) * scale)));
    const spots: number[] = [];
    for (const [l, line] of lines.entries())
      for (const i of line) spots[i] = Math.round(placed[l]! - rects[i]![extent] / 2);
    return spots;
  };
  const [xs, ys] = [along(0), along(1)];
  return was.map((_, i) => ({ x: xs[i]!, y: ys[i]! }));
};

/**
 * An `arrange` Edit for `editSource`, of the same Map. `undefined` if there is nothing to arrange, as
 * with one Object, or Nodes that each stand on a different Platform.
 */
export const arrangement = async (
  whole: MarinerMap,
  { method, ids = [], spacing = ARRANGE_SPACING.usual, where }: ArrangeOptions,
): Promise<Edit | undefined> => {
  const map = mapOfLayer(whole, where);
  const items = itemsOf(map);
  const rects = new Map<string, Rect>(items.map(({ id, x, y, width, depth }) => [id, { x, y, width, depth }]));
  const first: ReadonlyMap<string, Rect> = new Map(rects);
  const parentOf = new Map(items.map(({ id, parent }) => [id, parent]));
  const childrenOf = new Map<string | undefined, string[]>();
  for (const { id, parent } of items) childrenOf.set(parent, [...(childrenOf.get(parent) ?? []), id]);

  /** A Node and all it stands on, outermost first. */
  const pathTo = (id: string): string[] => {
    const path = [id];
    for (let at = parentOf.get(id); at !== undefined; at = parentOf.get(at)) path.unshift(at);
    return path;
  };

  /** Siblings that hold an Object standing on both, so must stay as they are to each other, insides and all. */
  const joined = items.flatMap(({ id, alsoIn }) =>
    alsoIn.flatMap((other) => {
      const [a, b] = [pathTo(id), pathTo(other)];
      const at = a.findIndex((one, i) => one !== b[i]);
      return at >= 0 && b[at] !== undefined ? [[a[at]!, b[at]] as const] : [];
    }),
  );
  const fixed = new Set(joined.flat());
  const isFixed = (id: string | undefined) => id !== undefined && pathTo(id).some((one) => fixed.has(one));

  const blocksOn = (parent: string | undefined): Block[] => {
    let groups = (childrenOf.get(parent) ?? []).map((id) => [id]);
    for (const [a, b] of joined) {
      const [one, two] = [groups.find((group) => group.includes(a)), groups.find((group) => group.includes(b))];
      if (one && two && one !== two)
        groups = groups.flatMap((group) => (group === two ? [] : [group === one ? [...one, ...two] : group]));
    }
    return groups.map((group) => ({ ids: group, rect: around(group.map((id) => rects.get(id)!)) }));
  };

  const shift = (id: string, x: number, y: number) => {
    const rect = rects.get(id)!;
    rects.set(id, { ...rect, x: rect.x + x, y: rect.y + y });
    for (const child of childrenOf.get(id) ?? []) shift(child, x, y);
  };
  const put = ({ ids, rect }: Block, { x, y }: Spot) => {
    for (const id of ids) shift(id, x - rect.x, y - rect.y);
  };

  /** Where the method puts blocks, from a corner of its own. */
  const spotsFor = async (blocks: readonly Block[]): Promise<Spot[]> => {
    if (method === "grid")
      return grid(
        blocks.map(({ rect }) => rect),
        spacing,
      );
    if (method === "keep") {
      const now = blocks.map(({ rect }) => rect);
      let was = blocks.map((block) => around(block.ids.map((id) => first.get(id)!)));
      // Making room can change what the usual gap is, so on until it settles: else pressing again would move things.
      for (let i = 0; i < SETTLE_TRIES; i++) {
        const next = respaced(was, now, spacing).map((spot, k) => ({ ...now[k]!, ...spot }));
        const settled = next.every(
          (r, k) => r.x - was[k]!.x === next[0]!.x - was[0]!.x && r.y - was[k]!.y === next[0]!.y - was[0]!.y,
        );
        was = next;
        if (settled) break;
      }
      return was;
    }
    const blockOf = new Map(blocks.flatMap(({ ids }, i) => ids.map((id) => [id, i] as const)));
    const holding = (id: string) => pathTo(id).flatMap((one) => blockOf.get(one) ?? [])[0];
    const graph = await new ELK().layout({
      id: "root",
      layoutOptions: elkOptions(method, spacing),
      children: blocks.map(({ rect }, i) => ({ id: `n${i}`, width: rect.width, height: rect.depth })),
      edges: map.links.flatMap(({ from, to }, i) => {
        if (from === undefined || to === undefined) return [];
        const [a, b] = [holding(from), holding(to)];
        return a === undefined || b === undefined || a === b
          ? []
          : [{ id: `e${i}`, sources: [`n${a}`], targets: [`n${b}`] }];
      }),
    });
    const spots = new Map(graph.children!.map(({ id, x, y }) => [id, { x: Math.round(x!), y: Math.round(y!) }]));
    return blocks.map((_, i) => spots.get(`n${i}`)!);
  };

  /** Arranges blocks about the middle of where they are, and says what ground they then take. */
  const arrangeBlocks = async (blocks: readonly Block[]): Promise<Block> => {
    const spots = await spotsFor(blocks);
    const was = around(blocks.map(({ rect }) => rect));
    const now = around(blocks.map(({ rect }, i) => ({ ...rect, ...spots[i]! })));
    const x = Math.round(was.x + (was.width - now.width) / 2) - now.x;
    const y = Math.round(was.y + (was.depth - now.depth) / 2) - now.y;
    for (const [i, block] of blocks.entries()) put(block, { x: spots[i]!.x + x, y: spots[i]!.y + y });
    return { ids: blocks.flatMap(({ ids }) => ids), rect: { ...now, x: now.x + x, y: now.y + y } };
  };

  /** Arranges all that is on a Platform, the deepest first, and fits it to that: no smaller than `least`. */
  const arrangeOn = async (id: string, least = { width: 0, depth: 0 }): Promise<void> => {
    if (fixed.has(id) || !childrenOf.has(id)) return;
    for (const child of childrenOf.get(id)!) await arrangeOn(child);
    const contents = await arrangeBlocks(blocksOn(id));
    const { x, y } = rects.get(id)!;
    const width = Math.max(least.width, contents.rect.width + 2 * PADDING);
    const depth = Math.max(least.depth, contents.rect.depth + 2 * PADDING);
    put(contents, {
      x: x + Math.floor((width - contents.rect.width) / 2),
      y: y + Math.floor((depth - contents.rect.depth) / 2),
    });
    rects.set(id, { x, y, width, depth });
  };

  /** The nearest clear spot on `parent` for a block, never past the corner its Platform grows away from. */
  const clear = ({ rect }: Block, others: readonly Rect[], parent: string | undefined): Spot => {
    const { x, y } = parent === undefined ? { x: 0, y: 0 } : rects.get(parent)!;
    const least = parent === undefined ? -Infinity : PADDING;
    const local = (r: Rect) => ({ ...r, x: r.x - x, y: r.y - y });
    const from = local(rect);
    // From inside the corner, or with nothing in the way there is no spot to find.
    const inside = { ...from, x: Math.max(least, from.x), y: Math.max(least, from.y) };
    const spot = clearSpot(inside, others.map(local), least);
    return { x: spot.x + x, y: spot.y + y };
  };

  /** Moves what a Platform has grown to reach just clear of it. */
  const makeWay = (id: string, was: Rect) => {
    const now = rects.get(id)!;
    if (now.width === was.width && now.depth === was.depth) return;
    const parent = parentOf.get(id);
    const moved: Rect[] = [];
    for (const { ids } of blocksOn(parent)) {
      if (ids.includes(id)) continue;
      const blocks = blocksOn(parent);
      const block = blocks.find((one) => one.ids[0] === ids[0])!;
      // What was already this near is left, unless it is now underneath.
      if (!near(now, block.rect, near(was, block.rect) ? 0 : undefined)) continue;
      const others = blocks.filter((one) => one !== block).map(({ rect }) => rect);
      const spot = clear(block, others, parent);
      put(block, spot);
      moved.push({ ...block.rect, ...spot });
    }
    grow(parent, [now, ...moved]);
  };

  /** Makes a Platform reach round these, if it doesn't. */
  const grow = (id: string | undefined, contents: readonly Rect[]) => {
    if (id === undefined) return;
    const was = rects.get(id)!;
    const reach = around(contents);
    rects.set(id, {
      ...was,
      width: Math.max(was.width, reach.x + reach.width + PADDING - was.x),
      depth: Math.max(was.depth, reach.y + reach.depth + PADDING - was.y),
    });
    makeWay(id, was);
  };

  const wanted = new Set(ids);
  // What stands on something else selected goes with it.
  const chosen = [...wanted].filter(
    (id) =>
      rects.has(id) &&
      !pathTo(id)
        .slice(0, -1)
        .some((one) => wanted.has(one)),
  );
  if (!wanted.size) {
    for (const id of childrenOf.get(undefined) ?? []) await arrangeOn(id);
    const blocks = blocksOn(undefined);
    if (!blocks.length) return undefined;
    // About the middle of the diagram as it was, which the Camera is told from.
    const was = around(items);
    const { ids, rect } = await arrangeBlocks(blocks);
    put(
      { ids, rect },
      {
        x: Math.round(was.x + (was.width - rect.width) / 2),
        y: Math.round(was.y + (was.depth - rect.depth) / 2),
      },
    );
  } else if (chosen.length === 1) {
    const [id] = chosen as [string];
    if (isFixed(id) || !childrenOf.has(id)) return undefined;
    const was = rects.get(id)!;
    await arrangeOn(id, was);
    makeWay(id, was);
  } else {
    const parents = [...new Set(chosen.map((id) => parentOf.get(id)))].filter((parent) => !isFixed(parent));
    const depth = (id: string | undefined) => (id === undefined ? 0 : pathTo(id).length);
    let any = false;
    // The deepest first, as those may make what they stand on grow.
    for (const parent of parents.sort((a, b) => depth(b) - depth(a))) {
      const [blocks, others]: [Block[], Block[]] = [[], []];
      for (const block of blocksOn(parent))
        (block.ids.every((id) => chosen.includes(id)) ? blocks : others).push(block);
      if (blocks.length < 2) continue;
      any = true;
      const group = await arrangeBlocks(blocks);
      const spot = clear(
        group,
        others.map(({ rect }) => rect),
        parent,
      );
      put(group, spot);
      grow(parent, [{ ...group.rect, ...spot }]);
    }
    if (!any) return undefined;
  }

  const places = items.flatMap((item) => {
    const { x, y, width, depth } = rects.get(item.id)!;
    const same = x === item.x && y === item.y && width === item.width && depth === item.depth;
    return same ? [] : [{ id: item.id, x, y, width, depth }];
  });
  return { type: "arrange", places, ...(method === "keep" && { keepSides: true }), ...(where && { where }) };
};
