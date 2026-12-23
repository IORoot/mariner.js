/**
 * A problem in the Source. A plain `Error` (so it can reach library users as is)
 * with a `_tag` so Effect code can `catchTag` it.
 */
export class ParseError extends Error {
  readonly _tag: "ParseError" | "UnknownEntityError" = "ParseError";
  override readonly name: string = "ParseError";

  /** The message without its position. */
  readonly problem: string;
  /** 1-based. */
  readonly line: number;
  /** 1-based. */
  readonly column: number;

  // Fields, not parameter properties: Node runs the update server from this TypeScript and can't strip those.
  constructor(message: string, line: number, column: number) {
    super(`${line}:${column}: ${message}`);
    this.problem = message;
    this.line = line;
    this.column = column;
  }
}

/** The Source uses an entity type that no registered pack defines. A kind of `ParseError`. */
export class UnknownEntityError extends ParseError {
  override readonly _tag = "UnknownEntityError";
  override readonly name = "UnknownEntityError";

  readonly entityType: string;

  constructor(entityType: string, line: number, column: number) {
    super(`Unknown entity type "${entityType}"`, line, column);
    this.entityType = entityType;
  }
}

/** An edit that can't be written into the Source, e.g. renaming to an id that is taken. */
export class EditError extends Error {
  readonly _tag = "EditError";
  override readonly name = "EditError";
}
