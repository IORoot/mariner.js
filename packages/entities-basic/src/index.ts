/** The starter entity pack: types, and their iso-pixel skins (voxel grids, see renderer-iso-pixel). */
import type { EntityPack, EntityType } from "@mariner/core";
import { container, lambda, server, vm } from "./compute.ts";
import { platform } from "./containers.ts";
import { bucket, cache, database, queue } from "./data.ts";
import { camera, lightbulb, modem, nas, powerStrip, speaker, tablet, tv, wifiHotspot } from "./devices.ts";
import {
  accessPoint,
  cellTower,
  deskPhone,
  gamesConsole,
  iotHub,
  laserCutter,
  patchPanel,
  printer,
  printer3d,
  proxy,
  satelliteDish,
  tunnel,
  ups,
  vpn,
} from "./equipment.ts";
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
import { flatShapes } from "./flat.ts";
import { primitives } from "./primitives.ts";

/** Words on the ground. Every Renderer has them from renderer-three-base, so there is no skin. */
const text: EntityType = { size: { width: 16, depth: 6, height: 1 }, words: "Text", colourRoles: [], flips: false };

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
  nas: nas(),
  "wifi-hotspot": wifiHotspot(),
  camera: camera(),
  tv: tv(),
  tablet: tablet(),
  lightbulb: lightbulb(),
  "power-strip": powerStrip(),
  speaker: speaker(),
  modem: modem(),
  "access-point": accessPoint(),
  "patch-panel": patchPanel(),
  ups: ups(),
  printer: printer(),
  "cell-tower": cellTower(),
  "satellite-dish": satelliteDish(),
  "desk-phone": deskPhone(),
  "iot-hub": iotHub(),
  "games-console": gamesConsole(),
  "printer-3d": printer3d(),
  "laser-cutter": laserCutter(),
  vpn: vpn(),
  proxy: proxy(),
  tunnel: tunnel(),
  ...primitives,
  zone: platform(),
  region: platform(),
  vpc: platform(),
  subnet: platform(),
  rack: platform(),
  cluster: platform(),
});

export { platform } from "./containers.ts";
export { type Key, round, type Skin, type Span, voxels } from "./voxels.ts";
export { along, type Outline } from "./outline.ts";
export { primitiveNames } from "./primitives.ts";

export const flatShapeNames: readonly string[] = Object.keys(flatShapes);

export const basicEntities: EntityPack = {
  types: { text, ...flatShapes, ...Object.fromEntries(entities.map(([name, { type }]) => [name, type])) },
  skins: { "iso-pixel": Object.fromEntries(entities.map(([name, { skin }]) => [name, skin])) },
};
