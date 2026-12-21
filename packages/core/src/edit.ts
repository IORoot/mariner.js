/**
 * The text-edit engine: an edit made in the view becomes a small change to the
 * Source that leaves the user's formatting and comments alone.
 */
import { LOOK_ATTRIBUTES, lookProblem, type SharedLookKey, writeLabel } from "./look.ts";
import type { Traffic } from "./renderer.ts";
import { Effect } from "effect";
import type { MarinerMap } from "./map.ts";
import { EditError, ParseError } from "./errors.ts";
import { memoryOf, remember } from "./parse.ts";
import { parseDocument } from "./parser.ts";
import type { Change, Edit } from "./edit-types.ts";
import { propertyChanges } from "./properties.ts";

export type { Change, Edit };
import {
  spaceStart,
  CAMERA,
  cameraText,
  hundredths,
  isCollapsed,
  isPlacing,
  LABEL_SETTINGS,
  linkAttributeChanges,
  type LinkValues,
  paintChanges,
  replace,
  setFlag,
  settingText,
  unstyled,
  without,
  writeLinkAttributes,
} from "./attributes.ts";
import {
  type Camera,
  type ElementRef,
  type LinkShape,
  type NewLink,
  NODE_SIDES,
  type NodeMove,
  type NodeResize,
  type NodeScale,
  type NodeSide,
  type NodeTurn,
} from "./renderer.ts";
import type { Point } from "./lines.ts";
import { turnRect, turnSize } from "./turn.ts";
import { getEntityType } from "./entities.ts";
import { connectionsOf } from "./syntax.ts";
import type { Attribute, Document, LinkOperator, LinkStatement, NodeStatement, Offset, Token } from "./syntax.ts";
import { clearShift, type Item, itemsOf, resized, settle, shifted, subtree, turnedBy } from "./world.ts";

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

const newlineOf = (source: string) => (source.includes("\r\n") ? "\r\n" : "\n");

/** Adds a statement, with its block if it has one, as the last thing inside `parent`. */
const insert = (
  source: string,
  { nodes }: Document,
  parent: string | undefined,
  lines: readonly string[],
): Change[] => {
  const newline = newlineOf(source);
  const written = (indent: string) => lines.map((line) => (line.trim() ? `${indent}${line}` : line)).join(newline);
  const container = nodes.find(({ id }) => id.text === parent);
  if (!container) {
    // After the last node at the top level, so that nodes stay ahead of the links.
    const last = nodes.filter((node) => node.parent === undefined).at(-1);
    return [last ? lineAfter(source, endOf(last), written("")) : lastLine(source, written(""))];
  }
  const outer = indentOf(source, container.type.start);
  const child = nodes.find((node) => node.parent === parent);
  const inner = child ? indentOf(source, child.type.start) : `${outer}  `;
  if (container.braces) {
    const last = lineStart(source, container.braces.close) - 1;
    return [lineAfter(source, last, written(inner))];
  }
  const end = endOf(container);
  const block = lineAfter(source, end, `${written(inner)}${newline}${outer}}`);
  // The brace goes ahead of any comment on the line.
  return end === block.start ? [{ ...block, text: ` {${block.text}` }] : [{ start: end, end, text: " {" }, block];
};

/** The parts of a link statement, as `writeLink` puts them together. */
interface Written extends LinkValues {
  readonly from: string;
  readonly operator: LinkOperator;
  readonly to: string | Point;
  /** As the Source has it, quotes and all. */
  readonly label?: string;
}

const writtenIn = (
  source: string,
  {
    id,
    from,
    operator,
    to,
    point,
    label,
    look,
    color,
    traffic,
    trafficColor,
    trafficOpacity,
    fromSide,
    toSide,
    fromAt,
    toAt,
    via,
  }: LinkStatement,
): Written => ({
  from: from.text,
  operator: operator.text,
  to: to ? to.text : point!,
  id,
  ...(label && { label: source.slice(label.start, label.end) }),
  ...(look && { look: Object.fromEntries(Object.entries(look).map(([key, token]) => [key, token.text])) }),
  ...(color && { color: color.text }),
  traffic,
  trafficColor: trafficColor?.text,
  trafficOpacity: trafficOpacity?.text,
  fromSide,
  toSide,
  fromAt,
  toAt,
  via,
});

const writeLink = ({ from, operator, to, label, ...values }: Written): string => {
  const attributes = writeLinkAttributes(values, typeof to !== "string");
  const target = typeof to === "string" ? to : `${to.x},${to.y}`;
  return `${from} ${operator} ${target}${label ? ` : ${label}` : ""}${attributes ? ` [${attributes}]` : ""}`;
};

/** What a link statement says of itself, to compare with what an Edit makes of it. */
const targetText = (to: string | Point) => (typeof to === "string" ? to : `${to.x},${to.y}`);

/** A connection's name in text runs on through its `@units`, which the name's token leaves out. */
const withUnits = (source: string, { start, end }: Token): Token => ({
  start,
  end: end + (/^@\d+/.exec(source.slice(end))?.[0].length ?? 0),
  text: source.slice(start, end),
});

/** The changes that take a link statement from `was` to `next`, each touching only its own part. */
const linkChanges = (source: string, statement: LinkStatement, was: Written, next: Written): Change[] => {
  const changes: Change[] = [];
  if (next.from !== was.from) changes.push(replace(withUnits(source, statement.from), next.from));
  if (next.operator !== was.operator) changes.push(replace(statement.operator, next.operator));
  const target = withUnits(source, statement.to ?? statement.pointAt!);
  if (targetText(next.to) !== targetText(was.to)) changes.push(replace(target, targetText(next.to)));
  if (next.label !== was.label) {
    const { label } = statement;
    if (label && next.label) changes.push(replace(label, next.label));
    else if (next.label) changes.push({ start: target.end, end: target.end, text: ` : ${next.label}` });
    else if (label) {
      const colon = source.lastIndexOf(":", label.start);
      changes.push({ start: spaceStart(source, colon), end: label.end, text: "" });
    }
  }
  return [
    ...changes,
    ...linkAttributeChanges(source, statement, was, typeof was.to !== "string", next, typeof next.to !== "string"),
  ];
};

/** Changes the Map's link `id` to what `change` makes of it, leaving the rest of its line as typed. */
const rewriteLink = (source: string, map: MarinerMap, id: string, change: (was: Written) => Written): string => {
  const statement = documentOf(source).links[map.links.findIndex((link) => link.id === id)];
  if (!statement) return source;
  const was = writtenIn(source, statement);
  return apply(source, linkChanges(source, statement, was, change(was)));
};

/** A line placed by hand is in the diagram's coordinates, so everything has to stay put around it. */
const pinned = (source: string, map: MarinerMap) => write(source, itemsOf(map));

/**
 * A branch starts on a `line@units`, and takes its parent's type, colour and look when it is made; after
 * that the two are independent. Anything else keeps the style it was given.
 */
const styleFrom = (source: string, map: MarinerMap, from: string, operator: LinkOperator) => {
  const parent = /^(.+)@\d+$/.exec(from)?.[1];
  const index = map.links.findIndex((link) => link.id === parent);
  const statement = index < 0 ? undefined : documentOf(source).links[index];
  if (!statement) return { operator };
  const { operator: parentOperator, color, look } = writtenIn(source, statement);
  return { operator: parentOperator, color, look };
};

const connect = (
  source: string,
  map: MarinerMap,
  { from, fromSide, to, toSide, operator }: Edit & { type: "link" },
): string => {
  if (fromSide || toSide || typeof to !== "string") source = pinned(source, map);
  const { links } = documentOf(source);
  const statement = writeLink({ from, to, fromSide, toSide, ...styleFrom(source, map, from, operator) });
  const last = links.at(-1);
  const added = last
    ? apply(source, [lineAfter(source, last.from.start, `${indentOf(source, last.from.start)}${statement}`)])
    : apply(source, [lastLine(source, statement)]);
  return pinLast(added);
};

/**
 * Writes the id the text gives the last connection, which is the one just made, so that a connection
 * typed in ahead of it later can't renumber it.
 */
const pinLast = (text: string): string => {
  const { links } = documentOf(text);
  const created = links.at(-1)!;
  const was = writtenIn(text, created);
  return apply(text, linkChanges(text, created, was, { ...was, id: connectionsOf(links).ids.at(-1)! }));
};

const reshape = (
  source: string,
  map: MarinerMap,
  { id, from, fromSide, fromAt, to, toSide, toAt, via }: LinkShape,
): string =>
  rewriteLink(pinned(source, map), map, id, (was) => ({
    ...was,
    ...(from !== undefined && { from }),
    ...((from !== undefined || fromSide) && { fromSide, fromAt }),
    ...(to !== undefined && { to }),
    ...((to !== undefined || toSide) && { toSide, toAt }),
    ...(via && { via }),
    // Handed back to automatic, it finds its own places on the sides too.
    ...(via?.length === 0 && { fromAt: undefined, toAt: undefined }),
  }));

const restyle = (
  source: string,
  map: MarinerMap,
  { id, operator, label, color, traffic, trafficColor, trafficOpacity }: Edit & { type: "restyle" },
): string => {
  if (label?.includes('"')) throw new EditError("A label can't hold double quotes: use single ones");
  return rewriteLink(source, map, id, (was) => {
    const { label: written, color: coloured, ...rest } = was;
    const nextLabel = label === undefined ? written : label && `"${writeLabel(label)}"`;
    const nextColor = color === undefined ? coloured : color;
    return {
      ...rest,
      ...(operator && { operator }),
      ...(nextLabel && { label: nextLabel }),
      ...(nextColor && { color: nextColor }),
      ...(traffic !== undefined && { traffic: traffic || undefined }),
      ...(trafficColor !== undefined && { trafficColor: trafficColor || undefined }),
      ...(trafficOpacity !== undefined && {
        trafficOpacity: trafficOpacity === "" ? undefined : hundredths(trafficOpacity),
      }),
    };
  });
};

const relook = (source: string, map: MarinerMap, { id, key, value }: Edit & { type: "look" }): string => {
  const problem = key && value && lookProblem(key, value);
  if (problem) throw new EditError(problem);
  return rewriteLink(source, map, id, ({ look = {}, ...rest }) => {
    if (key === undefined) return rest;
    const { [LOOK_ATTRIBUTES[key]]: _, ...others } = look;
    return { ...rest, look: value ? { ...look, [LOOK_ATTRIBUTES[key]]: value } : others };
  });
};

/**
 * Takes the hand-placed points of lines along with what carries them: a loose end
 * goes with the platform it is on, and the corners when both ends travel. Sides
 * turn with their node.
 */
const carry = (
  source: string,
  map: MarinerMap,
  items: readonly Item[],
  moving: ReadonlySet<string>,
  place: (point: Point) => Point,
  turns = 0,
): string => {
  const under = (p: Point) =>
    items
      .filter(
        (i) => i.platform && !i.closed && p.x >= i.x && p.x <= i.x + i.width && p.y >= i.y && p.y <= i.y + i.depth,
      )
      .sort((a, b) => a.width * a.depth - b.width * b.depth)[0]?.id;
  const turned = (side: NodeSide | undefined, travels: boolean) =>
    side && travels ? NODE_SIDES[(NODE_SIDES.indexOf(side) + turns + 4) % 4] : side;
  for (const link of map.links) {
    const first = link.from !== undefined && moving.has(link.from);
    const loose = link.toPoint && moving.has(under(link.toPoint) ?? "");
    const second = link.to === undefined ? Boolean(loose) : moving.has(link.to);
    const corners = Boolean(first && second && link.via);
    if (!loose && !corners && !(turns && ((first && link.fromSide) || (second && link.toSide)))) continue;
    source = rewriteLink(source, map, link.id, (was) => ({
      ...was,
      ...(loose && { to: place(link.toPoint!) }),
      ...(corners && { via: link.via!.map(place) }),
      fromSide: turned(was.fromSide, first),
      toSide: turned(was.toSide, second),
      // Along a side that has turned, the old offset means nothing.
      ...(turns && first && { fromAt: undefined }),
      ...(turns && second && { toAt: undefined }),
    }));
  }
  return source;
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

const documentOf = (source: string): Document => Effect.runSync(parseDocument(source));

/** Moves a node's statement, with its block, into another container. */
const rehome = (source: string, id: string, parent: string | undefined): string => {
  const document = documentOf(source);
  const node = document.nodes.find((n) => n.id.text === id)!;
  const [from, to] = [lineStart(source, node.type.start), lineEnd(source, endOf(node))];
  const indent = indentOf(source, node.type.start);
  const lines = source
    .slice(from, to)
    .split(/\r?\n/)
    .map((line) => (line.startsWith(indent) ? line.slice(indent.length) : line));
  // Both at once: in between, links would name a node that isn't there.
  return apply(source, [cut(source, from, to), ...insert(source, document, parent, lines)]);
};

/** The node's attributes with its place, size, turn and other platforms written as `values` says. */
const restate = (
  source: string,
  node: NodeStatement,
  values: Readonly<Record<string, string | undefined>>,
): Change[] => {
  const left = new Map(Object.entries(values).filter(([, value]) => value !== undefined));
  const take = (name: string) => {
    const value = left.get(name);
    left.delete(name);
    return value === undefined ? [] : [`${name}: ${value}`];
  };
  const kept = node.attributes.flatMap(({ key, value }) => {
    if (isPlacing(key.text)) return take("at");
    if (Object.hasOwn(values, key.text)) return take(key.text);
    return [source.slice(key.start, (value ?? key).end)];
  });
  const next = [...kept, ...[...left.keys()].flatMap(take)].join(", ");
  const { brackets, label, id } = node;
  const after = (label ?? id).end;
  if (!brackets) return next ? [{ start: after, end: after, text: ` [${next}]` }] : [];
  if (!next) return [{ start: after, end: brackets.end, text: "" }];
  return brackets.text === `[${next}]` ? [] : [{ start: brackets.start, end: brackets.end, text: `[${next}]` }];
};

/** Writes every node's place, size and turn, and if `shared`, its other platforms; `also-in` goes otherwise. */
const describeAll = (source: string, wanted: ReadonlyMap<string, Item>, shared: boolean): string =>
  apply(
    source,
    documentOf(source).nodes.flatMap((node) => {
      const item = wanted.get(node.id.text);
      if (!item) return [];
      const parent = item.parent === undefined ? undefined : wanted.get(item.parent)!;
      // From the parent's corner, as it was before the parent was turned.
      const local = parent
        ? turnRect(
            { x: item.x - parent.x, y: item.y - parent.y, width: item.width, depth: item.depth },
            parent,
            4 - parent.turns,
          )
        : item;
      const own = turnSize(item, item.turns);
      const turns = (item.turns - (parent?.turns ?? 0) + 4) % 4;
      return restate(source, node, {
        at: `${local.x},${local.y}`,
        // An object's size is written only when it isn't its type's.
        size:
          item.platform || (item.natural && (own.width !== item.natural.width || own.depth !== item.natural.depth))
            ? `${own.width}x${own.depth}`
            : undefined,
        rotate: turns ? `${turns * 90}` : undefined,
        "also-in": shared && item.alsoIn.length ? item.alsoIn.join(" ") : undefined,
      });
    }),
  );

/**
 * The Source rewritten to say where `items` are: each node in its container,
 * with `at`, and `size` for a platform, so that nothing is left to move by itself.
 */
const write = (source: string, items: readonly Item[]): string => {
  const wanted = new Map(items.map((item) => [item.id, item]));
  // `at` first: a side such as `right-of` can't survive its neighbour moving house.
  source = describeAll(source, wanted, false);
  for (;;) {
    const { nodes } = documentOf(source);
    const pending = nodes.filter((n) => wanted.has(n.id.text) && wanted.get(n.id.text)!.parent !== n.parent);
    if (!pending.length) return describeAll(source, wanted, true);
    const inside = (id: string | undefined, of: string): boolean =>
      id !== undefined && (id === of || inside(nodes.find((n) => n.id.text === id)!.parent, of));
    // A node can't move into its own block: whatever is there leaves first.
    const next = pending.find((n) => !inside(wanted.get(n.id.text)!.parent, n.id.text))!;
    source = rehome(source, next.id.text, wanted.get(next.id.text)!.parent);
  }
};

/** Shifts what has moved clear of other objects, then works out who is on what. */
const drop = (items: readonly Item[], moving: ReadonlySet<string>): Item[] => {
  const { x, y } = clearShift(items, moving);
  return settle(shifted(items, moving, x, y));
};

const move = (source: string, map: MarinerMap, { id, dx, dy, also = [] }: NodeMove): string => {
  const items = itemsOf(map);
  if (!items.some((item) => item.id === id) || (dx === 0 && dy === 0)) return source;
  const moving = new Set([id, ...also].flatMap((one) => [...subtree(items, one)]));
  const next = drop(shifted(items, moving, dx, dy), moving);
  const same = next.every((item, i) => item.x === items[i]!.x && item.y === items[i]!.y);
  if (same) return source;
  const [was, now] = [items.find((item) => item.id === id)!, next.find((item) => item.id === id)!];
  source = carry(source, map, items, moving, ({ x, y }) => ({ x: x + now.x - was.x, y: y + now.y - was.y }));
  return write(source, next);
};

const resize = (source: string, map: MarinerMap, { id, side, by }: NodeResize): string => {
  const items = itemsOf(map);
  if (!items.some((item) => item.id === id && item.platform)) return source;
  const next = resized(items, id, side, by);
  const same = next.every((item, i) => item.width === items[i]!.width && item.depth === items[i]!.depth);
  return same ? source : write(source, settle(next));
};

/** The smallest and largest an object can be across. */
const SCALE = { least: 2, most: 64 };

const scale = (source: string, map: MarinerMap, { id, by }: NodeScale): string => {
  const items = itemsOf(map);
  const item = items.find((one) => one.id === id);
  if (!item?.natural || item.platform) return source;
  const own = turnSize(item, item.turns);
  const width = own.width + by;
  // A step that would go too far is not taken, so that sizes stay a whole number of steps apart.
  if (by === 0 || width < SCALE.least || width > SCALE.most) return source;
  const depth = Math.max(1, Math.round((width * item.natural.depth) / item.natural.width));
  const next = turnSize({ width, depth }, item.turns);
  // Grows about its middle.
  const resizedItem = {
    ...item,
    ...next,
    x: item.x - Math.round((next.width - item.width) / 2),
    y: item.y - Math.round((next.depth - item.depth) / 2),
  };
  return write(
    source,
    drop(
      items.map((one) => (one.id === id ? resizedItem : one)),
      new Set([id]),
    ),
  );
};

const rotate = (source: string, map: MarinerMap, { id, by }: NodeTurn): string => {
  const items = itemsOf(map);
  if (!items.some((item) => item.id === id)) return source;
  const moving = subtree(items, id);
  const next = drop(turnedBy(items, id, by / 90), moving);
  const [was, now] = [items.find((item) => item.id === id)!, next.find((item) => item.id === id)!];
  const place = (p: Point) => {
    const spot = turnRect({ x: p.x - was.x, y: p.y - was.y, width: 0, depth: 0 }, was, by / 90);
    return { x: now.x + spot.x, y: now.y + spot.y };
  };
  return write(carry(source, map, items, moving, place, by / 90), next);
};

const add = (source: string, map: MarinerMap, { entity, parent, at }: Edit & { type: "add" }): string => {
  const ids = new Set(documentOf(source).nodes.map(({ id }) => id.text));
  let n = 1;
  while (ids.has(`${entity}${n}`)) n++;
  const id = `${entity}${n}`;
  const items = itemsOf(map);
  const type = getEntityType(entity);
  const size = type?.size ?? { width: 0, depth: 0 };
  const container = items.find((item) => item.id === parent);
  // Nowhere asked for: the container's corner, or right of everything.
  const spot =
    at ??
    (container
      ? { x: container.x + 1, y: container.y + 1 }
      : { x: Math.max(0, ...items.map((item) => item.x + item.width + 4)), y: 0 });
  const item: Item = {
    id,
    alsoIn: [],
    ...spot,
    width: size.width,
    depth: size.depth,
    turns: 0,
    platform: Boolean(type?.platform),
    closed: false,
  };
  let all = [...items, item];
  if (!at && container) {
    // Told only which platform: it grows if there is no room left on it.
    const { x, y } = clearShift(all, new Set([id]));
    const [right, bottom] = [item.x + x + item.width + 1, item.y + y + item.depth + 1];
    all = all.map((one) =>
      one.id === parent
        ? {
            ...one,
            platform: true,
            width: Math.max(one.width, right - one.x),
            depth: Math.max(one.depth, bottom - one.y),
          }
        : one,
    );
  }
  const next = drop(all, new Set([id]));
  const home = next.find((one) => one.id === id)!.parent;
  return write(apply(source, insert(source, documentOf(source), home, [`${entity} ${id}`])), next);
};

/** The gap, in units, between an object and its copy. */
const COPY_GAP = 2;

/** A copy of an object, written after it with the same statement, two units to its right. Platforms and nodes with contents aren't copied. */
const duplicate = (source: string, map: MarinerMap, { id }: Edit & { type: "duplicate" }): string => {
  const items = itemsOf(map);
  const item = items.find((one) => one.id === id);
  const { nodes } = documentOf(source);
  const node = nodes.find((one) => one.id.text === id);
  if (!item || !node || item.platform || node.braces) return source;
  const taken = new Set(nodes.map(({ id: one }) => one.text));
  let n = 1;
  while (taken.has(`${node.type.text}${n}`)) n++;
  const copyId = `${node.type.text}${n}`;
  const statement = source.slice(node.type.start, node.id.start) + copyId + source.slice(node.id.end, endOf(node));
  const copy: Item = { ...item, id: copyId, x: item.x + item.width + COPY_GAP, alsoIn: [...item.alsoIn] };
  // Exactly where it is asked for, unless another object is already there.
  const overlaps = items.some(
    (one) =>
      !one.platform &&
      copy.x < one.x + one.width &&
      one.x < copy.x + copy.width &&
      copy.y < one.y + one.depth &&
      one.y < copy.y + copy.depth,
  );
  const next = overlaps ? drop([...items, copy], new Set([copyId])) : settle([...items, copy]);
  const indent = indentOf(source, node.type.start);
  return write(apply(source, [lineAfter(source, endOf(node), `${indent}${statement}`)]), next);
};

const deleteNode = (source: string, map: MarinerMap, id: string): string => {
  let items = itemsOf(map);
  if (!items.some((item) => item.id === id)) return source;
  const doomed = subtree(items, id);
  // What also stands on a platform that stays moves over to it.
  items = items.map((item) => {
    const alsoIn = item.alsoIn.filter((other) => !doomed.has(other));
    if (!doomed.has(item.id) || item.id === id || !alsoIn.length) return { ...item, alsoIn };
    doomed.delete(item.id);
    return { ...item, parent: alsoIn[0]!, alsoIn: alsoIn.slice(1) };
  });
  const staying = items.filter((item) => !doomed.has(item.id));
  source = write(source, staying);

  const { nodes, links } = documentOf(source);
  const node = nodes.find((n) => n.id.text === id)!;
  const [first, last] = [node.type.start, endOf(node)];
  const inBlock = (at: number) => at > first && at < last;
  const dead = links.filter(({ from, to }) => doomed.has(from.text) || doomed.has(to?.text ?? ""));
  // Links between other nodes may be written inside the block: they stay.
  const kept = links
    .filter((link) => inBlock(link.from.start) && !dead.includes(link))
    .map(({ from }) => indentOf(source, first) + source.slice(from.start, lineEnd(source, from.start)));
  const changes = [cut(source, first, last, kept)];
  for (const { from } of dead) if (!inBlock(from.start)) changes.push(cut(source, from.start, from.start));
  return apply(source, changes);
};

/** One node at a time, each from the text and Map the one before it left. */
const deleteNodes = (source: string, map: MarinerMap, ids: readonly string[]): string => {
  for (const id of ids) {
    source = deleteNode(source, map, id);
    const left = new Map(documentOf(source).nodes.map((node) => [node.id.text, node]));
    const nodes = map.nodes.flatMap((node) => {
      const written = left.get(node.id);
      if (!written) return [];
      const { parent: _, alsoIn: __, ...rest } = node;
      const also = written.alsoIn?.map((token) => token.text);
      return [
        { ...rest, ...(written.parent !== undefined && { parent: written.parent }), ...(also && { alsoIn: also }) },
      ];
    });
    map = { ...map, nodes };
  }
  return source;
};

/** The indices in the Map of the links a delete leaves: not removed, and not on a removed node. */
const survivorsOf = (map: MarinerMap, ids: ReadonlySet<string>, doomed: ReadonlySet<string>): number[] =>
  map.links.flatMap((link, index) =>
    ids.has(link.id) ||
    (link.from !== undefined && doomed.has(link.from)) ||
    (link.to !== undefined && doomed.has(link.to))
      ? []
      : [index],
  );

/**
 * Writes `[id: ...]` on each surviving link whose id the text would now give it differently, so that
 * a delete renumbers nothing. Run after `referencesHold`, which has checked the text parses.
 */
const keepIds = (text: string, map: MarinerMap, survivors: readonly number[]): string => {
  const { links } = documentOf(text);
  const now = connectionsOf(links).ids;
  return writeIds(
    text,
    links.map((_, at) => {
      const id = map.links[survivors[at]!]!.id;
      return now[at] === id ? undefined : id;
    }),
  );
};

/** Writes `[id: ...]` on each link of `text` that `ids` gives one for, one entry per link, leaving the rest of its line as typed. */
const writeIds = (text: string, ids: readonly (string | undefined)[]): string => {
  const { links } = documentOf(text);
  return apply(
    text,
    links.flatMap((statement, at) => {
      const id = ids[at];
      if (id === undefined) return [];
      const was = writtenIn(text, statement);
      return linkChanges(text, statement, was, { ...was, id });
    }),
  );
};

/**
 * Writes `[id: ...]` on each connection that has none, numbered as `connectionsOf` gives it, so the id it
 * has now is the one it keeps when a connection is typed in above it later. Text that doesn't parse is
 * returned as it is.
 */
export const pinConnectionIds = (text: string): string => {
  let links: Document["links"];
  try {
    ({ links } = documentOf(text));
  } catch (thrown) {
    if (thrown instanceof ParseError) return text;
    throw thrown;
  }
  const { ids } = connectionsOf(links);
  return writeIds(
    text,
    links.map((statement, at) => (statement.id === undefined ? ids[at] : undefined)),
  );
};

/**
 * Throws if a connection that survives a delete would be named by a different connection than before: a
 * reference like `2@1` counts the roots, so removing root 1 would otherwise silently move it. Ends that
 * named a removed connection are exempt, since those are the loose ends the delete leaves behind.
 */
const referencesHold = (
  before: string,
  after: string,
  map: MarinerMap,
  ids: ReadonlySet<string>,
  doomed: ReadonlySet<string>,
) => {
  const survivors = survivorsOf(map, ids, doomed);
  const was = connectionsOf(documentOf(before).links);
  let now: ReturnType<typeof connectionsOf>;
  try {
    now = connectionsOf(documentOf(after).links);
  } catch (thrown) {
    // A reference to a connection that is no longer there: the parser names it.
    if (thrown instanceof ParseError) throw new EditError(`The delete would break a reference: ${thrown.message}`);
    throw thrown;
  }
  if (now.from.length !== survivors.length) throw new EditError("The delete would leave a reference unclear");
  survivors.forEach((index, at) => {
    const link = map.links[index]!;
    for (const [end, named, wasAt, nowAt] of [
      ["from", link.from, was.from[index], now.from[at]],
      ["to", link.to, was.to[index], now.to[at]],
    ] as const) {
      if (named === undefined || ids.has(named) || wasAt === undefined) continue;
      if (nowAt === undefined || survivors[nowAt] !== wasAt)
        throw new EditError(`The delete would change what "${named}" refers to in "${link.id}" (${end})`);
    }
  });
};

/**
 * Removes Nodes and Links by id, which no two of them share. A Map link's id counts the statements
 * between the same pair, so every Link goes first, found against the Map as it was.
 */
const deleteElements = (source: string, map: MarinerMap, ids: ReadonlySet<string>): string => {
  const before = source;
  const linkIds = new Set(map.links.map((link) => link.id));
  const gone = (id: string | undefined) => id !== undefined && linkIds.has(id) && ids.has(id);
  // A branch whose parent goes keeps its route from the point it left the parent, and a merge keeps
  // its route to the point it reached the line: each becomes a loose end there, under the id it had.
  source = map.links
    .filter((link) => !ids.has(link.id) && (gone(link.from) || gone(link.to)))
    .reduce(
      (text, link) =>
        rewriteLink(text, map, link.id, (was) => ({
          ...was,
          // A branch's id is its parent's, so it is written to keep the id it had.
          ...(gone(link.from) && { id: link.id, from: `${link.path[0]!.x},${link.path[0]!.y}` }),
          ...(gone(link.to) && { to: link.path.at(-1)! }),
        })),
      source,
    );
  const { links } = documentOf(source);
  const cuts = links
    .filter((_, index) => ids.has(map.links[index]?.id ?? ""))
    .map(({ from }) => cut(source, from.start, from.start));
  const nodeIds = [...ids].filter((id) => !linkIds.has(id));
  const items = itemsOf(map);
  const doomed = new Set(nodeIds.flatMap((id) => [...subtree(items, id)]));
  const next = deleteNodes(apply(source, cuts), map, nodeIds);
  referencesHold(before, next, map, ids, doomed);
  return keepIds(next, map, survivorsOf(map, ids, doomed));
};

const saveCamera = (source: string, { header }: Document, camera: Camera): Change => {
  const value = cameraText(camera);
  if (header?.camera) return { start: header.camera.start, end: header.camera.end, text: value };
  if (header) {
    const { end } = header;
    const empty = source[end - 1] === "{";
    const entry = settingText(CAMERA, value);
    return { start: end, end, text: empty ? ` ${entry} ` : `, ${entry}` };
  }
  const newline = source.includes("\r\n") ? "\r\n" : "\n";
  return { start: 0, end: 0, text: `%%{ ${settingText(CAMERA, value)} }%%${newline}` };
};

/** Changes only what is asked, so that the rest of the header stays as typed. */
const labelDefaults = (
  source: string,
  { header }: Document,
  { key, value }: Edit & { type: "label-defaults" },
): Change[] => {
  const problem = key && value && lookProblem(key, value);
  if (problem) throw new EditError(problem);
  const names: readonly string[] = key ? [LOOK_ATTRIBUTES[key]] : LABEL_SETTINGS;
  const added = key && value ? settingText(names[0]!, value) : "";
  if (!header)
    return added ? [{ start: 0, end: 0, text: `%%{ ${added} }%%${source.includes("\r\n") ? "\r\n" : "\n"}` }] : [];
  const { entries, end, span } = header;
  if (added) {
    const written = entries.find(({ name }) => name === names[0]);
    if (written) return [{ start: written.value.start, end: written.value.end, text: value }];
    return [{ start: end, end, text: entries.length ? `, ${added}` : ` ${added} ` }];
  }
  const gone = (index: number) => names.includes(entries[index]!.name);
  if (!entries.some((_, index) => gone(index))) return [];
  const spans = entries.map((entry) => ({ start: entry.start, end: entry.value.end }));
  if (!entries.every((_, index) => gone(index))) return without(spans, gone);
  // An emptied header takes its line with it.
  const newline = /^\r?\n/.exec(source.slice(span.end));
  return [{ start: span.start, end: span.end + (newline?.[0].length ?? 0), text: "" }];
};

const clearLabelStyles = (source: string, map: MarinerMap, { nodes }: Document): string => {
  let next = apply(
    source,
    nodes.flatMap((node) => unstyled(source, node)),
  );
  for (const { id, look } of map.links) {
    if (!look || Object.keys(look).every((key) => key === "href")) continue;
    next = rewriteLink(next, map, id, ({ look: written = {}, ...rest }) => {
      const href = written[LOOK_ATTRIBUTES.href];
      return { ...rest, ...(href && { look: { [LOOK_ATTRIBUTES.href]: href } }) };
    });
  }
  return next;
};

const saveView = (
  source: string,
  document: Document,
  { camera, collapsed }: Edit & { type: "save-view" },
): Change[] => {
  const changes = [saveCamera(source, document, camera)];
  for (const node of document.nodes) {
    if (collapsed.includes(node.id.text) === isCollapsed(node)) continue;
    changes.push(...setFlag(source, node, "collapsed", !isCollapsed(node)));
  }
  return changes;
};

/**
 * Where an element is written: a node's statement with its block, followed by
 * those of the objects it shares with another platform, or a link's line. `map`
 * is the Map laid out from this `source`.
 */
export const sourceSpans = (
  source: string,
  map: MarinerMap,
  { kind, id }: ElementRef,
): { start: number; end: number }[] => {
  const { nodes, links } = documentOf(source);
  if (kind === "link") {
    const link = links[map.links.findIndex((one) => one.id === id)];
    return link ? [{ start: link.from.start, end: lineEnd(source, link.from.start) }] : [];
  }
  const spanOf = (node: NodeStatement) => ({ start: node.type.start, end: lineEnd(source, endOf(node)) });
  const node = nodes.find((one) => one.id.text === id);
  if (!node) return [];
  return [node, ...nodes.filter((other) => other.alsoIn?.some((token) => token.text === id))].map(spanOf);
};

const edited = (source: string, map: MarinerMap, edit: Edit): string => {
  const document = documentOf(source);
  switch (edit.type) {
    case "move":
      return move(source, map, edit);
    case "resize":
      return resize(source, map, edit);
    case "scale":
      return scale(source, map, edit);
    case "rotate":
      return rotate(source, map, edit);
    case "add":
      return add(source, map, edit);
    case "duplicate":
      return duplicate(source, map, edit);
    case "link":
      return connect(source, map, edit);
    case "reshape":
      return reshape(source, map, edit);
    case "restyle":
      return restyle(source, map, edit);
    case "paint": {
      const painted = document.nodes.filter(({ id }) => edit.ids.includes(id.text));
      const { colors } = edit;
      const changes = painted.flatMap((node) =>
        colors
          ? paintChanges(node, colors, edit.opacity)
          : propertyChanges(source, document, node, { type: "reset-style", id: node.id.text }),
      );
      return apply(source, changes);
    }
    case "look":
      if (edit.kind === "link") return relook(source, map, edit);
      break;
    case "label-defaults":
      return apply(source, labelDefaults(source, document, edit));
    case "clear-label-styles":
      return clearLabelStyles(source, map, document);
    case "save-view":
      return apply(source, saveView(source, document, edit));
    case "delete":
      return deleteElements(source, map, new Set([edit.id, ...(edit.also ?? [])]));
  }
  const node = document.nodes.find(({ id }) => id.text === edit.id);
  return node ? apply(source, propertyChanges(source, document, node, edit)) : source;
};

/**
 * The Source with `edit` made to it. `map` is the Map on screen, laid out from
 * this `source`; the edit is in its terms. Returns the Source unchanged if there
 * is nothing to do. Throws a `ParseError` if the Source doesn't parse, or if the
 * edited one wouldn't, and an `EditError` for an edit that can't be made.
 */
export const editSource = (source: string, map: MarinerMap, edit: Edit): string => {
  const next = edited(source, map, edit);
  // E.g. an icon slot or colour role the type doesn't have.
  documentOf(next);
  return next;
};

/**
 * What to give `parse` as `previous` for the text `edit` made: `map`, but with a
 * renamed node under its new id, so that it stays where it was.
 */
export const previousFor = (map: MarinerMap, edit: Edit): MarinerMap => {
  if (edit.type !== "rename") return map;
  const renamed = (id: string) => (id === edit.id ? edit.to : id);
  const next: MarinerMap = {
    ...map,
    nodes: map.nodes.map((node) => ({
      ...node,
      id: renamed(node.id),
      ...(node.parent !== undefined && { parent: renamed(node.parent) }),
      ...(node.alsoIn && { alsoIn: node.alsoIn.map(renamed) }),
    })),
    links: map.links.map((link) => ({
      ...link,
      ...(link.from !== undefined && { from: renamed(link.from) }),
      ...(link.to !== undefined && { to: renamed(link.to) }),
    })),
  };
  const { nudges, shifts, anchors } = memoryOf(map);
  const rekey = <T>(entries: ReadonlyMap<string, T>) =>
    new Map([...entries].map(([id, value]) => [renamed(id), value]));
  remember(next, { nudges: rekey(nudges), shifts: rekey(shifts), anchors: rekey(anchors) });
  return next;
};
