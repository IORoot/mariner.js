import type { TopLabelKey } from "./map.ts";
/**
 * The text-edit engine: an edit made in the view becomes a small change to the
 * Source that leaves the user's formatting and comments alone. With Levels, an
 * edit is made to the Source as one Layer reads, every other line stood in for,
 * and the whole text is put back together.
 */
import { leads, LOOK_ATTRIBUTES, lookKey, lookProblem, writeLabel, writtenLook } from "./look.ts";
import { Effect } from "effect";
import { everyElement, FIRST_LAYER, type MapLink, type MapNode, type MarinerMap } from "./map.ts";
import { EditError, ParseError } from "./errors.ts";
import { layerMap, memoryOf, remember } from "./parse.ts";
import { blocksOf, parseLevels, slice } from "./levels.ts";
import { gapsOf, HIDDEN, hiddenAt, masked, moveLine, unmasked } from "./mask.ts";
import { parseDocument } from "./parser.ts";
import type { Change, Edit, NodePlace } from "./edit-types.ts";
import { checkId, propertyChanges } from "./properties.ts";

export type { Change, Edit };
import {
  spaceStart,
  CAMERA,
  cameraText,
  hundredths,
  isCollapsed,
  isPlacing,
  LABEL_SETTINGS,
  TOP_LABEL,
  topLabelProblem,
  linkAttributeChanges,
  type LinkValues,
  MAX_REACH,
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
  NODE_SIDES,
  type NodeMove,
  type NodeResize,
  type NodeScale,
  type NodeSide,
  type NodeTurn,
} from "./renderer.ts";
import type { LayerRef } from "./view.ts";
import { type Point, sidePoint } from "./lines.ts";
import { turnRect, turnSize } from "./turn.ts";
import { getEntityType, isWordsType } from "./entities.ts";
import type { Document, LinkOperator, LinkStatement, NodeStatement } from "./syntax.ts";
import {
  clearShift,
  type Item,
  itemsOf,
  LARGEST,
  resized,
  settle,
  shifted,
  SMALLEST,
  subtree,
  turnedBy,
} from "./world.ts";

/** Changes mustn't overlap. Insertions at one spot go in the order given, ahead of a change that starts there. */
const apply = (source: string, changes: readonly Change[]) => {
  let done = 0;
  let result = "";
  for (const { start, end, text } of [...changes].sort((a, b) => a.start - b.start || a.end - b.end)) {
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
    // Inside a Level they are indented, so follow suit; a diagram without Levels is written as it always was.
    const indent = last && source.includes(HIDDEN) ? indentOf(source, last.type.start) : "";
    return [last ? lineAfter(source, endOf(last), written(indent)) : lastLine(source, written(""))];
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
    outlineColor,
    outlineOpacity,
    trafficWidth,
    arrowheads,
    startHead,
    endHead,
    startHeadColor,
    endHeadColor,
    arrowSize,
    startHeadSize,
    endHeadSize,
    line,
    outline,
    thickness,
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
  outlineColor: outlineColor?.text,
  outlineOpacity: outlineOpacity?.text,
  trafficWidth,
  arrowheads,
  startHead,
  endHead,
  startHeadColor: startHeadColor?.text,
  endHeadColor: endHeadColor?.text,
  arrowSize,
  startHeadSize,
  endHeadSize,
  line,
  outline,
  thickness,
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

/** The changes that take a link statement from `was` to `next`, each touching only its own part. */
const linkChanges = (source: string, statement: LinkStatement, was: Written, next: Written): Change[] => {
  const changes: Change[] = [];
  if (next.from !== was.from) changes.push(replace(statement.from, next.from));
  if (next.operator !== was.operator) changes.push(replace(statement.operator, next.operator));
  const target = statement.to ?? statement.pointAt!;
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

/** The next `connectionN` that no node or line of the Map has, and that isn't `elsewhere`. */
const nextConnection = (map: MarinerMap, elsewhere: ReadonlySet<string>) => {
  const taken = new Set([...everyElement(map).map(({ id }) => id), ...elsewhere]);
  let n = 1;
  while (taken.has(`connection${n}`)) n++;
  return `connection${n}`;
};

const connect = (
  source: string,
  map: MarinerMap,
  { from, fromSide, to, toSide, operator, color }: Edit & { type: "link" },
  elsewhere: ReadonlySet<string>,
): string => {
  const ground = typeof from !== "string" && typeof to !== "string";
  if (fromSide || toSide || typeof to !== "string" || typeof from !== "string") source = pinned(source, map);
  const { links } = documentOf(source);
  const id = ground ? nextConnection(map, elsewhere) : undefined;
  const statement = writeLink({
    from: typeof from === "string" ? from : `${from.x},${from.y}`,
    operator,
    to,
    id,
    fromSide,
    toSide,
    ...(color && { color }),
  });
  const last = links.at(-1);
  if (!last) return apply(source, [lastLine(source, statement)]);
  const indent = indentOf(source, last.from.start);
  return apply(source, [lineAfter(source, last.from.start, `${indent}${statement}`)]);
};

const reshape = (
  source: string,
  map: MarinerMap,
  { id, from, fromSide, fromAt, to, toSide, toAt, via }: LinkShape,
): string =>
  rewriteLink(pinned(source, map), map, id, (was) => ({
    ...was,
    ...(from !== undefined && { from: targetText(from) }),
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
  {
    id,
    operator,
    label,
    color,
    traffic,
    trafficColor,
    trafficOpacity,
    outlineColor,
    outlineOpacity,
    trafficWidth,
    arrowheads,
    startHead,
    endHead,
    startHeadColor,
    endHeadColor,
    arrowSize,
    startHeadSize,
    endHeadSize,
    line,
    outline,
    thickness,
  }: Edit & {
    type: "restyle";
  },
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
      ...(trafficWidth !== undefined && { trafficWidth: trafficWidth === "" ? undefined : trafficWidth }),
      ...(outlineColor !== undefined && { outlineColor: outlineColor || undefined }),
      ...(outlineOpacity !== undefined && {
        outlineOpacity: outlineOpacity === "" ? undefined : hundredths(outlineOpacity),
      }),
      // Each property is its own: changing one leaves the others as they were.
      ...(arrowheads !== undefined && { arrowheads: arrowheads || undefined }),
      ...(startHead !== undefined && { startHead: startHead || undefined }),
      ...(endHead !== undefined && { endHead: endHead || undefined }),
      ...(startHeadColor !== undefined && { startHeadColor: startHeadColor || undefined }),
      ...(endHeadColor !== undefined && { endHeadColor: endHeadColor || undefined }),
      ...(arrowSize !== undefined && { arrowSize: arrowSize || undefined }),
      ...(startHeadSize !== undefined && { startHeadSize: startHeadSize || undefined }),
      ...(endHeadSize !== undefined && { endHeadSize: endHeadSize || undefined }),
      ...(line !== undefined && { line: line || undefined }),
      ...(outline !== undefined && { outline: outline || undefined }),
      ...(thickness !== undefined && { thickness: thickness || undefined }),
    };
  });
};

const relook = (source: string, map: MarinerMap, { id, key, value }: Edit & { type: "look" }): string => {
  if (key) value = writtenLook(key, value);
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

/** A Link touching what has moved finds its own Route again, and its loose end goes along. */
const arrange = (
  source: string,
  map: MarinerMap,
  { places, keepSides }: { readonly places: readonly NodePlace[]; readonly keepSides?: boolean },
): string => {
  const items = itemsOf(map);
  const placed = new Map(places.map((place) => [place.id, place]));
  const by = new Map(
    items.flatMap(({ id, x, y }) => {
      const now = placed.get(id);
      return now && (now.x !== x || now.y !== y) ? [[id, { x: now.x - x, y: now.y - y }] as const] : [];
    }),
  );
  const { links } = documentOf(source);
  const changes = map.links.flatMap(({ from, fromPoint, to, toPoint }, i) => {
    const [first, second] = [by.get(from ?? ""), by.get(to ?? "")];
    if (!first && !second) return [];
    const was = writtenIn(source, links[i]!);
    const next: Written = {
      ...was,
      ...(first && toPoint && { to: { x: toPoint.x + first.x, y: toPoint.y + first.y } }),
      ...(second && fromPoint && { from: `${fromPoint.x + second.x},${fromPoint.y + second.y}` }),
      ...(!keepSides && { fromSide: undefined, toSide: undefined }),
      fromAt: undefined,
      toAt: undefined,
      via: undefined,
    };
    return linkChanges(source, links[i]!, was, next);
  });
  if (!placed.size) return source;
  return write(
    apply(source, changes),
    items.map((item) => ({ ...item, ...placed.get(item.id) })),
  );
};

const resize = (source: string, map: MarinerMap, { id, side, by }: NodeResize): string => {
  const items = itemsOf(map);
  if (!items.some((item) => item.id === id && (item.platform || item.flat))) return source;
  const next = resized(items, id, side, by);
  const same = next.every((item, i) => item.width === items[i]!.width && item.depth === items[i]!.depth);
  return same ? source : write(source, settle(next));
};

const scale = (source: string, map: MarinerMap, { id, by }: NodeScale): string => {
  const items = itemsOf(map);
  const item = items.find((one) => one.id === id);
  if (!item?.natural || item.platform) return source;
  const own = turnSize(item, item.turns);
  const width = own.width + by;
  // A step that would go too far is not taken, so that sizes stay a whole number of steps apart.
  if (by === 0 || width < SMALLEST || width > LARGEST) return source;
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

const add = (
  source: string,
  map: MarinerMap,
  { entity, parent, at }: Edit & { type: "add" },
  elsewhere: ReadonlySet<string>,
): string => {
  const ids = new Set([...elsewhere, ...documentOf(source).nodes.map(({ id }) => id.text)]);
  let n = 1;
  while (ids.has(`${entity}${n}`)) n++;
  const id = `${entity}${n}`;
  const items = itemsOf(map);
  const type = getEntityType(entity);
  const size = type?.size ?? { width: 0, depth: 0 };
  const container = items.find((item) => item.id === parent);
  const holder = map.nodes.find((node) => node.id === parent)?.type;
  // What holds others takes what is dropped on it, though it is no platform until the first is in it, and is
  // drawn no larger than its contents after that. Where there is no room at that spot, it goes where there is.
  if (at && container && holder && getEntityType(holder)?.holds) {
    const spot: Item = { id, alsoIn: [], ...at, ...size, turns: 0, platform: false, closed: false };
    const shift = clearShift([...items, spot], new Set([id]));
    const inside =
      at.x > container.x &&
      at.y > container.y &&
      at.x + size.width < container.x + container.width &&
      at.y + size.depth < container.y + container.depth;
    if (!container.platform || !inside || shift.x || shift.y) at = undefined;
  }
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
    const { x, y } = clearShift(all, new Set([id]), true);
    const [right, bottom] = [item.x + x + item.width + 1, item.y + y + item.depth + 1];
    all = shifted(all, new Set([id]), x, y).map((one) =>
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
  return write(
    apply(
      source,
      insert(source, documentOf(source), home, [`${entity} ${id}${isWordsType(type) ? ` "${type.words}"` : ""}`]),
    ),
    next,
  );
};

/** The gap, in units, between an object and its copy. */
const COPY_GAP = 2;

/** The middle of a node on the ground. */
const centre = ({ position, size }: MapNode): Point => ({
  x: position.x + size.width / 2,
  y: position.y + size.depth / 2,
});

/** The side of a node facing a point, as a line to that point would leave it. */
const sideToward = (node: MapNode, point: Point): NodeSide => {
  const c = centre(node);
  const [dx, dy] = [point.x - c.x, point.y - c.y];
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? "right" : "left";
  return dy >= 0 ? "bottom" : "top";
};

/** A copy of a connection, written after it with the same style and label, offset two units from it. Ends on nodes stay on those nodes, moved two units along their side. */
const duplicateLink = (source: string, map: MarinerMap, link: MapLink, elsewhere: ReadonlySet<string>): string => {
  const statement = documentOf(source).links[map.links.indexOf(link)];
  if (!statement) return source;
  const offset = (point: Point): Point => ({ x: point.x + COPY_GAP, y: point.y });
  const nodeNamed = (id: string | undefined) => map.nodes.find((node) => node.id === id);
  /** Where an attached end of the copy sits: two units along its side from the original, or back if that runs off it. */
  const shifted = (node: MapNode, side: NodeSide, at: number | undefined) => {
    const length = side === "left" || side === "right" ? node.size.depth : node.size.width;
    const was = at ?? Math.floor(length / 2);
    const next = was + COPY_GAP <= length ? was + COPY_GAP : was - COPY_GAP;
    return { side, at: Math.max(0, next) };
  };
  const was = writtenIn(source, statement);
  const fromNode = nodeNamed(link.from);
  const toNode = nodeNamed(link.to);
  const fromEnd = fromNode && (toNode ? centre(toNode) : link.toPoint);
  const toEnd = toNode && (fromNode ? centre(fromNode) : link.fromPoint);
  const fromAttached =
    fromNode && fromEnd ? shifted(fromNode, link.fromSide ?? sideToward(fromNode, fromEnd), link.fromAt) : undefined;
  const toAttached = toNode && toEnd ? shifted(toNode, link.toSide ?? sideToward(toNode, toEnd), link.toAt) : undefined;
  const copy: Written = {
    ...was,
    id: nextConnection(map, elsewhere),
    from: link.fromPoint ? `${link.fromPoint.x + COPY_GAP},${link.fromPoint.y}` : was.from,
    to: link.toPoint ? offset(link.toPoint) : was.to,
    via: was.via?.map(offset),
    ...(fromAttached && { fromSide: fromAttached.side, fromAt: fromAttached.at }),
    ...(toAttached && { toSide: toAttached.side, toAt: toAttached.at }),
  };
  const indent = indentOf(source, statement.from.start);
  return apply(source, [lineAfter(source, statement.from.start, `${indent}${writeLink(copy)}`)]);
};

/** A copy of an object, written after it with the same statement, two units to its right. Platforms and nodes with contents aren't copied. */
const duplicate = (
  source: string,
  map: MarinerMap,
  { id }: Edit & { type: "duplicate" },
  elsewhere: ReadonlySet<string>,
): string => {
  const link = map.links.find((one) => one.id === id);
  if (link) return duplicateLink(source, map, link, elsewhere);
  const items = itemsOf(map);
  const item = items.find((one) => one.id === id);
  const { nodes } = documentOf(source);
  const node = nodes.find((one) => one.id.text === id);
  if (!item || !node || item.platform || node.braces) return source;
  const taken = new Set([...elsewhere, ...nodes.map(({ id: one }) => one.text)]);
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
  const before = itemsOf(map);
  let items = before;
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
  // A link never goes with a node: each end on a node that goes becomes a ground point on the side it met.
  for (const link of map.links) {
    const ends = [link.from, link.to].filter((end): end is string => end !== undefined && doomed.has(end));
    if (!ends.length) continue;
    // Where the end stood: on the side the line met, or else the side of its node facing the other end, as an auto-routed line leaves it.
    const at = (end: string, side: NodeSide | undefined, other: Point) => {
      const item = before.find((one) => one.id === end)!;
      const node = map.nodes.find((one) => one.id === end)!;
      return sidePoint(item, side ?? sideToward(node, other));
    };
    // The other end as the text has it now: a node deleted earlier in this call has left a ground point behind.
    const spotOf = (end: string | Point): Point => {
      if (typeof end !== "string") return end;
      const node = map.nodes.find((one) => one.id === end);
      if (node) return centre(node);
      const [x, y] = end.split(",").map(Number) as [number, number];
      return { x, y };
    };
    source = rewriteLink(source, map, link.id, (was) => ({
      ...was,
      ...(link.from &&
        doomed.has(link.from) && {
          from: targetText(at(link.from, link.fromSide, spotOf(was.to))),
          fromSide: undefined,
          fromAt: undefined,
        }),
      ...(link.to &&
        doomed.has(link.to) && {
          to: at(link.to, link.toSide, spotOf(was.from)),
          toSide: undefined,
          toAt: undefined,
        }),
    }));
  }

  const { nodes, links } = documentOf(source);
  const node = nodes.find((n) => n.id.text === id)!;
  const [first, last] = [node.type.start, endOf(node)];
  const inBlock = (at: number) => at > first && at < last;
  // Links written inside the block stay: they are moved out to where it was.
  const kept = links
    .filter((link) => inBlock(link.from.start))
    .map(({ from }) => indentOf(source, first) + source.slice(from.start, lineEnd(source, from.start)));
  return apply(source, [cut(source, first, last, kept)]);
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

/**
 * Removes Nodes and Links by id, which no two of them share. A Map link's id counts the statements
 * between the same pair, so every Link goes first, found against the Map as it was.
 */
const deleteElements = (source: string, { links }: Document, map: MarinerMap, ids: ReadonlySet<string>): string => {
  const cuts = links
    .filter((_, index) => ids.has(map.links[index]?.id ?? ""))
    .map(({ from }) => cut(source, from.start, from.start));
  const linkIds = new Set(map.links.map((link) => link.id));
  return deleteNodes(
    apply(source, cuts),
    map,
    [...ids].filter((id) => !linkIds.has(id)),
  );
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

/**
 * Writes `value` for the first of `names` in the header, or takes all of them out if it is empty. Changes only
 * what is asked, so that the rest of the header stays as typed.
 */
const headerChanges = (source: string, { header }: Document, names: readonly string[], value: string): Change[] => {
  const added = value ? settingText(names[0]!, value) : "";
  if (!header)
    return added ? [{ start: 0, end: 0, text: `%%{ ${added} }%%${source.includes("\r\n") ? "\r\n" : "\n"}` }] : [];
  const { entries, end, span } = header;
  if (added) {
    const written = entries.find(({ name }) => name === names[0]);
    // One written under its old name takes the new one.
    if (written)
      return source.startsWith(names[0]!, written.start)
        ? [{ start: written.value.start, end: written.value.end, text: value }]
        : [{ start: written.start, end: written.value.end, text: added }];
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

const topLabelDefault = (source: string, document: Document, key: TopLabelKey, value: string): Change[] => {
  const problem = value && topLabelProblem(key, value);
  if (problem) throw new EditError(problem);
  return headerChanges(source, document, [key], value);
};

const labelDefaults = (
  source: string,
  document: Document,
  { key, value }: Edit & { type: "label-defaults" },
): Change[] => {
  const written = key ? writtenLook(key, value) : "";
  const problem = key && written && lookProblem(key, written);
  if (problem) throw new EditError(problem);
  return headerChanges(source, document, key ? [LOOK_ATTRIBUTES[key]] : LABEL_SETTINGS, written);
};

const clearLabelStyles = (source: string, map: MarinerMap, { nodes }: Document): string => {
  let next = apply(
    source,
    nodes.flatMap((node) => unstyled(source, node)),
  );
  for (const { id, look } of map.links) {
    if (!look || Object.keys(look).every(leads)) continue;
    next = rewriteLink(next, map, id, ({ look: written = {}, ...rest }) => {
      const kept = Object.entries(written).filter(([attribute]) => leads(lookKey(attribute)));
      return { ...rest, ...(kept.length && { look: Object.fromEntries(kept) }) };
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
 * is the Map laid out from this `source`. With Levels, `where` says which Level
 * and Layer the element was picked on: the first of each if left out.
 */
export const sourceSpans = (
  source: string,
  map: MarinerMap,
  { kind, id }: ElementRef,
  where: LayerRef = FIRST_LAYER,
): { start: number; end: number }[] => {
  if (map.levels) {
    const lines = source.split("\n");
    const blocks = blocksOf(lines);
    const level = blocks[where.level];
    const layer = map.levels[where.level]?.layers[where.layer];
    if (!level || !layer) return [];
    // Blanked, not cut, so that what is found there is at the same place in `source`.
    const read = slice(lines, blocks[0]!.at, level, level.layers[where.layer]);
    return sourceSpans(read, layerMap(map, layer), { kind, id });
  }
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

/** What holds others and has had the last of them taken out is its type's size again: the one written was its platform's. */
const shrinkEmptied = (before: string, after: string): string => {
  const occupied = ({ nodes }: Document) =>
    new Set(nodes.flatMap(({ parent, alsoIn = [] }) => [parent, ...alsoIn.map((token) => token.text)]));
  const had = occupied(documentOf(before));
  const document = documentOf(after);
  const has = occupied(document);
  return apply(
    after,
    document.nodes.flatMap((node) => {
      const id = node.id.text;
      if (!had.has(id) || has.has(id) || !getEntityType(node.type.text)?.holds) return [];
      // `restate` drops a place that it isn't given.
      return restate(after, node, {
        at: node.attributes.find(({ key }) => key.text === "at")?.value?.text,
        size: undefined,
      });
    }),
  );
};

const changed = (
  source: string,
  map: MarinerMap,
  edit: Edit,
  /** Ids used on other Levels and Layers, which nothing new may take. */
  elsewhere: ReadonlySet<string> = new Set(),
): string => {
  const document = documentOf(source);
  switch (edit.type) {
    case "move":
      return move(source, map, edit);
    case "arrange":
      return arrange(source, map, edit);
    case "resize":
      return resize(source, map, edit);
    case "scale":
      return scale(source, map, edit);
    case "rotate":
      return rotate(source, map, edit);
    case "add":
      return add(source, map, edit, elsewhere);
    case "duplicate":
      return duplicate(source, map, edit, elsewhere);
    case "link":
      return connect(source, map, edit, elsewhere);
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
    case "rename": {
      if (edit.to === edit.id || !map.links.some((link) => link.id === edit.id)) break;
      checkId(edit.to);
      if (map.nodes.some((node) => node.id === edit.to)) throw new EditError(`There is already a node "${edit.to}"`);
      if (map.links.some((link) => link.id === edit.to))
        throw new EditError(`There is already a connection "${edit.to}"`);
      return rewriteLink(source, map, edit.id, (was) => ({ ...was, id: edit.to }));
    }
    case "top-label-default":
      return apply(source, headerChanges(source, document, [TOP_LABEL], edit.on ? "" : "off"));
    case "top-label-default-style":
      return apply(source, topLabelDefault(source, document, edit.key, edit.value));
    case "label-defaults":
      return apply(source, labelDefaults(source, document, edit));
    case "clear-label-styles":
      return clearLabelStyles(source, map, document);
    case "save-view":
      return apply(source, saveView(source, document, edit));
    case "delete":
      return deleteElements(source, document, map, new Set([edit.id, ...(edit.also ?? [])]));
  }
  const node = document.nodes.find(({ id }) => id.text === edit.id);
  return node ? apply(source, propertyChanges(source, document, node, edit)) : source;
};

const edited = (...args: Parameters<typeof changed>): string => shrinkEmptied(args[0], changed(...args));

/** The part of an edit that the Level's other Layers must have too: what happens to Nodes reaches their Links. */
const forOtherLayers = (edit: Edit, { nodes }: MarinerMap): Edit | undefined => {
  const isNode = (id: string) => nodes.some((node) => node.id === id);
  if (edit.type === "move" || edit.type === "rotate" || edit.type === "arrange") return edit;
  if (edit.type === "rename") return isNode(edit.id) ? edit : undefined;
  if (edit.type !== "delete") return;
  // A Link's id may be another Link's on another Layer, so only Nodes carry over.
  const [id, ...also] = [edit.id, ...(edit.also ?? [])].filter(isNode);
  return id === undefined ? undefined : { type: "delete", kind: "node", id, also };
};

/** `edited` for a diagram with Levels: a new Link goes to the edit's Layer, and a new Node to its Level. */
const editedLevels = (source: string, map: MarinerMap, edit: Edit): string => {
  const where = edit.where ?? FIRST_LAYER;
  const lines = source.split("\n");
  const blocks = blocksOf(lines);
  const level = blocks[where.level];
  const layers = map.levels![where.level]?.layers;
  const shown = layers?.[where.layer];
  if (!level || !shown) throw new EditError("There is no such Level and Layer to edit");

  // These two are of the whole diagram, not of what is on screen.
  if (edit.type === "save-view") {
    // Each Level's Nodes, at their places in the whole text.
    const documents = Effect.runSync(parseLevels(source))!.map((one) => one.layers[0]!.document);
    const nodes = documents.flatMap((document) => document.nodes);
    return apply(source, saveView(source, { ...documents[0]!, nodes }, edit));
  }
  if (edit.type === "clear-label-styles") {
    let next = source;
    for (const [i, one] of map.levels!.entries()) {
      for (const [j, layer] of one.layers.entries()) {
        const now = next.split("\n");
        const found = blocksOf(now);
        const read = masked(now, found, found[i]!, found[i]!.layers[j]);
        next = unmasked(now, gapsOf(edited(read, layerMap(map, layer), edit).split("\n")));
      }
    }
    return next;
  }

  const taken = new Set(everyElement(map).map(({ id }) => id));
  if (edit.type === "rename" && edit.to !== edit.id) {
    // Only written ids: the number of an unnamed ground line is nobody's to keep.
    const written = Effect.runSync(parseLevels(source))!.flatMap((one) =>
      one.layers.flatMap(({ document: { nodes, links } }) => [
        ...nodes.map(({ id }) => id.text),
        ...links.map(({ id }) => id),
      ]),
    );
    if (written.includes(edit.to)) throw new EditError(`The id "${edit.to}" is already used`);
  }

  const block = level.layers[where.layer];
  const before = masked(lines, blocks, level, block);
  const next = edited(before, layerMap(map, shown), edit, taken);
  if (next === before) return source;
  const out = next.split("\n");
  const lineOf = (offset: number) => next.slice(0, offset).split("\n").length - 1;

  // A new statement is the last in the text, wherever the block it belongs in ends.
  if (edit.type === "link")
    moveLine(out, lineOf(documentOf(next).links.at(-1)!.from.start), lines, (block ?? level).at);
  if (edit.type === "add") {
    const added = documentOf(next).nodes.find(({ id }) => !shown.nodes.some((node) => node.id === id.text));
    // With no Node to follow, it was put at the end of the text.
    if (added && added.parent === undefined) {
      const from = lineOf(added.type.start);
      const end = out.findIndex((line, i) => i > hiddenAt(out, level.at) && line.startsWith(HIDDEN));
      if (from > end) moveLine(out, from, lines, level.at);
    }
  }

  const gaps = gapsOf(out);
  const others = forOtherLayers(edit, layerMap(map, shown));
  if (others)
    level.layers.forEach((other, j) => {
      if (j === where.layer) return;
      const read = masked(lines, blocks, level, other);
      const made = edited(read, layerMap(map, layers![j]!), others).split("\n");
      // Only the Layer's own lines: the rest has been edited already.
      for (let i = other.at + 1; i < other.end; i++) gaps.delete(i);
      gaps.set(other.at, gapsOf(made).get(other.at)!);
    });
  return unmasked(lines, gaps);
};

/** Whether `error` is a parse error for a number past a size or reach limit. */
const pastLimit = (error: unknown) => error instanceof ParseError && error.problem.includes(`at most ${MAX_REACH}`);

/**
 * The Source with `edit` made to it. `map` is the Map on screen, laid out from
 * this `source`; the edit is in its terms, and with Levels in those of the Layer
 * `edit.where` names. There a new Link goes to that Layer and a new Node to its
 * Level, and renaming or deleting a Node reaches every Layer of the Level.
 * Returns the Source unchanged if there is nothing to do, or if the edit would
 * write a number past a limit. Throws a `ParseError` if the Source doesn't
 * parse, or if the edited one wouldn't, and an `EditError` for an edit that
 * can't be made.
 */
export const editSource = (source: string, map: MarinerMap, edit: Edit): string => {
  const read = (text: string) => void (map.levels ? Effect.runSync(parseLevels(text)) : documentOf(text));
  try {
    const next = map.levels ? editedLevels(source, map, edit) : edited(source, map, edit);
    // E.g. an icon slot or colour role the type doesn't have.
    read(next);
    return next;
  } catch (error) {
    // An Edit past a limit is refused: the Source stays as it was, so it still parses.
    if (pastLimit(error)) {
      read(source);
      return source;
    }
    throw error;
  }
};

/** `map`, and what is remembered of it, with a Node under its new id. */
const renamedIn = (map: MarinerMap, { id: from, to }: Edit & { type: "rename" }): MarinerMap => {
  const renamed = (id: string) => (id === from ? to : id);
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
  const { nudges, shifts, anchors, decided } = memoryOf(map);
  const rekey = <T>(entries: ReadonlyMap<string, T>) =>
    new Map([...entries].map(([id, value]) => [renamed(id), value]));
  remember(next, {
    nudges: rekey(nudges),
    shifts: rekey(shifts),
    anchors: rekey(anchors),
    ...(decided && { decided: { ...decided, ids: decided.ids.map(renamed) } }),
  });
  return next;
};

/**
 * What to give `parse` as `previous` for the text `edit` made: `map`, but with a
 * renamed node under its new id, so that it stays where it was.
 */
export const previousFor = (map: MarinerMap, edit: Edit): MarinerMap => {
  if (edit.type !== "rename") return map;
  if (!map.levels) return renamedIn(map, edit);
  // Node ids are unique across Levels, so every Layer can be told of it.
  const levels = map.levels.map(({ name, layers }) => ({
    name,
    layers: layers.map((layer) => {
      const made = renamedIn(layerMap(map, layer), edit);
      const kept = { ...(layer.name !== undefined && { name: layer.name }), nodes: made.nodes, links: made.links };
      remember(kept, memoryOf(made));
      return kept;
    }),
  }));
  const first = levels[0]!.layers[0]!;
  const whole = { ...map, nodes: first.nodes, links: first.links, levels };
  remember(whole, memoryOf(first));
  return whole;
};
