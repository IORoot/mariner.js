/** Devices people own, by maker or kind: a folder to each. */
import { pack } from "../product.ts";
import { apple } from "./apple/index.ts";

export const devices = pack({ ...apple });
