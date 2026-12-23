/** Software people run, by kind: a folder to each. Each is a simplified form of its familiar symbol. */
import { pack } from "../product.ts";
import { applications } from "./applications/index.ts";
import { dataServices } from "./data-services/index.ts";
import { databases } from "./databases/index.ts";
import { frameworks } from "./frameworks/index.ts";
import { languages } from "./languages/index.ts";
import { operatingSystems } from "./operating-systems/index.ts";
import { operations } from "./operations/index.ts";
import { parts } from "./parts/index.ts";
import { webServers } from "./web-servers/index.ts";

export const softwarePack = pack({
  ...operatingSystems,
  ...webServers,
  ...languages,
  ...databases,
  ...dataServices,
  ...frameworks,
  ...applications,
  ...operations,
  ...parts,
});
