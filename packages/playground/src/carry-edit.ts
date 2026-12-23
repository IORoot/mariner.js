/** Edits made on one Map and wanted on the next: ids can pass from one thing to another in between. */
import type { Edit, MarinerMap, Point } from "mariner-js";

export interface Step {
  /** The Map the edit was made on. */
  readonly before: MarinerMap;
  readonly after: MarinerMap;
  /** The edit that led from one to the other, if one did. */
  readonly by: Edit | undefined;
  /** Whether `after` is a fresh layout, where a spot on the ground is no longer the same place. */
  readonly fresh: boolean;
}

const isSpot = (end: string | Point | undefined) => typeof end === "object";

const hasSpot = (edit: Edit) =>
  (edit.type === "add" && edit.at !== undefined) ||
  ((edit.type === "link" || edit.type === "reshape") && (isSpot(edit.from) || isSpot(edit.to))) ||
  (edit.type === "reshape" && Boolean(edit.via?.length));

/** The id that `id` has become, or `undefined` if what had it is gone or can't be told from others. */
const idAfter = (id: string, { before, after, by }: Step): string | undefined => {
  const renamed = by?.type === "rename" ? by : undefined;
  if (before.nodes.some((node) => node.id === id)) {
    const now = renamed?.id === id ? renamed.to : id;
    return after.nodes.some((node) => node.id === now) ? now : undefined;
  }
  const index = before.links.findIndex((link) => link.id === id);
  if (index < 0) return undefined;
  // A Link's id says what it joins. A rename leaves the Links in their order.
  if (renamed) return after.links[index]?.id;
  // Of several between the same two, the ids are only their order.
  const { from, to } = before.links[index]!;
  const alike = ({ links }: MarinerMap) =>
    links
      .filter((link) => link.from === from && link.to === to)
      .map((link) => link.id)
      .join("\n");
  return alike(before) === alike(after) ? id : undefined;
};

/** The edit in terms of `after`: "gone" if it can't be made there, "done" if there is nothing left to do. */
export const carried = (edit: Edit, step: Step): Edit | "gone" | "done" => {
  if (step.fresh && hasSpot(edit)) return "gone";
  let lost = false;
  let changed = false;
  const now = (id: string) => {
    const next = idAfter(id, step);
    lost ||= next === undefined;
    changed ||= next !== id;
    return next ?? id;
  };
  const end = (at: string | Point) => (typeof at === "string" ? now(at) : at);
  if (edit.type === "delete") {
    const { by, before } = step;
    // Delete was pressed again before the first was drawn, or what these stood on was deleted.
    const deleted = new Set(by?.type === "delete" ? [by.id, ...(by.also ?? [])] : []);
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
  if (edit.type === "link" || edit.type === "reshape") {
    if (edit.from !== undefined) next["from"] = end(edit.from);
    if (edit.to !== undefined) next["to"] = end(edit.to);
  }
  if (lost) return "gone";
  // The very edit where it can be, for whoever knows it by that.
  return changed ? (next as unknown as Edit) : edit;
};
