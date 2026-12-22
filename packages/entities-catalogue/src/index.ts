/**
 * Real products, a Pack to each section of the Library. A new Pack is a folder,
 * a line here, and `examples/<section>.mariner` holding one of each of its types.
 */
import type { EntityPack } from "@mariner/core";
import { devices } from "./devices/index.ts";

/** By the Library section each is listed in. */
export const catalogue = {
  Devices: devices,
} satisfies Readonly<Record<string, EntityPack>>;
