/** The text changes behind renaming a node and editing its properties. */
import { before, replace, resetStyle, setColour, setFlag, setIcon, setLook, setOpacity } from "./attributes.ts";
import type { Change } from "./edit.ts";
import { EditError } from "./errors.ts";
import { type LookKey, writeLabel } from "./look.ts";
import type { Document, NodeStatement } from "./syntax.ts";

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

export const propertyChanges = (source: string, document: Document, node: NodeStatement, edit: PropertyEdit): Change[] => {
  switch (edit.type) {
    case "rename":
      return rename(document, node, edit.to);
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
  }
};
