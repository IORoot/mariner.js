/**
 * The text-edit engine: an edit made in the view becomes a small change to the
 * Source that leaves the user's formatting and comments alone.
 */
import { Effect } from "effect";
import type { InfraMap } from "./map.ts";
import { clearSpot } from "./place.ts";
import { memoryOf, remember } from "./parse.ts";
import { DEFAULT_GAP, parseDocument } from "./parser.ts";
import { type PropertyEdit, propertyChanges } from "./properties.ts";
import type { Camera, ElementRef, NodeMove, NodeResize, NodeTurn } from "./renderer.ts";
import { NODE_SIDES } from "./renderer.ts";
import { MOST_SHRINK, NO_GROWTH, turnDelta, turnRect, turnSize, turnsOf } from "./turn.ts";
import { getEntityType } from "./entities.ts";
import type { Attribute, Document, LinkOperator, NodeStatement, Offset, Placement, Side } from "./syntax.ts";

export type Edit =
  | ({ readonly type: "move" } & NodeMove)
  | ({ readonly type: "resize" } & NodeResize)
  | ({ readonly type: "rotate" } & NodeTurn)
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
  const sizeOf = (id: string) => turnSize(map.nodes.find((n) => n.id === id)!.size, parentTurns(map, node.parent))[extent];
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

const parentTurns = (map: InfraMap, parent: string | undefined): number =>
  parent === undefined ? 0 : turnsOf(map.nodes.find((n) => n.id === parent)!);

/**
 * A footprint with its corner at `position`, in the Map's coordinates, as `at`
 * inside `parent`: counted before the parent is turned, and never negative there.
 */
const atOf = (map: InfraMap, parent: string | undefined, position: Offset, size: { width: number; depth: number }): Offset => {
  if (parent === undefined) return { x: position.x, y: position.y };
  const container = map.nodes.find((n) => n.id === parent)!;
  const shift = memoryOf(map).shifts.get(parent) ?? { x: 0, y: 0 };
  const local = turnRect(
    { x: position.x - container.position.x, y: position.y - container.position.y, width: size.width, depth: size.depth },
    container.size,
    4 - turnsOf(container),
  );
  return { x: Math.max(0, local.x + shift.x), y: Math.max(0, local.y + shift.y) };
};

/** The `at` that keeps a node's corner at `position`: a container that has grown counts it from before it did. */
const pinnedAt = (
  map: InfraMap,
  node: NodeStatement,
  position: Offset,
  size: { width: number; depth: number },
): Offset => {
  const moved = memoryOf(map).moves.get(node.id.text) ?? { x: 0, y: 0 };
  const at = atOf(map, node.parent, position, size);
  return { x: at.x - moved.x, y: at.y - moved.y };
};

const move = (map: InfraMap, node: NodeStatement, edit: NodeMove): Change[] => {
  // The drag as the Source counts it, before the parent is turned.
  const { x: dx, y: dy } = turnDelta({ x: edit.dx, y: edit.dy }, 4 - parentTurns(map, node.parent));
  const { at, beside }: Placement = node.placement;
  // `at` can't be negative inside a container.
  const within = (n: number) => (node.parent === undefined ? n : Math.max(0, n));

  // Moving what is written by the difference holds wherever it is counted from.
  if (at) {
    const written = node.attributes.find(({ key }) => key.text === "at")!;
    return [renumber(written, within(at.x + dx), within(at.y + dy))];
  }
  const kept = beside && follow(map, node, { id: edit.id, dx, dy });
  if (kept) return kept;

  const { position, size } = map.nodes.find((n) => n.id === node.id.text)!;
  return pin(node, pinnedAt(map, node, { x: position.x + edit.dx, y: position.y + edit.dy }, size));
};

/** Writes one attribute, or takes it out for `undefined`. */
const set = (node: NodeStatement, name: string, value: string | undefined): Change[] => {
  const found = node.attributes.find(({ key }) => key.text === name);
  if (value === undefined) {
    if (!found) return [];
    if (node.attributes.length > 1) return [remove(node, found)];
    // The last attribute takes its brackets with it.
    return [{ start: (node.label ?? node.id).end, end: node.brackets!.end, text: "" }];
  }
  if (!found) return [append(node, `${name}: ${value}`)];
  return [{ start: found.value!.start, end: found.value!.end, text: value }];
};

const resize = (map: InfraMap, node: NodeStatement, { side, by }: NodeResize): Change[] => {
  // The side as the Source counts it, before any turn.
  const turns = turnsOf(map.nodes.find((n) => n.id === node.id.text)!);
  const local = (NODE_SIDES.indexOf(side) - turns + 4) % 4;
  const grow = [...(node.placement.grow ?? NO_GROWTH)];
  const next = Math.max(-MOST_SHRINK, grow[local]! + by);
  if (next === grow[local]) return [];
  grow[local] = next;
  return set(node, "grow", grow.some(Boolean) ? grow.join(",") : undefined);
};

const rotate = (node: NodeStatement, { by }: NodeTurn): Change[] => {
  const turns = ((node.placement.turns ?? 0) + by / 90 + 4) % 4;
  return set(node, "rotate", turns ? `${turns * 90}` : undefined);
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

/**
 * The `at` for a new node dropped at `position`: there, or if something is in
 * the way, the nearest clear spot. Written over another node it would shove that
 * one aside, however far it had to go.
 */
const freeSpot = (map: InfraMap, parent: string | undefined, position: Offset, size: { width: number; depth: number }): Offset => {
  const turns = parentTurns(map, parent);
  /** A footprint in the terms `at` is written in. */
  const local = (corner: Offset, footprint: { width: number; depth: number }) => ({
    ...atOf(map, parent, corner, footprint),
    ...turnSize(footprint, turns),
  });
  const others = map.nodes.filter((node) => node.parent === parent).map((node) => local(node.position, node.size));
  const wanted = local(position, turnSize(size, turns));
  // Its footprint on the ground is its type's, so turning back gives that again.
  const node = { x: wanted.x, y: wanted.y, width: size.width, depth: size.depth };
  return clearSpot(node, others, parent === undefined ? -Infinity : 0);
};

const add = (source: string, { nodes }: Document, map: InfraMap, edit: Edit & { type: "add" }): Change[] => {
  const { entity, parent, at } = edit;
  const ids = new Set(nodes.map(({ id }) => id.text));
  let n = 1;
  while (ids.has(`${entity}${n}`)) n++;
  const spot = at && freeSpot(map, parent, at, getEntityType(entity)?.size ?? { width: 0, depth: 0 });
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
    const { position, size } = map.nodes.find((n) => n.id === other.id.text)!;
    changes.push(...pin(other, pinnedAt(map, other, position, size)));
  }
  return changes;
};

/** A Map link's id counts the statements between the same pair, in order. */
const deleteLink = (source: string, { links }: Document, map: InfraMap, id: string): Change[] => {
  const statement = links[map.links.findIndex((link) => link.id === id)];
  return statement ? [cut(source, statement.from.start, statement.from.start)] : [];
};

/** The isometric elevation, written when only the roll has changed. */
const DEFAULT_PITCH = 35.3;

const rounded = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;

const saveCamera = (source: string, { header }: Document, { panX, panY, zoom, yaw, pitch, roll }: Camera): Change => {
  const tipped = pitch === undefined && roll === undefined ? [] : [rounded(pitch ?? DEFAULT_PITCH, 1), rounded(roll ?? 0, 1)];
  const value = [rounded(panX, 2), rounded(panY, 2), rounded(zoom, 3), rounded(yaw, 1), ...tipped].join(",");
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

/**
 * Where an element is written: a node's statement with its block, or a link's
 * line. `map` is the Map laid out from this `source`. Nothing if it isn't there.
 */
export const sourceSpan = (source: string, map: InfraMap, { kind, id }: ElementRef): { start: number; end: number } | undefined => {
  const { nodes, links } = Effect.runSync(parseDocument(source));
  if (kind === "link") {
    const link = links[map.links.findIndex((one) => one.id === id)];
    return link && { start: link.from.start, end: lineEnd(source, link.from.start) };
  }
  const node = nodes.find((one) => one.id.text === id);
  return node && { start: node.type.start, end: lineEnd(source, endOf(node)) };
};

const changesFor = (source: string, document: Document, map: InfraMap, edit: Edit): Change[] => {
  switch (edit.type) {
    case "move": {
      const node = document.nodes.find(({ id }) => id.text === edit.id);
      return !node || (edit.dx === 0 && edit.dy === 0) ? [] : move(map, node, edit);
    }
    case "resize": {
      const node = document.nodes.find(({ id }) => id.text === edit.id);
      return node ? resize(map, node, edit) : [];
    }
    case "rotate": {
      const node = document.nodes.find(({ id }) => id.text === edit.id);
      return node ? rotate(node, edit) : [];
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
  const { nudges, shifts, anchors, moves } = memoryOf(map);
  const rekey = <T>(entries: ReadonlyMap<string, T>) => new Map([...entries].map(([id, value]) => [renamed(id), value]));
  remember(next, { nudges: rekey(nudges), shifts: rekey(shifts), anchors: rekey(anchors), moves: rekey(moves) });
  return next;
};
