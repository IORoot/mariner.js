/**
 * `level` and `layer` blocks. Each Layer is read as a Source of its own, with every other Layer's and Level's
 * characters blanked, so that the parser's lines, columns and offsets are those of the whole text.
 */
import { Effect } from "effect";
import { ParseError } from "./errors.ts";
import { parseDocument } from "./parser.ts";
import type { Document } from "./syntax.ts";

/** A block: the indices of its keyword line and of the line with its `}`. */
export interface Block {
  readonly name: string;
  readonly at: number;
  end: number;
}

export interface LevelBlock extends Block {
  readonly layers: Block[];
}

// The quoted name keeps a Node whose id is `level` or `layer` from matching.
const OPENING = /^(level|layer)\s+"([^"]*)"\s*(\{)?$/;
// Only a Node's statement opens a Platform: an unquoted Link label may end in "{".
const PLATFORM = /^[A-Za-z_][\w-]*\s+[A-Za-z_].*\{$/;
/** A line without its comment, which a `%%` inside quotes doesn't start. */
const code = (line: string) => line.replace(/("[^"]*")|%%.*/g, "$1").trim();

/** The Level blocks of a Source, none if it has no `level` or `layer`. As in the parser, `}` has its own line. */
export const blocksOf = (lines: readonly string[]): LevelBlock[] => {
  const bare = lines.map(code);
  const first = bare.findIndex((line) => OPENING.exec(line)?.[1] === "level");
  const column = (at: number) => lines[at]!.search(/\S/) + 1;
  const fail = (message: string, at: number): never => {
    throw new ParseError(message, at + 1, column(at));
  };
  if (first < 0) {
    const layer = bare.findIndex((line) => OPENING.test(line));
    return layer < 0 ? [] : fail("A layer belongs directly inside a level", layer);
  }
  const levels: LevelBlock[] = [];
  /** The braces still open, innermost last: a block's, or `undefined` for a Platform's. */
  const open: (Block | undefined)[] = [];
  const add = (blocks: Block[], block: Block, what: string) => {
    if (blocks.some(({ name }) => name === block.name)) fail(`There is already a ${what}`, block.at);
    blocks.push(block);
    open.push(block);
  };
  bare.forEach((line, at) => {
    const [, keyword, name, brace] = OPENING.exec(line) ?? [];
    if (name !== undefined) {
      if (!brace) fail(`Expected "{" after ${keyword} "${name}"`, at);
      const level = levels.at(-1);
      if (keyword === "level") {
        if (open.length) fail("A level can't be inside another block", at);
        add(levels, { name, at, end: at, layers: [] } as LevelBlock, `level "${name}"`);
      } else if (open.length !== 1 || open[0] !== level) fail("A layer belongs directly inside a level", at);
      else add(level!.layers, { name, at, end: at }, `layer "${name}" in level "${level!.name}"`);
    } else if (line.startsWith("}")) {
      if (!open.length) fail('Unexpected "}"', at);
      // Anything after the "}" is the parser's to report.
      const closed = open.pop();
      if (closed) closed.end = at;
      if (closed && line !== "}") fail(`Unexpected "${line.slice(1).trim()}"`, at);
    } else if (at > first && lines[at]!.trimStart().startsWith("%%{")) {
      fail("The header must come before any statement", at);
    } else {
      if (!open.length && line) {
        fail(
          at < first
            ? "Only the header and comments may come before the first level"
            : "Only comments may come between levels",
          at,
        );
      }
      if (PLATFORM.test(line)) open.push(undefined);
    }
  });
  const unclosed = open.findLast((block) => block);
  if (unclosed) fail('Missing "}"', unclosed.at);
  return levels;
};

/** Whether line `i` is one of those a Layer is read from: the header, the Level's own lines and the Layer's. */
export const inLayer = (i: number, header: number, level: LevelBlock, layer?: Block) =>
  i < header ||
  (i > level.at &&
    i < level.end &&
    i !== layer?.at &&
    i !== layer?.end &&
    !level.layers.some((other) => other !== layer && i >= other.at && i <= other.end));

/** The Source with only the Layer's lines left, everything else blanked. */
export const slice = (lines: readonly string[], header: number, level: LevelBlock, layer?: Block) =>
  lines
    // Spaces, not nothing, so that offsets stay; a CRLF's "\r" stays too.
    .map((line, i) => (inLayer(i, header, level, layer) ? line : line.replace(/[^\r]/g, " ")))
    .join("\n");

export interface SourceLevel {
  readonly name: string;
  readonly layers: readonly { readonly name?: string; readonly document: Document }[];
}

/** A Node's statement, up to its id: a Link's operator is where the id would be. */
const DECLARATION = /^\s*[A-Za-z_][\w-]*\s+(?=[A-Za-z_])/;

/** The statements of every Layer of every Level, checked against each other; `undefined` without Levels. */
export const parseLevels = (source: string) =>
  Effect.gen(function* () {
    const lines = source.split("\n");
    const blocks = yield* Effect.try({ try: () => blocksOf(lines), catch: (error) => error as ParseError });
    if (!blocks.length) return undefined;

    const failAt = (message: string, offset: number) => {
      const before = source.slice(0, offset).split("\n");
      return Effect.fail(new ParseError(message, before.length, before.at(-1)!.length + 1));
    };
    /** A written id, of a Node or a Link, to the Level that has it. */
    const owners = new Map<string, string>();
    const levels: SourceLevel[] = [];
    // Ahead of the parser, which would call a Node that a later Layer declares an unknown Link target.
    for (const { at, end } of blocks.flatMap((level) => level.layers)) {
      for (let i = at + 1; i < end; i++) {
        const before = DECLARATION.exec(lines[i]!)?.[0];
        if (before === undefined) continue;
        const id = /^[\w-]+/.exec(lines[i]!.slice(before.length))![0];
        const offset = lines.slice(0, i).join("\n").length + 1 + before.length;
        yield* failAt(`Declare "${id}" under its level: a layer lists only links`, offset);
      }
    }
    for (const level of blocks) {
      const layers: SourceLevel["layers"][number][] = [];
      /** A Link's id to the ends it first has in this Level. */
      const ends = new Map<string, string>();
      for (const layer of level.layers.length ? level.layers : [undefined]) {
        const document = yield* parseDocument(slice(lines, blocks[0]!.at, level, layer));
        const ids = document.nodes.map(({ id }) => ({ id: id.text, at: id.start }));
        for (const { id, from, fromPoint, to, attributes } of document.links) {
          if (id === undefined) continue;
          const at = attributes.find(({ key }) => key.text === "id")!.value!.start;
          const joins = JSON.stringify([fromPoint ? null : from.text, to?.text]);
          if ((ends.get(id) ?? joins) !== joins)
            yield* failAt(`Link id "${id}" is already used for another link in level "${level.name}"`, at);
          ends.set(id, joins);
          ids.push({ id, at });
        }
        for (const { id, at } of ids) {
          const owner = owners.get(id) ?? level.name;
          if (owner !== level.name)
            yield* failAt(`Id "${id}" is already used in level "${owner}". Ids must be unique across levels`, at);
          owners.set(id, owner);
        }
        layers.push({ ...(layer && { name: layer.name }), document });
      }
      levels.push({ name: level.name, layers });
    }
    return levels;
  });
