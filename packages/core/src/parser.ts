import { Effect } from "effect";
import { EntityRegistry, type Registry } from "./entities.ts";
import { ParseError, UnknownEntityError } from "./errors.ts";
import type { Document, LinkOperator, LinkStatement, NodeStatement, Token } from "./syntax.ts";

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

/** `<from> <operator> <to> [: label] [[color: value]]` */
const parseLink = (source: string, lexemes: readonly Lexeme[], fail: Fail): LinkStatement => {
  const [from, operator, to, ...rest] = lexemes as [Lexeme, Lexeme, ...Lexeme[]];
  if (from.kind !== "word") fail(`Expected an id before "${operator.text}"`, from.start);
  if (!to || to.kind !== "word") fail(`Expected an id after "${operator.text}"`, to?.start ?? operator.end);

  let next = 0;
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
  if (rest[next]?.text === "[") {
    const close = rest.findIndex((lexeme, index) => index > next && lexeme.text === "]");
    if (close < 0) fail('Missing "]"', rest.at(-1)!.end);
    const [name, colon, first] = rest.slice(next + 1, close);
    if (!name || name.text !== "color") fail(`Unknown link attribute "${name?.text ?? "]"}"`, (name ?? rest[close]!).start);
    if (colon?.text !== ":" || !first) fail('Expected "color: <name or hex>"', name!.end);
    const value = { text: source.slice(first!.start, rest[close - 1]!.end), start: first!.start, end: rest[close - 1]!.end };
    if (!/^#?[\w-]+$/.test(value.text)) fail(`Invalid color "${value.text}"`, value.start);
    color = value;
    next = close + 1;
  }
  if (rest[next]) fail(`Unexpected "${rest[next]!.text}"`, rest[next]!.start);

  return {
    from: token(from),
    operator: token(operator) as LinkStatement["operator"] & { text: LinkOperator },
    to: token(to!),
    ...(label && { label }),
    ...(color && { color }),
  };
};

const parseStatements = (source: string, registry: Registry): Document => {
  const nodes: NodeStatement[] = [];
  const links: LinkStatement[] = [];
  const ids = new Set<string>();
  // Links may name nodes declared further down, so targets are checked at the end.
  const targets: { id: Token; fail: Fail }[] = [];
  // The containers whose braces are still open, innermost last.
  const open: { id: string; unclosed: () => never }[] = [];
  let lineStart = 0;

  source.split("\n").forEach((line, index) => {
    const start = lineStart;
    const fail = (message: string, at: number): never => {
      throw new ParseError(message, index + 1, at - start + 1);
    };
    const lexemes = tokenizeLine(line, lineStart);
    const [type, id] = lexemes;

    if (type?.text === "}") {
      if (id) fail(`Unexpected "${id.text}"`, id.start);
      if (!open.pop()) fail('Unexpected "}"', type.start);
    } else if (id?.kind === "operator") {
      const link = parseLink(source, lexemes, fail);
      links.push(link);
      targets.push({ id: link.from, fail }, { id: link.to, fail });
    } else if (type) {
      if (type.kind !== "word") fail("Expected an entity type", type.start);
      if (!id || id.kind !== "word") fail(`Expected an id after "${type.text}"`, id?.start ?? type.end);
      else {
        if (!registry.type(type.text)) throw new UnknownEntityError(type.text, index + 1, type.start - start + 1);
        if (ids.has(id.text)) fail(`Duplicate id "${id.text}"`, id.start);
        ids.add(id.text);

        const brace = lexemes.at(-1)!.text === "{" ? lexemes.at(-1) : undefined;
        const [, , label, extra] = brace ? lexemes.slice(0, -1) : lexemes;
        if (label && label.kind !== "string") fail(`Unexpected "${label.text}"`, label.start);
        if (label && (label.text.length < 2 || !label.text.endsWith('"'))) fail("Unterminated label", label.start);
        if (extra) fail(`Unexpected "${extra.text}"`, extra.start);

        nodes.push({
          type,
          id,
          ...(label && { label: { text: label.text.slice(1, -1), start: label.start, end: label.end } }),
          ...(open.length > 0 && { parent: open.at(-1)!.id }),
        });
        if (brace) open.push({ id: id.text, unclosed: () => fail('Missing "}"', brace.start) });
      }
    }
    lineStart += line.length + 1;
  });

  open.at(-1)?.unclosed();
  for (const { id, fail } of targets) {
    if (!ids.has(id.text)) fail(`Unknown link target "${id.text}"`, id.start);
  }

  return { nodes, links };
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
