/**
 * The languages, a Pack to each: its colours, and what it is made of. A type is
 * named after the language and the idea, as in `php-class`. An idea that a
 * language has its own word for takes that word, and the shape it is most like:
 * Python's `attribute` is drawn as a `property` is.
 *
 * A new language is an entry here, one in `../index.ts`, its section in
 * `packages/mariner/src/sections.ts` and `examples/<section>.mariner`.
 */
import type { EntityPack } from "@mariner/core";
import { pack } from "../product.ts";
import { symbolModel } from "../symbol.ts";
import { type Shape, type ShapeName, SHAPES } from "./shapes.ts";

/** An idea drawn in the shape of the same name, or `[its word, the shape]`. */
type Idea = ShapeName | readonly [word: string, shape: ShapeName];

/** Partway to white. */
const pale = (colour: string) =>
  `#${[1, 3, 5]
    .map((at) => Number.parseInt(colour.slice(at, at + 2), 16))
    .map((part) =>
      Math.round(part + (255 - part) * 0.5)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

const language = (
  /** As it is written, and how its types begin. */
  [name, prefix]: readonly [string, string],
  colours: readonly [body: string, accent: string, light: string],
  ideas: readonly Idea[],
): EntityPack =>
  pack(
    Object.fromEntries(
      ideas.map((idea) => {
        const [word, shape] = typeof idea === "string" ? [idea, idea] : idea;
        const { size, holds, parts, outer }: Shape = SHAPES[shape];
        const [body, ...others] = colours;
        return [
          `${prefix}-${word}`,
          symbolModel({
            name: `${name} ${word.replaceAll("-", " ")}`,
            colours: [outer ? pale(body) : body, ...others],
            parts,
            side: size === "group" ? 9 : 7,
            corner: 0.4,
            holds,
            // It would cover the lettering on the Platform.
            emblem: false,
          }),
        ];
      }),
    ),
  );

/** By the Library section each is listed in, most used first. */
export const languages = {
  JavaScript: language(
    ["JavaScript", "js"],
    ["#f7df1e", "#323330", "#ffffff"],
    [
      "module",
      "class",
      "object",
      "function",
      "method",
      "property",
      "constant",
      "variable",
      ["promise", "future"],
      "event",
      "listener",
    ],
  ),
  Python: language(
    ["Python", "python"],
    ["#3776ab", "#ffd43b", "#ffffff"],
    [
      "package",
      "module",
      "class",
      ["dataclass", "data-class"],
      "function",
      "method",
      ["attribute", "property"],
      "constant",
      "variable",
      ["decorator", "annotation"],
      ["generator", "coroutine"],
    ],
  ),
  Java: language(
    ["Java", "java"],
    ["#e76f00", "#2f5d7c", "#ffffff"],
    [
      "package",
      "class",
      "abstract-class",
      "interface",
      "enum",
      "record",
      "method",
      "field",
      "constant",
      "variable",
      "annotation",
    ],
  ),
  PHP: language(
    ["PHP", "php"],
    ["#777bb3", "#3f436b", "#ffffff"],
    [
      "namespace",
      "class",
      "abstract-class",
      "interface",
      "trait",
      "enum",
      "function",
      "method",
      "property",
      "constant",
      "variable",
      "event",
      "listener",
    ],
  ),
  "C#": language(
    ["C#", "csharp"],
    ["#9b4f96", "#3d1a5b", "#ffffff"],
    [
      "namespace",
      "class",
      "interface",
      "struct",
      "record",
      "enum",
      "method",
      "property",
      "field",
      "constant",
      "variable",
      "event",
      "delegate",
      "attribute",
    ],
  ),
  TypeScript: language(
    ["TypeScript", "ts"],
    ["#3178c6", "#163a63", "#ffffff"],
    [
      "namespace",
      "module",
      "class",
      "interface",
      ["type-alias", "type"],
      "enum",
      "function",
      "method",
      "property",
      "constant",
      "variable",
      "event",
      "listener",
    ],
  ),
  "C++": language(
    ["C++", "cpp"],
    ["#00599c", "#659ad2", "#ffffff"],
    [
      "namespace",
      "header",
      "class",
      "struct",
      "template",
      "enum",
      "function",
      "method",
      "field",
      "pointer",
      "constant",
      "variable",
      "macro",
    ],
  ),
  Ruby: language(
    ["Ruby", "ruby"],
    ["#cc342d", "#7c1410", "#ffe0dd"],
    ["module", "class", "method", ["attribute", "property"], "constant", "variable", "block", "symbol"],
  ),
  C: language(
    ["C", "c"],
    ["#5c6bc0", "#283593", "#ffffff"],
    [
      ["source-file", "file"],
      "header",
      "struct",
      "union",
      "enum",
      ["typedef", "type"],
      "function",
      "pointer",
      "constant",
      "variable",
      "macro",
    ],
  ),
  Swift: language(
    ["Swift", "swift"],
    ["#f05138", "#7d1f10", "#ffffff"],
    [
      "module",
      "class",
      "struct",
      ["protocol", "interface"],
      "extension",
      "enum",
      "actor",
      "function",
      "method",
      "property",
      "constant",
      "variable",
      ["closure", "block"],
    ],
  ),
  Go: language(
    ["Go", "go"],
    ["#00add8", "#0b4a5c", "#ffffff"],
    [
      "package",
      "struct",
      "interface",
      "function",
      "method",
      "field",
      "constant",
      "variable",
      "pointer",
      "goroutine",
      "channel",
    ],
  ),
  R: language(
    ["R", "r"],
    ["#276dc3", "#8a9099", "#ffffff"],
    ["package", "script", ["data-frame", "table"], "function", "vector", ["list", "enum"], "variable"],
  ),
  Shell: language(
    ["Shell", "shell"],
    ["#4eaa25", "#1f2a1b", "#ffffff"],
    ["script", "function", "variable", ["argument", "parameter"], "alias", "pipe"],
  ),
  Kotlin: language(
    ["Kotlin", "kotlin"],
    ["#a97bff", "#4b1f9e", "#ffffff"],
    [
      "package",
      "class",
      "data-class",
      "interface",
      "object",
      "enum",
      "function",
      "method",
      "property",
      "constant",
      "variable",
      "coroutine",
    ],
  ),
  Scala: language(
    ["Scala", "scala"],
    ["#de3423", "#380d09", "#ffffff"],
    [
      "package",
      "class",
      ["case-class", "data-class"],
      "object",
      "trait",
      "enum",
      "method",
      ["value", "constant"],
      "variable",
    ],
  ),
  PowerShell: language(
    ["PowerShell", "powershell"],
    ["#2c5591", "#12243f", "#ffffff"],
    ["module", "script", "cmdlet", "class", "function", "parameter", "variable", "alias", ["pipeline", "pipe"]],
  ),
  Dart: language(
    ["Dart", "dart"],
    ["#0fa8d6", "#01579b", "#ffffff"],
    [
      "library",
      "class",
      ["mixin", "trait"],
      "extension",
      "enum",
      "function",
      "method",
      "field",
      "constant",
      "variable",
      "future",
      ["stream", "channel"],
    ],
  ),
  "Objective-C": language(
    ["Objective-C", "objc"],
    ["#438eff", "#1b1f27", "#ffffff"],
    [
      "header",
      "class",
      ["protocol", "interface"],
      ["category", "extension"],
      "method",
      "property",
      "constant",
      "variable",
      "pointer",
      "block",
      "macro",
    ],
  ),
  Rust: language(
    ["Rust", "rust"],
    ["#ce5a24", "#4a1a05", "#ffe3d1"],
    [
      "crate",
      "module",
      "struct",
      "enum",
      "trait",
      ["impl", "extension"],
      "function",
      "method",
      "field",
      "constant",
      "static",
      "variable",
      "macro",
    ],
  ),
  SQL: language(
    ["SQL", "sql"],
    ["#e38c00", "#5c3a00", "#ffffff"],
    [
      "schema",
      "table",
      "view",
      "column",
      "index",
      "constraint",
      ["stored-procedure", "procedure"],
      "function",
      "trigger",
      "sequence",
    ],
  ),
} satisfies Readonly<Record<string, EntityPack>>;
