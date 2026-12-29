/**
 * Flat shapes: those of Mermaid's flowcharts, lying on the ground and extruded a little way up, with the Label
 * written on top. Each is drawn for the size it is given, so that lines and corners keep theirs when it is
 * resized. `x` runs rightwards and `y` down the page, from the back to the front, in Units.
 */
import type { EntityType, FlatPart, FlatShape } from "@mariner/core";
import { along, type Outline } from "./outline.ts";

/** How high the face is that the words are on, and the raised lines on it. */
const FACE = 1.75;
const TOP = 2;
/** How thick a raised line is. */
const LINE = 0.4;

// --- Outlines ---

type Points = [number, number][];

const rect = (left: number, back: number, right: number, front: number): Points => [
  [left, back],
  [right, back],
  [right, front],
  [left, front],
];

/** Part of an ellipse, both ends included, in degrees clockwise from the right as seen from above. */
const arc = (x: number, y: number, across: number, deep: number, from: number, to: number): Points => {
  const steps = Math.ceil(Math.abs(to - from) / 11.25);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [x + Math.cos(angle) * across, y + Math.sin(angle) * deep];
  });
};

const oval = (x: number, y: number, across: number, deep: number): Points =>
  arc(x, y, across, deep, 0, 360).slice(0, -1);

const rounded = (w: number, d: number, radius: number): Points => {
  const r = Math.min(radius, w / 2, d / 2);
  return [
    ...arc(r, r, r, r, 180, 270),
    ...arc(w - r, r, r, r, 270, 360),
    ...arc(w - r, d - r, r, r, 0, 90),
    ...arc(r, d - r, r, r, 90, 180),
  ];
};

/** Stretched to fill the box. */
const fit = (outline: Points, w: number, d: number): Points => {
  const [xs, ys] = [outline.map(([x]) => x), outline.map(([, y]) => y)];
  const [left, back] = [Math.min(...xs), Math.min(...ys)];
  const [across, deep] = [w / (Math.max(...xs) - left), d / (Math.max(...ys) - back)];
  return outline.map(([x, y]) => [(x - left) * across, (y - back) * deep]);
};

/** Arcs from each of these spots round a circle, in degrees, to the next, bulging by `out` of the way between them. */
const scalloped = (spots: readonly number[], out: number): Points =>
  spots.flatMap((from, i) => {
    const to = spots[i + 1] ?? spots[0]! + 360;
    return Array.from({ length: 8 }, (_, step): [number, number] => {
      const [a, b] = [from, to].map((angle) => (angle * Math.PI) / 180) as [number, number];
      const [part, chord] = [step / 8, 2 * Math.sin((b - a) / 2)];
      const reach = Math.sin(part * Math.PI) * chord * out;
      const middle = (a + b) / 2;
      return [
        Math.cos(a) + (Math.cos(b) - Math.cos(a)) * part + Math.cos(middle) * reach,
        Math.sin(a) + (Math.sin(b) - Math.sin(a)) * part + Math.sin(middle) * reach,
      ];
    });
  });

/** How far a wavy edge goes either way. */
const WAVE = 0.6;
/** A wavy edge about `y`, from one `x` to another. */
const wave = (w: number, y: number, from: number, to: number): Points =>
  Array.from({ length: 25 }, (_, i) => {
    const x = from + ((to - from) * i) / 24;
    return [x, y + WAVE * Math.sin((x / w) * 2 * Math.PI)];
  });

/** A sheet with a wavy front edge, `x` and `y` from the corner. */
const sheet = (w: number, d: number, x = 0, y = 0): Points =>
  [[0, 0] as [number, number], [w, 0] as [number, number], ...wave(w, d - WAVE, w, 0)].map(([u, v]) => [x + u, y + v]);

const drum = (w: number, d: number, bulge: number): Points => [
  ...arc(w / 2, bulge, w / 2, bulge, 180, 360),
  ...arc(w / 2, d - bulge, w / 2, bulge, 0, 180),
];

/** A `{` as wide as `BRACE`. */
const BRACE = 2.6;
const brace = (d: number): Points => {
  const [thick, curl] = [0.9, Math.min(1.8, d / 4)];
  const [outer, inner] = [0.8, 0.8 + thick];
  return [
    ...arc(BRACE, curl, BRACE - outer, curl, 270, 180),
    ...arc(0, d / 2 - curl, outer, curl, 0, 90),
    ...arc(0, d / 2 + curl, outer, curl, 270, 360),
    ...arc(BRACE, d - curl, BRACE - outer, curl, 180, 90),
    ...arc(BRACE, d - curl, BRACE - inner, curl - thick, 90, 180),
    ...arc(BRACE, curl, BRACE - inner, curl - thick, 180, 270),
  ];
};
const mirrored = (outline: Points, w: number): Points => outline.map(([x, y]) => [w - x, y]);

// --- Parts ---

const body = (outline: Outline, to = FACE): FlatPart => ({ role: "body", outline, from: 0, to });
const raised = (outline: Outline, hole?: Outline): FlatPart => ({
  role: "accent",
  outline,
  ...(hole && { hole }),
  from: FACE,
  to: TOP,
});
const line = (...points: Points) => raised(along(LINE, points));

/** The box the words go in, by its sides. */
const words = (
  left: number,
  back: number,
  right: number,
  front: number,
  height = FACE,
): NonNullable<FlatShape["words"]> => ({
  x: left,
  y: back,
  width: right - left,
  depth: front - back,
  height,
});

// --- The shapes ---

type Draw = (w: number, d: number) => FlatShape;
type Footprint = { readonly width: number; readonly depth: number };

/** Drawn at its size, but below half its own it is squeezed instead, as its lines and corners no longer fit. */
const made = (draw: Draw, { width, depth }: Footprint, own: Footprint): FlatShape => {
  const [w, d] = [Math.max(width, own.width / 2), Math.max(depth, own.depth / 2)];
  const { parts, words } = draw(w, d);
  const [across, deep] = [width / w, depth / d];
  if (across === 1 && deep === 1) return { parts, ...(words && { words }) };
  const squeezed = (outline: Outline): Outline => outline.map(([x, y]) => [x * across, y * deep]);
  return {
    parts: parts.map((part) => ({
      ...part,
      outline: squeezed(part.outline),
      ...(part.hole && { hole: squeezed(part.hole) }),
    })),
    ...(words && {
      words: {
        ...words,
        x: words.x * across,
        y: words.y * deep,
        width: words.width * across,
        depth: words.depth * deep,
      },
    }),
  };
};

const flat = (name: string, width: number, depth: number, draw: Draw, extra: Partial<EntityType> = {}): EntityType => ({
  name,
  size: { width, depth, height: TOP },
  colourRoles: ["body", "accent"],
  flips: false,
  flat: (size) => made(draw, size, { width, depth }),
  ...extra,
});

/** One outline, and what is raised on it. */
const plain =
  (
    outline: (w: number, d: number) => Points,
    box?: (w: number, d: number) => FlatShape["words"],
    lines: (w: number, d: number) => FlatPart[] = () => [],
  ): Draw =>
  (w, d) => {
    const inside = box?.(w, d);
    return { parts: [body(outline(w, d)), ...lines(w, d)], ...(inside && { words: inside }) };
  };

const box = (w: number, d: number) => rect(0, 0, w, d);
const within = (across: number, deep: number) => (w: number, d: number) => words(across, deep, w - across, d - deep);
const circle = (w: number, d: number) => oval(w / 2, d / 2, w / 2, d / 2);
/** The largest box in an ellipse that is a little wider than it is deep. */
const inCircle = (w: number, d: number) => words(w * 0.1, d * 0.24, w * 0.9, d * 0.76);
/** How far a slanted side leans. */
const lean = (w: number, d: number) => Math.min(w / 4, d / 4);

/** Three of one outline, each in front of and above the last. */
const stacked =
  (outline: (w: number, d: number, x: number, y: number) => Points, front: number): Draw =>
  (w, d) => {
    const step = 1.1;
    const [across, deep] = [w - 2 * step, d - 2 * step];
    return {
      parts: [0, 1, 2].map((i) => body(outline(across, deep, (2 - i) * step, i * step), FACE - (2 - i) * 0.3)),
      words: words(0.4, 2 * step + 0.4, across - 0.4, d - front),
    };
  };

const frontAndBack = (width: number, depth: number, at: number): Pick<EntityType, "anchors"> => ({
  anchors: [
    { side: "back", offset: width / 2 },
    { side: "front", offset: width / 2 },
    { side: "left", offset: at },
    { side: "right", offset: at },
  ].filter(({ offset }) => offset <= Math.max(width, depth)) as NonNullable<EntityType["anchors"]>,
});

const cross = (w: number, d: number): Points => {
  const [long, half] = [0.96, LINE / Math.min(w, d)];
  const arms: Points = [];
  for (let turn = 0; turn < 4; turn++)
    for (const [x, y] of [
      [half, -half],
      [long, -half],
      [long, half],
    ] as const) {
      const angle = Math.PI / 4 + (turn * Math.PI) / 2;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      arms.push([w / 2 + ((x * cos - y * sin) * w) / 2, d / 2 + ((x * sin + y * cos) * d) / 2]);
    }
  return arms;
};

const BAR = 1.4;
const HALF = LINE / 2;

/** By name, in the order the Library lists them: the everyday ones first. */
export const flatShapes: Readonly<Record<string, EntityType>> = {
  "flat-rectangle": flat("Process", 14, 8, plain(box, within(0.5, 0.5))),
  "flat-rounded-rectangle": flat(
    "Event",
    14,
    8,
    plain((w, d) => rounded(w, d, 1.8), within(0.6, 0.6)),
  ),
  "flat-stadium": flat(
    "Terminal point",
    14,
    6,
    plain((w, d) => rounded(w, d, d), within(1.4, 0.5)),
  ),
  "flat-circle": flat("Start", 12, 12, plain(circle, inCircle)),
  "flat-diamond": flat(
    "Decision",
    16,
    14,
    plain(
      (w, d) => [
        [w / 2, 0],
        [w, d / 2],
        [w / 2, d],
        [0, d / 2],
      ],
      (w, d) => words(w * 0.2, d * 0.29, w * 0.8, d * 0.71),
    ),
  ),
  "flat-hexagon": flat(
    "Prepare conditional",
    16,
    8,
    plain(
      (w, d) => [
        [lean(w, d), 0],
        [w - lean(w, d), 0],
        [w, d / 2],
        [w - lean(w, d), d],
        [lean(w, d), d],
        [0, d / 2],
      ],
      within(1.4, 0.5),
    ),
  ),
  "flat-lean-right": flat(
    "Data input or output",
    16,
    8,
    plain(
      (w, d) => [
        [lean(w, d), 0],
        [w, 0],
        [w - lean(w, d), d],
        [0, d],
      ],
      within(1.8, 0.5),
    ),
  ),
  "flat-lean-left": flat(
    "Data output or input",
    16,
    8,
    plain(
      (w, d) => [
        [0, 0],
        [w - lean(w, d), 0],
        [w, d],
        [lean(w, d), d],
      ],
      within(1.8, 0.5),
    ),
  ),
  "flat-trapezoid-bottom": flat(
    "Priority action",
    16,
    8,
    plain(
      (w, d) => [
        [lean(w, d), 0],
        [w - lean(w, d), 0],
        [w, d],
        [0, d],
      ],
      within(1.8, 0.5),
    ),
  ),
  "flat-trapezoid-top": flat(
    "Manual operation",
    16,
    8,
    plain(
      (w, d) => [
        [0, 0],
        [w, 0],
        [w - lean(w, d), d],
        [lean(w, d), d],
      ],
      within(1.8, 0.5),
    ),
  ),
  "flat-cylinder": flat(
    "Database",
    12,
    12,
    plain(
      (w, d) => drum(w, d, 1.6),
      (w, d) => words(0.5, 3.6, w - 0.5, d - 1),
      (w) => [line(...arc(w / 2, 1.6, w / 2 - HALF, 1.6, 180, 0))],
    ),
  ),
  "flat-lined-cylinder": flat(
    "Disk storage",
    12,
    13,
    plain(
      (w, d) => drum(w, d, 1.6),
      (w, d) => words(0.5, 4.8, w - 0.5, d - 1),
      (w) => [1.6, 2.8].map((y) => line(...arc(w / 2, y, w / 2 - HALF, 1.6, 180, 0))),
    ),
  ),
  "flat-horizontal-cylinder": flat(
    "Direct access storage",
    16,
    8,
    plain(
      (w, d) => [...arc(1.5, d / 2, 1.5, d / 2, 90, 270), ...arc(w - 1.5, d / 2, 1.5, d / 2, -90, 90)],
      (w, d) => words(0.8, 0.8, w - 3.3, d - 0.8),
      (w, d) => [line(...arc(w - 1.5, d / 2, 1.5, d / 2 - HALF, 90, 270))],
    ),
  ),
  "flat-data-store": flat(
    "Data store",
    14,
    7,
    plain(box, within(0.5, 0.6), (w, d) => [HALF, d - HALF].map((y) => line([0, y], [w, y]))),
  ),
  "flat-framed-rectangle": flat(
    "Subprocess",
    16,
    8,
    plain(box, within(BAR + 0.4, 0.5), (w, d) => [BAR, w - BAR].map((x) => line([x, 0], [x, d]))),
  ),
  "flat-lined-rectangle": flat(
    "Lined process",
    15,
    8,
    plain(
      box,
      (w, d) => words(BAR + 0.4, 0.5, w - 0.5, d - 0.5),
      (_, d) => [line([BAR, 0], [BAR, d])],
    ),
  ),
  "flat-divided-rectangle": flat(
    "Divided process",
    14,
    9,
    plain(
      box,
      (w, d) => words(0.5, BAR + 0.5, w - 0.5, d - 0.4),
      (w) => [line([0, BAR], [w, BAR])],
    ),
  ),
  "flat-window-pane": flat(
    "Internal storage",
    15,
    9,
    plain(
      box,
      (w, d) => words(BAR + 0.4, BAR + 0.4, w - 0.4, d - 0.4),
      (w, d) => {
        const [near, far] = [BAR - HALF, BAR + HALF];
        // One outline, as two lines that cross would each draw their edges through the other.
        return [
          raised([
            [near, 0],
            [far, 0],
            [far, near],
            [w, near],
            [w, far],
            [far, far],
            [far, d],
            [near, d],
            [near, far],
            [0, far],
            [0, near],
            [near, near],
          ]),
        ];
      },
    ),
  ),
  "flat-stacked-rectangle": flat(
    "Multi-process",
    15,
    9,
    stacked((w, d, x, y) => rect(x, y, x + w, y + d), 0.4),
  ),
  "flat-tagged-rectangle": flat(
    "Tagged process",
    14,
    8,
    plain(
      box,
      (w, d) => words(0.5, 0.5, w - 0.5, d - 1.6),
      (w, d) => [
        raised([
          [w - 2, d],
          [w, d - 2],
          [w, d],
        ]),
      ],
    ),
  ),
  "flat-notched-rectangle": flat(
    "Card",
    14,
    8,
    plain(
      (w, d) => [
        [BAR, 0],
        [w, 0],
        [w, d],
        [0, d],
        [0, BAR],
      ],
      within(0.8, 0.8),
    ),
  ),
  "flat-sloped-rectangle": flat(
    "Manual input",
    14,
    9,
    plain(
      (w, d) => [
        [0, 2],
        [w, 0],
        [w, d],
        [0, d],
      ],
      (w, d) => words(0.5, 2.1, w - 0.5, d - 0.5),
    ),
  ),
  "flat-half-rounded-rectangle": flat(
    "Delay",
    14,
    8,
    plain(
      (w, d) => {
        const r = Math.min(d / 2, w / 2);
        return [[0, 0], ...arc(w - r, d / 2, r, d / 2, -90, 90), [0, d]];
      },
      (w, d) => words(0.5, 0.6, w - 1.5, d - 0.6),
    ),
  ),
  "flat-curved-trapezoid": flat(
    "Display",
    16,
    8,
    plain(
      (w, d) => [[0, d / 2], [lean(w, d) * 1.3, 0], ...arc(w - 2, d / 2, 2, d / 2, -90, 90), [lean(w, d) * 1.3, d]],
      within(1.8, 0.6),
    ),
  ),
  "flat-notched-pentagon": flat(
    "Loop limit",
    14,
    8,
    plain(
      (w, d) => [
        [2, 0],
        [w - 2, 0],
        [w, 2],
        [w, d],
        [0, d],
        [0, 2],
      ],
      (w, d) => words(0.6, 1, w - 0.6, d - 0.4),
    ),
  ),
  "flat-bow-tie-rectangle": flat(
    "Stored data",
    16,
    8,
    plain(
      (w, d) => [...arc(1.6, d / 2, 1.6, d / 2, 90, 270), ...arc(w, d / 2, 1.6, d / 2, 270, 90)],
      (w, d) => words(0.9, 0.6, w - 1.8, d - 0.6),
    ),
  ),
  "flat-odd": flat(
    "Odd",
    15,
    8,
    plain(
      (w, d) => [
        [0, 0],
        [w, 0],
        [w, d],
        [0, d],
        [lean(w, d), d / 2],
      ],
      (w, d) => words(2.1, 0.5, w - 0.4, d - 0.5),
    ),
  ),
  "flat-flag": flat(
    "Paper tape",
    14,
    9,
    plain((w, d) => [...wave(w, WAVE, 0, w), ...wave(w, d - WAVE, w, 0)], within(0.5, 1.4)),
  ),
  "flat-document": flat(
    "Document",
    14,
    9,
    plain(
      (w, d) => sheet(w, d),
      (w, d) => words(0.5, 0.4, w - 0.5, d - 1.4),
    ),
  ),
  "flat-lined-document": flat(
    "Lined document",
    15,
    9,
    plain(
      (w, d) => sheet(w, d),
      (w, d) => words(BAR + 0.4, 0.4, w - 0.5, d - 1.4),
      (w, d) => [line([BAR, 0], [BAR, d - WAVE + WAVE * Math.sin(((BAR - HALF) / w) * 2 * Math.PI)])],
    ),
  ),
  "flat-stacked-document": flat(
    "Multi-document",
    15,
    10,
    stacked((w, d, x, y) => sheet(w, d, x, y), 1.4),
  ),
  "flat-tagged-document": flat(
    "Tagged document",
    14,
    9,
    plain(
      (w, d) => sheet(w, d),
      (w, d) => words(0.5, 0.4, w - 0.5, d - 2),
      (w, d) => [raised([[w, d - WAVE - 2], ...wave(w, d - WAVE, w, w - 2.4)])],
    ),
  ),
  "flat-triangle": flat(
    "Extract",
    14,
    12,
    plain(
      (w, d) => [
        [w / 2, 0],
        [w, d],
        [0, d],
      ],
      (w, d) => words(w * 0.24, d * 0.52, w * 0.76, d - 0.4),
    ),
    // Where its sides reach the edges of its box.
    frontAndBack(14, 12, 11),
  ),
  "flat-flipped-triangle": flat(
    "Manual file",
    14,
    12,
    plain(
      (w, d) => [
        [0, 0],
        [w, 0],
        [w / 2, d],
      ],
      (w, d) => words(w * 0.24, 0.4, w * 0.76, d * 0.48),
    ),
    frontAndBack(14, 12, 1),
  ),
  "flat-double-circle": flat(
    "Stop, as a double circle",
    12,
    12,
    plain(
      circle,
      (w, d) => words(w * 0.15, d * 0.28, w * 0.85, d * 0.72),
      (w, d) => [
        raised(
          oval(w / 2, d / 2, w / 2 - 0.8, d / 2 - 0.8),
          oval(w / 2, d / 2, w / 2 - 0.8 - LINE, d / 2 - 0.8 - LINE),
        ),
      ],
    ),
  ),
  "flat-small-circle": flat("Start, small", 4, 4, plain(circle)),
  "flat-framed-circle": flat(
    "Stop",
    4,
    4,
    plain(circle, undefined, (w, d) => [raised(oval(w / 2, d / 2, w * 0.3, d * 0.3))]),
  ),
  "flat-filled-circle": flat("Junction", 3, 3, (w, d) => ({ parts: [{ ...body(circle(w, d)), role: "accent" }] })),
  "flat-crossed-circle": flat(
    "Summary",
    7,
    7,
    plain(circle, undefined, (w, d) => [raised(cross(w, d))]),
  ),
  "flat-filled-rectangle": flat("Fork or join", 14, 2, (w, d) => ({ parts: [{ ...body(box(w, d)), role: "accent" }] })),
  "flat-hourglass": flat(
    "Collate",
    8,
    9,
    plain((w, d) => [
      [0, 0],
      [w, 0],
      [w / 2 + 0.3, d / 2],
      [w, d],
      [0, d],
      [w / 2 - 0.3, d / 2],
    ]),
    frontAndBack(8, 9, 8),
  ),
  "flat-lightning-bolt": flat(
    "Communication link",
    7,
    11,
    plain((w, d) => [
      [w * 0.5, 0],
      [w * 0.88, 0],
      [w * 0.62, d * 0.38],
      [w, d * 0.38],
      [w * 0.24, d],
      [w * 0.4, d * 0.56],
      [0, d * 0.56],
    ]),
  ),
  "flat-curly-brace": flat("Comment", 16, 8, (w, d) => ({
    parts: [body(brace(d))],
    words: words(BRACE + 0.2, 0.4, w, d - 0.4, 0),
  })),
  "flat-curly-brace-right": flat("Comment, brace on the right", 16, 8, (w, d) => ({
    parts: [body(mirrored(brace(d), w))],
    words: words(0, 0.4, w - BRACE - 0.2, d - 0.4, 0),
  })),
  "flat-curly-braces": flat("Comment, braces on both sides", 18, 8, (w, d) => ({
    parts: [body(brace(d)), body(mirrored(brace(d), w))],
    words: words(BRACE + 0.2, 0.4, w - BRACE - 0.2, d - 0.4, 0),
  })),
  "flat-person": flat("Person", 12, 14, (w, d) => {
    const [head, neck] = [d * 0.21, d * 0.46];
    return {
      parts: [
        body(oval(w / 2, head, Math.min(head, w / 2), head)),
        body([
          ...arc(w * 0.32, neck + d * 0.2, w * 0.32, d * 0.2, 180, 270),
          ...arc(w * 0.68, neck + d * 0.2, w * 0.32, d * 0.2, 270, 360),
          [w, d],
          [0, d],
        ]),
      ],
      words: words(0.5, neck + d * 0.12, w - 0.5, d - 0.3),
    };
  }),
  "flat-cloud": flat(
    "Cloud",
    16,
    11,
    plain((w, d) => fit(scalloped([20, 75, 125, 170, 222, 278, 330], 0.42), w, d), within(2.2, 2.6)),
  ),
  "flat-bang": flat(
    "Bang",
    16,
    12,
    plain(
      (w, d) =>
        fit(
          scalloped(
            Array.from({ length: 14 }, (_, i) => (i * 360) / 14 + (i % 2) * 5),
            -0.32,
          ),
          w,
          d,
        ),
      within(2.8, 3),
    ),
  ),
  "flat-bucket": flat(
    "Object storage bucket",
    12,
    12,
    plain(
      (w, d) => [...arc(w / 2, 1.6, w / 2, 1.6, 180, 360), ...arc(w / 2, d - 1, w * 0.34, 1, 0, 180)],
      (w, d) => words(w * 0.13, 3.6, w * 0.87, d - 0.8),
      (w) => [line(...arc(w / 2, 1.6, w / 2 - HALF * 1.5, 1.6, 180, 0))],
    ),
  ),
  "flat-folder": flat(
    "Folder",
    14,
    10,
    plain(
      (w, d) => [
        [0, 0],
        [w * 0.36, 0],
        [w * 0.36 + 1.4, 1.4],
        [w, 1.4],
        [w, d],
        [0, d],
      ],
      (w, d) => words(0.5, 2.8, w - 0.5, d - 0.4),
      (w) => [line([0, 2.4], [w, 2.4])],
    ),
  ),
  "flat-browser": flat(
    "Browser window",
    15,
    10,
    plain(
      (w, d) => rounded(w, d, 0.8),
      (w, d) => words(0.5, 2.4, w - 0.5, d - 0.4),
      (w) => [line([0, 2], [w, 2]), ...[1.1, 2.2, 3.3].map((x) => raised(oval(x, 1, 0.38, 0.38)))],
    ),
  ),
  "flat-console": flat(
    "Terminal window",
    15,
    10,
    plain(
      (w, d) => rounded(w, d, 0.8),
      (w, d) => words(0.8, 3, w - 0.8, d - 0.7),
      (w, d) => [
        raised(rounded(w, d, 0.8), rect(LINE, LINE, w - LINE, d - LINE)),
        line([1.2, 1.1], [2.2, 1.9], [1.2, 2.7]),
        line([2.8, 2.7], [4.4, 2.7]),
      ],
    ),
  ),
};
