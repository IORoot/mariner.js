import { application } from "./application.ts";
import { configFile } from "./config-file.ts";
import { scheduledJob } from "./scheduled-job.ts";
import { table } from "./table.ts";
import { virtualHost } from "./virtual-host.ts";

export const parts = {
  "virtual-host": virtualHost,
  table,
  application,
  "scheduled-job": scheduledJob,
  "config-file": configFile,
};
