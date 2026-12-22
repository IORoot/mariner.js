import { entityTypeNames, getEntityType, parse, refit, registerEntities } from "@mariner/core";
import { basicEntities, primitiveNames } from "@mariner/entities-basic";
import { catalogue } from "@mariner/entities-catalogue";
import { sharedDrawing } from "@mariner/renderer-three-base";
import { Box3, Color, type Object3D, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { createStyleDrawing, sizeFor } from "../src/drawing.ts";
import { styles } from "../src/index.ts";

registerEntities(basicEntities);
for (const pack of Object.values(catalogue)) registerEntities(pack);
const objects = entityTypeNames().filter((name) => !getEntityType(name)!.platform);
const source = `vpc v [size: 200x200] {\n${objects.map((type, i) => `  ${type} n${i}`).join("\n")}\n}\n`;
const parsed = parse(source);

describe.each(styles.map((style) => [style.name, style] as const))("%s", (_name, style) => {
  it("has its own model of every object, on a footprint near the usual one, which it stays inside", async () => {
    expect(
      objects.filter((type) => !style.models[type] && !primitiveNames.includes(type) && !sharedDrawing(type)),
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
      object.traverse((part) => void (moving ||= "animate" in part.userData));
      expect(moving, node.type).toBe(true);
    }
  });
});

it("draws a type's own colours over the theme's and under the Source's, in the nearest a style with few has", async () => {
  registerEntities({
    types: {
      "own-blue": {
        size: { width: 4, depth: 4, height: 4 },
        colourRoles: ["body"],
        colours: { body: "#1030c0" },
      },
    },
  });
  const map = await parse("own-blue a\nown-blue b [color: #123456]");
  const painted = (style: (typeof styles)[number]) =>
    createStyleDrawing(style)
      .build(map, style.theme)
      .children.slice(0, 2)
      .map((object) => {
        const colours = new Set<string>();
        object.traverse((part: any) => {
          const colour = part.geometry?.attributes.color;
          if (colour) colours.add(`#${new Color(colour.getX(0), colour.getY(0), colour.getZ(0)).getHexString()}`);
        });
        return [...colours].join();
      });
  // Of duotone's yellow, black and white; of cobalt's blue, white and dark blue; of the pen's greys.
  const nearest: Record<string, string> = { duotone: "#24201a", cobalt: "#2a5ae0", sketch: "#8a8a8a" };
  for (const style of styles)
    expect([style.name, ...painted(style)]).toEqual([style.name, nearest[style.name] ?? "#1030c0", "#123456"]);
});

it.each(["standard", "tech", "duotone"])("%s draws a busy Link wider, in its band's colour", async (name) => {
  const style = styles.find((one) => one.name === name)!;
  const drawing = createStyleDrawing(style);
  const map = await parse("server a\nserver b\na --- b");
  const band = "#e03131";
  /** The widest the link's line is across, and every colour it is painted in. */
  const line = (bandwidth?: { up: number; colour: string }) => {
    const built = drawing.build(
      { ...map, links: [{ ...map.links[0]!, ...(bandwidth && { bandwidth }) }] },
      style.theme,
    );
    const link = built.children.find((child: Object3D) => child.userData.ref?.kind === "link")!;
    const colours = new Set<string>();
    link.traverse((part: any) => {
      if (part.material?.color) colours.add(part.material.color.getHexString());
      const { color } = part.geometry?.attributes ?? {};
      for (let i = 0; i < (color?.count ?? 0); i++)
        colours.add(new Color(color.getX(i), color.getY(i), color.getZ(i)).getHexString());
    });
    const size = new Box3().setFromObject(link).getSize(new Vector3());
    return { across: Math.min(size.x, size.z), colours };
  };
  const [quiet, busy] = [line(), line({ up: 100, colour: band })];
  expect(busy.across).toBeGreaterThan(quiet.across);
  expect(quiet.colours).not.toContain(band.slice(1));
  expect(busy.colours).toContain(band.slice(1));
});
