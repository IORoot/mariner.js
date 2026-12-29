/**
 * What every style's models are held to. Building every object in every style is
 * most of the suite's work, so `models-*.test.ts` share the styles out: vitest runs
 * files side by side, and tests in one file in turn.
 */
import { entityTypeNames, getEntityType, isWordsType, parse, refit, registerEntities } from "@mariner/core";
import { basicEntities, flatShapeNames, primitiveNames } from "@mariner/entities-basic";
import { catalogue, languages } from "@mariner/entities-catalogue";
import { sharedDrawing } from "@mariner/renderer-three-base";
import { Box3, type Object3D } from "three";
import { describe, expect, it } from "vitest";
import { createStyleDrawing, sizeFor } from "../src/drawing.ts";
import { styles } from "../src/index.ts";

/** How many `models-*.test.ts` there are. */
const SHARES = 6;

registerEntities(basicEntities);
for (const pack of Object.values(catalogue)) registerEntities(pack);
/** What each language calls the same idea is one drawing in other colours: the first of them stands for all. */
const seen = new Set<string>();
const languageTypes = new Set(Object.values(languages).flatMap(({ types }) => Object.keys(types!)));
const objects = entityTypeNames().filter((name) => {
  if (getEntityType(name)!.platform || isWordsType(getEntityType(name))) return false;
  if (!languageTypes.has(name)) return true;
  const idea = name.slice(name.indexOf("-") + 1);
  return !seen.has(idea) && seen.add(idea);
});
const source = `vpc v [size: 200x200] {\n${objects.map((type, i) => `  ${type} n${i}`).join("\n")}\n}\n`;
const parsed = parse(source);

/** Checks the styles that fall to one of the files, by its number from 0. */
export const checkModels = (share: number) =>
  describe.each(styles.filter((_, i) => i % SHARES === share).map((style) => [style.name, style] as const))(
    "%s",
    (_name, style) => {
      it("has its own model of every object, on a footprint near the usual one, which it stays inside", async () => {
        expect(
          objects.filter(
            (type) =>
              !style.models[type] && ![...primitiveNames, ...flatShapeNames].includes(type) && !sharedDrawing(type),
          ),
        ).toEqual([]);
        for (const type of objects) {
          const [own, usual] = [sizeFor(style, type)!, getEntityType(type)!.size];
          for (const side of ["width", "depth"] as const) {
            expect(Math.abs(own[side] - usual[side]), `${type} ${side}`).toBeLessThanOrEqual(usual[side] / 2);
          }
        }
        const drawing = createStyleDrawing(style);
        const map = refit(await parsed, drawing.footprint!);
        const built = drawing.build(map, style.theme);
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
          if (!sharedDrawing(node.type)) continue;
          // Drawn from the shared drawing, which has a moving part, not as a plain box.
          let moving = false;
          object.traverse((part) => {
            moving ||= "animate" in part.userData;
          });
          expect(moving, node.type).toBe(true);
        }
        // Under 2 s when the machine is free, but it needn't be: slow is not wrong.
      }, 30_000);
    },
  );
