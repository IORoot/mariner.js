import type { TopLabelKey } from "./map.ts";
import {
  checkReach,
  DEFAULT_GAP,
  type Fail,
  headerSetting,
  nameNow,
  MAX_REACH,
  readLinkAttributes,
  readNodeAttributes,
} from "./attributes.ts";
import { Effect } from "effect";
import { EntityRegistry, type Registry } from "./entities.ts";
import { ParseError, UnknownEntityError } from "./errors.ts";
import type { Camera } from "./renderer.ts";
import type { Attribute, Document, Header, LinkOperator, LinkStatement, NodeStatement, Token } from "./syntax.ts";

/** Relationship operators, such as `}o..o{`. */
const RELATION = String.raw`(?:\|o|\|\||\}o|\}\|)(?:--|\.\.)(?:o\||\|\||o\{|\|\{)`;
const OPERATOR = `${RELATION}|<-->|-->|---|-\\.->|==>`;

// One token at the cursor: space, comment, string, link operator, word, or anything else.
// A word stops before `--` and `-.`, so that `a-->b` needs no spaces.
const TOKEN = new RegExp(
  String.raw`(?<space>\s+)|(?<comment>%%.*)|(?<string>"[^"]*"?)|(?<operator>__OP__)|(?<word>[A-Za-z_](?:\w|-(?![-.]))*)|(?<other>.)`.replace(
    "__OP__",
    OPERATOR,
  ),
  "y",
);

type Kind = "string" | "operator" | "word" | "other" | "point";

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

export { DEFAULT_GAP };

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
    if (key?.kind !== "word") fail("Expected an attribute name", (key ?? lexemes[close]!).start);
    key = { ...key!, text: nameNow(key!.text) };
    if (!colon) return { key: token(key!) };
    const [first, last] = [value[0], value.at(-1)];
    if (colon.text !== ":" || !first) fail(`Expected "${key!.text}: <value>"`, key!.end);
    return {
      key: token(key!),
      value: { text: source.slice(first!.start, last!.end), start: first!.start, end: last!.end },
    };
  });
  const [from, to] = [lexemes[0]!.start, lexemes[close]!.end];
  return {
    attributes,
    brackets: { text: source.slice(from, to), start: from, end: to },
    rest: lexemes.slice(close + 1),
  };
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
    for (
      let at = other;
      at?.placement.beside && !walked.has(at.id.text);
      at = byId.get(at.placement.beside.target.text)
    ) {
      walked.add(at.id.text);
      if (at.placement.beside.target.text === id.text)
        fail(`Placement of "${id.text}" goes round in a circle`, target.start);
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
/** A ground point that starts a line, before its link operator. */
const POINT_FROM = new RegExp(String.raw`^\s*(-?\d+)\s*,\s*(-?\d+)(?=\s*(?:__OP__))`.replace("__OP__", OPERATOR));

/** A loose end's numbers, refused past the reach limit at the number itself. */
const looseEnd = (text: string, start: number, match: RegExpExecArray, fail: Fail) => {
  const numbers = [...text.matchAll(/-?\d+/g)].map((found) => ({ n: Number(found[0]), at: start + found.index! }));
  checkReach(numbers, MAX_REACH, `A loose end is at most ${MAX_REACH} units in either direction`, fail);
  return { x: Number(match[1]), y: Number(match[2]) };
};

/** `<from> <operator> <to or x,y> [: label] [[color: value, from: side, to: side, via: x,y x,y]]` */
const parseLink = (source: string, lexemes: readonly Lexeme[], fail: Fail): LinkStatement => {
  const [from, operator, ...rest] = lexemes as [Lexeme, Lexeme, ...Lexeme[]];
  if (from.kind !== "word" && from.kind !== "point") fail(`Expected an id before "${operator.text}"`, from.start);
  const fromPoint = from.kind === "point" ? POINT.exec(from.text) : null;
  if (fromPoint) looseEnd(from.text, from.start, fromPoint, fail);

  let next = 1;
  let to: Lexeme | undefined;
  let point: { x: number; y: number } | undefined;
  let pointAt: Token | undefined;
  if (rest[0]?.kind === "word") to = rest[0];
  else {
    while (rest[next] && rest[next]!.text !== "[" && rest[next]!.text !== ":") next++;
    const written = rest[0] && source.slice(rest[0].start, rest[next - 1]!.end);
    const match = POINT.exec(written ?? "");
    if (!match) fail(`Expected an id or "x,y" after "${operator.text}"`, rest[0]?.start ?? operator.end);
    point = looseEnd(written!, rest[0]!.start, match!, fail);
    pointAt = { text: written!, start: rest[0]!.start, end: rest[next - 1]!.end };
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

  let end = rest[next - 1]!.end;
  let left = rest.slice(next);
  let attributes: ReturnType<typeof readLinkAttributes> = {};
  let written: readonly Attribute[] = [];
  let brackets: Token | undefined;
  if (left[0]?.text === "[") {
    const parsed = parseAttributes(source, left, fail);
    attributes = readLinkAttributes(parsed.attributes, point !== undefined, fail);
    written = parsed.attributes;
    brackets = parsed.brackets;
    end = parsed.brackets.end;
    left = parsed.rest;
  }
  if (left[0]) fail(`Unexpected "${left[0].text}"`, left[0].start);

  return {
    from: token(from),
    ...(fromPoint && { fromPoint: { x: Number(fromPoint[1]), y: Number(fromPoint[2]) } }),
    operator: token(operator) as LinkStatement["operator"] & { text: LinkOperator },
    ...(to && { to: token(to) }),
    ...(point && pointAt && { point, pointAt }),
    ...(label && { label }),
    attributes: written,
    ...(brackets && { brackets }),
    ...attributes,
    end,
  };
};

const HEADER = /^(\s*%%\{)(.*)\}%%\s*(%%[\s\S]*)?$/;
/** `%%{ key: value, ... }%%`, given what is between the braces. */
const parseHeader = (inside: string, start: number, fail: Fail): Omit<Header, "span"> => {
  const lexemes = tokenizeLine(inside, start);
  const header: Record<string, Token & { value?: Camera }> = {};
  const look: Record<string, Token> = {};
  const entries: { name: string; start: number; value: Token }[] = [];
  let end = start;
  for (let at = 0; at < lexemes.length; ) {
    const [written, colon, first] = lexemes.slice(at, at + 3);
    const key = { ...written!, text: nameNow(written!.text) };
    const setting = headerSetting(key!.text);
    if (!setting) fail(`Unknown header setting "${key!.text}"`, key!.start);
    if (Object.hasOwn(header, key!.text) || Object.hasOwn(look, key!.text))
      fail(`Duplicate header setting "${key!.text}"`, key!.start);
    if (colon?.text !== ":" || !first || (!setting!.runs && first.kind !== "word")) {
      fail(`Expected "${key!.text}: <${setting!.shape}>"`, key!.end);
    }
    let next = at + 3;
    // A value that runs on holds commas: only one followed by a word, or by nothing, ends it.
    const ends = () => lexemes[next]!.text === "," && (lexemes[next + 1]?.kind ?? "word") === "word";
    if (setting!.runs) while (lexemes[next] && !ends()) next++;
    end = lexemes[next - 1]!.end;
    const value = { text: inside.slice(first!.start - start, end - start), start: first!.start, end };
    const camera = setting!.check(value, fail);
    if (setting!.look) look[key!.text] = value;
    else header[key!.text] = camera ? { ...value, value: camera } : value;
    entries.push({ name: key!.text, start: key!.start, value });
    const comma = lexemes[next];
    if (comma && comma.text !== ",") fail(`Unexpected "${comma.text}"`, comma.start);
    at = next + 1;
  }
  return {
    ...(header as Pick<Header, "renderer" | "camera" | "stale-after" | "top-label" | TopLabelKey>),
    ...(Object.keys(look).length && { look }),
    entries,
    end,
  };
};

const parseStatements = (source: string, registry: Registry): Document => {
  const nodes: NodeStatement[] = [];
  const links: LinkStatement[] = [];
  const ids = new Set<string>();
  // Link ids share the diagram's id space with node ids, but a link is never a target.
  const linkIds = new Set<string>();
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
    let lexemes = tokenizeLine(line, lineStart);
    // `1,1 --> 6,4`: the ground point's own commas are merged into one lexeme.
    const onGround = POINT_FROM.exec(line);
    if (onGround) {
      const text = onGround[0].trim();
      const start = lineStart + line.indexOf(text);
      const operator = lexemes.findIndex((lexeme) => lexeme.kind === "operator");
      lexemes = [{ kind: "point", text, start, end: start + text.length }, ...lexemes.slice(operator)];
    }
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
      if (link.id !== undefined) {
        if (ids.has(link.id) || linkIds.has(link.id))
          fail(
            `Duplicate id "${link.id}"`,
            link.attributes.find((attribute) => attribute.key.text === "id")!.value!.start,
          );
        linkIds.add(link.id);
      }
      links.push(link);
      if (!link.fromPoint) targets.push({ id: link.from, fail });
      if (link.to) targets.push({ id: link.to, fail });
    } else if (type) {
      if (type.kind !== "word") fail("Expected an entity type", type.start);
      if (id?.kind !== "word") fail(`Expected an id after "${type.text}"`, id?.start ?? type.end);
      else {
        const entityType = registry.type(type.text);
        if (!entityType) throw new UnknownEntityError(type.text, index + 1, type.start - start + 1);
        if (ids.has(id.text) || linkIds.has(id.text)) fail(`Duplicate id "${id.text}"`, id.start);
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
        const { placement, colors, icons, alsoIn } = readNodeAttributes(
          attributes,
          type.text,
          entityType,
          registry,
          fail,
        );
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
