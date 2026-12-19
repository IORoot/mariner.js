/** The starter entity pack: types, and their iso-pixel skins (voxel grids, see renderer-iso-pixel). */
import type { EntityPack } from "@infrastructuremap/core";
import { container, lambda, server, vm } from "./compute.ts";
import { platform } from "./containers.ts";
import { bucket, cache, database, queue } from "./data.ts";
import {
  cdn,
  client,
  cloud,
  dns,
  firewall,
  gateway,
  laptop,
  loadBalancer,
  networkSwitch,
  phone,
  router,
  user,
} from "./network.ts";
import { primitives } from "./primitives.ts";

const entities = Object.entries({
  server: server(),
  vm: vm(),
  container: container(),
  function: lambda(),
  database: database(),
  cache: cache(),
  bucket: bucket(),
  queue: queue(),
  "load-balancer": loadBalancer(),
  firewall: firewall(),
  router: router(),
  switch: networkSwitch(),
  gateway: gateway(),
  dns: dns(),
  cdn: cdn(),
  cloud: cloud(),
  user: user(),
  client: client(),
  laptop: laptop(),
  phone: phone(),
  ...primitives,
  zone: platform(),
  region: platform(),
  vpc: platform(),
  subnet: platform(),
  rack: platform(),
  cluster: platform(),
});

export { primitiveNames } from "./primitives.ts";

export const basicEntities: EntityPack = {
  types: Object.fromEntries(entities.map(([name, { type }]) => [name, type])),
  skins: { "iso-pixel": Object.fromEntries(entities.map(([name, { skin }]) => [name, skin])) },
};
