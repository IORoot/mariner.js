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
import type { Camera, ElementRef, NodeMove } from "./renderer.ts";
import type { Attribute, Document, LinkOperator, NodeStatement, Offset, Placement, Side } from "./syntax.ts";

export type Edit =
  | ({ readonly type: "move" } & NodeMove)
  /** A new node of an entity type, inside `parent`. `at` is in the Map's coordinates, like a node's position. */
  | { readonly type: "add"; readonly entity: string; readonly parent?: string; readonly at?: Offset }
  | { readonly type: "link"; readonly from: string; readonly to: string; readonly operator: LinkOperator }
  /** A node goes with its contents and every link to any of them. */
  | ({ readonly type: "delete" } & ElementRef)
  /** Writes the view state: the camera into the header, `[collapsed]` onto just these nodes. */
  | { readonly type: "save-view"; readonly camera: Camera; readonly collapsed: readonly string[] }
  | PropertyEdit;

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

/** The corner that `at` counts from, for a node inside `parent`. */
const originOf = (map: InfraMap, parent: string | undefined): Offset =>
  parent === undefined ? { x: 0, y: 0 } : unshifted(map, memoryOf(map).shifts).get(parent)!;

/** `position`, in the Map's coordinates, as `at` inside `parent`: it can't be negative in a container. */
const atOf = (map: InfraMap, parent: string | undefined, { x, y }: Offset): Offset => {
  const origin = originOf(map, parent);
  const within = (n: number) => (parent === undefined ? n : Math.max(0, n));
  return { x: within(x - origin.x), y: within(y - origin.y) };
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

  const { position } = map.nodes.find((n) => n.id === node.id.text)!;
  return pin(node, atOf(map, node.parent, { x: position.x + dx, y: position.y + dy }));
};

const lineStart = (source: string, at: number) => source.lastIndexOf("\n", at - 1) + 1;

/** Where the line's text ends, ahead of its line break. */
const lineEnd = (source: string, at: number) => {
  const next = source.indexOf("\n", at);
  if (next < 0) return source.length;
  return source[next - 1] === "\r" ? next - 1 : next;
};

const indentOf = (source: string, at: number) => /^[ \t]*/.exec(source.slice(lineStart(source, at)))![0];

/** Adds `text` as a line of its own after the line that `at` is on. */
const lineAfter = (source: string, at: number, text: string): Change => {
  const end = lineEnd(source, at);
  const newline = source.includes("\r\n") ? "\r\n" : "\n";
  return { start: end, end, text: `${newline}${text}` };
};

/** Adds `text` as the last line of the Source, keeping the final line break if there was one. */
const lastLine = (source: string, text: string): Change => {
  const end = source.length;
  const newline = source.includes("\r\n") ? "\r\n" : "\n";
  if (source === "" || source.endsWith("\n")) return { start: end, end, text: `${text}${newline}` };
  return { start: end, end, text: `${newline}${text}` };
};

/** The last character of a node's statement, or of its block. */
const endOf = ({ id, label, brackets, braces }: NodeStatement) => braces?.close ?? (brackets ?? label ?? id).end;

const add = (source: string, { nodes }: Document, map: InfraMap, edit: Edit & { type: "add" }): Change[] => {
  const { entity, parent, at } = edit;
  const ids = new Set(nodes.map(({ id }) => id.text));
  let n = 1;
  while (ids.has(`${entity}${n}`)) n++;
  const spot = at && atOf(map, parent, at);
  const statement = `${entity} ${entity}${n}${spot ? ` [at: ${spot.x},${spot.y}]` : ""}`;

  const container = nodes.find(({ id }) => id.text === parent);
  if (!container) {
    // After the last node at the top level, so that nodes stay ahead of the links.
    const last = nodes.filter((node) => node.parent === undefined).at(-1);
    return [last ? lineAfter(source, endOf(last), statement) : lastLine(source, statement)];
  }
  const outer = indentOf(source, container.type.start);
  const child = nodes.find((node) => node.parent === parent);
  const inner = child ? indentOf(source, child.type.start) : `${outer}  `;
  if (container.braces) {
    const last = lineStart(source, container.braces.close) - 1;
    return [lineAfter(source, last, `${inner}${statement}`)];
  }
  const end = endOf(container);
  const newline = source.includes("\r\n") ? "\r\n" : "\n";
  const block = lineAfter(source, end, `${inner}${statement}${newline}${outer}}`);
  // The brace goes ahead of any comment on the line.
  return end === block.start
    ? [{ ...block, text: ` {${block.text}` }]
    : [{ start: end, end, text: " {" }, block];
};

const link = (source: string, { links }: Document, { from, to, operator }: Edit & { type: "link" }): Change[] => {
  const statement = `${from} ${operator} ${to}`;
  const last = links.at(-1);
  if (!last) return [lastLine(source, statement)];
  const indent = indentOf(source, last.from.start);
  return [lineAfter(source, last.from.start, `${indent}${statement}`)];
};

/** Takes out whole lines, from the one `first` is on to the one `last` is on. */
const cut = (source: string, first: number, last: number, instead: readonly string[] = []): Change => {
  let start = lineStart(source, first);
  const next = source.indexOf("\n", last);
  const end = next < 0 ? source.length : next + 1;
  const newline = source.includes("\r\n") ? "\r\n" : "\n";
  let text = instead.map((line) => `${line}${newline}`).join("");
  // The last line has no break of its own: the one before it goes instead.
  if (next < 0) {
    text = text.slice(0, -newline.length);
    if (!text && start > 0) start -= newline.length;
  }
  return { start, end, text };
};

const deleteNode = (source: string, { nodes, links }: Document, map: InfraMap, id: string): Change[] => {
  const node = nodes.find((n) => n.id.text === id);
  if (!node) return [];
  const gone = new Set([id]);
  // A container comes before its contents, so one pass finds them all.
  for (const { id, parent } of nodes) if (parent !== undefined && gone.has(parent)) gone.add(id.text);
  const [first, last] = [node.type.start, endOf(node)];
  const inBlock = (at: number) => at > first && at < last;
  const dead = links.filter(({ from, to }) => gone.has(from.text) || gone.has(to.text));

  // Links between other nodes may be written inside the block: they stay.
  const kept = links
    .filter((link) => inBlock(link.from.start) && !dead.includes(link))
    .map(({ from }) => indentOf(source, first) + source.slice(from.start, lineEnd(source, from.start)));
  const changes = [cut(source, first, last, kept)];
  for (const { from } of dead) if (!inBlock(from.start)) changes.push(cut(source, from.start, from.start));

  // Nothing can stay placed beside a node that has gone: pin it where it is.
  for (const other of nodes) {
    if (gone.has(other.id.text) || !gone.has(other.placement.beside?.target.text ?? "")) continue;
    const { position } = map.nodes.find((n) => n.id === other.id.text)!;
    changes.push(...pin(other, atOf(map, other.parent, position)));
  }
  return changes;
};

/** A Map link's id counts the statements between the same pair, in order. */
const deleteLink = (source: string, { links }: Document, map: InfraMap, id: string): Change[] => {
  const statement = links[map.links.findIndex((link) => link.id === id)];
  return statement ? [cut(source, statement.from.start, statement.from.start)] : [];
};

const rounded = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;

const saveCamera = (source: string, { header }: Document, { panX, panY, zoom, yaw }: Camera): Change => {
  const value = [rounded(panX, 2), rounded(panY, 2), rounded(zoom, 3), rounded(yaw, 1)].join(",");
  if (header?.camera) return { start: header.camera.start, end: header.camera.end, text: value };
  if (header) {
    const { end } = header;
    const empty = source[end - 1] === "{";
    return { start: end, end, text: empty ? ` camera: ${value} ` : `, camera: ${value}` };
  }
  const newline = source.includes("\r\n") ? "\r\n" : "\n";
  return { start: 0, end: 0, text: `%%{ camera: ${value} }%%${newline}` };
};

const saveView = (source: string, document: Document, { camera, collapsed }: Edit & { type: "save-view" }): Change[] => {
  const changes = [saveCamera(source, document, camera)];
  for (const node of document.nodes) {
    const flag = node.attributes.find(({ key }) => key.text === "collapsed");
    if (collapsed.includes(node.id.text) === Boolean(flag)) continue;
    if (!flag) changes.push(append(node, "collapsed"));
    else if (node.attributes.length > 1) changes.push(remove(node, flag));
    // The last attribute takes its brackets with it.
    else changes.push({ start: (node.label ?? node.id).end, end: node.brackets!.end, text: "" });
  }
  return changes;
};

const changesFor = (source: string, document: Document, map: InfraMap, edit: Edit): Change[] => {
  switch (edit.type) {
    case "move": {
      const node = document.nodes.find(({ id }) => id.text === edit.id);
      return !node || (edit.dx === 0 && edit.dy === 0) ? [] : move(map, node, edit);
    }
    case "add":
      return add(source, document, map, edit);
    case "link":
      return link(source, document, edit);
    case "save-view":
      return saveView(source, document, edit);
    case "delete":
      return edit.kind === "node"
        ? deleteNode(source, document, map, edit.id)
        : deleteLink(source, document, map, edit.id);
    default: {
      const node = document.nodes.find(({ id }) => id.text === edit.id);
      return node ? propertyChanges(source, document, node, edit) : [];
    }
  }
};

/**
 * The Source with `edit` made to it. `map` is the Map on screen, laid out from
 * this `source`; the edit is in its terms. Returns the Source unchanged if there
 * is nothing to do. Throws a `ParseError` if the Source doesn't parse, or if the
 * edited one wouldn't, and an `EditError` for an edit that can't be made.
 */
export const editSource = (source: string, map: InfraMap, edit: Edit): string => {
  const next = apply(source, changesFor(source, Effect.runSync(parseDocument(source)), map, edit));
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
