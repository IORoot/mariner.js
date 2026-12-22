/** Google Cloud's products, a folder to each kind. */
import { pack } from "../product.ts";
import { compute } from "./compute/index.ts";
import { data } from "./data/index.ts";
import { network } from "./network/index.ts";
import { platforms } from "./platforms/index.ts";
import { security } from "./security/index.ts";

export const googleCloud = pack({ ...compute, ...data, ...network, ...security, ...platforms });
