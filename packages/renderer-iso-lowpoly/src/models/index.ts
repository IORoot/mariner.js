/** The built-in models, to be registered with `registerEntities`. */
import type { EntityPack } from "@infrastructuremap/core";
import { cloud } from "./cloud.ts";
import { database } from "./database.ts";
import { firewall } from "./firewall.ts";
import { router } from "./router.ts";
import { server } from "./server.ts";

export const lowpolyModels: EntityPack = {
  skins: { "iso-lowpoly": { server, database, router, firewall, cloud } },
};
