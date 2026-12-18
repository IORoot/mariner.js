import ELK, { type ElkNode } from "elkjs/lib/elk.bundled.js";
import type { Registry } from "./entities.ts";
import type { InfraMap, MapLink, MapNode } from "./map.ts";
import { route } from "./route.ts";
import type { Document, LinkOperator, NodeStatement } from "./syntax.ts";

/** A container's platform is this thick, and reaches this far beyond its children. */
const PLATFORM = { height: 1, padding: 1 };

const LINK_KINDS: Record<LinkOperator, Pick<MapLink, "style" | "arrows">> = {
  "-->": { style: "solid", arrows: "forward" },
  "<-->": { style: "solid", arrows: "both" },
  "---": { style: "solid", arrows: "none" },
  "-.->": { style: "dashed", arrows: "forward" },
  "==>": { style: "thick", arrows: "forward" },
};

const OPTIONS = {
  "elk.algorithm": "layered",
  "elk.direction": "RIGHT",
  // Room for cables between entities; snapping to units moves a node by under 1.
  "elk.spacing.nodeNode": "4",
  "elk.spacing.componentComponent": "4",
  "elk.layered.spacing.nodeNodeBetweenLayers": "8",
  // elk's defaults for these are 10, which in units is far too airy.
  "elk.spacing.edgeNode": "2",
  "elk.spacing.edgeEdge": "2",
  "elk.layered.spacing.edgeNodeBetweenLayers": "2",
  "elk.layered.spacing.edgeEdgeBetweenLayers": "2",
  "elk.padding": "[top=2,left=2,bottom=2,right=2]",
};

/** Keep Source order where it doesn't cost crossings, so typing moves less. */
const FLAT_OPTIONS = { ...OPTIONS, "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES" };

/** elk doesn't hand spacing down to a container's contents, so each one gets it all again. */
const CONTAINER_OPTIONS = { ...OPTIONS, "elk.padding": "[top=1,left=1,bottom=1,right=1]" };

type Box = Pick<MapNode, "position" | "size">;

/** The platform that fits its children, `z` units up. */
const platform = (children: readonly Box[], z: number): Box => {
  const x = Math.min(...children.map((c) => c.position.x)) - PLATFORM.padding;
  const y = Math.min(...children.map((c) => c.position.y)) - PLATFORM.padding;
  return {
    position: { x, y, z },
    size: {
      width: Math.max(...children.map((c) => c.position.x + c.size.width)) + PLATFORM.padding - x,
      depth: Math.max(...children.map((c) => c.position.y + c.size.depth)) + PLATFORM.padding - y,
      height: PLATFORM.height,
    },
  };
};

/**
 * Where elkjs puts each entity (a node with nothing in it), snapped to whole
 * units. Containers are then sized from their contents rather than taken from elk.
 */
const place = async ({ nodes, links }: Document, registry: Registry): Promise<MapNode[]> => {
  // The parser has already rejected types that aren't registered.
  const sizeOf = new Map(nodes.map(({ id, type }) => [id.text, registry.type(type.text)!.size]));
  const childrenOf = new Map<string | undefined, NodeStatement[]>();
  for (const node of nodes) childrenOf.set(node.parent, [...(childrenOf.get(node.parent) ?? []), node]);

  const elkNode = ({ id }: NodeStatement): ElkNode => {
    const children = childrenOf.get(id.text);
    return children
      ? { id: id.text, layoutOptions: CONTAINER_OPTIONS, children: children.map(elkNode) }
      : { id: id.text, width: sizeOf.get(id.text)!.width, height: sizeOf.get(id.text)!.depth };
  };
  const graph = await new ELK().layout({
    id: "root",
    // With containers, links between their contents must shape the layout too;
    // elk can't also honour model order then.
    layoutOptions: childrenOf.size > 1 ? { ...OPTIONS, "elk.hierarchyHandling": "INCLUDE_CHILDREN" } : FLAT_OPTIONS,
    children: (childrenOf.get(undefined) ?? []).map(elkNode),
    edges: links.map(({ from, to }, index) => ({ id: `${index}`, sources: [from.text], targets: [to.text] })),
  });

  // elk's positions are relative to the parent; its y is our ground-plane y.
  const corners = new Map<string, { x: number; y: number }>();
  const visit = (node: ElkNode, left: number, top: number) => {
    for (const child of node.children ?? []) {
      const [x, y] = [left + child.x!, top + child.y!];
      corners.set(child.id, { x: Math.round(x), y: Math.round(y) });
      visit(child, x, y);
    }
  };
  visit(graph, 0, 0);

  // Source order lists a container before its contents: levels go down it, sizes come back up.
  const levels = new Map<string, number>();
  for (const { id, parent } of nodes) levels.set(id.text, parent === undefined ? 0 : levels.get(parent)! + PLATFORM.height);
  const boxes = new Map<string, Box>();
  for (const { id } of [...nodes].reverse()) {
    const [z, children] = [levels.get(id.text)!, childrenOf.get(id.text)];
    boxes.set(
      id.text,
      children
        ? platform(children.map((child) => boxes.get(child.id.text)!), z)
        : { position: { ...corners.get(id.text)!, z }, size: sizeOf.get(id.text)! },
    );
  }

  return nodes.map(({ id, type, label, parent }) => ({
    id: id.text,
    type: type.text,
    ...(label && { label: label.text }),
    ...(parent !== undefined && { parent }),
    ...boxes.get(id.text)!,
  }));
};

/** Places the nodes, then routes the links between them. */
export const layout = async (document: Document, registry: Registry): Promise<InfraMap> => {
  const nodes = await place(document, registry);

  // elk's own edge routes don't survive snapping (or later manual placement), so ours replace them.
  const paths = route(
    nodes,
    document.links.map(({ from, to }) => ({ from: from.text, to: to.text })),
    (type) => registry.type(type)?.anchors,
  );
  const seen = new Map<string, number>();
  const links = document.links.map(({ from, operator, to, label, color }, index): MapLink => {
    const pair = `${from.text}>${to.text}`;
    const count = (seen.get(pair) ?? 0) + 1;
    seen.set(pair, count);
    return {
      id: count === 1 ? pair : `${pair}#${count}`,
      from: from.text,
      to: to.text,
      ...LINK_KINDS[operator.text],
      ...(label && { label: label.text }),
      ...(color && { color: color.text }),
      path: paths[index]!,
    };
  });

  return { version: 1, nodes, links };
};
