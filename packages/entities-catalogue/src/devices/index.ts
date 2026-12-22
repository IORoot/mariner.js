/** Devices people own, by maker or kind: a folder to each. */
import { pack } from "../product.ts";
import { apple } from "./apple/index.ts";
import { other } from "./other/index.ts";
import { servers } from "./servers/index.ts";

export const devices = pack({ ...apple, ...servers, ...other });
