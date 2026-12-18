/** The starter entity pack: types, and their iso-pixel skins (voxel grids, see renderer-iso-pixel). */
import type { EntityPack, EntityType, IconSlot } from "@infrastructuremap/core";
import server from "./skins/server.json";

const entity = (width: number, depth: number, height: number, iconSlots: readonly IconSlot[] = []): EntityType => ({
  size: { width, depth, height },
  colourRoles: ["body", "accent", "light"],
  iconSlots,
});

/** A slot covering the whole top of a footprint. */
const top = (width: number, depth: number): IconSlot => ({ name: "top", face: "top", u: 0, v: 0, width, height: depth });

/** A slot centred across the front face, `v` units up. */
const front = (across: number, size: number, v: number): IconSlot => ({
  name: "front",
  face: "front",
  u: Math.floor((across - size) / 2),
  v,
  width: size,
  height: size,
});

/** Containers are sized from their contents; this is one with nothing in it. */
const container = entity(4, 4, 1, [top(4, 4)]);

export const basicEntities: EntityPack = {
  types: {
    server: entity(4, 4, 6, [front(4, 2, 2), top(4, 4)]),
    database: entity(4, 4, 5, [front(4, 2, 1), top(4, 4)]),
    cache: entity(4, 4, 3, [front(4, 2, 0), top(4, 4)]),
    cloud: entity(6, 4, 3, [front(6, 2, 0), top(6, 4)]),
    zone: container,
    region: container,
    vpc: container,
    subnet: container,
    rack: container,
    cluster: container,
  },
  skins: { "iso-pixel": { server } },
};
