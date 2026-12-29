import { readFileSync } from "node:fs";
import {
  ARRANGE_METHODS,
  ARRANGE_SPACING,
  arrangement,
  editSource,
  type MapNode,
  type MarinerMap,
  parse,
} from "mariner-js";
import { describe, expect, it } from "vitest";

const folder = new URL("../src/templates/", import.meta.url);
/** Some small ones, nested to different depths: every template takes seconds. */
const templates = ["home-network", "docker", "data-centre-rack", "azure-web-app"].map((name) => `${name}.mariner`);

const nesting = ({ nodes }: MarinerMap) => nodes.map(({ id, parent, alsoIn }) => ({ id, parent, alsoIn }));
const joins = ({ links }: MarinerMap) =>
  links.map(({ id, from, to, label, style, color }) => ({ id, from, to, label, style, color }));

/** Units between two, along whichever axis has more; below 0 they overlap. */
const gap = (a: MapNode, b: MapNode) =>
  Math.max(
    b.position.x - a.position.x - a.size.width,
    a.position.x - b.position.x - b.size.width,
    b.position.y - a.position.y - a.size.depth,
    a.position.y - b.position.y - b.size.depth,
  );

/** The smallest gap between any two on the same Platform. */
const smallestGap = (nodes: readonly MapNode[]) =>
  Math.min(...nodes.flatMap((a, i) => nodes.slice(i + 1).flatMap((b) => (a.parent === b.parent ? [gap(a, b)] : []))));

describe("arranging a template", () => {
  it.each(ARRANGE_METHODS)("%s keeps nesting and Links, and leaves the usual gap", async (method) => {
    for (const name of templates) {
      const source = readFileSync(new URL(name, folder), "utf8");
      const map = await parse(source);
      const next = editSource(source, map, (await arrangement(map, { method }))!);
      const after = await parse(next);
      expect(nesting(after), name).toEqual(nesting(map));
      expect(joins(after), name).toEqual(joins(map));
      expect(smallestGap(after.nodes), name).toBeGreaterThanOrEqual(ARRANGE_SPACING.usual);
      // A drag works nesting out afresh from what is on what, so it must find the same.
      const [first] = after.nodes;
      const dragged = editSource(next, after, { type: "move", id: first!.id, dx: 500, dy: 0 });
      const kept = nesting(await parse(dragged)).filter(({ id }) => id !== first!.id);
      expect(kept, name).toEqual(nesting(map).filter(({ id }) => id !== first!.id));
    }
  });

  it.each(ARRANGE_METHODS)("%s leaves the gap asked for, of all or of some", async (method) => {
    const source = readFileSync(new URL("docker.mariner", folder), "utf8");
    const map = await parse(source);
    // The Platform with most on it.
    const on = Map.groupBy(map.nodes, ({ parent }) => parent);
    const ids = [...on.values()].sort((a, b) => b.length - a.length)[0]!.map(({ id }) => id);
    expect(ids.length).toBeGreaterThan(2);
    for (const spacing of [ARRANGE_SPACING.least, ARRANGE_SPACING.most]) {
      const arranged = async (some: readonly string[]) =>
        (await parse(editSource(source, map, (await arrangement(map, { method, spacing, ids: some }))!))).nodes;
      const [all, chosen] = [await arranged([]), (await arranged(ids)).filter(({ id }) => ids.includes(id))];
      for (const nodes of [all, chosen]) expect(smallestGap(nodes)).toBeGreaterThanOrEqual(spacing);
      if (spacing === ARRANGE_SPACING.least) expect(smallestGap(chosen)).toBeLessThan(ARRANGE_SPACING.most);
    }
  });
});
