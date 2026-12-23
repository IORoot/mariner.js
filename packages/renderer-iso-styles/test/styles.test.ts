import { parse, registerEntities } from "@mariner/core";
import { basicEntities } from "@mariner/entities-basic";
import { Box3, Color, type Object3D, Vector3 } from "three";
import { expect, it } from "vitest";
import { createStyleDrawing } from "../src/drawing.ts";
import { styles } from "../src/index.ts";

registerEntities(basicEntities);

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

it("shapes objects that look the same once, and moves each by itself", async () => {
  const style = styles.find((one) => one.name === "standard")!;
  const map = await parse("cloud a\ncloud b\ncloud c [color: red]");
  const shapes = createStyleDrawing(style)
    .build(map, style.theme)
    .children.map((object) => {
      const [parts, moving]: [unknown[], unknown[]] = [[], []];
      object.traverse((part: any) => {
        if (part.geometry) parts.push(part.geometry);
        if (part.userData.animate) moving.push(part.userData.animate);
      });
      return { parts, moving };
    });
  const [a, b, c] = shapes;
  expect(a!.parts.length).toBeGreaterThan(0);
  expect(b!.parts.every((part, i) => part === a!.parts[i])).toBe(true);
  expect(c!.parts.some((part) => a!.parts.includes(part))).toBe(false);
  expect(b!.moving.some((move) => a!.moving.includes(move))).toBe(false);
});
