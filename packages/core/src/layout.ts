import ELK from "elkjs/lib/elk.bundled.js";
import type { InfraMap, MapLink, MapNode, Size } from "./map.ts";
import { route } from "./route.ts";
import type { Document, LinkOperator } from "./syntax.ts";

const FOOTPRINT: Size = { width: 4, depth: 4, height: 3 };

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
  // Keep Source order where it doesn't cost crossings, so typing moves less.
  "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES",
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

/** Places nodes with elkjs, snaps them to whole units, then routes the links. */
export const layout = async (document: Document): Promise<InfraMap> => {
  const graph = await new ELK().layout({
    id: "root",
    layoutOptions: OPTIONS,
    children: document.nodes.map(({ id }) => ({ id: id.text, width: FOOTPRINT.width, height: FOOTPRINT.depth })),
    edges: document.links.map(({ from, to }, index) => ({ id: `${index}`, sources: [from.text], targets: [to.text] })),
  });
  // elk answers in the order it was asked; its y is our ground-plane y.
  const nodes: MapNode[] = document.nodes.map(({ id, type, label }, index) => ({
    id: id.text,
    type: type.text,
    ...(label && { label: label.text }),
    position: { x: Math.round(graph.children![index]!.x!), y: Math.round(graph.children![index]!.y!), z: 0 },
    size: FOOTPRINT,
  }));

  // elk's own edge routes don't survive snapping (or later manual placement), so ours replace them.
  const paths = route(nodes, document.links.map(({ from, to }) => ({ from: from.text, to: to.text })));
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
