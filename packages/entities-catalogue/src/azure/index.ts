/** Azure's products, a folder to each kind. */
import { pack } from "../product.ts";
import { security } from "./security/index.ts";

export const azure = pack({ ...security });
