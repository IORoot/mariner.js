/**
 * The text-edit engine: an edit made in the view becomes a small change to the
 * Source that leaves the user's formatting and comments alone.
 */
import { Effect } from "effect";
import { unshifted } from "./layout.ts";
import type { InfraMap } from "./map.ts";
import { memoryOf, remember } from "./parse.ts";
import { DEFAULT_GAP, parseDocument } from "./parser.ts";
import { type PropertyEdit, propertyChanges } from "./properties.ts";
import type { NodeMove } from "./renderer.ts";
import type { Attribute, NodeStatement, Offset, Placement, Side } from "./syntax.ts";

export type Edit = ({ readonly type: "move" } & NodeMove) | PropertyEdit;

/** Replaces `start` to `end` of the Source with `text`. */
export interface Change {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

/** Changes mustn't overlap. Insertions at one spot go in the order given. */
const apply = (source: string, changes: readonly Change[]) => {
  let done = 0;
  let result = "";
  for (const { start, end, text } of [...changes].sort((a, b) => a.start - b.start)) {
    result += source.slice(done, start) + text;
    done = end;
  }
  return result + source.slice(done);
};

/** Writes new numbers into a value, keeping the spacing round them. */
const renumber = ({ value }: Attribute, ...numbers: number[]): Change => {
  let next = 0;
  return { start: value!.start, end: value!.end, text: value!.text.replace(/-?\d+/g, () => `${numbers[next++]}`) };
};

/** Takes out one attribute along with its comma. */
const remove = ({ attributes }: NodeStatement, attribute: Attribute): Change => {
  const index = attributes.indexOf(attribute);
  const end = (attribute.value ?? attribute.key).end;
  const previous = attributes[index - 1];
  if (previous) return { start: (previous.value ?? previous.key).end, end, text: "" };
  return { start: attribute.key.start, end: attributes[index + 1]!.key.start, text: "" };
};

/** Adds an attribute after the others, giving the node `[ ]` if it has none. */
const append = ({ id, label, attributes, brackets }: NodeStatement, text: string): Change => {
  if (!brackets) {
    const { end } = label ?? id;
    return { start: end, end, text: ` [${text}]` };
  }
  const last = attributes.at(-1)!;
  const { end } = last.value ?? last.key;
  return { start: end, end, text: `, ${text}` };
};

const PLACEMENT = ["at", "nudge", "gap", "right-of", "left-of", "above", "below"];

/** Puts `at` in place of whatever placed the node before. */
const pin = (node: NodeStatement, { x, y }: Offset): Change[] => {
  const [first, ...others] = node.attributes.filter(({ key }) => PLACEMENT.includes(key.text));
  if (!first) return [append(node, `at: ${x},${y}`)];
  const whole = { start: first.key.start, end: (first.value ?? first.key).end, text: `at: ${x},${y}` };
  return [whole, ...others.map((other) => remove(node, other))];
};

/** A drag that leaves a relatively placed node further from its anchor than this replaces the side with `at`. */
const REACH = 8;

const SIDES: Record<Side, { readonly axis: "x" | "y"; readonly sign: 1 | -1 }> = {
  "right-of": { axis: "x", sign: 1 },
  "left-of": { axis: "x", sign: -1 },
  below: { axis: "y", sign: 1 },
  above: { axis: "y", sign: -1 },
};

/**
 * Keeps a relative placement through a drag by changing `gap`, and `nudge` for
 * the rest. `undefined` if the node no longer is where the side says: past its
 * anchor, out of line with it, or clearly away.
 */
const follow = (map: InfraMap, node: NodeStatement, { dx, dy }: NodeMove): Change[] | undefined => {
  const { side, target, gap } = node.placement.beside!;
  const { axis, sign } = SIDES[side];
  const cross = axis === "x" ? "y" : "x";
  const extent = cross === "x" ? "width" : "depth";
  const sizeOf = (id: string) => map.nodes.find((n) => n.id === id)!.size[extent];
  const drag: Offset = { x: dx, y: dy };
  const nudge = { ...(node.placement.nudge ?? { x: 0, y: 0 }) };

  const before = gap + sign * nudge[axis];
  const apart = before + sign * drag[axis];
  nudge[cross] += drag[cross];
  const inLine = nudge[cross] > -sizeOf(node.id.text) && nudge[cross] < sizeOf(target.text);
  if (apart < 0 || apart > Math.max(REACH, before) || !inLine) return undefined;

  // `gap` takes the change along the side, but can't be negative.
  const newGap = Math.max(0, gap + sign * drag[axis]);
  nudge[axis] = sign * (apart - newGap);

  const changes: Change[] = [];
  const find = (name: string) => node.attributes.find(({ key }) => key.text === name);
  const written = find("gap");
  if (written) changes.push(renumber(written, newGap));
  else if (newGap !== DEFAULT_GAP) {
    const { end } = find(side)!.value!;
    changes.push({ start: end, end, text: `, gap: ${newGap}` });
  }
  const nudged = find("nudge");
  const still = nudge.x === 0 && nudge.y === 0;
  if (nudged) changes.push(still ? remove(node, nudged) : renumber(nudged, nudge.x, nudge.y));
  else if (!still) changes.push(append(node, `nudge: ${nudge.x},${nudge.y}`));
  return changes;
};

const move = (map: InfraMap, node: NodeStatement, edit: NodeMove): Change[] => {
  const { dx, dy } = edit;
  const { at, beside }: Placement = node.placement;
  // `at` can't be negative inside a container.
  const within = (n: number) => (node.parent === undefined ? n : Math.max(0, n));

  // Moving what is written by the difference holds wherever it is counted from.
  if (at) {
    const written = node.attributes.find(({ key }) => key.text === "at")!;
    return [renumber(written, within(at.x + dx), within(at.y + dy))];
  }
  const kept = beside && follow(map, node, edit);
  if (kept) return kept;

  const corners = unshifted(map, memoryOf(map).shifts);
  const origin = node.parent === undefined ? { x: 0, y: 0 } : corners.get(node.parent)!;
  const { position } = map.nodes.find((n) => n.id === node.id.text)!;
  return pin(node, { x: within(position.x - origin.x + dx), y: within(position.y - origin.y + dy) });
};

/**
 * The Source with `edit` made to it. `map` is the Map on screen, laid out from
 * this `source`; the edit is in its terms. Returns the Source unchanged if there
 * is nothing to do. Throws a `ParseError` if the Source doesn't parse, or if the
 * edited one wouldn't, and an `EditError` for an edit that can't be made.
 */
export const editSource = (source: string, map: InfraMap, edit: Edit): string => {
  const document = Effect.runSync(parseDocument(source));
  const node = document.nodes.find(({ id }) => id.text === edit.id);
  if (!node) return source;
  if (edit.type === "move") {
    if (edit.dx === 0 && edit.dy === 0) return source;
    return apply(source, move(map, node, edit));
  }
  const next = apply(source, propertyChanges(source, document, node, edit));
  // E.g. an icon slot or colour role the type doesn't have.
  Effect.runSync(parseDocument(next));
  return next;
};

/**
 * What to give `parse` as `previous` for the text `edit` made: `map`, but with a
 * renamed node under its new id, so that it stays where it was.
 */
export const previousFor = (map: InfraMap, edit: Edit): InfraMap => {
  if (edit.type !== "rename") return map;
  const renamed = (id: string) => (id === edit.id ? edit.to : id);
  const next: InfraMap = {
    ...map,
    nodes: map.nodes.map((node) => ({
      ...node,
      id: renamed(node.id),
      ...(node.parent !== undefined && { parent: renamed(node.parent) }),
    })),
    links: map.links.map((link) => ({ ...link, from: renamed(link.from), to: renamed(link.to) })),
  };
  const { nudges, shifts } = memoryOf(map);
  const rekey = <T>(entries: ReadonlyMap<string, T>) => new Map([...entries].map(([id, value]) => [renamed(id), value]));
  remember(next, { nudges: rekey(nudges), shifts: rekey(shifts) });
  return next;
};
