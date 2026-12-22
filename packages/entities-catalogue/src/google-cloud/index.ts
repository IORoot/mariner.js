/** Google Cloud's products, a folder to each kind. */
import { pack } from "../product.ts";
import { compute } from "./compute/index.ts";
import { data } from "./data/index.ts";
import { platforms } from "./platforms/index.ts";

export const googleCloud = pack({ ...compute, ...data, ...platforms });
