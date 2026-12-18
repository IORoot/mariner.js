/**
 * A problem in the Source. A plain `Error` (so it can reach library users as is)
 * with a `_tag` so Effect code can `catchTag` it.
 */
export class ParseError extends Error {
  readonly _tag: "ParseError" | "UnknownEntityError" = "ParseError";
  override readonly name: string = "ParseError";

  constructor(
    message: string,
    /** 1-based. */
    readonly line: number,
    /** 1-based. */
    readonly column: number,
  ) {
    super(`${line}:${column}: ${message}`);
  }
}

/** The Source uses an entity type that no registered pack defines. A kind of `ParseError`. */
export class UnknownEntityError extends ParseError {
  override readonly _tag = "UnknownEntityError";
  override readonly name = "UnknownEntityError";

  constructor(
    readonly entityType: string,
    line: number,
    column: number,
  ) {
    super(`Unknown entity type "${entityType}"`, line, column);
  }
}

/** An edit that can't be written into the Source, e.g. renaming to an id that is taken. */
export class EditError extends Error {
  readonly _tag = "EditError";
  override readonly name = "EditError";
}
