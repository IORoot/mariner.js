/**
 * Edits made on one Map and wanted on the next, where ids may have passed from one thing to another. With Levels,
 * an edit is carried on the Layer it was made on.
 */
import { type Edit, previousFor } from "./edit.ts";
import { getEntityType } from "./entities.ts";
import type { Point } from "./lines.ts";
import { FIRST_LAYER, type MapNode, type MarinerMap } from "./map.ts";
import { layerMap } from "./parse.ts";

export interface Step {
  /** The Map the edit was made on. */
  readonly before: MarinerMap;
  readonly after: MarinerMap;
  /** The edit that led from the text of one to that of the other. Without one, the text is the same. */
  readonly by: Edit | undefined;
  /** Whether `after` is a fresh layout, which may have moved anything. */
  readonly fresh: boolean;
}

const isSpot = (end: string | Point): end is Point => typeof end === "object";

/** Whether an edit says where on the ground something goes. */
const hasSpot = (edit: Edit) =>
  edit.type === "move" ||
  (edit.type === "add" && edit.at !== undefined) ||
  (edit.type === "link" && (isSpot(edit.from) || isSpot(edit.to)));

/** Whether every Node that is still there is where it was. */
const stayed = ({ before, after }: Step) => {
  const spots = new Map(after.nodes.map(({ id, position }) => [id, position]));
  return before.nodes.every(({ id, position: { x, y } }) => {
    const now = spots.get(id);
    return !now || (now.x === x && now.y === y);
  });
};

interface Rect extends Point {
  readonly width: number;
  readonly depth: number;
}

const rectOf = ({ position: { x, y }, size: { width, depth } }: MapNode): Rect => ({ x, y, width, depth });

/** Units between an Object and a copy of it. */
const COPY_GAP = 2;

/** The ground that an edit puts something on. A copied Link goes where the first one is, whatever that is on. */
const groundOf = (edit: Edit, { nodes }: MarinerMap): Rect[] => {
  switch (edit.type) {
    case "add":
      return edit.at ? [{ width: 0, depth: 0, ...getEntityType(edit.entity)?.size, ...edit.at }] : [];
    case "link":
      return [edit.from, edit.to].filter(isSpot).map((spot) => ({ ...spot, width: 0, depth: 0 }));
    case "move":
      return nodes
        .filter(({ id }) => id === edit.id || edit.also?.includes(id))
        .map(rectOf)
        .map((rect) => ({ ...rect, x: rect.x + edit.dx, y: rect.y + edit.dy }));
    case "duplicate":
      return nodes
        .filter(({ id }) => id === edit.id)
        .map(rectOf)
        .map((rect) => ({ ...rect, x: rect.x + rect.width + COPY_GAP }));
    default:
      return [];
  }
};

const touch = (a: Rect, b: Rect) =>
  a.x <= b.x + b.width && b.x <= a.x + a.width && a.y <= b.y + b.depth && b.y <= a.y + a.depth;

/** Whether an edit, in terms of `after`, puts something on a Platform that isn't as it was, or where one was or has come to. */
const onChanged = (edit: Edit, { before, after, by }: Step): boolean => {
  // Under the ids of `after`.
  const was = by ? previousFor(before, by) : before;
  const moving = new Set(edit.type === "move" ? [edit.id, ...(edit.also ?? [])] : []);
  // A Platform comes before what is on it.
  for (const { id, parent } of was.nodes) if (parent !== undefined && moving.has(parent)) moving.add(id);
  const platformsIn = ({ nodes }: MarinerMap) => {
    const parents = new Set(nodes.map((node) => node.parent));
    const platforms = nodes.filter(({ id, type }) => parents.has(id) || getEntityType(type)?.platform);
    return new Map(platforms.filter(({ id }) => !moving.has(id)).map((node) => [node.id, node]));
  };
  const [old, now] = [platformsIn(was), platformsIn(after)];
  const shape = (node: MapNode | undefined) => node && JSON.stringify([rectOf(node), node.rotate]);
  const changed = [...new Set([...old.keys(), ...now.keys()])].filter(
    (id) => shape(old.get(id)) !== shape(now.get(id)),
  );
  const lands = (map: MarinerMap, platforms: ReadonlyMap<string, MapNode>) =>
    groundOf(edit, map).some((rect) =>
      changed.some((id) => platforms.has(id) && touch(rect, rectOf(platforms.get(id)!))),
    );
  return lands(was, old) || lands(after, now);
};

const deletedBy = (by: Edit | undefined) => new Set(by?.type === "delete" ? [by.id, ...(by.also ?? [])] : []);

/** The id that `id` has become, or `undefined` if what had it is gone or can't be told from others. */
const idAfter = (id: string, { before, after, by }: Step): string | undefined => {
  const nodeAfter = (node: string) => (by?.type === "rename" && by.id === node ? by.to : node);
  if (before.nodes.some((node) => node.id === id)) {
    return after.nodes.find((node) => node.id === nodeAfter(id))?.id;
  }
  const deleted = deletedBy(by);
  const left = before.links.filter((link) => !deleted.has(link.id));
  const link = left.find((one) => one.id === id);
  if (!link) return undefined;
  // Its id says what it joins, and which it is of several between the same two, so only its place among them all is
  // sure. That is lost if a copy was put between them, or a Node took the Links written inside it to another Platform.
  const parents = new Map(after.nodes.map((node) => [node.id, node.parent]));
  const inOrder =
    // A new one goes last.
    (after.links.length === left.length || by?.type === "link") &&
    before.nodes.every(({ id: node, parent }) => {
      const now = nodeAfter(node);
      return !parents.has(now) || parents.get(now) === (parent && nodeAfter(parent));
    });
  return inOrder ? after.links[left.indexOf(link)]?.id : undefined;
};

/** The step as the Layer at `edit.where` saw it; `undefined` if that isn't there on both sides. */
const onLayerOf = ({ where = FIRST_LAYER }: Edit, step: Step): Step | undefined => {
  const { before, after, by } = step;
  if (!before.levels) return step;
  const [was, now] = [before, after].map((map) => map.levels?.[where.level]?.layers[where.layer]);
  if (!was || !now) return undefined;
  const made = { ...step, before: layerMap(before, was), after: layerMap(after, now) };
  const { level, layer } = by?.where ?? FIRST_LAYER;
  if (by?.type !== "delete" || (level === where.level && layer === where.layer)) return made;
  // A Link deleted on another Layer may share its id with one here: only Nodes are gone from both.
  const [id = "", ...also] = [by.id, ...(by.also ?? [])].filter((id) => was.nodes.some((node) => node.id === id));
  return { ...made, by: { type: "delete", kind: "node", id, also } };
};

/** The edit in terms of `after`: "gone" if it can't be made there, "done" if there is nothing left to do. */
export const carried = (edit: Edit, whole: Step): Edit | "gone" | "done" => {
  // Every place in it was worked out from the Map it was made on.
  if (edit.type === "arrange") return "gone";
  const step = onLayerOf(edit, whole);
  if (!step) return "gone";
  const { before, by } = step;
  if (step.fresh && hasSpot(edit) && !stayed(step)) return "gone";
  // The sides seen when the edit was made have turned.
  if (by?.type === "rotate" && (edit.type === "resize" || edit.type === "link")) return "gone";
  // An Icon is known by its place among the Node's, which close up behind one taken away.
  if (by?.type === "icon" && !by.icon && edit.type === "icon" && by.id === edit.id) return "gone";
  let lost = false;
  let changed = false;
  const now = (id: string) => {
    const next = idAfter(id, step);
    lost ||= next === undefined;
    changed ||= next !== id;
    return next ?? id;
  };
  if (edit.type === "delete") {
    // Delete was pressed again before the first was drawn, or what these stood on was deleted.
    const deleted = deletedBy(by);
    const isNode = (id: string) => before.nodes.some((node) => node.id === id);
    const left = [edit.id, ...(edit.also ?? [])].filter(
      (id) => !deleted.has(id) && !(deleted.size && isNode(id) && idAfter(id, step) === undefined),
    );
    const [id, ...also] = left.map(now);
    if (id === undefined) return "done";
    if (lost) return "gone";
    const kind = isNode(left[0]!) ? "node" : "link";
    return { type: "delete", kind, id, also, ...(edit.where && { where: edit.where }) };
  }
  const next: Record<string, unknown> = { ...edit };
  if ("id" in edit) next["id"] = now(edit.id);
  if ("also" in edit && edit.also) next["also"] = edit.also.map(now);
  if ("ids" in edit) next["ids"] = edit.ids.map(now);
  if ("parent" in edit && edit.parent !== undefined) next["parent"] = now(edit.parent);
  if ("collapsed" in edit) next["collapsed"] = edit.collapsed.map(now);
  if (edit.type === "link") {
    if (typeof edit.from === "string") next["from"] = now(edit.from);
    if (typeof edit.to === "string") next["to"] = now(edit.to);
  }
  // The corners and sides it was made on may not be those of the Route found since.
  if (edit.type === "reshape" && !lost) {
    const pathOf = ({ links }: MarinerMap, id: string) => JSON.stringify(links.find((link) => link.id === id)?.path);
    lost = pathOf(before, edit.id) !== pathOf(step.after, now(edit.id));
  }
  // The very edit where it can be, for whoever knows it by that.
  const wanted = changed ? (next as unknown as Edit) : edit;
  return lost || onChanged(wanted, step) ? "gone" : wanted;
};
