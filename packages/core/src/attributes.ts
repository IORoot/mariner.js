/**
 * Every attribute of a Node, defined once: which places accept it,
 * its value rule and error message, where it goes in the Map, and how an Edit
 * writes it or takes it away. Also the one way to add, change and remove an
 * item in a comma-separated list.
 */
import type { Change, Edit, PropertyEdit } from "./edit-types.ts";
import { type EntityType, getEntityType, type Registry } from "./entities.ts";
import { EditError } from "./errors.ts";
import {
  COLOUR,
  leads,
  LOOK_ATTRIBUTES,
  lookKey,
  lookOf,
  lookProblem,
  type LookKey,
  type SharedLookKey,
  writtenLook,
} from "./look.ts";
import type { MapLink, TopLabelKey, TopLabelStyle, MapNode } from "./map.ts";
import {
  ARROW_SIZE_WORDS,
  type ArrowHeads,
  type ArrowSize,
  ARROWHEADS,
  HEAD_SHAPES,
  type HeadShape,
  type Camera,
  LINE_STYLES,
  type LineStyle,
  type LinkOutline,
  MAX_LINK_UNITS,
  NODE_SIDES,
  type NodeSide,
  THICKNESS_WORDS,
  type Thickness,
  TRAFFIC,
  type Traffic,
  type TrafficWidth,
} from "./renderer.ts";
import type { Attribute, Icon, LinkStatement, NodeStatement, Placement, Side, Token } from "./syntax.ts";

export type Fail = (message: string, at: number) => never;

/** Where an attribute may be written. */
export type Place = "node" | "link" | "header";

// --- Value rules, used both reading the Source and writing an Edit ---

/** A palette name or a hex value: a Node's colours refuse opacity. */
export const OBJECT_COLOUR = /^([\w-]+|#([\da-f]{3}){1,2})$/i;

/** Units between two nodes placed beside each other: room for a cable. */
export const DEFAULT_GAP = 4;

/** Positions, via points, loose ends, gaps and heights are at most this many units in either direction. */
export const MAX_REACH = 2000;

/** Each whole number in `text`, with where it starts in the Source. */
const numbersIn = (text: string, start: number) =>
  [...text.matchAll(/-?\d+/g)].map((match) => ({ n: Number(match[0]), at: start + match.index! }));

/** Fails at the first of `numbers` that is past `max` in either direction. */
export const checkReach = (numbers: readonly { n: number; at: number }[], max: number, message: string, fail: Fail) => {
  const past = numbers.find(({ n }) => Math.abs(n) > max);
  if (past) fail(message, past.at);
};

const reachOf = ({ value }: Attribute, fail: Fail, message: string) =>
  checkReach(numbersIn(value!.text, value!.start), MAX_REACH, message, fail);

export const colourValue = ({ key, value }: Attribute, fail: Fail, valid = OBJECT_COLOUR): Token => {
  if (!value) fail(`Expected "${key.text}: <name or hex>"`, key.end);
  if (!valid.test(value!.text)) fail(`Invalid color "${value!.text}"`, value!.start);
  return value!;
};

export const opacityValue = ({ key, value }: Attribute, fail: Fail): Token => {
  if (!value || !/^(0|1|0?\.\d+)$/.test(value.text))
    fail(`"${key.text}" takes a number from 0 to 1`, value?.start ?? key.end);
  return value!;
};

/** An attribute's or setting's name today: `top-label` was once called `deboss`, which is still read. */
export const nameNow = (name: string): string => name.replace(/^deboss(?=$|-(?:size|align|color)$)/, "top-label");

const NUMBER = /^-?\d+(\.\d+)?$/;

const upToFour = (text: string) => NUMBER.test(text) && Number(text) >= 0 && Number(text) <= 4;
const FOUR = "a number of Units from 0 to 4";

/** A top label's and a Platform's shape settings: each a Header setting and a Platform's attribute. */
const TOP_LABEL_STYLE: Readonly<
  Record<TopLabelKey, { field: keyof TopLabelStyle; valid: (text: string) => boolean; takes: string; example: string }>
> = {
  "top-label-size": {
    field: "topLabelSize",
    valid: (text) => NUMBER.test(text) && Number(text) > 0,
    takes: "a number of Units above 0",
    example: "3",
  },
  "top-label-align": {
    field: "topLabelAlign",
    valid: (text) => ["left", "center", "right"].includes(text),
    takes: "left, center or right",
    example: "left",
  },
  "top-label-color": {
    field: "topLabelColor",
    valid: (text) => COLOUR.test(text),
    takes: "a colour name or hex value",
    example: "#ff8800",
  },
  "platform-depth": { field: "platformDepth", valid: (text) => upToFour(text), takes: FOUR, example: "0.5" },
  "platform-radius": { field: "platformRadius", valid: (text) => upToFour(text), takes: FOUR, example: "2" },
};

export const TOP_LABEL_KEYS = Object.keys(TOP_LABEL_STYLE) as TopLabelKey[];

/** What is wrong with a written top label setting. */
export const topLabelProblem = (key: TopLabelKey, text: string): string | undefined =>
  TOP_LABEL_STYLE[key].valid(text) ? undefined : `"${key}" takes ${TOP_LABEL_STYLE[key].takes}`;

/** What the Map says of the settings written, found by their attribute's name. */
export const topLabelStyle = (written: (key: TopLabelKey) => string | undefined): TopLabelStyle =>
  Object.fromEntries(
    TOP_LABEL_KEYS.flatMap((key) => {
      const text = written(key);
      return text === undefined
        ? []
        : [[TOP_LABEL_STYLE[key].field, key === "top-label-align" || key === "top-label-color" ? text : Number(text)]];
    }),
  );

const topLabelValue = ({ text, start }: Token, fail: Fail) => {
  if (text !== "on" && text !== "off") fail('Expected "top-label: on or off"', start);
};

export const lookValue = ({ key, value }: Attribute, fail: Fail): Token => {
  const problem = lookProblem(lookKey(key.text)!, value?.text ?? "");
  if (problem) fail(problem, value?.start ?? key.end);
  return value!;
};

/** A number as the Source has it, to two places. */
export const hundredths = (value: number): string => String(Math.round(value * 100) / 100);

// --- Editing a comma-separated list ---

export const replace = ({ start, end }: Token, text: string): Change => ({ start, end, text });

/** Where the spaces leading up to `at` begin. */
export const spaceStart = (source: string, at: number) => {
  while (source[at - 1] === " " || source[at - 1] === "\t") at--;
  return at;
};

const endOf = ({ key, value }: Attribute) => (value ?? key).end;

/** Takes items out of a comma-separated list, each along with its comma. At least one item must stay. */
export const without = (
  items: readonly { readonly start: number; readonly end: number }[],
  gone: (index: number) => boolean,
): Change[] => {
  const first = items.findIndex((_, index) => !gone(index));
  const leading = first > 0 ? [{ start: items[0]!.start, end: items[first]!.start, text: "" }] : [];
  const later = items.flatMap((item, index) =>
    index > first && gone(index) ? [{ start: items[index - 1]!.end, end: item.end, text: "" }] : [],
  );
  return [...leading, ...later];
};

const spansOf = (attributes: readonly Attribute[]) =>
  attributes.map((attribute) => ({ start: attribute.key.start, end: endOf(attribute) }));

/** Takes the `[ ]` out, with the space before them. */
const bracketsOut = (source: string, brackets: { start: number; end: number }): Change => ({
  start: spaceStart(source, brackets.start),
  end: brackets.end,
  text: "",
});

/** Takes attributes out, each along with its comma, and the `[ ]` if none are left. */
export const dropAttributes = (
  source: string,
  { attributes, brackets }: NodeStatement,
  gone: readonly Attribute[],
): Change[] => {
  if (attributes.every((attribute) => gone.includes(attribute))) return [bracketsOut(source, brackets!)];
  return without(spansOf(attributes), (index) => gone.includes(attributes[index]!));
};

/** Changes the value of one of the node's attributes, or (`null`) takes it out. */
export const changeValue = (
  source: string,
  node: NodeStatement,
  attribute: Attribute,
  value: string | null,
): Change[] => {
  if (value === null) return dropAttributes(source, node, [attribute]);
  if (value === attribute.value?.text) return [];
  const { key } = attribute;
  // One written under its old name takes the new one.
  const renamed = source.slice(key.start, key.end) === key.text ? [] : [replace(key, key.text)];
  return [...renamed, replace(attribute.value!, value)];
};

/** Adds an attribute after the others, giving the node `[ ]` if it has none. */
export const addAttribute = ({ id, label, attributes }: NodeStatement, text: string): Change[] => {
  const last = attributes.at(-1);
  const at = last ? endOf(last) : (label ?? id).end;
  return [{ start: at, end: at, text: last ? `, ${text}` : ` [${text}]` }];
};

// --- The definitions ---

/** What reading a node's attributes collects. */
interface Reading {
  readonly fail: Fail;
  readonly type: string;
  readonly entityType: EntityType;
  readonly registry: Registry;
  readonly placement: { -readonly [K in keyof Placement]: Placement[K] };
  readonly colors: Record<string, Token>;
  readonly icons: Icon[];
  alsoIn?: readonly Token[];
  gap?: { key: Token; units: number };
}

/** A property Edit without its node. */
type Removal = PropertyEdit extends infer E ? (E extends { id: string } ? Omit<E, "id"> : never) : never;

interface Example {
  /** The entity type to write it on; a server by default. */
  readonly type?: string;
  /** What goes between the `[ ]`. */
  readonly text: string;
  /** What the Map says of the node once it is read. */
  readonly expect: Readonly<Record<string, unknown>>;
  /** An Edit that takes it away again, when there is one; the node's id is filled in. */
  readonly remove?: Removal;
  /** Why no Edit takes it away, when none does. Exactly one of this and `remove` is given. */
  readonly noRemoval?: string;
  /** What stays written once `remove` has taken it away, as the text between the `[ ]`. */
  readonly left?: string;
}

export interface NodeAttribute {
  readonly name: string;
  readonly places: readonly Place[];
  /** Whether a written key is this attribute's: its name, or one of a family's. */
  readonly claims: (key: string) => boolean;
  /** May be written more than once. */
  readonly repeats?: boolean;
  /** Part of where a node is put. */
  readonly placing?: boolean;
  /** Checks one written attribute and records it, as the Source is read in order. */
  readonly check?: (attribute: Attribute, reading: Reading) => void;
  /** Checked once every attribute has been read, in the order of this list. */
  readonly checkAfter?: (attribute: Attribute, reading: Reading) => void;
  /** Settles what the others read, once all are checked. */
  readonly resolve?: (reading: Reading) => void;
  /** What this attribute adds to the node in the Map. */
  readonly toMap?: (node: NodeStatement) => Partial<MapNode>;
  readonly example: Example;
}

const define = (
  name: string,
  rest: Omit<NodeAttribute, "name" | "places" | "claims"> & {
    claims?: NodeAttribute["claims"];
    places?: readonly Place[];
  },
): NodeAttribute => ({
  name,
  places: ["node"],
  claims: (key) => key === name,
  ...rest,
});

/** `count` whole numbers separated by commas. */
const units = ({ key, value }: Attribute, count: 1 | 2 | 4, shape: string, fail: Fail): number[] => {
  const parts = value?.text.split(",").map((part) => part.trim()) ?? [];
  if (parts.length !== count || !parts.every((part) => /^-?\d+$/.test(part))) {
    fail(`Expected "${key.text}: ${shape}" in whole units`, value?.start ?? key.end);
  }
  return parts.map(Number);
};

const distance = (attribute: Attribute, fail: Fail) => {
  const [n] = units(attribute, 1, "n", fail);
  if (n! < 0) fail(`"${attribute.key.text}" cannot be negative`, attribute.value!.start);
  if (n! > MAX_REACH)
    fail(
      attribute.key.text === "gap" ? `"gap" is at most ${MAX_REACH} units` : `"z" is at most ${MAX_REACH} units`,
      attribute.value!.start,
    );
  return n!;
};

/** A node's spot is decided by `at`, or by a side and `nudge`, either of which may be missing. */
const checkNotCombined = ({ text, start }: Token, { placement, fail }: Reading) => {
  const others = [
    placement.at && "at",
    text !== "nudge" && placement.beside?.side,
    (text === "at" || text === "nudge") && placement.nudge && "nudge",
  ];
  const other = others.find(Boolean);
  if (other) fail(`"${text}" cannot be combined with "${other}"`, start);
};

/** Placement, turn, size and membership are geometry: moving, resizing and turning rewrite them, and no Edit takes one away. */
const NO_EDIT_REMOVES = "geometry: rewritten by move, resize and rotate, never removed";

const offset = (name: "at" | "nudge", shape: string, example: Example) =>
  define(name, {
    placing: true,
    check: (attribute, reading) => {
      checkNotCombined(attribute.key, reading);
      const [x, y] = units(attribute, 2, shape, reading.fail);
      reachOf(attribute, reading.fail, `"${name}" is at most ${MAX_REACH} units in either direction`);
      reading.placement[name] = { x: x!, y: y! };
    },
    example,
  });

const _SIDES = ["right-of", "left-of", "above", "below"] as const satisfies readonly Side[];

const side = (name: Side, example: Example) =>
  define(name, {
    placing: true,
    check: ({ key, value }, reading) => {
      checkNotCombined(key, reading);
      if (!value || !/^[A-Za-z_][\w-]*$/.test(value.text))
        reading.fail(`Expected "${key.text}: <id>"`, value?.start ?? key.end);
      reading.placement.beside = { side: name, target: value!, gap: DEFAULT_GAP };
    },
    example,
  });

const flag = (name: "crisp" | "collapsed", rest: Pick<NodeAttribute, "toMap" | "example">) =>
  define(name, {
    check: ({ value }, { fail }) => {
      if (value) fail(`"${name}" takes no value`, value.start);
    },
    ...rest,
  });

/** Carried by the icons it applies to: see `icon`. */
const CRISP = flag("crisp", {
  example: {
    text: "icon: cloud on top, crisp",
    expect: { icons: [{ source: "cloud", on: "top", crisp: true }] },
    remove: { type: "flag", flag: "crisp", set: false },
    left: "icon: cloud on top",
  },
});

const isColourKey = (key: string) => key === "color" || key.startsWith("color.");

const LOOK_EXAMPLES: Readonly<Record<LookKey, { text: string; expect: NonNullable<MapNode["look"]> }>> = {
  size: { text: "text-size: 14", expect: { size: 14 } },
  color: { text: "text-color: red", expect: { color: "red" } },
  background: { text: "text-bg: #fff", expect: { background: "#fff" } },
  font: { text: "text-font: mono", expect: { font: "mono" } },
  padding: { text: "text-padding: 4,8", expect: { padding: [4, 8] } },
  position: { text: "text-position: top", expect: { position: "top" } },
  style: { text: "text-style: callout", expect: { style: "callout" } },
  lineLength: { text: "text-line-length: 40", expect: { lineLength: 40 } },
  offset: { text: "text-offset: 0,-12", expect: { offset: [0, -12] } },
  template: {
    text: 'live-template: "<b class=\\qa,b\\q>{{cpu}}]</b>\\n}%%"',
    expect: { template: '<b class="a,b">{{cpu}}]</b>\n}%%' },
  },
  href: { text: "href: https://example.dev", expect: { href: "https://example.dev" } },
  opens: { text: 'opens: "Shop, code"', expect: { opens: "Shop, code" } },
};

const LOOK_KEYS = Object.keys(LOOK_ATTRIBUTES) as LookKey[];

/** Each part of a label's look, as every place that takes one defines it: where it may be written, its name and its example. */
const LOOKS = LOOK_KEYS.map((key) => ({
  key,
  name: LOOK_ATTRIBUTES[key],
  // All but where a label leads can be set for every label in the Header.
  places: (leads(key) ? ["node", "link"] : ["node", "link", "header"]) as readonly Place[],
  ...LOOK_EXAMPLES[key],
}));

const looks = LOOKS.map(({ key, name, places, text, expect }) =>
  define(name, {
    places,
    check: (attribute, { fail }) => void lookValue(attribute, fail),
    toMap: (node) => {
      const written = node.attributes.find((a) => a.key.text === name);
      const look = written?.value && lookOf({ [written.key.text]: written.value.text });
      return look ? { look } : {};
    },
    example: { text, expect: { look: expect }, remove: { type: "look", kind: "node", key, value: "" } },
  }),
);

export const NODE_ATTRIBUTES: readonly NodeAttribute[] = [
  offset("at", "x,y", { text: "at: 4,2", expect: { position: { x: 4, y: 2 } }, noRemoval: NO_EDIT_REMOVES }),
  offset("nudge", "dx,dy", {
    text: "right-of: b, nudge: 3,0",
    expect: { position: { x: 11, y: 0 } },
    noRemoval: NO_EDIT_REMOVES,
  }),
  side("right-of", { text: "right-of: b", expect: { position: { x: 8, y: 0 } }, noRemoval: NO_EDIT_REMOVES }),
  side("left-of", { text: "left-of: b", expect: { position: { x: -8, y: 0 } }, noRemoval: NO_EDIT_REMOVES }),
  side("above", { text: "above: b", expect: { position: { x: 0, y: -8 } }, noRemoval: NO_EDIT_REMOVES }),
  side("below", { text: "below: b", expect: { position: { x: 0, y: 8 } }, noRemoval: NO_EDIT_REMOVES }),
  define("gap", {
    placing: true,
    check: (attribute, reading) => {
      reading.gap = { key: attribute.key, units: distance(attribute, reading.fail) };
    },
    resolve: ({ gap, placement, fail }) => {
      if (!gap) return;
      if (!placement.beside) fail('"gap" needs "right-of", "left-of", "above" or "below"', gap.key.start);
      placement.beside = { ...placement.beside!, gap: gap.units };
    },
    example: { text: "right-of: b, gap: 6", expect: { position: { x: 10, y: 0 } }, noRemoval: NO_EDIT_REMOVES },
  }),
  define("z", {
    check: (attribute, { placement, fail }) => {
      placement.z = distance(attribute, fail);
    },
    example: { text: "z: 2", expect: { position: { z: 2 } }, noRemoval: NO_EDIT_REMOVES },
  }),
  define("opacity", {
    check: (attribute, { fail }) => void opacityValue(attribute, fail),
    toMap: ({ attributes }) => {
      const written = attributes.find((a) => a.key.text === "opacity")?.value;
      return written && Number(written.text) < 1 ? { opacity: Number(written.text) } : {};
    },
    example: { text: "opacity: 0.5", expect: { opacity: 0.5 }, remove: { type: "opacity", opacity: 1 } },
  }),
  define("rotate", {
    check: (attribute, { placement, fail }) => {
      const [degrees] = units(attribute, 1, "degrees", fail);
      if (![0, 90, 180, 270].includes(degrees!)) fail('"rotate" takes 0, 90, 180 or 270', attribute.value!.start);
      placement.turns = degrees! / 90;
    },
    example: { text: "rotate: 90", expect: { rotate: 90 }, noRemoval: NO_EDIT_REMOVES },
  }),
  define("size", {
    check: ({ key, value }, { placement, fail }) => {
      const [, width, depth] = /^(\d+)\s*x\s*(\d+)$/.exec(value?.text ?? "") ?? [];
      if (!(Number(width) > 0 && Number(depth) > 0))
        fail('Expected "size: <width>x<depth>" in whole units', value?.start ?? key.end);
      placement.size = { width: Number(width), depth: Number(depth) };
    },
    example: {
      type: "vpc",
      text: "size: 12x12",
      expect: { size: { width: 12, depth: 12 } },
      noRemoval: NO_EDIT_REMOVES,
    },
  }),
  define("also-in", {
    check: ({ key, value }, reading) => {
      if (!value || !/^[A-Za-z_][\w-]*(\s+[A-Za-z_][\w-]*)*$/.test(value.text))
        reading.fail('Expected "also-in: <id> <id>"', value?.start ?? key.end);
      reading.alsoIn = [...value!.text.matchAll(/\S+/g)].map(({ 0: text, index: at }) => ({
        text,
        start: value!.start + at,
        end: value!.start + at + text.length,
      }));
    },
    toMap: ({ alsoIn }) => (alsoIn ? { alsoIn: alsoIn.map((token) => token.text) } : {}),
    example: { text: "also-in: q", expect: { alsoIn: ["q"] }, noRemoval: NO_EDIT_REMOVES },
  }),
  flag("collapsed", {
    toMap: ({ attributes }) => (attributes.some((a) => a.key.text === "collapsed") ? { collapsed: true } : {}),
    example: {
      text: "collapsed",
      expect: { collapsed: true },
      remove: { type: "flag", flag: "collapsed", set: false },
    },
  }),
  CRISP,
  define("top-label", {
    check: ({ key, value }, { fail }) => topLabelValue(value ?? { text: "", start: key.end, end: key.end }, fail),
    toMap: ({ attributes }) => {
      const written = attributes.find((a) => a.key.text === "top-label")?.value;
      return written ? { topLabel: written.text === "on" } : {};
    },
    example: { text: "top-label: off", expect: { topLabel: false }, remove: { type: "top-label" } },
  }),
  ...TOP_LABEL_KEYS.map((name) =>
    define(name, {
      check: ({ key, value }, { fail }) => {
        const problem = topLabelProblem(name, value?.text ?? "");
        if (problem) fail(problem, value?.start ?? key.end);
      },
      toMap: ({ attributes }) =>
        topLabelStyle((key) => attributes.find((a) => a.key.text === name && key === name)?.value?.text),
      example: {
        text: `${name}: ${TOP_LABEL_STYLE[name].example}`,
        expect: topLabelStyle((key) => (key === name ? TOP_LABEL_STYLE[name].example : undefined)) as Partial<MapNode>,
        remove: { type: "top-label-style", key: name, value: "" },
      },
    }),
  ),
  define("color", {
    claims: isColourKey,
    checkAfter: (attribute, { type, entityType, colors, fail }) => {
      const { key } = attribute;
      const role = key.text === "color" ? entityType.colourRoles[0] : key.text.slice("color.".length);
      if (role === undefined || !entityType.colourRoles.includes(role)) {
        fail(`Entity type "${type}" has no colour role${role === undefined ? "s" : ` "${role}"`}`, key.start);
      }
      if (Object.hasOwn(colors, role!)) fail(`Duplicate colour for role "${role}"`, key.start);
      colors[role!] = colourValue(attribute, fail);
    },
    toMap: ({ colors }) =>
      colors ? { colors: Object.fromEntries(Object.entries(colors).map(([role, token]) => [role, token.text])) } : {},
    example: {
      text: "color.light: blue",
      expect: { colors: { light: "blue" } },
      remove: { type: "color", role: "light", color: "" },
    },
  }),
  define("icon", {
    repeats: true,
    checkAfter: ({ key, value }, { type, registry, icons, fail }) => {
      const slots = registry.type(type)!.iconSlots?.map((slot) => slot.name) ?? [];
      const match = /^(.*\S)\s+on\s+([\w-]+)$/.exec(value?.text ?? "");
      if (!match) fail('Expected "icon: <name, path or URL> on <slot or face>"', value?.start ?? key.end);
      const [, source, on] = match as unknown as [string, string, string];
      if (!FACES.includes(on) && !slots.includes(on)) {
        const names = [...new Set([...slots, ...FACES])];
        const list = `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;
        fail(`"${type}" has no icon slot "${on}": use ${list}`, value!.end - on.length);
      }
      icons.push({ source, on });
    },
    toMap: ({ icons, attributes }) =>
      icons.length
        ? {
            icons: icons.map((icon) => ({
              ...icon,
              ...(attributes.some(({ key }) => CRISP.claims(key.text)) && { crisp: true }),
            })),
          }
        : {},
    example: {
      text: "icon: cloud on top",
      expect: { icons: [{ source: "cloud", on: "top" }] },
      remove: { type: "icon", index: 0 },
    },
  }),
  ...looks,
];

/** The definition that claims an attribute's key, or a failure for an unknown one. */
const claimedBy = <T extends { readonly claims: (key: string) => boolean }>(
  definitions: readonly T[],
  { key }: Attribute,
  kind: string,
  fail: Fail,
): T => {
  const definition = definitions.find((one) => one.claims(key.text));
  if (!definition) fail(`Unknown ${kind} attribute "${key.text}"`, key.start);
  return definition!;
};

/** Faces that take an icon whether or not the entity type has slots. */
const FACES = ["top", "front", "left", "right"];

const named = (name: string) => NODE_ATTRIBUTES.find((attribute) => attribute.name === name)!;

/** Whether a written key is part of where a node is put: `at`, `nudge`, `gap` or a side. */
export const isPlacing = (key: string): boolean =>
  NODE_ATTRIBUTES.some((attribute) => attribute.placing && attribute.claims(key));

/** What a node's attributes say: where it goes, its colours and icons, the platforms it also stands on. */
export interface NodeReading {
  readonly placement: Placement;
  readonly colors?: Readonly<Record<string, Token>>;
  readonly icons: readonly Icon[];
  readonly alsoIn?: readonly Token[];
}

/** Reads and checks every attribute of a node, failing at the first mistake. */
export const readNodeAttributes = (
  attributes: readonly Attribute[],
  type: string,
  entityType: EntityType,
  registry: Registry,
  fail: Fail,
): NodeReading => {
  const reading: Reading = { fail, type, entityType, registry, placement: {}, colors: {}, icons: [] };
  const seen = new Set<string>();
  for (const attribute of attributes) {
    const { key } = attribute;
    const definition = claimedBy(NODE_ATTRIBUTES, attribute, "node", fail);
    if (!definition.repeats) {
      if (seen.has(key.text)) fail(`Duplicate attribute "${key.text}"`, key.start);
      seen.add(key.text);
    }
    definition.check?.(attribute, reading);
  }
  for (const definition of NODE_ATTRIBUTES) definition.resolve?.(reading);
  for (const definition of NODE_ATTRIBUTES.filter((one) => one.checkAfter)) {
    for (const attribute of attributes.filter(({ key }) => definition.claims(key.text)))
      definition.checkAfter!(attribute, reading);
  }
  return {
    placement: reading.placement,
    ...(Object.keys(reading.colors).length && { colors: reading.colors }),
    icons: reading.icons,
    ...(reading.alsoIn && { alsoIn: reading.alsoIn }),
  };
};

/** The fields a node's attributes give it in the Map. */
export const nodeFields = (node: NodeStatement): Partial<MapNode> => {
  let fields: Partial<MapNode> = {};
  for (const definition of NODE_ATTRIBUTES) {
    const next = definition.toMap?.(node);
    if (next)
      fields = { ...fields, ...next, ...(fields.look && next.look && { look: { ...fields.look, ...next.look } }) };
  }
  return fields;
};

// --- Writing and removing, for the properties an Edit changes ---

const attributesOf = (node: NodeStatement, definition: NodeAttribute) =>
  node.attributes.filter(({ key }) => definition.claims(key.text));

export const setOpacity = (source: string, node: NodeStatement, value: number): Change[] => {
  if (!(value >= 0 && value <= 1)) throw new EditError("Opacity is a number from 0 to 1");
  const text = value === 1 ? null : hundredths(value);
  const [attribute] = attributesOf(node, named("opacity"));
  if (attribute) return changeValue(source, node, attribute, text);
  return text === null ? [] : addAttribute(node, `opacity: ${text}`);
};

export const setColour = (source: string, node: NodeStatement, role: string, value: string): Change[] => {
  if (role === undefined) throw new EditError("A colour needs a role to go on");
  // The parser has checked that `color.<role>` names one of the type's roles,
  // so a plain `color` is for this one if the Map gives it no other key.
  const token = node.colors?.[role];
  const attribute = token && node.attributes.find((a) => a.value?.start === token.start);
  if (value && !OBJECT_COLOUR.test(value)) throw new EditError(`Invalid color "${value}"`);
  if (attribute) return changeValue(source, node, attribute, value || null);
  return value ? addAttribute(node, `color.${role}: ${value}`) : [];
};

export const setIcon = (
  source: string,
  node: NodeStatement,
  index: number | undefined,
  icon: Icon | undefined,
): Change[] => {
  // Anything that would end the value early or swallow what follows it.
  if (icon && (!icon.source.trim() || /[\]"\n\r]|%%|,\s*[A-Za-z_]/.test(icon.source))) {
    throw new EditError(`Can't write "${icon.source}" as an icon`);
  }
  const value = icon ? `${icon.source.trim()} on ${icon.on}` : null;
  if (index === undefined) return value ? addAttribute(node, `icon: ${value}`) : [];
  const icons = attributesOf(node, named("icon"));
  const attribute = icons[index];
  if (!attribute) return [];
  if (value !== null || icons.length > 1) return changeValue(source, node, attribute, value);
  // `crisp` says nothing without an icon.
  return dropAttributes(source, node, [attribute, ...attributesOf(node, CRISP)]);
};

export const setFlag = (source: string, node: NodeStatement, name: "collapsed" | "crisp", set: boolean): Change[] => {
  const [attribute] = attributesOf(node, named(name));
  if (set) return attribute ? [] : addAttribute(node, name);
  return attribute ? changeValue(source, node, attribute, null) : [];
};

/** Whether the node says it is collapsed. */
export const isCollapsed = (node: NodeStatement): boolean => attributesOf(node, named("collapsed")).length > 0;

/** `undefined` takes the node's own choice away, leaving it to the Header's. */
export const setTopLabel = (source: string, node: NodeStatement, on: boolean | undefined): Change[] => {
  const [attribute] = attributesOf(node, named("top-label"));
  const text = on === undefined ? null : on ? "on" : "off";
  if (attribute) return changeValue(source, node, attribute, text);
  return text === null ? [] : addAttribute(node, `top-label: ${text}`);
};

/** An empty value takes the node's own setting away, leaving it to the Header's. */
export const setTopLabelStyle = (source: string, node: NodeStatement, key: TopLabelKey, value: string): Change[] => {
  const problem = value && topLabelProblem(key, value);
  if (problem) throw new EditError(problem);
  const [attribute] = attributesOf(node, named(key));
  if (attribute) return changeValue(source, node, attribute, value || null);
  return value ? addAttribute(node, `${key}: ${value}`) : [];
};

export const setLook = (source: string, node: NodeStatement, key: LookKey | undefined, value: string): Change[] => {
  if (key === undefined) {
    const all = node.attributes.filter((a) => lookKey(a.key.text));
    return all.length ? dropAttributes(source, node, all) : [];
  }
  value = writtenLook(key, value);
  const problem = value && lookProblem(key, value);
  if (problem) throw new EditError(problem);
  const attribute = node.attributes.find((a) => a.key.text === LOOK_ATTRIBUTES[key]);
  if (attribute) return changeValue(source, node, attribute, value || null);
  return value ? addAttribute(node, `${LOOK_ATTRIBUTES[key]}: ${value}`) : [];
};

/** Takes away how a node's label looks, but not where it leads. */
export const unstyled = (source: string, node: NodeStatement): Change[] => {
  const all = node.attributes.filter((a) => lookKey(a.key.text) && !leads(lookKey(a.key.text)));
  return all.length ? dropAttributes(source, node, all) : [];
};

/** Takes away all of a node's colours, and its opacity. */
export const resetStyle = (source: string, node: NodeStatement): Change[] => {
  const all = [...attributesOf(node, named("color")), ...attributesOf(node, named("opacity"))];
  // Kept in the order the node has them.
  const gone = node.attributes.filter((attribute) => all.includes(attribute));
  return gone.length ? dropAttributes(source, node, gone) : [];
};

/** Gives a node each of `colors` that its type has a role for. */
export const paintChanges = (
  node: NodeStatement,
  colors: Readonly<Record<string, string>>,
  next?: number,
): Change[] => {
  const roles = getEntityType(node.type.text)?.colourRoles.filter((role) => colors[role]) ?? [];
  const changes: Change[] = [];
  const added: string[] = [];
  for (const role of roles) {
    const value = colors[role]!;
    if (!OBJECT_COLOUR.test(value)) throw new EditError(`Invalid color "${value}"`);
    const token = node.colors?.[role];
    if (!token) added.push(`color.${role}: ${value}`);
    else if (token.text !== value) changes.push(replace(token, value));
  }
  if (next !== undefined) {
    // Written even when solid, where there is one already: taking it out could collide with what is added.
    const token = attributesOf(node, named("opacity"))[0]?.value;
    const value = hundredths(next);
    if (token && token.text !== value) changes.push(replace(token, value));
    else if (!token && next < 1) added.push(`opacity: ${value}`);
  }
  return added.length ? [...changes, ...addAttribute(node, added.join(", "))] : changes;
};

// --- Links ---

/** Where a link's end meets a node: a side, and how far along it. */
const SIDE_VALUE = /^(\w+)(?:\s+(\d+))?$/;
const POINTS = /^-?\d+\s*,\s*-?\d+(\s+-?\d+\s*,\s*-?\d+)*$/;

/** What reading a link's attributes collects. */
interface LinkReading {
  startHead?: HeadShape;
  endHead?: HeadShape;
  startHeadColor?: Token;
  endHeadColor?: Token;
  readonly fail: Fail;
  /** Where a loose end is: it has no side. */
  readonly loose: boolean;
  color?: Token;
  readonly look: Record<string, Token>;
  id?: string;
  traffic?: Traffic;
  trafficColor?: Token;
  trafficOpacity?: Token;
  trafficWidth?: TrafficWidth;
  outlineColor?: Token;
  outlineOpacity?: Token;
  arrowheads?: ArrowHeads;
  arrowSize?: ArrowSize;
  startHeadSize?: ArrowSize;
  endHeadSize?: ArrowSize;
  line?: LineStyle;
  outline?: LinkOutline;
  thickness?: Thickness;
  readonly sides: { from?: NodeSide; to?: NodeSide };
  readonly offsets: { from?: number; to?: number };
  via?: { x: number; y: number }[];
}

/** What a link's attributes say, as the Source writes them. */
export interface LinkValues {
  readonly id?: string | undefined;
  readonly color?: string | undefined;
  readonly look?: Readonly<Record<string, string>> | undefined;
  readonly traffic?: Traffic | undefined;
  readonly trafficColor?: string | undefined;
  readonly trafficOpacity?: string | undefined;
  readonly trafficWidth?: TrafficWidth | undefined;
  readonly outlineColor?: string | undefined;
  readonly outlineOpacity?: string | undefined;
  readonly arrowheads?: ArrowHeads | undefined;
  readonly startHead?: HeadShape | undefined;
  readonly endHead?: HeadShape | undefined;
  readonly startHeadColor?: string | undefined;
  readonly endHeadColor?: string | undefined;
  /** In units. */
  readonly arrowSize?: ArrowSize | undefined;
  readonly startHeadSize?: ArrowSize | undefined;
  readonly endHeadSize?: ArrowSize | undefined;
  readonly line?: LineStyle | undefined;
  readonly outline?: LinkOutline | undefined;
  /** In units. */
  readonly thickness?: Thickness | undefined;
  readonly fromSide?: NodeSide | undefined;
  readonly toSide?: NodeSide | undefined;
  readonly fromAt?: number | undefined;
  readonly toAt?: number | undefined;
  readonly via?: readonly { readonly x: number; readonly y: number }[] | undefined;
}

/** An Edit of one link, without its id. */
type LinkRemoval = Edit extends infer E
  ? E extends { type: "restyle" | "look" | "reshape"; id: string }
    ? Omit<E, "id">
    : never
  : never;

export interface LinkAttribute {
  readonly name: string;
  readonly places: readonly Place[];
  readonly claims: (key: string) => boolean;
  readonly check: (attribute: Attribute, reading: LinkReading) => void;
  /** How it is written, in the order a link writes its attributes; `loose` if the link ends at a point. */
  readonly write: (values: LinkValues, loose: boolean) => string[];
  readonly example: {
    /** What goes between the `[ ]`. */
    readonly text: string;
    /** What the Map says of the link once it is read. */
    readonly expect: Partial<MapLink>;
    /** An Edit that takes it away again, when there is one; the link's id is filled in. */
    readonly remove?: LinkRemoval;
    /** Why no Edit takes it away, when none does. Exactly one of this and `remove` is given. */
    readonly noRemoval?: string;
  };
}

const defineLink = (
  name: string,
  rest: Omit<LinkAttribute, "name" | "places" | "claims"> & { places?: readonly Place[] },
): LinkAttribute => ({ name, places: ["link"], claims: (key) => key === name, ...rest });

/** An attribute that takes one of `values`, which the reading keeps as `field`. */
const choiceLink = <T extends string>(
  name: string,
  values: readonly T[],
  field: "arrowheads" | "line",
  example: LinkAttribute["example"],
): LinkAttribute =>
  defineLink(name, {
    check: ({ key, value }, reading) => {
      const one = values.find((candidate) => candidate === value?.text);
      if (!one) reading.fail(`Expected "${name}: ${values.join(", ")}"`, value?.start ?? key.end);
      Object.assign(reading, { [field]: one });
    },
    write: (written) => (written[field] ? [`${name}: ${written[field]}`] : []),
    example,
  });

/**
 * A number of units, or one of the old `words`, which stand for fixed numbers of units.
 * Written back as a number, so an Edit that rewrites the link drops the old word.
 */
const unitsLink = (
  name: "arrowSize" | "thickness" | "start-head-size" | "end-head-size",
  words: Readonly<Record<string, number>>,
  field: "arrowSize" | "thickness" | "startHeadSize" | "endHeadSize",
  example: LinkAttribute["example"],
): LinkAttribute =>
  defineLink(name, {
    check: ({ key, value }, reading) => {
      const text = value?.text ?? "";
      const units = Object.hasOwn(words, text) ? words[text]! : /^\d*\.?\d+$/.test(text) ? Number(text) : NaN;
      if (!(units > 0 && units <= MAX_LINK_UNITS))
        reading.fail(
          `Expected "${key.text}: a number of units from 0 to ${MAX_LINK_UNITS}${Object.keys(words).length ? `, or ${Object.keys(words).join(", ")}` : ""}"`,
          value?.start ?? key.end,
        );
      Object.assign(reading, { [field]: units });
    },
    write: (written) => (written[field] !== undefined ? [`${name}: ${written[field]}`] : []),
    example,
  });

/** `reshape` rewrites a side from where the line runs: it never leaves the side unwritten. */
const SIDES_STAY = "a side is rewritten by reshape, never removed";

const linkSide = (name: "from" | "to", example: LinkAttribute["example"]): LinkAttribute =>
  defineLink(name, {
    check: ({ key, value }, { fail, loose, sides, offsets }) => {
      const [, written, at] = SIDE_VALUE.exec(value?.text ?? "") ?? [];
      const side = NODE_SIDES.find((one) => one === written);
      if (!side) fail(`Expected "${key.text}: left, top, right or bottom"`, value?.start ?? key.end);
      if (at !== undefined) offsets[name] = Number(at);
      if (name === "to" && loose) fail("A loose end has no side", key.start);
      sides[name] = side!;
    },
    write: (values, loose) => {
      const side = values[`${name}Side`];
      const at = values[`${name}At`];
      return side && (name === "from" || !loose) ? [`${name}: ${at === undefined ? side : `${side} ${at}`}`] : [];
    },
    example,
  });

const linkColour = (
  name: "traffic-color" | "traffic-opacity" | "outline-color" | "outline-opacity",
  field: "trafficColor" | "trafficOpacity" | "outlineColor" | "outlineOpacity",
  example: LinkAttribute["example"],
): LinkAttribute =>
  defineLink(name, {
    // Only a line may have opacity in its colour: a Node has its own attribute for it.
    check: (attribute, reading) => {
      reading[field] = name.endsWith("-color")
        ? colourValue(attribute, reading.fail, COLOUR)
        : opacityValue(attribute, reading.fail);
    },
    write: (values) => (values[field] ? [`${name}: ${values[field]}`] : []),
    example,
  });

const linkHead = (name: "start-head" | "end-head", field: "startHead" | "endHead", shape: HeadShape) =>
  defineLink(name, {
    check: ({ key, value }, reading) => {
      const one = HEAD_SHAPES.find((candidate) => candidate === value?.text);
      if (!one) reading.fail(`Expected "${name}: ${HEAD_SHAPES.join(", ")}"`, value?.start ?? key.end);
      reading[field] = one!;
    },
    write: (written) => (written[field] ? [`${name}: ${written[field]}`] : []),
    example: {
      text: `${name}: ${shape}`,
      expect: { [field]: shape },
      remove: { type: "restyle", [field]: "" },
    },
  });

const linkHeadColour = (name: "start-head-color" | "end-head-color", field: "startHeadColor" | "endHeadColor") =>
  defineLink(name, {
    check: (attribute, reading) => {
      reading[field] = colourValue(attribute, reading.fail, COLOUR);
    },
    write: (written) => (written[field] ? [`${name}: ${written[field]}`] : []),
    example: { text: `${name}: red`, expect: { [field]: "red" }, remove: { type: "restyle", [field]: "" } },
  });

const linkLooks: LinkAttribute[] = LOOKS.map(({ key, name, places, text, expect }) =>
  defineLink(name, {
    places,
    check: (attribute, { fail, look }) => {
      look[attribute.key.text] = lookValue(attribute, fail);
    },
    // All the look attributes a link has, in the order it has them.
    write: (values) =>
      key === LOOK_KEYS[0] ? Object.entries(values.look ?? {}).map(([name, value]) => `${name}: ${value}`) : [],
    example: { text, expect: { look: expect }, remove: { type: "look", kind: "link", key, value: "" } },
  }),
);

export const LINK_ATTRIBUTES: readonly LinkAttribute[] = [
  defineLink("id", {
    check: ({ key, value }, reading) => {
      if (!value || !/^[A-Za-z_][\w-]*$/.test(value.text))
        reading.fail(`Expected "${key.text}: <id>"`, value?.start ?? key.end);
      reading.id = value!.text;
    },
    write: ({ id }) => (id ? [`id: ${id}`] : []),
    // Only a rename changes it: live values are sent to it.
    example: {
      text: "id: wan1",
      expect: { id: "wan1" },
      noRemoval: "a rename changes a link's id, and no Edit takes it away",
    },
  }),
  defineLink("color", {
    check: (attribute, reading) => {
      reading.color = colourValue(attribute, reading.fail, COLOUR);
    },
    write: ({ color }) => (color ? [`color: ${color}`] : []),
    example: { text: "color: red", expect: { color: "red" }, remove: { type: "restyle", color: "" } },
  }),
  ...linkLooks,
  defineLink("traffic", {
    check: ({ key, value }, reading) => {
      const traffic = TRAFFIC.find((one) => one === value?.text);
      if (!traffic) reading.fail(`Expected "traffic: ${TRAFFIC.join(", ")}"`, value?.start ?? key.end);
      reading.traffic = traffic!;
    },
    write: ({ traffic }) => (traffic ? [`traffic: ${traffic}`] : []),
    example: { text: "traffic: comet", expect: { traffic: "comet" }, remove: { type: "restyle", traffic: "" } },
  }),
  linkColour("traffic-color", "trafficColor", {
    text: "traffic-color: red",
    expect: { trafficStyle: { color: "red" } },
    remove: { type: "restyle", trafficColor: "" },
  }),
  linkColour("traffic-opacity", "trafficOpacity", {
    text: "traffic-opacity: 0.5",
    expect: { trafficStyle: { opacity: 0.5 } },
    remove: { type: "restyle", trafficOpacity: "" },
  }),
  linkColour("outline-color", "outlineColor", {
    text: "outline-color: red",
    expect: { outlineStyle: { color: "red" } },
    remove: { type: "restyle", outlineColor: "" },
  }),
  linkColour("outline-opacity", "outlineOpacity", {
    text: "outline-opacity: 0.5",
    expect: { outlineStyle: { opacity: 0.5 } },
    remove: { type: "restyle", outlineOpacity: "" },
  }),
  choiceLink("arrowheads", ARROWHEADS, "arrowheads", {
    text: "arrowheads: both",
    expect: { arrowheads: "both" },
    remove: { type: "restyle", arrowheads: "" },
  }),
  linkHead("start-head", "startHead", "diamond"),
  linkHead("end-head", "endHead", "circle-open"),
  linkHeadColour("start-head-color", "startHeadColor"),
  linkHeadColour("end-head-color", "endHeadColor"),
  unitsLink("arrowSize", ARROW_SIZE_WORDS, "arrowSize", {
    text: "arrowSize: 0.5",
    expect: { arrowSize: 0.5 },
    remove: { type: "restyle", arrowSize: "" },
  }),
  unitsLink("start-head-size", ARROW_SIZE_WORDS, "startHeadSize", {
    text: "start-head-size: 0.8",
    expect: { startHeadSize: 0.8 },
    remove: { type: "restyle", startHeadSize: "" },
  }),
  unitsLink("end-head-size", ARROW_SIZE_WORDS, "endHeadSize", {
    text: "end-head-size: 0.8",
    expect: { endHeadSize: 0.8 },
    remove: { type: "restyle", endHeadSize: "" },
  }),
  choiceLink("line", LINE_STYLES, "line", {
    text: "line: dashed",
    expect: { line: "dashed" },
    remove: { type: "restyle", line: "" },
  }),
  defineLink("outline", {
    check: ({ key, value }, reading) => {
      if (value?.text !== "none") reading.fail('Expected "outline: none"', value?.start ?? key.end);
      reading.outline = "none";
    },
    write: ({ outline }) => (outline ? [`outline: ${outline}`] : []),
    example: { text: "outline: none", expect: { outline: "none" }, remove: { type: "restyle", outline: "" } },
  }),
  unitsLink("thickness", THICKNESS_WORDS, "thickness", {
    text: "thickness: 0.1",
    expect: { thickness: 0.1 },
    remove: { type: "restyle", thickness: "" },
  }),
  defineLink("traffic-width", {
    check: ({ key, value }, reading) => {
      const units = /^\d*\.?\d+$/.test(value?.text ?? "") ? Number(value!.text) : NaN;
      if (!(units > 0 && units <= MAX_LINK_UNITS))
        reading.fail(
          `Expected "traffic-width: a number of units from 0 to ${MAX_LINK_UNITS}"`,
          value?.start ?? key.end,
        );
      reading.trafficWidth = units;
    },
    write: ({ trafficWidth }) => (trafficWidth !== undefined ? [`traffic-width: ${trafficWidth}`] : []),
    example: {
      text: "traffic-width: 0.4",
      expect: { trafficWidth: 0.4 },
      remove: { type: "restyle", trafficWidth: "" },
    },
  }),
  linkSide("from", { text: "from: top 2", expect: { fromSide: "top", fromAt: 2 }, noRemoval: SIDES_STAY }),
  linkSide("to", { text: "to: left", expect: { toSide: "left" }, noRemoval: SIDES_STAY }),
  defineLink("via", {
    check: (attribute, reading) => {
      const { key, value } = attribute;
      if (!POINTS.test(value?.text ?? ""))
        reading.fail('Expected "via: x,y x,y" in whole units', value?.start ?? key.end);
      reachOf(attribute, reading.fail, `"via" is at most ${MAX_REACH} units in either direction`);
      reading.via = [...value!.text.matchAll(/(-?\d+)\s*,\s*(-?\d+)/g)].map(([, x, y]) => ({
        x: Number(x),
        y: Number(y),
      }));
    },
    write: ({ via }) => (via?.length ? [`via: ${via.map(({ x, y }) => `${x},${y}`).join(" ")}`] : []),
    example: {
      text: "via: 4,4 6,4",
      expect: {
        via: [
          { x: 4, y: 4 },
          { x: 6, y: 4 },
        ],
      },
      remove: { type: "reshape", via: [] },
    },
  }),
];

/** What a link's attributes say; `loose` if it ends at a point. Fails at the first mistake. */
export const readLinkAttributes = (attributes: readonly Attribute[], loose: boolean, fail: Fail) => {
  const reading: LinkReading = { fail, loose, look: {}, sides: {}, offsets: {} };
  for (const attribute of attributes) {
    claimedBy(LINK_ATTRIBUTES, attribute, "link", fail).check(attribute, reading);
  }
  const {
    id,
    color,
    look,
    traffic,
    trafficColor,
    trafficOpacity,
    trafficWidth,
    outline,
    outlineColor,
    outlineOpacity,
    sides,
    offsets,
    via,
  } = reading;
  return {
    ...(id && { id }),
    ...(reading.arrowheads && { arrowheads: reading.arrowheads }),
    ...(reading.startHead && { startHead: reading.startHead }),
    ...(reading.endHead && { endHead: reading.endHead }),
    ...(reading.startHeadColor && { startHeadColor: reading.startHeadColor }),
    ...(reading.endHeadColor && { endHeadColor: reading.endHeadColor }),
    ...(reading.arrowSize !== undefined && { arrowSize: reading.arrowSize }),
    ...(reading.startHeadSize !== undefined && { startHeadSize: reading.startHeadSize }),
    ...(reading.endHeadSize !== undefined && { endHeadSize: reading.endHeadSize }),
    ...(reading.line && { line: reading.line }),
    ...(outline && { outline }),
    ...(reading.thickness && { thickness: reading.thickness }),
    ...(Object.keys(look).length && { look }),
    ...(color && { color }),
    ...(traffic && { traffic }),
    ...(trafficWidth && { trafficWidth }),
    ...(trafficColor && { trafficColor }),
    ...(trafficOpacity && { trafficOpacity }),
    ...(outlineColor && { outlineColor }),
    ...(outlineOpacity && { outlineOpacity }),
    ...(sides.from && { fromSide: sides.from }),
    ...(sides.to && { toSide: sides.to }),
    ...(offsets.from !== undefined && { fromAt: offsets.from }),
    ...(offsets.to !== undefined && { toAt: offsets.to }),
    ...(via && { via }),
  };
};

/** The attributes a link is written with, in their order, to go between `[ ]`; empty if it has none. */
export const writeLinkAttributes = (values: LinkValues, loose: boolean): string =>
  LINK_ATTRIBUTES.flatMap((one) => one.write(values, loose)).join(", ");

// --- The Header ---

/** The Header's stale timeout setting. */
export const STALE_AFTER = "stale-after";

/** The Header's camera setting. */
export const CAMERA = "camera";

/** The Header's setting for top labels, on unless it says off. */
export const TOP_LABEL = "top-label";

const cameraValue = ({ text, start }: Token, fail: Fail): Camera => {
  const parts = text.split(",").map((part) => part.trim());
  const [panX, panY, zoom, yaw] = parts.map(Number);
  const [pitch, roll] = parts.slice(4).map(Number);
  if ((parts.length !== 4 && parts.length !== 6) || !parts.every((part) => NUMBER.test(part)) || !(zoom! > 0)) {
    fail('Expected "camera: panX,panY,zoom,yaw"', start);
  }
  return {
    panX: panX!,
    panY: panY!,
    zoom: zoom!,
    yaw: yaw!,
    ...(parts.length === 6 && { pitch: pitch!, roll: roll! }),
  };
};

export interface HeaderSetting {
  readonly name: string;
  readonly places: readonly Place[];
  /** What the value is called when it is missing. */
  readonly shape: string;
  /** Its value runs on past commas, up to one that a name follows. Otherwise it is a single word. */
  readonly runs: boolean;
  /** Where it goes in the Map: with the label look of every label, or on its own. */
  readonly look: boolean;
  /** What is wrong with a written value, as its message and, for a camera, the camera it says. */
  readonly check: (value: Token, fail: Fail) => Camera | undefined;
  readonly example: {
    /** What goes between the `%%{ }%%`. */
    readonly text: string;
    /** What the Map says of the header once it is read. */
    readonly expect: Readonly<Record<string, unknown>>;
    /** An Edit that takes it away again, when there is one. */
    readonly remove?: Edit;
    /** Why no Edit takes it away, when none does. Exactly one of this and `remove` is given. */
    readonly noRemoval?: string;
  };
}

export const HEADER_SETTINGS: readonly HeaderSetting[] = [
  {
    name: "renderer",
    places: ["header"],
    shape: "name",
    runs: false,
    look: false,
    check: () => undefined,
    example: {
      text: "renderer: iso-lowpoly",
      expect: { renderer: "iso-lowpoly" },
      noRemoval: "the header setting for the renderer has no Edit",
    },
  },
  {
    name: CAMERA,
    places: ["header"],
    shape: "panX,panY,zoom,yaw",
    runs: true,
    look: false,
    check: cameraValue,
    example: {
      text: `${CAMERA}: 1,2,3,45`,
      expect: { camera: { panX: 1, panY: 2, zoom: 3, yaw: 45 } },
      noRemoval: "save-view only writes a camera, never takes it away",
    },
  },
  {
    name: STALE_AFTER,
    places: ["header"],
    shape: "seconds",
    // A number is not a single word to the tokenizer.
    runs: true,
    look: false,
    check: ({ text, start }, fail) => {
      if (!(NUMBER.test(text) && Number(text) > 0)) fail(`"${STALE_AFTER}" takes a number of seconds`, start);
      return undefined;
    },
    example: {
      text: `${STALE_AFTER}: 90`,
      expect: { staleAfter: 90 },
      noRemoval: "the stale timeout is written by hand, so no Edit changes it",
    },
  },
  {
    name: TOP_LABEL,
    places: ["header"],
    shape: "on or off",
    runs: false,
    look: false,
    check: (value, fail) => void topLabelValue(value, fail),
    example: {
      text: `${TOP_LABEL}: off`,
      expect: { topLabel: false },
      remove: { type: "top-label-default", on: true },
    },
  },
  ...TOP_LABEL_KEYS.map((key): HeaderSetting => {
    const { example } = TOP_LABEL_STYLE[key];
    return {
      name: key,
      places: ["header"],
      shape: "value",
      // Neither a number nor a hex value is a single word to the tokenizer.
      runs: true,
      look: false,
      check: ({ text, start }, fail) => {
        const problem = topLabelProblem(key, text);
        if (problem) fail(problem, start);
        return undefined;
      },
      example: {
        text: `${key}: ${example}`,
        expect: topLabelStyle((each) => (each === key ? example : undefined)) as Record<string, unknown>,
        remove: { type: "top-label-default-style", key, value: "" },
      },
    };
  }),
  ...LOOKS.filter(({ places }) => places.includes("header")).map(
    ({ key, name, text, expect }): HeaderSetting => ({
      name,
      places: ["header"],
      shape: "name",
      runs: true,
      look: true,
      check: ({ text, start }, fail) => {
        const problem = lookProblem(key, text);
        if (problem) fail(problem, start);
        return undefined;
      },
      example: {
        text,
        expect: { look: expect },
        remove: { type: "label-defaults", key: key as SharedLookKey, value: "" },
      },
    }),
  ),
];

export const headerSetting = (name: string): HeaderSetting | undefined =>
  HEADER_SETTINGS.find((one) => one.name === name);

/** The settings of every label's look, which an Edit can set or take away together. */
export const LABEL_SETTINGS: readonly string[] = HEADER_SETTINGS.filter((one) => one.look).map((one) => one.name);

/** A setting as the Header writes it. */
export const settingText = (name: string, value: string): string => `${name}: ${value}`;

/** A camera as the Header writes it: panX,panY,zoom,yaw, and the tip if there is one. */
export const cameraText = ({ panX, panY, zoom, yaw, pitch, roll }: Camera): string => {
  const rounded = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;
  // The isometric elevation, written when only the roll has changed.
  const tipped = pitch === undefined && roll === undefined ? [] : [rounded(pitch ?? 35.3, 1), rounded(roll ?? 0, 1)];
  return [rounded(panX, 2), rounded(panY, 2), rounded(zoom, 3), rounded(yaw, 1), ...tipped].join(",");
};

/** What an attribute list says, by name: the text of each value as a link writes it. */
const linkPieces = (values: LinkValues, loose: boolean): Map<string, string> =>
  new Map(
    LINK_ATTRIBUTES.flatMap((one) => one.write(values, loose)).map((piece): [string, string] => {
      const at = piece.indexOf(": ");
      return [piece.slice(0, at), piece.slice(at + 2)];
    }),
  );

/**
 * Takes a link's attributes from what `was` says to what `next` says, touching only
 * those that differ: a changed value is replaced where it stands, a new attribute goes
 * after the others, a gone one takes its comma, and the `[ ]` go with the last.
 */
export const linkAttributeChanges = (
  source: string,
  { attributes, brackets, end }: LinkStatement,
  was: LinkValues,
  wasLoose: boolean,
  next: LinkValues,
  nextLoose: boolean,
): Change[] => {
  const old = linkPieces(was, wasLoose);
  const now = linkPieces(next, nextLoose);
  const last = (key: string) => attributes.findLast((attribute) => attribute.key.text === key);
  const gone = attributes.filter((attribute) => !now.has(attribute.key.text));
  const added: string[] = [];
  const changes: Change[] = [];
  for (const [key, value] of now) {
    const attribute = last(key);
    if (!attribute) added.push(`${key}: ${value}`);
    else if (old.get(key) !== value)
      changes.push(
        attribute.value
          ? replace(attribute.value, value)
          : { start: attribute.key.end, end: attribute.key.end, text: `: ${value}` },
      );
  }
  if (!brackets) return added.length ? [{ start: end, end, text: ` [${added.join(", ")}]` }] : [];
  const kept = attributes.filter((attribute) => !gone.includes(attribute));
  const text = added.join(", ");
  if (!kept.length) {
    if (!gone.length) return [];
    if (!added.length) return [bracketsOut(source, brackets)];
    return [{ start: attributes[0]!.key.start, end: endOf(attributes.at(-1)!), text }];
  }
  const insert = added.length ? [{ start: endOf(kept.at(-1)!), end: endOf(kept.at(-1)!), text: `, ${text}` }] : [];
  return [...changes, ...insert, ...without(spansOf(attributes), (index) => gone.includes(attributes[index]!))];
};
