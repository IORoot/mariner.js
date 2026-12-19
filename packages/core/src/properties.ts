/** The text changes behind renaming a node and editing its properties. */
import type { Change } from "./edit.ts";
import { getEntityType } from "./entities.ts";
import { EditError } from "./errors.ts";
import { LOOK_ATTRIBUTES, lookKey, lookProblem, type LookKey, writeLabel } from "./look.ts";
import type { Attribute, Document, NodeStatement, Token } from "./syntax.ts";

export type PropertyEdit =
  /** Gives the node a new id, everywhere it is referred to. */
  | { readonly type: "rename"; readonly id: string; readonly to: string }
  /** An empty `label` takes it away. */
  | { readonly type: "label"; readonly id: string; readonly label: string }
  /** An empty `color` goes back to the renderer's; without a `role`, every role does. */
  | { readonly type: "color"; readonly id: string; readonly role: string; readonly color: string }
  /** One part of how a node's label is set; an empty `value` takes it away, and without a `key`, all of them. */
  | { readonly type: "look"; readonly kind: "node" | "link"; readonly id: string; readonly key?: LookKey; readonly value: string }
  /** Replaces the icon at `index` (counting the node's icons), or takes it away; without `index`, adds one. */
  | {
      readonly type: "icon";
      readonly id: string;
      readonly index?: number;
      readonly icon?: { readonly source: string; readonly on: string };
    }
  | { readonly type: "opacity"; readonly id: string; readonly opacity: number }
  /** Takes away all of a node's colours, and its opacity. */
  | { readonly type: "reset-style"; readonly id: string }
  | { readonly type: "flag"; readonly id: string; readonly flag: "collapsed" | "crisp"; readonly set: boolean };

/** What an id can be: a word that a link can be written against with no space. */
const ID = /^[A-Za-z_](?:\w|-(?![-.]))*$/;

const replace = ({ start, end }: Token, text: string): Change => ({ start, end, text });

const rename = ({ nodes, links }: Document, node: NodeStatement, to: string): Change[] => {
  const from = node.id.text;
  if (to === from) return [];
  if (!ID.test(to) || to.endsWith("-")) throw new EditError(`Invalid id "${to}"`);
  if (nodes.some(({ id }) => id.text === to)) throw new EditError(`There is already a node "${to}"`);
  const references = [
    node.id,
    ...nodes.flatMap(({ placement: { beside } }) => (beside ? [beside.target] : [])),
    ...nodes.flatMap(({ alsoIn = [] }) => alsoIn),
    ...links.flatMap((link) => (link.to ? [link.from, link.to] : [link.from])),
  ];
  return references.filter((token) => token.text === from).map((token) => replace(token, to));
};

const label = (source: string, { id, label }: NodeStatement, text: string): Change[] => {
  if (text.includes('"')) throw new EditError("A label can't hold double quotes: use single ones");
  text = writeLabel(text);
  if (text === (label?.text ?? "")) return [];
  if (!label) return [{ start: id.end, end: id.end, text: ` "${text}"` }];
  if (text) return [replace(label, `"${text}"`)];
  return [{ start: before(source, label.start), end: label.end, text: "" }];
};

/** Where the spaces leading up to `at` begin. */
const before = (source: string, at: number) => {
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
const drop = (source: string, { attributes, brackets }: NodeStatement, gone: readonly Attribute[]): Change[] => {
  if (attributes.every((attribute) => gone.includes(attribute))) return [{ start: before(source, brackets!.start), end: brackets!.end, text: "" }];
  const spans = attributes.map((attribute) => ({ start: attribute.key.start, end: endOf(attribute) }));
  return without(spans, (index) => gone.includes(attributes[index]!));
};

/** Changes the value of one of the node's attributes, or (`null`) takes it out. */
const change = (source: string, node: NodeStatement, attribute: Attribute, value: string | null): Change[] => {
  if (value === null) return drop(source, node, [attribute]);
  return value === attribute.value?.text ? [] : [replace(attribute.value!, value)];
};

/** Adds an attribute after the others, giving the node `[ ]` if it has none. */
const add = ({ id, label, attributes }: NodeStatement, text: string): Change[] => {
  const last = attributes.at(-1);
  const at = last ? endOf(last) : (label ?? id).end;
  return [{ start: at, end: at, text: last ? `, ${text}` : ` [${text}]` }];
};

/** A solid object says nothing about it. */
/** A number as the Source has it, to two places. */
export const hundredths = (value: number): string => String(Math.round(value * 100) / 100);

const resetStyle = (source: string, node: NodeStatement): Change[] => {
  const written = node.attributes.filter(({ key }) => key.text === "color" || key.text.startsWith("color.") || key.text === "opacity");
  return written.length ? drop(source, node, written) : [];
};

const opacity = (source: string, node: NodeStatement, value: number): Change[] => {
  if (!(value >= 0 && value <= 1)) throw new EditError("Opacity is a number from 0 to 1");
  const written = value === 1 ? null : hundredths(value);
  const attribute = node.attributes.find(({ key }) => key.text === "opacity");
  if (attribute) return change(source, node, attribute, written);
  return written === null ? [] : add(node, `opacity: ${written}`);
};

const color = (source: string, node: NodeStatement, role: string, value: string): Change[] => {
  if (role === undefined) throw new EditError("A colour needs a role to go on");
  // The parser has checked that `color.<role>` names one of the type's roles,
  // so a plain `color` is for this one if the Map gives it no other key.
  const written = node.colors?.[role];
  const attribute = written && node.attributes.find((a) => a.value?.start === written.start);
  if (value && !/^([\w-]+|#([\da-f]{3}){1,2})$/i.test(value)) throw new EditError(`Invalid color "${value}"`);
  if (attribute) return change(source, node, attribute, value || null);
  return value ? add(node, `color.${role}: ${value}`) : [];
};

const icon = (source: string, node: NodeStatement, { index, icon }: Extract<PropertyEdit, { type: "icon" }>): Change[] => {
  // Anything that would end the value early or swallow what follows it.
  if (icon && (!icon.source.trim() || /[\]"\n\r]|%%|,\s*[A-Za-z_]/.test(icon.source))) {
    throw new EditError(`Can't write "${icon.source}" as an icon`);
  }
  const value = icon ? `${icon.source.trim()} on ${icon.on}` : null;
  if (index === undefined) return value ? add(node, `icon: ${value}`) : [];
  const icons = node.attributes.filter(({ key }) => key.text === "icon");
  const attribute = icons[index];
  if (!attribute) return [];
  if (value !== null || icons.length > 1) return change(source, node, attribute, value);
  // `crisp` says nothing without an icon.
  return drop(source, node, [attribute, ...node.attributes.filter(({ key }) => key.text === "crisp")]);
};

const flag = (source: string, node: NodeStatement, name: string, set: boolean): Change[] => {
  const attribute = node.attributes.find(({ key }) => key.text === name);
  if (set) return attribute ? [] : add(node, name);
  return attribute ? change(source, node, attribute, null) : [];
};

/** Gives a node each of `colors` that its type has a role for. */
export const paintChanges = (node: NodeStatement, colors: Readonly<Record<string, string>>, next?: number): Change[] => {
  const roles = getEntityType(node.type.text)?.colourRoles.filter((role) => colors[role]) ?? [];
  const changes: Change[] = [];
  const added: string[] = [];
  for (const role of roles) {
    const value = colors[role]!;
    if (!/^([\w-]+|#([\da-f]{3}){1,2})$/i.test(value)) throw new EditError(`Invalid color "${value}"`);
    const written = node.colors?.[role];
    if (!written) added.push(`color.${role}: ${value}`);
    else if (written.text !== value) changes.push(replace(written, value));
  }
  if (next !== undefined) {
    // Written even when solid, where there is one already: taking it out could collide with what is added.
    const written = node.attributes.find(({ key }) => key.text === "opacity")?.value;
    const value = hundredths(next);
    if (written && written.text !== value) changes.push(replace(written, value));
    else if (!written && next < 1) added.push(`opacity: ${value}`);
  }
  return added.length ? [...changes, ...add(node, added.join(", "))] : changes;
};

const look = (source: string, node: NodeStatement, { key, value }: Extract<PropertyEdit, { type: "look" }>): Change[] => {
  if (key === undefined) {
    const written = node.attributes.filter((a) => lookKey(a.key.text));
    return written.length ? drop(source, node, written) : [];
  }
  const problem = value && lookProblem(key, value);
  if (problem) throw new EditError(problem);
  const attribute = node.attributes.find((a) => a.key.text === LOOK_ATTRIBUTES[key]);
  if (attribute) return change(source, node, attribute, value || null);
  return value ? add(node, `${LOOK_ATTRIBUTES[key]}: ${value}`) : [];
};

/** Takes away how a node's label looks, but not where it leads. */
export const unstyled = (source: string, node: NodeStatement): Change[] => {
  const written = node.attributes.filter((a) => lookKey(a.key.text) && a.key.text !== LOOK_ATTRIBUTES.href);
  return written.length ? drop(source, node, written) : [];
};

export const propertyChanges = (source: string, document: Document, node: NodeStatement, edit: PropertyEdit): Change[] => {
  switch (edit.type) {
    case "rename":
      return rename(document, node, edit.to);
    case "label":
      return label(source, node, edit.label);
    case "color":
      return color(source, node, edit.role, edit.color);
    case "icon":
      return icon(source, node, edit);
    case "opacity":
      return opacity(source, node, edit.opacity);
    case "reset-style":
      return resetStyle(source, node);
    case "look":
      return look(source, node, edit);
    case "flag":
      return flag(source, node, edit.flag, edit.set);
  }
};
