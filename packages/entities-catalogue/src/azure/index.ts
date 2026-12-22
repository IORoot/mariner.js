/** Azure's products, a folder to each kind. */
import { pack } from "../product.ts";
import { compute } from "./compute/index.ts";
import { data } from "./data/index.ts";
import { platforms } from "./platforms/index.ts";
import { security } from "./security/index.ts";

export const azure = pack({ ...compute, ...data, ...security, ...platforms });
