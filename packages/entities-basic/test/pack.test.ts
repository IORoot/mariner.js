import { editSource, isWordsType, parse, registerEntities } from "@mariner/core";
import { expect, test } from "vitest";
import source from "../examples/all-entities.mariner?raw";
import { basicEntities, flatShapeNames, primitiveNames } from "../src/index.ts";
import { checkSkin } from "./skins.ts";

/** The starter pack as the spec (§7.4) lists it, then the devices added since. */
const SPEC = [
  ...["server", "vm", "container", "function"],
  ...["database", "cache", "bucket", "queue"],
  ...["load-balancer", "firewall", "router", "switch", "gateway", "dns", "cdn"],
  ...["cloud", "user", "client", "laptop", "phone"],
  ...["nas", "wifi-hotspot", "camera", "tv", "tablet", "lightbulb", "power-strip", "speaker", "modem"],
  ...["access-point", "patch-panel", "ups", "printer", "cell-tower", "satellite-dish", "desk-phone"],
  ...["iot-hub", "games-console", "printer-3d", "laser-cutter", "vpn", "proxy", "tunnel"],
  ...["zone", "region", "vpc", "subnet", "rack", "cluster"],
  ...primitiveNames,
  ...flatShapeNames,
  "text",
];

test("every entity of the starter pack but text and flat shapes has a skin that fits it, and is used by the example", async () => {
  registerEntities(basicEntities);
  expect(Object.keys(basicEntities.types!).sort()).toEqual([...SPEC].sort());

  for (const name of SPEC) {
    // Words are drawn by the renderers' shared base, and flat shapes from their outlines.
    if (isWordsType(basicEntities.types![name]) || flatShapeNames.includes(name)) continue;
    // A plain shape has no flat face promised for an icon.
    checkSkin(name, { iconSlots: !primitiveNames.includes(name) });
  }

  const { nodes } = await parse(source);
  expect([...new Set(nodes.map((node) => node.type))].sort()).toEqual([...SPEC].sort());
});

test("adding a node into a platform puts it where asked and moves nothing else", async () => {
  const map = await parse(source);
  const inside = (id: string, container: string): boolean => {
    const { parent } = map.nodes.find((n) => n.id === id)!;
    return parent !== undefined && (parent === container || inside(parent, container));
  };
  for (const parent of ["region", "vpc", "subnet", "cluster", "rack"]) {
    const { position, size } = map.nodes.find((n) => n.id === parent)!;
    // Empty floor: off the platform's right edge, clear of everything on it.
    const at = { x: position.x + size.width - 1, y: position.y + 4 };
    const next = await parse(editSource(source, map, { type: "add", entity: "server", parent, at }), { previous: map });
    expect(next.nodes.find((n) => n.id === "server1")!.position).toMatchObject(at);
    for (const node of map.nodes.filter((n) => inside(n.id, parent))) {
      expect(next.nodes.find((n) => n.id === node.id)!.position, `${node.id} after adding to ${parent}`).toEqual(
        node.position,
      );
    }
  }
});
