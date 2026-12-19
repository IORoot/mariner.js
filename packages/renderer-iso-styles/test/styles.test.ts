import { entityTypeNames, getEntityType, parse, refit, registerEntities } from "@infrastructuremap/core";
import { basicEntities } from "@infrastructuremap/entities-basic";
import { Box3, type Object3D } from "three";
import { describe, expect, it } from "vitest";
import { createStyleDrawing, sizeFor } from "../src/drawing.ts";
import { styles } from "../src/index.ts";

registerEntities(basicEntities);
const objects = entityTypeNames().filter((name) => !getEntityType(name)!.platform);
const source = `vpc v [size: 200x200] {\n${objects.map((type, i) => `  ${type} n${i}`).join("\n")}\n}\n`;

describe.each(styles.map((style) => [style.name, style] as const))("%s", (_name, style) => {
  it("has its own model of every object, on a footprint near the usual one, which it stays inside", async () => {
    expect(objects.filter((type) => !style.models[type])).toEqual([]);
    for (const type of objects) {
      const [own, usual] = [sizeFor(style, type)!, getEntityType(type)!.size];
      for (const side of ["width", "depth"] as const) {
        expect(Math.abs(own[side] - usual[side]), `${type} ${side}`).toBeLessThanOrEqual(usual[side] / 2);
      }
    }
    const drawing = createStyleDrawing(style);
    const map = refit(await parse(source), drawing.footprint!);
    for (const theme of style.themes) {
      const built = drawing.build(map, theme);
      built.updateMatrixWorld(true);
      for (const node of map.nodes.filter((n) => n.parent)) {
        const object = built.children.find((child: Object3D) => child.userData.ref?.id === node.id)!;
        const bounds = new Box3().setFromObject(object);
        const { position: at, size } = node;
        // Lines and moving parts may stray a little.
        expect(bounds.min.x, node.type).toBeGreaterThan(at.x - 1);
        expect(bounds.max.x, node.type).toBeLessThan(at.x + size.width + 1);
        expect(bounds.max.z, node.type).toBeLessThan(at.y + size.depth + 1);
        expect(bounds.max.y, node.type).toBeLessThan(at.z + size.height + 2);
      }
    }
  });
});
