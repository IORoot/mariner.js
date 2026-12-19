/** The built-in models, to be registered with `registerEntities`. */
import type { EntityPack } from "@mariner/core";
import { bucket } from "./bucket.ts";
import { cache } from "./cache.ts";
import { cdn } from "./cdn.ts";
import { client } from "./client.ts";
import { cloud } from "./cloud.ts";
import { container } from "./container.ts";
import { database } from "./database.ts";
import { dns } from "./dns.ts";
import { firewall } from "./firewall.ts";
import { lambda } from "./function.ts";
import { gadgetSkins } from "./gadgets.ts";
import { gateway } from "./gateway.ts";
import { laptop } from "./laptop.ts";
import { loadBalancer } from "./load-balancer.ts";
import { phone } from "./phone.ts";
import { queue } from "./queue.ts";
import { router } from "./router.ts";
import { server } from "./server.ts";
import { networkSwitch } from "./switch.ts";
import { user } from "./user.ts";
import { vm } from "./vm.ts";

/** Platforms have none: the drawing builds them to size, edged by `platforms.ts`. */
export const lowpolyModels: EntityPack = {
  skins: {
    "iso-lowpoly": {
      server,
      vm,
      container,
      function: lambda,
      database,
      cache,
      bucket,
      queue,
      "load-balancer": loadBalancer,
      firewall,
      router,
      switch: networkSwitch,
      gateway,
      dns,
      cdn,
      cloud,
      user,
      client,
      laptop,
      phone,
      ...gadgetSkins,
    },
  },
};
