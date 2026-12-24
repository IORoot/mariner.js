/**
 * The library without its Renderers, for the playground's worker, with what takes
 * a Map to a worker and back, and an edit from one Map to the next. Not published: `publishConfig` in package.json
 * leaves it out.
 */
import "./packs.ts";

export {
  carried,
  check,
  fromCopy,
  type MapCopy,
  type MarinerMap,
  parse,
  ParseError,
  toCopy,
  UnknownEntityError,
} from "@mariner/core";
