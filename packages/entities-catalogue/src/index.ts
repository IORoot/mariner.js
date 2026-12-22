/**
 * Real products, a Pack to each section of the Library. A new Pack is a folder,
 * a line here, and `examples/<section>.mariner` holding one of each of its types.
 */
import type { EntityPack } from "@mariner/core";
import { aws } from "./aws/index.ts";
import { azure } from "./azure/index.ts";
import { devices } from "./devices/index.ts";
import { googleCloud } from "./google-cloud/index.ts";

/** By the Library section each is listed in. */
export const catalogue = {
  Devices: devices,
  Azure: azure,
  AWS: aws,
  "Google Cloud": googleCloud,
} satisfies Readonly<Record<string, EntityPack>>;
