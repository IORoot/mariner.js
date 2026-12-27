/** "Clear" on a diagram with Levels: the Source with everything on one Level gone, and the other Levels as they were. */
import { type Edit, editSource, type MarinerMap, parse } from "mariner-js";

export const clearedLevel = async (source: string, map: MarinerMap, where: NonNullable<Edit["where"]>) => {
  const { level } = where;
  // A Link goes from one Layer at a time, or deleting its ends would leave it loose on the others.
  for (const layer of map.levels![level]!.layers.keys()) {
    const [id, ...also] = map.levels![level]!.layers[layer]!.links.map((link) => link.id);
    if (id === undefined) continue;
    source = editSource(source, map, { type: "delete", kind: "link", id, also, where: { level, layer } });
    map = await parse(source, { previous: map });
  }
  const [id, ...also] = map.levels![level]!.layers[where.layer]!.nodes.map((node) => node.id);
  return id === undefined ? source : editSource(source, map, { type: "delete", kind: "node", id, also, where });
};
