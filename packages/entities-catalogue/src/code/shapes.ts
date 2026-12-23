/**
 * What each idea in code looks like, whichever language has it: a class is the
 * same shape in PHP and in Java, and the colours say which it is. See
 * `languages.ts` for which language has what.
 */
import {
  cog,
  curve,
  cut,
  disc,
  line,
  oval,
  type Part,
  poly,
  rect,
  regular,
  ring,
  star,
  tile,
  word,
} from "../symbol.ts";

export interface Shape {
  /** `group` for what mostly holds other things, and is larger; `part` for the rest. */
  readonly size: "group" | "part";
  /** Other nodes may be put in it. */
  readonly holds: boolean;
  /** What classes and functions stand on: paler, so that they show against it. */
  readonly outer?: true;
  readonly parts: readonly Part[];
}

const group = (...parts: Part[]): Shape => ({ size: "group", holds: true, parts });
const outer = (...parts: Part[]): Shape => ({ ...group(...parts), outer: true });
/** A part with a body of its own, such as a function and its variables. */
const block = (...parts: Part[]): Shape => ({ size: "part", holds: true, parts });
const part = (...parts: Part[]): Shape => ({ size: "part", holds: false, parts });

const page = poly(1, 0, 9, 0, 9, 7.2, 6.4, 10, 1, 10);
const fold: Part = ["accent", poly(6.4, 9.6, 6.4, 7.2, 8.6, 7.2)];
const brace = (x: number, way: 1 | -1) =>
  line(
    1.3,
    x + 2 * way,
    9.4,
    x + 0.6 * way,
    9,
    x + 0.6 * way,
    6,
    x - 0.8 * way,
    5,
    x + 0.6 * way,
    4,
    x + 0.6 * way,
    1,
    x + 2 * way,
    0.6,
  );

/** The card a class is drawn as in UML: its name, then two lists. */
const card: Part[] = [
  ["body", tile(0.4, 0.2, 9.6, 9.8, 0.8)],
  ["light", rect(1.2, 4.4, 8.8, 6.8), rect(1.2, 1, 8.8, 3.7)],
];

export const SHAPES = {
  // --- What holds the rest ---
  namespace: outer(["body", brace(1.4, 1), brace(8.6, -1)], ["light", disc(5, 5, 1.2)]),
  package: outer(
    ["body", poly(5, 10, 9.6, 7.8, 9.6, 2.2, 5, 0, 0.4, 2.2, 0.4, 7.8)],
    ["light", poly(5, 9.2, 8.6, 7.6, 5, 6, 1.4, 7.6)],
    ["accent", rect(4.6, 0.4, 5.4, 5.8), poly(2.4, 8.1, 3.6, 8.7, 7.4, 6.9, 6.2, 6.3)],
  ),
  module: outer(
    ["body", rect(0.4, 0.2, 7.6, 7.4), disc(4, 8.2, 1.7), disc(8.2, 3.8, 1.7)],
    ["light", disc(1, 3.8, 1.2)],
  ),
  crate: outer(
    ["body", rect(0.4, 0.2, 9.6, 9.4)],
    ["light", line(1.3, 1.6, 1.4, 8.4, 8.2)],
    ["accent", cut(rect(0.4, 0.2, 9.6, 9.4), rect(1.8, 1.6, 8.2, 8))],
  ),
  library: outer(
    ["body", rect(0.4, 0.2, 2.8, 9.4), poly(6.2, 0.4, 8.2, 0, 9.8, 8.6, 7.8, 9)],
    ["accent", rect(3.2, 0.2, 5.8, 8)],
    ["light", rect(0.4, 6.8, 2.8, 7.8), rect(3.2, 1.6, 5.8, 2.6)],
  ),
  file: outer(["body", page], fold, [
    "light",
    line(0.9, 4, 6.4, 2.4, 4.6, 4, 2.8),
    line(0.9, 6, 6.4, 7.6, 4.6, 6, 2.8),
  ]),
  header: outer(["body", page], fold, ["light", ...word("H", [2.8, 1.8], 4.2, 5, 1.1)]),
  script: outer(["body", page], fold, ["light", line(1, 2.6, 6.2, 4.6, 4.4, 2.6, 2.6), rect(5, 1.9, 7.6, 2.9)]),
  schema: outer(
    ["accent", rect(4.6, 4, 5.4, 7), line(0.8, 1.8, 2.4, 1.8, 5, 8.2, 5, 8.2, 2.4)],
    ["body", tile(2.8, 6.6, 7.2, 9.8, 0.6), tile(0.2, 0.2, 3.4, 3, 0.5), tile(6.6, 0.2, 9.8, 3, 0.5)],
    ["light", rect(3.6, 7.8, 6.4, 8.6), tile(3.7, 0.8, 6.3, 3.4, 0.5)],
  ),
  class: group(...card, ["accent", rect(2, 7.9, 8, 8.8), rect(2, 5.2, 6.6, 6), rect(2, 2, 7.6, 2.8)]),
  "abstract-class": group(
    ["body", ...[0.2, 2.8, 5.4, 8].flatMap((at) => [rect(at, 8.6, at + 1.8, 9.8), rect(at, 0.2, at + 1.8, 1.4)])],
    ["body", ...[2.6, 5.4].flatMap((at) => [rect(0.2, at, 1.4, at + 1.9), rect(8.6, at, 9.8, at + 1.9)])],
    ["light", tile(2.2, 2.2, 7.8, 7.8, 0.5)],
    ["accent", rect(3.2, 5.6, 6.8, 6.5), rect(3.2, 3.6, 5.8, 4.5)],
  ),
  "data-class": group(...card, [
    "accent",
    disc(3, 8.3, 0.9),
    oval(3, 5.6, 1, 0.7),
    oval(3, 2.4, 1, 0.7),
    rect(4.8, 5.2, 8, 6),
    rect(4.8, 2, 8, 2.8),
  ]),
  record: group(
    ["body", tile(0.2, 1.2, 9.8, 8.8, 1)],
    [
      "light",
      disc(3, 5.8, 1.4),
      poly(1.2, 2.4, 4.8, 2.4, 4.2, 4.2, 1.8, 4.2),
      rect(5.8, 6, 8.8, 6.9),
      rect(5.8, 4.2, 8.8, 5.1),
      rect(5.8, 2.4, 7.8, 3.3),
    ],
  ),
  interface: group(
    ["accent", rect(1, 0.4, 4.2, 1.6), rect(4.4, 0.4, 5.6, 5)],
    ["body", ring(5, 7, 3, 1.3), tile(1.4, 0.2, 8.6, 1.8, 0.4)],
    ["light", disc(5, 7, 1.1)],
  ),
  trait: group(["body", ring(3.4, 5, 3.3, 1.2)], ["accent", ring(6.6, 5, 3.3, 1.2)], ["light", oval(5, 5, 0.9, 2)]),
  struct: group(
    ["body", tile(0.4, 0.2, 9.6, 9.8, 0.6)],
    [
      "light",
      rect(1.4, 6.9, 8.6, 8.8),
      rect(1.4, 4, 5.4, 6),
      rect(6.2, 4, 8.6, 6),
      rect(1.4, 1.2, 3.4, 3.2),
      rect(4.2, 1.2, 8.6, 3.2),
    ],
  ),
  union: group(
    ["body", disc(3.4, 5, 3.2), disc(6.6, 5, 3.2)],
    ["light", poly(5, 7.6, 6, 6.4, 6.4, 5, 6, 3.6, 5, 2.4, 4, 3.6, 3.6, 5, 4, 6.4)],
  ),
  enum: group(
    ["body", tile(0.4, 0.2, 9.6, 9.8, 0.8)],
    ["light", disc(2.6, 7.7, 1), disc(2.6, 5, 1), disc(2.6, 2.3, 1)],
    ["accent", rect(4.6, 7.2, 8.4, 8.2), rect(4.6, 4.5, 8.4, 5.5), rect(4.6, 1.8, 8.4, 2.8)],
  ),
  object: group(
    ["body", poly(5, 0, 9.4, 2.4, 9.4, 7.4, 5, 9.8, 0.6, 7.4, 0.6, 2.4)],
    ["light", poly(5, 9.2, 8.6, 7.3, 5, 5.3, 1.4, 7.3)],
    ["accent", poly(5.4, 4.6, 8.8, 6.6, 8.8, 2.7, 5.4, 0.8)],
  ),
  extension: group(
    ...card.slice(0, 1),
    ["light", rect(1.2, 1, 8.8, 7)],
    ["accent", rect(4.2, 1.7, 5.8, 6.3), rect(2.7, 3.2, 7.3, 4.8)],
  ),
  actor: group(
    ["body", disc(4, 7.4, 2.4), poly(0.4, 0.2, 7.6, 0.2, 7, 3.4, 5.4, 4.6, 2.6, 4.6, 1, 3.4)],
    ["light", tile(6, 5.6, 10, 9.6, 0.9), poly(6.4, 6.2, 7.8, 6.2, 6, 4.4)],
    ["accent", disc(7.1, 7.6, 0.4), disc(8.1, 7.6, 0.4), disc(9.1, 7.6, 0.4)],
  ),
  template: group(
    ["body", tile(0.2, 0.2, 9.8, 9.8, 1)],
    [
      "light",
      line(1, 2.6, 7.4, 1.2, 5, 2.6, 2.6),
      line(1, 7.4, 7.4, 8.8, 5, 7.4, 2.6),
      ...word("T", [3.4, 3], 3.2, 4, 1),
    ],
  ),
  table: group(
    ["light", tile(0.2, 0.4, 9.8, 9.6, 0.4)],
    [
      "body",
      rect(0.2, 7.2, 9.8, 9.6),
      rect(3, 0.4, 3.7, 8),
      rect(6.4, 0.4, 7.1, 8),
      rect(0.2, 2.5, 9.8, 3.1),
      rect(0.2, 4.9, 9.8, 5.5),
    ],
  ),
  view: group(
    ["body", poly(0, 5, 2.4, 7.6, 5, 8.6, 7.6, 7.6, 10, 5, 7.6, 2.4, 5, 1.4, 2.4, 2.4)],
    ["light", disc(5, 5, 2.6)],
    ["accent", disc(5, 5, 1.3)],
  ),

  // --- What does things ---
  function: block(
    ["body", disc(5, 5, 4.9)],
    ["light", line(1.2, 7.4, 8, 6, 8.2, 5.2, 7.2, 4.4, 2.8, 3.6, 1.8, 2.4, 2), rect(3, 5, 7, 6.1)],
  ),
  method: block(
    ["body", cog(5, 5, 5, 8, 1.1)],
    ["light", line(1, 4.2, 7.6, 3.2, 6.2, 3.2, 3.8, 4.2, 2.4), line(1, 5.8, 7.6, 6.8, 6.2, 6.8, 3.8, 5.8, 2.4)],
  ),
  procedure: block(["body", page], fold, ["light", cog(4.8, 3.9, 2.9, 8, 0.7)], ["accent", disc(4.8, 3.9, 1)]),
  block: block(
    ["body", tile(0.2, 0.2, 9.8, 9.8, 1.6)],
    [
      "light",
      line(1.1, 4.2, 8.2, 3, 8.2, 3, 5.8, 1.8, 5, 3, 4.2, 3, 1.8, 4.2, 1.8),
      line(1.1, 5.8, 8.2, 7, 8.2, 7, 5.8, 8.2, 5, 7, 4.2, 7, 1.8, 5.8, 1.8),
    ],
  ),
  macro: block(
    ["body", line(1.5, 3.8, 9.8, 2.6, 0.2), line(1.5, 7.4, 9.8, 6.2, 0.2)],
    ["accent", rect(0.4, 6, 9.8, 7.5), rect(0.2, 2.5, 9.6, 4)],
  ),
  cmdlet: block(
    ["body", tile(0.1, 1, 9.9, 9, 0.9)],
    ["light", line(1.2, 1.8, 7.2, 4.6, 5, 1.8, 2.8), rect(5.2, 2.2, 8.4, 3.3)],
  ),
  coroutine: block(
    ["body", curve(1.6, 5, 5, 3.9, 20, 165), poly(-0.2, 5.6, 3, 5.6, 1.2, 3)],
    ["accent", curve(1.6, 5, 5, 3.9, 200, 345), poly(10.2, 4.4, 7, 4.4, 8.8, 7)],
    ["light", disc(5, 5, 1.2)],
  ),
  goroutine: block(
    ["accent", rect(0, 7, 3, 7.8), rect(0.6, 4.6, 2.6, 5.4), rect(0, 2.2, 3, 3)],
    ["body", tile(3, 0.2, 9.6, 9, 3), disc(3.8, 8.4, 1), disc(8.8, 8.4, 1)],
    ["light", disc(5, 6.4, 1.3), disc(7.8, 6.4, 1.3)],
    ["accent", disc(5.4, 6.4, 0.5), disc(8.2, 6.4, 0.5)],
  ),
  trigger: block(
    ["body", ring(5, 5, 4.9, 1.4)],
    ["accent", ring(5, 5, 2.7, 0.8)],
    ["light", poly(5.8, 9, 3, 4.6, 4.8, 4.6, 4.2, 1, 7, 5.6, 5.2, 5.6)],
  ),
  event: part(["body", poly(6.6, 10, 1, 4.4, 4.4, 4.4, 3, 0, 9, 6, 5.6, 6)]),
  listener: block(
    ["body", curve(1.7, 5, 6, 3.6, -30, 180), line(1.7, 8.2, 4.4, 6, 2.4, 5, 0.6, 3, 1)],
    ["light", curve(1.1, 5, 6, 1.5, -40, 180)],
  ),
  delegate: block(
    ["accent", line(1, 3.4, 7, 6.6, 7), line(1, 3.4, 3, 6.6, 3)],
    ["body", disc(2, 5, 2), poly(6, 9, 9.8, 7, 6, 5.2), poly(6, 4.8, 9.8, 3, 6, 1)],
    ["light", disc(2, 5, 0.9)],
  ),

  // --- What holds a value ---
  property: part(
    ["accent", rect(0.2, 7, 9.8, 8), rect(0.2, 4.5, 9.8, 5.5), rect(0.2, 2, 9.8, 3)],
    ["body", disc(3, 7.5, 1.7), disc(7, 5, 1.7), disc(4, 2.5, 1.7)],
  ),
  field: part(
    ["body", tile(0.2, 1.6, 9.8, 8.4, 0.8)],
    ["light", rect(1.4, 2.9, 8.6, 7.1)],
    ["accent", rect(2.2, 3.6, 3.2, 6.4)],
  ),
  attribute: part(
    ["body", poly(0.2, 5, 3.4, 8.8, 9.8, 8.8, 9.8, 1.2, 3.4, 1.2)],
    ["light", disc(3.4, 5, 1), rect(5.4, 5.6, 8.6, 6.6), rect(5.4, 3.4, 7.8, 4.4)],
  ),
  variable: part(["body", tile(0.2, 0.2, 9.8, 9.8, 1.2)], ["light", ...word("X", [2.4, 2.2], 5.2, 5.6, 1.4)]),
  constant: part(
    ["accent", curve(1.4, 5, 6.2, 2.5, 0, 180), rect(1.8, 5, 3.2, 6.3), rect(6.8, 5, 8.2, 6.3)],
    ["body", tile(0.8, 0.1, 9.2, 6, 0.9)],
    ["light", disc(5, 3.6, 1), rect(4.5, 1.4, 5.5, 3.4)],
  ),
  static: part(
    ["accent", rect(4.6, 0, 5.4, 4.6)],
    ["body", rect(2, 4, 8, 5.2), poly(3.2, 5, 6.8, 5, 6.4, 8, 3.6, 8), rect(2.4, 8, 7.6, 9.8)],
  ),
  parameter: part(
    ["body", cut(tile(3.4, 0.4, 9.8, 9.6, 0.8), tile(4.9, 1.9, 8.3, 8.1, 0.3))],
    ["accent", poly(0, 4.2, 3.6, 4.2, 3.6, 2.4, 7, 5, 3.6, 7.6, 3.6, 5.8, 0, 5.8)],
  ),
  pointer: part(["body", poly(1.6, 10, 1.6, 1.4, 3.9, 3.6, 5.4, 0.2, 7.2, 1, 5.8, 4.3, 8.8, 4.5)]),
  type: part(["body", tile(0.2, 0.2, 9.8, 9.8, 1.2)], ["light", ...word("T", [2.2, 2], 5.6, 6, 1.5)]),
  annotation: part([
    "body",
    curve(1.3, 5, 5, 4.2, -300, -45),
    ring(5, 5, 2.2, 1.2),
    line(1.2, 6.8, 6.8, 6.8, 3.8, 8, 3.2, 9.2, 4.6),
  ]),
  channel: part(
    ["body", rect(1.4, 2.6, 8.6, 7.4), rect(0.1, 1.6, 1.6, 8.4), rect(8.4, 1.6, 9.9, 8.4)],
    ["light", poly(2.4, 4.4, 5.2, 4.4, 5.2, 3.2, 7.8, 5, 5.2, 6.8, 5.2, 5.6, 2.4, 5.6)],
  ),
  pipe: part(
    ["body", rect(0.2, 6, 5.8, 9), rect(4.2, 1, 9.8, 4), rect(3.6, 1, 6.4, 9)],
    ["accent", rect(0, 5.4, 1.4, 9.6), rect(8.6, 0.4, 10, 4.6)],
  ),
  future: part(
    ["accent", rect(1.2, 8.8, 8.8, 10), rect(1.2, 0, 8.8, 1.2)],
    ["body", poly(1.9, 8.8, 8.1, 8.8, 5.6, 5, 8.1, 1.2, 1.9, 1.2, 4.4, 5)],
    ["light", poly(3.4, 7.2, 6.6, 7.2, 5, 5), poly(2.8, 1.2, 7.2, 1.2, 5, 3.2)],
  ),
  alias: part(
    ["body", poly(0, 7, 3, 9.8, 3, 7.9, 10, 7.9, 10, 6.1, 3, 6.1, 3, 4.2)],
    ["accent", poly(10, 3, 7, 5.8, 7, 3.9, 0, 3.9, 0, 2.1, 7, 2.1, 7, 0.2)],
  ),
  vector: part(
    ["body", rect(0, 2.8, 10, 7.2)],
    ["light", rect(0.8, 3.6, 2.7, 6.4), rect(3.1, 3.6, 4.8, 6.4), rect(5.2, 3.6, 6.9, 6.4), rect(7.3, 3.6, 9.2, 6.4)],
    ["accent", line(0.9, 1.4, 9.4, 0.4, 9.4, 0.4, 0.6, 1.4, 0.6), line(0.9, 8.6, 9.4, 9.6, 9.4, 9.6, 0.6, 8.6, 0.6)],
  ),
  column: part(
    ["light", rect(0.2, 0.2, 3, 9.8), rect(7, 0.2, 9.8, 9.8)],
    ["body", rect(3, 0.2, 7, 9.8)],
    ["accent", rect(3, 7.6, 7, 9.8)],
  ),
  index: part(
    ["accent", line(1.8, 6.4, 3.6, 9.4, 0.6)],
    ["body", ring(4.2, 6, 3.9, 1.3)],
    ["light", rect(2.6, 6.8, 5.8, 7.5), rect(2.6, 5.4, 5.8, 6.1), rect(3, 4, 5.4, 4.7)],
  ),
  constraint: part(
    ["body", cut(tile(0.1, 3, 5.9, 7, 1.9), tile(1.5, 4.3, 4.5, 5.7, 0.65))],
    ["accent", cut(tile(4.1, 3, 9.9, 7, 1.9), tile(5.5, 4.3, 8.5, 5.7, 0.65))],
    [
      "light",
      poly(3, 9.8, 3.8, 9.8, 4, 7.8, 3.4, 7.8),
      poly(7, 9.8, 6.2, 9.8, 6, 7.8, 6.6, 7.8),
      poly(3, 0.2, 3.8, 0.2, 4, 2.2, 3.4, 2.2),
      poly(7, 0.2, 6.2, 0.2, 6, 2.2, 6.6, 2.2),
    ],
  ),
  sequence: part(["body", tile(0, 1.4, 10, 8.6, 0.9)], ["light", ...word("123", [1.1, 2.9], 7.8, 4.2, 0.85)]),
  symbol: part(["body", regular(5, 5, 5, 4)], ["light", star(5, 5, 2.8, 1.2, 5)]),
} satisfies Readonly<Record<string, Shape>>;

export type ShapeName = keyof typeof SHAPES;
