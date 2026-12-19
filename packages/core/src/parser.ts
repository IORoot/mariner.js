import { COLOUR, lookKey, lookProblem } from "./look.ts";
import { TRAFFIC, type Traffic } from "./renderer.ts";
import { Effect } from "effect";
import { EntityRegistry, type EntityType, type Registry } from "./entities.ts";
import { ParseError, UnknownEntityError } from "./errors.ts";
import { type Camera, NODE_SIDES, type NodeSide } from "./renderer.ts";
import type { Attribute, Document, Header, Icon, LinkOperator, LinkStatement, NodeStatement, Placement, Side, Token } from "./syntax.ts";

// One token at the cursor: space, comment, string, link operator, word, or anything else.
// A word stops before `--` and `-.`, so that `a-->b` needs no spaces.
const TOKEN =
  /(?<space>\s+)|(?<comment>%%.*)|(?<string>"[^"]*"?)|(?<operator><-->|-->|---|-\.->|==>)|(?<word>[A-Za-z_](?:\w|-(?![-.]))*)|(?<other>.)/y;

type Kind = "string" | "operator" | "word" | "other";

interface Lexeme extends Token {
  readonly kind: Kind;
}

const tokenizeLine = (line: string, lineStart: number): Lexeme[] => {
  const lexemes: Lexeme[] = [];
  TOKEN.lastIndex = 0;
  for (let match = TOKEN.exec(line); match; match = TOKEN.exec(line)) {
    const groups = match.groups!;
    if (groups.space !== undefined || groups.comment !== undefined) continue;
    const kind = Object.keys(groups).find((name) => groups[name] !== undefined) as Kind;
    const start = lineStart + match.index;
    lexemes.push({ kind, text: match[0], start, end: start + match[0].length });
  }
  return lexemes;
};

type Fail = (message: string, at: number) => never;

const token = ({ text, start, end }: Lexeme): Token => ({ text, start, end });

const unquote = ({ text, start, end }: Lexeme, fail: Fail): Token => {
  if (text.length < 2 || !text.endsWith('"')) fail("Unterminated label", start);
  return { text: text.slice(1, -1), start, end };
};

/**
 * `[key: value, flag, ...]`, starting at the "[". A value may hold commas
 * (`at: 1,2`): only a comma followed by a word starts the next attribute.
 */
const parseAttributes = (source: string, lexemes: readonly Lexeme[], fail: Fail) => {
  const close = lexemes.findIndex((lexeme) => lexeme.text === "]");
  if (close < 0) fail('Missing "]"', lexemes.at(-1)!.end);
  const inside = lexemes.slice(1, close);
  const groups: Lexeme[][] = [[]];
  inside.forEach((lexeme, index) => {
    if (lexeme.text === "," && inside[index + 1]?.kind === "word") groups.push([]);
    else groups.at(-1)!.push(lexeme);
  });

  const attributes = groups.map((group): Attribute => {
    let [key, colon, ...value] = group;
    // `color.<role>` lexes as three pieces: put the key back together.
    if (colon?.text === "." && value[0]?.kind === "word" && key!.end === colon.start && colon.end === value[0].start) {
      const end = value[0].end;
      key = { ...key!, text: source.slice(key!.start, end), end };
      [colon, ...value] = value.slice(1);
    }
    if (!key || key.kind !== "word") fail("Expected an attribute name", (key ?? lexemes[close]!).start);
    if (!colon) return { key: token(key!) };
    const [first, last] = [value[0], value.at(-1)];
    if (colon.text !== ":" || !first) fail(`Expected "${key!.text}: <value>"`, key!.end);
    return {
      key: token(key!),
      value: { text: source.slice(first!.start, last!.end), start: first!.start, end: last!.end },
    };
  });
  const [from, to] = [lexemes[0]!.start, lexemes[close]!.end];
  return { attributes, brackets: { text: source.slice(from, to), start: from, end: to }, rest: lexemes.slice(close + 1) };
};

const isColourKey = ({ key }: Attribute) => key.text === "color" || key.text.startsWith("color.");

/** A palette name or a hex value. */
const colourValue = ({ key, value }: Attribute, fail: Fail, valid = /^([\w-]+|#([\da-f]{3}){1,2})$/i): Token => {
  if (!value) fail(`Expected "${key.text}: <name or hex>"`, key.end);
  if (!valid.test(value!.text)) fail(`Invalid color "${value!.text}"`, value!.start);
  return value!;
};

const opacityValue = ({ key, value }: Attribute, fail: Fail): Token => {
  if (!value || !/^(0|1|0?\.\d+)$/.test(value.text)) fail(`"${key.text}" takes a number from 0 to 1`, value?.start ?? key.end);
  return value!;
};

const lookValue = ({ key, value }: Attribute, fail: Fail): Token => {
  const problem = lookProblem(lookKey(key.text)!, value?.text ?? "");
  if (problem) fail(problem, value?.start ?? key.end);
  return value!;
};

/** `color` sets the type's primary colour role, `color.<role>` any of its roles. */
const parseColours = (attributes: readonly Attribute[], type: string, { colourRoles }: EntityType, fail: Fail) => {
  const colours: Record<string, Token> = {};
  for (const attribute of attributes.filter(isColourKey)) {
    const { key } = attribute;
    const role = key.text === "color" ? colourRoles[0] : key.text.slice("color.".length);
    if (role === undefined || !colourRoles.includes(role)) {
      fail(`Entity type "${type}" has no colour role${role === undefined ? "s" : ` "${role}"`}`, key.start);
    }
    if (Object.hasOwn(colours, role!)) fail(`Duplicate colour for role "${role}"`, key.start);
    colours[role!] = colourValue(attribute, fail);
  }
  return Object.keys(colours).length ? colours : undefined;
};

const SIDES: readonly string[] = ["right-of", "left-of", "above", "below"] satisfies Side[];
/** Units between two nodes placed beside each other: room for a cable. */
export const DEFAULT_GAP = 4;

const parsePlacement = (attributes: readonly Attribute[], fail: Fail): Placement => {
  const placement: { -readonly [K in keyof Placement]: Placement[K] } = {};
  const seen = new Set<string>();
  let gap: { key: Token; units: number } | undefined;

  /** `count` whole numbers separated by commas. */
  const units = ({ key, value }: Attribute, count: 1 | 2 | 4, shape: string): number[] => {
    const parts = value?.text.split(",").map((part) => part.trim()) ?? [];
    if (parts.length !== count || !parts.every((part) => /^-?\d+$/.test(part))) {
      fail(`Expected "${key.text}: ${shape}" in whole units`, value?.start ?? key.end);
    }
    return parts.map(Number);
  };
  const distance = (attribute: Attribute) => {
    const [n] = units(attribute, 1, "n");
    if (n! < 0) fail(`"${attribute.key.text}" cannot be negative`, attribute.value!.start);
    return n!;
  };
  /** A node's spot is decided by `at`, or by a side and `nudge`, either of which may be missing. */
  const only = ({ text, start }: Token) => {
    const others = [
      placement.at && "at",
      text !== "nudge" && placement.beside?.side,
      (text === "at" || text === "nudge") && placement.nudge && "nudge",
    ];
    const other = others.find(Boolean);
    if (other) fail(`"${text}" cannot be combined with "${other}"`, start);
  };

  for (const attribute of attributes) {
    const { key, value } = attribute;
    if (key.text === "icon") continue; // Repeatable: see parseIcons.
    if (seen.has(key.text)) fail(`Duplicate attribute "${key.text}"`, key.start);
    seen.add(key.text);

    if (key.text === "at" || key.text === "nudge") {
      only(key);
      const [x, y] = units(attribute, 2, key.text === "at" ? "x,y" : "dx,dy");
      placement[key.text] = { x: x!, y: y! };
    } else if (SIDES.includes(key.text)) {
      only(key);
      if (!value || !/^[A-Za-z_][\w-]*$/.test(value.text)) fail(`Expected "${key.text}: <id>"`, value?.start ?? key.end);
      placement.beside = { side: key.text as Side, target: value!, gap: DEFAULT_GAP };
    } else if (key.text === "opacity") {
      opacityValue(attribute, fail);
    } else if (key.text === "rotate") {
      const [degrees] = units(attribute, 1, "degrees");
      if (![0, 90, 180, 270].includes(degrees!)) fail('"rotate" takes 0, 90, 180 or 270', value!.start);
      placement.turns = degrees! / 90;
    } else if (key.text === "size") {
      const [, width, depth] = /^(\d+)\s*x\s*(\d+)$/.exec(value?.text ?? "") ?? [];
      if (!(Number(width) > 0 && Number(depth) > 0)) fail('Expected "size: <width>x<depth>" in whole units', value?.start ?? key.end);
      placement.size = { width: Number(width), depth: Number(depth) };
    } else if (key.text === "also-in") {
      if (!value || !/^[A-Za-z_][\w-]*(\s+[A-Za-z_][\w-]*)*$/.test(value.text)) {
        fail('Expected "also-in: <id> <id>"', value?.start ?? key.end);
      }
    } else if (key.text === "gap") gap = { key, units: distance(attribute) };
    else if (key.text === "z") placement.z = distance(attribute);
    else if (key.text === "crisp") {
      if (value) fail('"crisp" takes no value', value.start);
    } else if (key.text === "collapsed") {
      if (value) fail(`"${key.text}" takes no value`, value.start);
    } else if (lookKey(key.text)) lookValue(attribute, fail);
    else if (!isColourKey(attribute)) fail(`Unknown node attribute "${key.text}"`, key.start);
  }

  if (gap) {
    if (!placement.beside) fail('"gap" needs "right-of", "left-of", "above" or "below"', gap.key.start);
    placement.beside = { ...placement.beside!, gap: gap.units };
  }
  return placement;
};

/** Faces that take an icon whether or not the entity type has slots. */
const FACES = ["top", "front", "left", "right"];

/** `icon: <name, path or URL> on <slot or face>`, any number of times. */
const parseIcons = (attributes: readonly Attribute[], type: string, registry: Registry, fail: Fail): Icon[] => {
  const slots = registry.type(type)!.iconSlots?.map((slot) => slot.name) ?? [];
  return attributes
    .filter(({ key }) => key.text === "icon")
    .map(({ key, value }) => {
      const match = /^(.*\S)\s+on\s+([\w-]+)$/.exec(value?.text ?? "");
      if (!match) fail('Expected "icon: <name, path or URL> on <slot or face>"', value?.start ?? key.end);
      const [, source, on] = match as unknown as [string, string, string];
      if (!FACES.includes(on) && !slots.includes(on)) {
        const names = [...new Set([...slots, ...FACES])];
        const list = `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;
        fail(`"${type}" has no icon slot "${on}": use ${list}`, value!.end - on.length);
      }
      return { source, on };
    });
};

/** Relative placement must name a sibling, and the chain of them must end. */
const checkPlacements = (nodes: readonly NodeStatement[], fails: ReadonlyMap<string, Fail>) => {
  const byId = new Map(nodes.map((node) => [node.id.text, node]));
  for (const { id, parent, placement } of nodes) {
    if (!placement.beside) continue;
    const { target } = placement.beside;
    const fail = fails.get(id.text)!;
    const other = byId.get(target.text);
    if (!other) fail(`Unknown placement target "${target.text}"`, target.start);
    if (other!.parent !== parent) fail(`"${target.text}" is not in the same container as "${id.text}"`, target.start);
    const walked = new Set<string>();
    for (let at = other; at?.placement.beside && !walked.has(at.id.text); at = byId.get(at.placement.beside.target.text)) {
      walked.add(at.id.text);
      if (at.placement.beside.target.text === id.text) fail(`Placement of "${id.text}" goes round in a circle`, target.start);
    }
    if (target.text === id.text) fail(`Placement of "${id.text}" goes round in a circle`, target.start);
  }
};

/** `also-in` is an object's, and it names platforms. */
const checkPlatforms = (nodes: readonly NodeStatement[], registry: Registry, fails: ReadonlyMap<string, Fail>) => {
  const byId = new Map(nodes.map((node) => [node.id.text, node]));
  const parents = new Set(nodes.map((node) => node.parent));
  // A block that has been emptied keeps its braces, and may keep its size.
  const isPlatform = ({ id, type, braces }: NodeStatement) =>
    parents.has(id.text) || Boolean(braces) || Boolean(registry.type(type.text)?.platform);
  for (const node of nodes) {
    const fail = fails.get(node.id.text)!;
    const within = new Set<string>();
    for (let at: NodeStatement | undefined = node; at; at = byId.get(at.parent ?? "")) within.add(at.id.text);
    for (const target of node.alsoIn ?? []) {
      if (isPlatform(node)) fail('"also-in" is not for platforms', target.start);
      const other = byId.get(target.text);
      if (!other || !isPlatform(other)) fail(`"${target.text}" is not a platform`, target.start);
      if (within.has(target.text)) fail(`"${node.id.text}" is already in "${target.text}"`, target.start);
    }
  }
};

const POINT = /^(-?\d+)\s*,\s*(-?\d+)$/;
const POINTS = /^-?\d+\s*,\s*-?\d+(\s+-?\d+\s*,\s*-?\d+)*$/;

/** `<from> <operator> <to or x,y> [: label] [[color: value, from: side, to: side, via: x,y x,y]]` */
const parseLink = (source: string, lexemes: readonly Lexeme[], fail: Fail): LinkStatement => {
  const [from, operator, ...rest] = lexemes as [Lexeme, Lexeme, ...Lexeme[]];
  if (from.kind !== "word") fail(`Expected an id before "${operator.text}"`, from.start);

  let next = 1;
  let to: Lexeme | undefined;
  let point: { x: number; y: number } | undefined;
  if (rest[0]?.kind === "word") to = rest[0];
  else {
    while (rest[next] && rest[next]!.text !== "[" && rest[next]!.text !== ":") next++;
    const written = rest[0] && source.slice(rest[0].start, rest[next - 1]!.end);
    const match = POINT.exec(written ?? "");
    if (!match) fail(`Expected an id or "x,y" after "${operator.text}"`, rest[0]?.start ?? operator.end);
    point = { x: Number(match![1]), y: Number(match![2]) };
  }

  let label: Token | undefined;
  if (rest[next]?.text === ":") {
    const colon = rest[next++]!;
    const first = rest[next];
    if (first?.kind === "string") {
      label = unquote(first, fail);
      next++;
    } else {
      // Unquoted: everything up to the attributes or a comment, as written.
      while (rest[next] && rest[next]!.text !== "[") next++;
      const last = rest[next - 1]!;
      if (last === colon) fail('Expected a label after ":"', colon.end);
      label = { text: source.slice(first!.start, last.end), start: first!.start, end: last.end };
    }
  }

  let color: Token | undefined;
  const look: Record<string, Token> = {};
  let traffic: Traffic | undefined;
  let trafficColor: Token | undefined;
  let trafficOpacity: Token | undefined;
  const sides: { from?: NodeSide; to?: NodeSide } = {};
  const offsets: { from?: number; to?: number } = {};
  let via: { x: number; y: number }[] | undefined;
  let end = rest[next - 1]!.end;
  let left = rest.slice(next);
  if (left[0]?.text === "[") {
    const parsed = parseAttributes(source, left, fail);
    for (const attribute of parsed.attributes) {
      const { key, value } = attribute;
      // Only a line may have opacity in its colour: an object has its own attribute for it.
      if (key.text === "color") color = colourValue(attribute, fail, COLOUR);
      else if (lookKey(key.text)) look[key.text] = lookValue(attribute, fail);
      else if (key.text === "traffic-color") trafficColor = colourValue(attribute, fail, COLOUR);
      else if (key.text === "traffic-opacity") trafficOpacity = opacityValue(attribute, fail);
      else if (key.text === "traffic") {
        traffic = TRAFFIC.find((one) => one === value?.text);
        if (!traffic) fail(`Expected "traffic: ${TRAFFIC.join(", ")}"`, value?.start ?? key.end);
      } else if (key.text === "from" || key.text === "to") {
        const [, name, at] = /^(\w+)(?:\s+(\d+))?$/.exec(value?.text ?? "") ?? [];
        const side = NODE_SIDES.find((one) => one === name);
        if (!side) fail(`Expected "${key.text}: left, top, right or bottom"`, value?.start ?? key.end);
        if (at !== undefined) offsets[key.text] = Number(at);
        if (key.text === "to" && point) fail('A loose end has no side', key.start);
        sides[key.text] = side!;
      } else if (key.text === "via") {
        if (!POINTS.test(value?.text ?? "")) fail('Expected "via: x,y x,y" in whole units', value?.start ?? key.end);
        via = [...value!.text.matchAll(/(-?\d+)\s*,\s*(-?\d+)/g)].map(([, x, y]) => ({ x: Number(x), y: Number(y) }));
      } else fail(`Unknown link attribute "${key.text}"`, key.start);
    }
    end = parsed.brackets.end;
    left = parsed.rest;
  }
  if (left[0]) fail(`Unexpected "${left[0].text}"`, left[0].start);

  return {
    from: token(from),
    operator: token(operator) as LinkStatement["operator"] & { text: LinkOperator },
    ...(to && { to: token(to) }),
    ...(point && { point }),
    ...(label && { label }),
    ...(Object.keys(look).length && { look }),
    ...(color && { color }),
    ...(traffic && { traffic }),
    ...(trafficColor && { trafficColor }),
    ...(trafficOpacity && { trafficOpacity }),
    ...(sides.from && { fromSide: sides.from }),
    ...(sides.to && { toSide: sides.to }),
    ...(offsets.from !== undefined && { fromAt: offsets.from }),
    ...(offsets.to !== undefined && { toAt: offsets.to }),
    ...(via && { via }),
    end,
  };
};

const HEADER = /^(\s*%%\{)(.*)\}%%\s*(%%.*)?$/;
const HEADER_SETTINGS: readonly string[] = ["renderer", "camera"] satisfies (keyof Header)[];
/** The label attributes the header may set for all labels. */
const isSharedLook = (name: string) => name !== "href" && lookKey(name) !== undefined;
const NUMBER = /^-?\d+(\.\d+)?$/;

const cameraValue = ({ text, start }: Token, fail: Fail): Camera => {
  const parts = text.split(",").map((part) => part.trim());
  const [panX, panY, zoom, yaw] = parts.map(Number);
  const [pitch, roll] = parts.slice(4).map(Number);
  if ((parts.length !== 4 && parts.length !== 6) || !parts.every((part) => NUMBER.test(part)) || !(zoom! > 0)) {
    fail('Expected "camera: panX,panY,zoom,yaw"', start);
  }
  return { panX: panX!, panY: panY!, zoom: zoom!, yaw: yaw!, ...(parts.length === 6 && { pitch: pitch!, roll: roll! }) };
};

/** `%%{ key: value, ... }%%`, given what is between the braces. */
const parseHeader = (inside: string, start: number, fail: Fail): Omit<Header, "span"> => {
  const lexemes = tokenizeLine(inside, start);
  const header: Record<string, Token & { value?: Camera }> = {};
  const look: Record<string, Token> = {};
  const entries: { name: string; start: number; value: Token }[] = [];
  let end = start;
  for (let at = 0; at < lexemes.length; ) {
    const [key, colon, first] = lexemes.slice(at, at + 3);
    const shared = isSharedLook(key!.text);
    if (!shared && !HEADER_SETTINGS.includes(key!.text)) fail(`Unknown header setting "${key!.text}"`, key!.start);
    if (Object.hasOwn(header, key!.text) || Object.hasOwn(look, key!.text)) fail(`Duplicate header setting "${key!.text}"`, key!.start);
    const camera = key!.text === "camera";
    if (colon?.text !== ":" || !first || (!camera && !shared && first.kind !== "word")) {
      fail(`Expected "${key!.text}: <${camera ? "panX,panY,zoom,yaw" : "name"}>"`, key!.end);
    }
    let next = at + 3;
    // The camera's numbers hold commas: only one followed by a word, or by nothing, ends them.
    const ends = () => lexemes[next]!.text === "," && (lexemes[next + 1]?.kind ?? "word") === "word";
    if (camera || shared) while (lexemes[next] && !ends()) next++;
    end = lexemes[next - 1]!.end;
    const value = { text: inside.slice(first!.start - start, end - start), start: first!.start, end };
    if (shared) {
      const problem = lookProblem(lookKey(key!.text)!, value.text);
      if (problem) fail(problem, value.start);
      look[key!.text] = value;
    } else header[key!.text] = camera ? { ...value, value: cameraValue(value, fail) } : value;
    entries.push({ name: key!.text, start: key!.start, value });
    const comma = lexemes[next];
    if (comma && comma.text !== ",") fail(`Unexpected "${comma.text}"`, comma.start);
    at = next + 1;
  }
  return { ...(header as Pick<Header, "renderer" | "camera">), ...(Object.keys(look).length && { look }), entries, end };
};

const parseStatements = (source: string, registry: Registry): Document => {
  const nodes: NodeStatement[] = [];
  const links: LinkStatement[] = [];
  const ids = new Set<string>();
  // Links may name nodes declared further down, so targets are checked at the end.
  const targets: { id: Token; fail: Fail }[] = [];
  // The containers whose braces are still open, innermost last.
  const open: { id: string; index: number; brace: number; unclosed: () => never }[] = [];
  // Where to report each node's mistakes once every node is known.
  const fails = new Map<string, Fail>();
  let header: Header | undefined;
  let lineStart = 0;

  source.split("\n").forEach((line, index) => {
    const start = lineStart;
    const fail = (message: string, at: number): never => {
      throw new ParseError(message, index + 1, at - start + 1);
    };
    const lexemes = tokenizeLine(line, lineStart);
    const [type, id] = lexemes;

    if (line.trimStart().startsWith("%%{")) {
      const at = start + line.indexOf("%%{");
      const match = HEADER.exec(line);
      if (!match) fail('Expected "%%{ key: value }%%"', at);
      if (header || nodes.length || links.length) fail("The header must come before any statement", at);
      const settings = parseHeader(match![2]!, start + match![1]!.length, fail);
      header = { ...settings, span: { start: at, end: start + match![1]!.length + match![2]!.length + "}%%".length } };
    } else if (type?.text === "}") {
      if (id) fail(`Unexpected "${id.text}"`, id.start);
      const closed = open.pop();
      if (!closed) fail('Unexpected "}"', type.start);
      nodes[closed!.index] = { ...nodes[closed!.index]!, braces: { open: closed!.brace, close: type.start } };
    } else if (id?.kind === "operator") {
      const link = parseLink(source, lexemes, fail);
      links.push(link);
      targets.push({ id: link.from, fail });
      if (link.to) targets.push({ id: link.to, fail });
    } else if (type) {
      if (type.kind !== "word") fail("Expected an entity type", type.start);
      if (!id || id.kind !== "word") fail(`Expected an id after "${type.text}"`, id?.start ?? type.end);
      else {
        const entityType = registry.type(type.text);
        if (!entityType) throw new UnknownEntityError(type.text, index + 1, type.start - start + 1);
        if (ids.has(id.text)) fail(`Duplicate id "${id.text}"`, id.start);
        ids.add(id.text);

        const brace = lexemes.at(-1)!.text === "{" ? lexemes.at(-1) : undefined;
        let left = (brace ? lexemes.slice(0, -1) : lexemes).slice(2);
        const label = left[0]?.kind === "string" ? unquote(left[0], fail) : undefined;
        if (label) left = left.slice(1);
        let attributes: readonly Attribute[] = [];
        let brackets: Token | undefined;
        if (left[0]?.text === "[") ({ attributes, brackets, rest: left } = parseAttributes(source, left, fail));
        if (left[0]) fail(`Unexpected "${left[0].text}"`, left[0].start);

        const parent = open.at(-1)?.id;
        const placement = parsePlacement(attributes, fail);
        const colors = parseColours(attributes, type.text, entityType, fail);
        const also = attributes.find(({ key }) => key.text === "also-in")?.value;
        const alsoIn = also
          ? [...also.text.matchAll(/\S+/g)].map(({ 0: text, index: at }) => ({ text, start: also.start + at, end: also.start + at + text.length }))
          : undefined;
        const icons = parseIcons(attributes, type.text, registry, fail);
        fails.set(id.text, fail);
        nodes.push({
          type,
          id,
          ...(label && { label }),
          ...(parent !== undefined && { parent }),
          attributes,
          ...(brackets && { brackets }),
          placement,
          ...(colors && { colors }),
          icons,
          ...(alsoIn && { alsoIn }),
        });
        if (brace) {
          const unclosed = () => fail('Missing "}"', brace.start);
          open.push({ id: id.text, index: nodes.length - 1, brace: brace.start, unclosed });
        }
      }
    }
    lineStart += line.length + 1;
  });

  open.at(-1)?.unclosed();
  for (const { id, fail } of targets) {
    if (!ids.has(id.text)) fail(`Unknown link target "${id.text}"`, id.start);
  }

  checkPlacements(nodes, fails);
  checkPlatforms(nodes, registry, fails);

  return { ...(header && { header }), nodes, links };
};

export const parseDocument = (source: string): Effect.Effect<Document, ParseError> =>
  Effect.gen(function* () {
    const registry = yield* EntityRegistry;
    try {
      return parseStatements(source, registry);
    } catch (error) {
      return yield* error instanceof ParseError ? Effect.fail(error) : Effect.die(error);
    }
  });
