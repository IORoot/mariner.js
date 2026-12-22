import { dellPoweredge } from "./dell-poweredge.ts";
import { hpeProliant } from "./hpe-proliant.ts";
import { supermicroServer } from "./supermicro-server.ts";
import { synologyNas } from "./synology-nas.ts";
import { unifiDreamMachine } from "./unifi-dream-machine.ts";

export const servers = {
  "dell-poweredge": dellPoweredge,
  "hpe-proliant": hpeProliant,
  "supermicro-server": supermicroServer,
  "synology-nas": synologyNas,
  "unifi-dream-machine": unifiDreamMachine,
};
