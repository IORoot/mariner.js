/**
 * Every attribute of an object (a Node), defined once: which places accept it,
 * its value rule and error message, where it goes in the Map, and how an Edit
 * writes it or takes it away. Also the one way to add, change and remove an
 * item in a comma-separated list.
 */
import type { Change } from "./edit.ts";
import { type EntityType, getEntityType, type Registry } from "./entities.ts";
import { EditError } from "./errors.ts";
import { LOOK_ATTRIBUTES, lookKey, lookOf, lookProblem, type LookKey } from "./look.ts";
import type { MapNode } from "./map.ts";
import type { PropertyEdit } from "./properties.ts";
import type { Attribute, Icon, NodeStatement, Placement, Side, Token } from "./syntax.ts";

export type Fail = (message: string, at: number) => never;

/** Where an attribute may be written. */
export type Place = "node" | "link" | "header";

// --- Value rules, used both reading the Source and writing an Edit ---

/** A palette name or a hex value: an object's colours refuse opacity. */
export const OBJECT_COLOUR = /^([\w-]+|#([\da-f]{3}){1,2})$/i;

/** Units between two nodes placed beside each other: room for a cable. */
export const DEFAULT_GAP = 4;

export const colourValue = ({ key, value }: Attribute, fail: Fail, valid = OBJECT_COLOUR): Token => {
  if (!value) fail(`Expected "${key.text}: <name or hex>"`, key.end);
  if (!valid.test(value!.text)) fail(`Invalid color "${value!.text}"`, value!.start);
  return value!;
};

export const opacityValue = ({ key, value }: Attribute, fail: Fail): Token => {
  if (!value || !/^(0|1|0?\.\d+)$/.test(value.text)) fail(`"${key.text}" takes a number from 0 to 1`, value?.start ?? key.end);
  return value!;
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
export const before = (source: string, at: number) => {
  while (source[at - 1] === " " || source[at - 1] === "\t") at--;
  return at;
};

const endOf = ({ key, value }: Attribute) => (value ?? key).end;

/** Takes items out of a comma-separated list, each along with its comma. At least one item must stay. */
export const without = (items: readonly { readonly start: number; readonly end: number }[], gone: (index: number) => boolean): Change[] => {
  const first = items.findIndex((_, index) => !gone(index));
  const leading = first > 0 ? [{ start: items[0]!.start, end: items[first]!.start, text: "" }] : [];
  const later = items.flatMap((item, index) => (index > first && gone(index) ? [{ start: items[index - 1]!.end, end: item.end, text: "" }] : []));
  return [...leading, ...later];
};

/** Takes attributes out, each along with its comma, and the `[ ]` if none are left. */
export const drop = (source: string, { attributes, brackets }: NodeStatement, gone: readonly Attribute[]): Change[] => {
  if (attributes.every((attribute) => gone.includes(attribute))) return [{ start: before(source, brackets!.start), end: brackets!.end, text: "" }];
  const spans = attributes.map((attribute) => ({ start: attribute.key.start, end: endOf(attribute) }));
  return without(spans, (index) => gone.includes(attributes[index]!));
};

/** Changes the value of one of the node's attributes, or (`null`) takes it out. */
export const change = (source: string, node: NodeStatement, attribute: Attribute, value: string | null): Change[] => {
  if (value === null) return drop(source, node, [attribute]);
  return value === attribute.value?.text ? [] : [replace(attribute.value!, value)];
};

/** Adds an attribute after the others, giving the node `[ ]` if it has none. */
export const add = ({ id, label, attributes }: NodeStatement, text: string): Change[] => {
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
  readonly late?: (attribute: Attribute, reading: Reading) => void;
  readonly finish?: (reading: Reading) => void;
  /** What this attribute adds to the node in the Map. */
  readonly toMap?: (node: NodeStatement) => Partial<MapNode>;
  readonly example: Example;
}

const define = (name: string, rest: Omit<NodeAttribute, "name" | "places" | "claims"> & { claims?: NodeAttribute["claims"] }): NodeAttribute => ({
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
  return n!;
};

/** A node's spot is decided by `at`, or by a side and `nudge`, either of which may be missing. */
const only = ({ text, start }: Token, { placement, fail }: Reading) => {
  const others = [
    placement.at && "at",
    text !== "nudge" && placement.beside?.side,
    (text === "at" || text === "nudge") && placement.nudge && "nudge",
  ];
  const other = others.find(Boolean);
  if (other) fail(`"${text}" cannot be combined with "${other}"`, start);
};

const offset = (name: "at" | "nudge", shape: string, example: Example) =>
  define(name, {
    placing: true,
    check: (attribute, reading) => {
      only(attribute.key, reading);
      const [x, y] = units(attribute, 2, shape, reading.fail);
      reading.placement[name] = { x: x!, y: y! };
    },
    example,
  });

const SIDES = ["right-of", "left-of", "above", "below"] as const satisfies readonly Side[];

const side = (name: Side, example: Example) =>
  define(name, {
    placing: true,
    check: ({ key, value }, reading) => {
      only(key, reading);
      if (!value || !/^[A-Za-z_][\w-]*$/.test(value.text)) reading.fail(`Expected "${key.text}: <id>"`, value?.start ?? key.end);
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
  example: { text: "icon: cloud on top, crisp", expect: { icons: [{ source: "cloud", on: "top", crisp: true }] } },
});

const isColourKey = (key: string) => key === "color" || key.startsWith("color.");

const LOOK_EXAMPLES: Readonly<Record<LookKey, { text: string; expect: NonNullable<MapNode["look"]> }>> = {
  size: { text: "text-size: 14", expect: { size: 14 } },
  color: { text: "text-color: red", expect: { color: "red" } },
  background: { text: "text-bg: #fff", expect: { background: "#fff" } },
  font: { text: "text-font: mono", expect: { font: "mono" } },
  padding: { text: "text-padding: 4,8", expect: { padding: [4, 8] } },
  position: { text: "text-position: top", expect: { position: "top" } },
  offset: { text: "text-offset: 0,-12", expect: { offset: [0, -12] } },
  href: { text: "href: https://example.dev", expect: { href: "https://example.dev" } },
};

const looks = (Object.keys(LOOK_ATTRIBUTES) as LookKey[]).map((key) =>
  define(LOOK_ATTRIBUTES[key], {
    check: (attribute, { fail }) => void lookValue(attribute, fail),
    toMap: (node) => {
      const written = node.attributes.find((a) => a.key.text === LOOK_ATTRIBUTES[key]);
      const look = written?.value && lookOf({ [written.key.text]: written.value.text });
      return look ? { look } : {};
    },
    example: { text: LOOK_EXAMPLES[key].text, expect: { look: LOOK_EXAMPLES[key].expect }, remove: { type: "look", kind: "node", key, value: "" } },
  }),
);

export const NODE_ATTRIBUTES: readonly NodeAttribute[] = [
  offset("at", "x,y", { text: "at: 4,2", expect: { position: { x: 4, y: 2 } } }),
  offset("nudge", "dx,dy", { text: "right-of: b, nudge: 3,0", expect: { position: { x: 11, y: 0 } } }),
  side("right-of", { text: "right-of: b", expect: { position: { x: 8, y: 0 } } }),
  side("left-of", { text: "left-of: b", expect: { position: { x: -8, y: 0 } } }),
  side("above", { text: "above: b", expect: { position: { x: 0, y: -8 } } }),
  side("below", { text: "below: b", expect: { position: { x: 0, y: 8 } } }),
  define("gap", {
    placing: true,
    check: (attribute, reading) => void (reading.gap = { key: attribute.key, units: distance(attribute, reading.fail) }),
    finish: ({ gap, placement, fail }) => {
      if (!gap) return;
      if (!placement.beside) fail('"gap" needs "right-of", "left-of", "above" or "below"', gap.key.start);
      placement.beside = { ...placement.beside!, gap: gap.units };
    },
    example: { text: "right-of: b, gap: 6", expect: { position: { x: 10, y: 0 } } },
  }),
  define("z", {
    check: (attribute, { placement, fail }) => void (placement.z = distance(attribute, fail)),
    example: { text: "z: 2", expect: { position: { z: 2 } } },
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
    example: { text: "rotate: 90", expect: { rotate: 90 } },
  }),
  define("size", {
    check: ({ key, value }, { placement, fail }) => {
      const [, width, depth] = /^(\d+)\s*x\s*(\d+)$/.exec(value?.text ?? "") ?? [];
      if (!(Number(width) > 0 && Number(depth) > 0)) fail('Expected "size: <width>x<depth>" in whole units', value?.start ?? key.end);
      placement.size = { width: Number(width), depth: Number(depth) };
    },
    example: { type: "vpc", text: "size: 12x12", expect: { size: { width: 12, depth: 12 } } },
  }),
  define("also-in", {
    check: ({ key, value }, reading) => {
      if (!value || !/^[A-Za-z_][\w-]*(\s+[A-Za-z_][\w-]*)*$/.test(value.text)) reading.fail('Expected "also-in: <id> <id>"', value?.start ?? key.end);
      reading.alsoIn = [...value!.text.matchAll(/\S+/g)].map(({ 0: text, index: at }) => ({
        text,
        start: value!.start + at,
        end: value!.start + at + text.length,
      }));
    },
    toMap: ({ alsoIn }) => (alsoIn ? { alsoIn: alsoIn.map((token) => token.text) } : {}),
    example: { text: "also-in: q", expect: { alsoIn: ["q"] } },
  }),
  flag("collapsed", {
    toMap: ({ attributes }) => (attributes.some((a) => a.key.text === "collapsed") ? { collapsed: true } : {}),
    example: { text: "collapsed", expect: { collapsed: true }, remove: { type: "flag", flag: "collapsed", set: false } },
  }),
  CRISP,
  define("color", {
    claims: isColourKey,
    late: (attribute, { type, entityType, colors, fail }) => {
      const { key } = attribute;
      const role = key.text === "color" ? entityType.colourRoles[0] : key.text.slice("color.".length);
      if (role === undefined || !entityType.colourRoles.includes(role)) {
        fail(`Entity type "${type}" has no colour role${role === undefined ? "s" : ` "${role}"`}`, key.start);
      }
      if (Object.hasOwn(colors, role!)) fail(`Duplicate colour for role "${role}"`, key.start);
      colors[role!] = colourValue(attribute, fail);
    },
    toMap: ({ colors }) => (colors ? { colors: Object.fromEntries(Object.entries(colors).map(([role, token]) => [role, token.text])) } : {}),
    example: { text: "color.light: blue", expect: { colors: { light: "blue" } }, remove: { type: "color", role: "light", color: "" } },
  }),
  define("icon", {
    repeats: true,
    late: ({ key, value }, { type, registry, icons, fail }) => {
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
      icons.length ? { icons: icons.map((icon) => ({ ...icon, ...(attributes.some(({ key }) => CRISP.claims(key.text)) && { crisp: true }) })) } : {},
    example: { text: "icon: cloud on top", expect: { icons: [{ source: "cloud", on: "top" }] }, remove: { type: "icon", index: 0 } },
  }),
  ...looks,
];

/** Faces that take an icon whether or not the entity type has slots. */
const FACES = ["top", "front", "left", "right"];

const named = (name: string) => NODE_ATTRIBUTES.find((attribute) => attribute.name === name)!;

/** Whether a written key is part of where a node is put: `at`, `nudge`, `gap` or a side. */
export const isPlacing = (key: string): boolean => NODE_ATTRIBUTES.some((attribute) => attribute.placing && attribute.claims(key));

/** What a node's attributes say: where it goes, its colours and icons, the platforms it also stands on. */
export interface NodeReading {
  readonly placement: Placement;
  readonly colors?: Readonly<Record<string, Token>>;
  readonly icons: readonly Icon[];
  readonly alsoIn?: readonly Token[];
}

/** Reads and checks every attribute of a node, failing at the first mistake. */
export const readNodeAttributes = (attributes: readonly Attribute[], type: string, entityType: EntityType, registry: Registry, fail: Fail): NodeReading => {
  const reading: Reading = { fail, type, entityType, registry, placement: {}, colors: {}, icons: [] };
  const seen = new Set<string>();
  for (const attribute of attributes) {
    const { key } = attribute;
    const definition = NODE_ATTRIBUTES.find((one) => one.claims(key.text));
    if (!definition) fail(`Unknown node attribute "${key.text}"`, key.start);
    if (!definition!.repeats) {
      if (seen.has(key.text)) fail(`Duplicate attribute "${key.text}"`, key.start);
      seen.add(key.text);
    }
    definition!.check?.(attribute, reading);
  }
  for (const definition of NODE_ATTRIBUTES) definition.finish?.(reading);
  for (const definition of NODE_ATTRIBUTES.filter((one) => one.late)) {
    for (const attribute of attributes.filter(({ key }) => definition.claims(key.text))) definition.late!(attribute, reading);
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
    if (next) fields = { ...fields, ...next, ...(fields.look && next.look && { look: { ...fields.look, ...next.look } }) };
  }
  return fields;
};

// --- Writing and removing, for the properties an Edit changes ---

const written = (node: NodeStatement, definition: NodeAttribute) => node.attributes.filter(({ key }) => definition.claims(key.text));

export const setOpacity = (source: string, node: NodeStatement, value: number): Change[] => {
  if (!(value >= 0 && value <= 1)) throw new EditError("Opacity is a number from 0 to 1");
  const text = value === 1 ? null : hundredths(value);
  const [attribute] = written(node, named("opacity"));
  if (attribute) return change(source, node, attribute, text);
  return text === null ? [] : add(node, `opacity: ${text}`);
};

export const setColour = (source: string, node: NodeStatement, role: string, value: string): Change[] => {
  if (role === undefined) throw new EditError("A colour needs a role to go on");
  // The parser has checked that `color.<role>` names one of the type's roles,
  // so a plain `color` is for this one if the Map gives it no other key.
  const token = node.colors?.[role];
  const attribute = token && node.attributes.find((a) => a.value?.start === token.start);
  if (value && !OBJECT_COLOUR.test(value)) throw new EditError(`Invalid color "${value}"`);
  if (attribute) return change(source, node, attribute, value || null);
  return value ? add(node, `color.${role}: ${value}`) : [];
};

export const setIcon = (source: string, node: NodeStatement, index: number | undefined, icon: Icon | undefined): Change[] => {
  // Anything that would end the value early or swallow what follows it.
  if (icon && (!icon.source.trim() || /[\]"\n\r]|%%|,\s*[A-Za-z_]/.test(icon.source))) {
    throw new EditError(`Can't write "${icon.source}" as an icon`);
  }
  const value = icon ? `${icon.source.trim()} on ${icon.on}` : null;
  if (index === undefined) return value ? add(node, `icon: ${value}`) : [];
  const icons = written(node, named("icon"));
  const attribute = icons[index];
  if (!attribute) return [];
  if (value !== null || icons.length > 1) return change(source, node, attribute, value);
  // `crisp` says nothing without an icon.
  return drop(source, node, [attribute, ...written(node, CRISP)]);
};

export const setFlag = (source: string, node: NodeStatement, name: "collapsed" | "crisp", set: boolean): Change[] => {
  const [attribute] = written(node, named(name));
  if (set) return attribute ? [] : add(node, name);
  return attribute ? change(source, node, attribute, null) : [];
};

/** Whether the node says it is collapsed. */
export const isCollapsed = (node: NodeStatement): boolean => written(node, named("collapsed")).length > 0;

export const setLook = (source: string, node: NodeStatement, key: LookKey | undefined, value: string): Change[] => {
  if (key === undefined) {
    const all = node.attributes.filter((a) => lookKey(a.key.text));
    return all.length ? drop(source, node, all) : [];
  }
  const problem = value && lookProblem(key, value);
  if (problem) throw new EditError(problem);
  const attribute = node.attributes.find((a) => a.key.text === LOOK_ATTRIBUTES[key]);
  if (attribute) return change(source, node, attribute, value || null);
  return value ? add(node, `${LOOK_ATTRIBUTES[key]}: ${value}`) : [];
};

/** Takes away how a node's label looks, but not where it leads. */
export const unstyled = (source: string, node: NodeStatement): Change[] => {
  const all = node.attributes.filter((a) => lookKey(a.key.text) && a.key.text !== LOOK_ATTRIBUTES.href);
  return all.length ? drop(source, node, all) : [];
};

/** Takes away all of a node's colours, and its opacity. */
export const resetStyle = (source: string, node: NodeStatement): Change[] => {
  const all = [...written(node, named("color")), ...written(node, named("opacity"))];
  // Kept in the order the node has them.
  const gone = node.attributes.filter((attribute) => all.includes(attribute));
  return gone.length ? drop(source, node, gone) : [];
};

/** Gives a node each of `colors` that its type has a role for. */
export const paintChanges = (node: NodeStatement, colors: Readonly<Record<string, string>>, next?: number): Change[] => {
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
    const token = written(node, named("opacity"))[0]?.value;
    const value = hundredths(next);
    if (token && token.text !== value) changes.push(replace(token, value));
    else if (!token && next < 1) added.push(`opacity: ${value}`);
  }
  return added.length ? [...changes, ...add(node, added.join(", "))] : changes;
};
