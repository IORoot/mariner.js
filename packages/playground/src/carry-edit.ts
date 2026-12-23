/** Edits made on one Map and wanted on the next, where ids may have passed from one thing to another. */
import type { Edit, MarinerMap, Point } from "mariner-js";

export interface Step {
  /** The Map the edit was made on. */
  readonly before: MarinerMap;
  readonly after: MarinerMap;
  /** The edit that led from the text of one to that of the other. Without one, the text is the same. */
  readonly by: Edit | undefined;
  /** Whether `after` is a fresh layout, which may have moved anything. */
  readonly fresh: boolean;
}

const isSpot = (end: string | Point) => typeof end === "object";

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

/** The edit in terms of `after`: "gone" if it can't be made there, "done" if there is nothing left to do. */
export const carried = (edit: Edit, step: Step): Edit | "gone" | "done" => {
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
    return lost ? "gone" : { type: "delete", kind: isNode(left[0]!) ? "node" : "link", id, also };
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
  if (lost) return "gone";
  // The very edit where it can be, for whoever knows it by that.
  return changed ? (next as unknown as Edit) : edit;
};
