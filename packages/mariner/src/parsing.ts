/**
 * The library without its Renderers, for the playground's worker, and what takes
 * a Map to a worker and back. Not published: `publishConfig` in package.json
 * leaves it out.
 */
import "./packs.ts";

export {
  check,
  fromCopy,
  type MapCopy,
  type MarinerMap,
  parse,
  ParseError,
  toCopy,
  UnknownEntityError,
} from "@mariner/core";
