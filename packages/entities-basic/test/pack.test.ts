import {
  editSource,
  type EntityType,
  getEntityType,
  getSkin,
  type IconSlot,
  parse,
  registerEntities,
  type Size,
} from "@mariner/core";
import { expect, test } from "vitest";
import source from "../examples/all-entities.mariner?raw";
import { basicEntities, primitiveNames } from "../src/index.ts";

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
];

interface Skin {
  readonly colours: Readonly<Record<string, string>>;
  readonly layers: readonly (readonly string[])[];
}

/**
 * Whether a voxel surface lies under every unit of the slot, with nothing
 * anywhere in front of it: icons are painted on the outermost voxel.
 */
const backed = ({ layers }: Skin, { width, depth, height }: Size, slot: IconSlot) => {
  const inset = slot.inset ?? 0;
  const solid = (x: number, y: number, z: number) => (layers[z]?.[y]?.[x] ?? ".") !== ".";
  return Array.from({ length: slot.width * slot.height }, (_, n) => {
    const [u, v] = [slot.u + (n % slot.width), slot.v + Math.floor(n / slot.width)];
    // The voxel under this unit of the slot, and the step outwards from the face.
    const [x, y, z, dx, dy, dz] = {
      top: [u, depth - 1 - v, height - 1 - inset, 0, 0, 1],
      front: [u, depth - 1 - inset, v, 0, 1, 0],
      back: [width - 1 - u, inset, v, 0, -1, 0],
      right: [width - 1 - inset, depth - 1 - u, v, 1, 0, 0],
      left: [inset, u, v, -1, 0, 0],
    }[slot.face] as [number, number, number, number, number, number];
    const outwards = Array.from({ length: inset + 1 }, (_, n) =>
      solid(x + dx * (n + 1), y + dy * (n + 1), z + dz * (n + 1)),
    );
    return solid(x, y, z) && !outwards.includes(true);
  }).every(Boolean);
};

test("every entity of the starter pack has a skin that fits it, and is used by the example", async () => {
  registerEntities(basicEntities);
  expect(Object.keys(basicEntities.types!).sort()).toEqual([...SPEC].sort());

  for (const name of SPEC) {
    const type: EntityType = getEntityType(name)!;
    const found = getSkin("iso-pixel", name) as Skin | ((size: Size) => Skin);
    const skin = typeof found === "function" ? found(type.size) : found;
    const { width, depth, height } = type.size;
    expect([
      name,
      skin.layers.length,
      ...new Set(skin.layers.flatMap((l) => [l.length, ...l.map((r) => r.length + 100)])),
    ]).toEqual([name, height, depth, width + 100]);
    // A platform's grid and border are shades the renderer makes of its body.
    const roles = type.platform ? [...type.colourRoles, "grid", "edge"] : type.colourRoles;
    expect(
      Object.values(skin.colours).filter((role) => !roles.includes(role)),
      name,
    ).toEqual([]);
    // A plain shape has no flat face promised for an icon.
    if (primitiveNames.includes(name)) continue;
    expect(type.iconSlots?.length, name).toBeGreaterThan(0);
    for (const slot of type.iconSlots!) expect(backed(skin, type.size, slot), `${name} ${slot.name}`).toBe(true);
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
