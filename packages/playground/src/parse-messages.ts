/** What the page and its parsing worker say to each other: plain data, as an error's class and what is beside a Map are lost in a copy. */
import {
  fromCopy,
  type MapCopy,
  type MarinerMap,
  parse,
  ParseError,
  toCopy,
  UnknownEntityError,
} from "mariner-js/parsing";

export interface Question {
  readonly source: string;
  /** Left out for a fresh layout. */
  readonly previous?: MapCopy;
}

/** A `ParseError`, whose message is without its position. */
interface Problem {
  readonly message: string;
  readonly line: number;
  readonly column: number;
  readonly entityType?: string;
}

export type Answer =
  | { readonly map: MapCopy }
  | { readonly problem: Problem }
  /** Any other error's message: a bug, or a diagram too large. */
  | { readonly failure: string };

/** The worker's first message, once it can be asked. */
export const READY = "ready";

export const questionOf = (source: string, previous?: MarinerMap): Question => ({
  source,
  ...(previous && { previous: toCopy(previous) }),
});

/** The worker's part. */
export const answerTo = async ({ source, previous }: Question): Promise<Answer> => {
  try {
    return { map: toCopy(await parse(source, previous ? { previous: fromCopy(previous) } : {})) };
  } catch (error) {
    if (!(error instanceof ParseError)) return { failure: error instanceof Error ? error.message : String(error) };
    const { line, column } = error;
    const message = error.message.slice(`${line}:${column}: `.length);
    return {
      problem: { message, line, column, ...(error instanceof UnknownEntityError && { entityType: error.entityType }) },
    };
  }
};

/** The Map in an answer. Throws the error, if it is one, as `parse` would. */
export const mapIn = (answer: Answer): MarinerMap => {
  if ("map" in answer) return fromCopy(answer.map);
  if ("failure" in answer) throw new Error(answer.failure);
  const { message, line, column, entityType } = answer.problem;
  throw entityType === undefined
    ? new ParseError(message, line, column)
    : new UnknownEntityError(entityType, line, column);
};
