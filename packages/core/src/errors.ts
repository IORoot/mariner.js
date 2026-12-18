/**
 * A problem in the Source. A plain `Error` (so it can reach library users as is)
 * with a `_tag` so Effect code can `catchTag` it.
 */
export class ParseError extends Error {
  readonly _tag = "ParseError";
  override readonly name = "ParseError";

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
