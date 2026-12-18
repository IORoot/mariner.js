import { Effect } from "effect";
import { ParseError } from "./errors.ts";
import type { Document, NodeStatement, Token } from "./syntax.ts";

// One token at the cursor: space, comment, string, word, or anything else.
const TOKEN = /(?<space>\s+)|(?<comment>%%.*)|(?<string>"[^"]*"?)|(?<word>[A-Za-z_][\w-]*)|(?<other>.)/y;

type Kind = "string" | "word" | "other";

interface Lexeme extends Token {
  readonly kind: Kind;
}

const tokenizeLine = (line: string, lineStart: number): Lexeme[] => {
  const lexemes: Lexeme[] = [];
  TOKEN.lastIndex = 0;
  for (let match = TOKEN.exec(line); match; match = TOKEN.exec(line)) {
    const groups = match.groups!;
    if (groups.space !== undefined || groups.comment !== undefined) continue;
    const kind: Kind = groups.string !== undefined ? "string" : groups.word !== undefined ? "word" : "other";
    const start = lineStart + match.index;
    lexemes.push({ kind, text: match[0], start, end: start + match[0].length });
  }
  return lexemes;
};

const parseStatements = (source: string): Document => {
  const nodes: NodeStatement[] = [];
  const ids = new Set<string>();
  let lineStart = 0;

  source.split("\n").forEach((line, index) => {
    const fail = (message: string, at: number): never => {
      throw new ParseError(message, index + 1, at - lineStart + 1);
    };
    const [type, id, label, extra] = tokenizeLine(line, lineStart);

    if (type) {
      if (type.kind !== "word") fail("Expected an entity type", type.start);
      if (!id || id.kind !== "word") fail(`Expected an id after "${type.text}"`, id?.start ?? type.end);
      else {
        if (ids.has(id.text)) fail(`Duplicate id "${id.text}"`, id.start);
        ids.add(id.text);

        if (label && label.kind !== "string") fail(`Unexpected "${label.text}"`, label.start);
        if (label && (label.text.length < 2 || !label.text.endsWith('"'))) fail("Unterminated label", label.start);
        if (extra) fail(`Unexpected "${extra.text}"`, extra.start);

        nodes.push({
          type,
          id,
          ...(label && { label: { text: label.text.slice(1, -1), start: label.start, end: label.end } }),
        });
      }
    }
    lineStart += line.length + 1;
  });

  return { nodes };
};

export const parseDocument = (source: string): Effect.Effect<Document, ParseError> =>
  Effect.suspend(() => {
    try {
      return Effect.succeed(parseStatements(source));
    } catch (error) {
      return error instanceof ParseError ? Effect.fail(error) : Effect.die(error);
    }
  });
