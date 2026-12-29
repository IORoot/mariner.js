/** The text changes behind renaming a node and editing its properties. */
import {
  spaceStart,
  replace,
  resetStyle,
  setColour,
  setTopLabel,
  setTopLabelStyle,
  setFlag,
  setIcon,
  setLook,
  setOpacity,
} from "./attributes.ts";
import type { Change, PropertyEdit } from "./edit-types.ts";
import { EditError } from "./errors.ts";
import { getEntityType } from "./entities.ts";
import { writeLabel } from "./look.ts";
import type { Document, NodeStatement } from "./syntax.ts";

/** What an id can be: a word that a link can be written against with no space. */
const ID = /^[A-Za-z_](?:\w|-(?![-.]))*$/;

/** Turns down an id that can't be written. */
export const checkId = (id: string): void => {
  if (!ID.test(id) || id.endsWith("-")) throw new EditError(`Invalid id "${id}"`);
};

const rename = ({ nodes, links }: Document, node: NodeStatement, to: string): Change[] => {
  const from = node.id.text;
  if (to === from) return [];
  checkId(to);
  if (nodes.some(({ id }) => id.text === to)) throw new EditError(`There is already a node "${to}"`);
  if (links.some(({ id }) => id === to)) throw new EditError(`There is already a connection "${to}"`);
  const references = [
    node.id,
    ...nodes.flatMap(({ placement: { beside } }) => (beside ? [beside.target] : [])),
    ...nodes.flatMap(({ alsoIn = [] }) => alsoIn),
    ...links.flatMap((link) => (link.to ? [link.from, link.to] : [link.from])),
  ];
  return references.filter((token) => token.text === from).map((token) => replace(token, to));
};

const entityType = (node: NodeStatement, name: string): Change[] => {
  const was = getEntityType(node.type.text)!;
  const next = getEntityType(name);
  if (!next) throw new EditError(`Unknown entity type "${name}"`);
  if (next.platform !== was.platform)
    throw new EditError("An object's type must stay an object; a platform's must stay a platform");
  return node.type.text === name ? [] : [replace(node.type, name)];
};

const label = (source: string, { id, label }: NodeStatement, text: string): Change[] => {
  if (text.includes('"')) throw new EditError("A label can't hold double quotes: use single ones");
  text = writeLabel(text);
  if (text === (label?.text ?? "")) return [];
  if (!label) return [{ start: id.end, end: id.end, text: ` "${text}"` }];
  if (text) return [replace(label, `"${text}"`)];
  return [{ start: spaceStart(source, label.start), end: label.end, text: "" }];
};

export const propertyChanges = (
  source: string,
  document: Document,
  node: NodeStatement,
  edit: PropertyEdit,
): Change[] => {
  switch (edit.type) {
    case "rename":
      return rename(document, node, edit.to);
    case "entity-type":
      return entityType(node, edit.entity);
    case "label":
      return label(source, node, edit.label);
    case "color":
      return setColour(source, node, edit.role, edit.color);
    case "icon":
      return setIcon(source, node, edit.index, edit.icon);
    case "opacity":
      return setOpacity(source, node, edit.opacity);
    case "reset-style":
      return resetStyle(source, node);
    case "look":
      return setLook(source, node, edit.key, edit.value);
    case "flag":
      return setFlag(source, node, edit.flag, edit.set);
    case "top-label":
      return setTopLabel(source, node, edit.on);
    case "top-label-style":
      return setTopLabelStyle(source, node, edit.key, edit.value);
  }
};
