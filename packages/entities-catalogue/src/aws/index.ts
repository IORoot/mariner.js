/** AWS's products, a folder to each kind. */
import { pack } from "../product.ts";
import { compute } from "./compute/index.ts";

export const aws = pack({ ...compute });
