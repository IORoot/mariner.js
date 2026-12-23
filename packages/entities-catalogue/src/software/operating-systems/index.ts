import { alpine } from "./alpine.ts";
import { debian } from "./debian.ts";
import { fedora } from "./fedora.ts";
import { freebsd } from "./freebsd.ts";
import { linux } from "./linux.ts";
import { redHat } from "./red-hat.ts";
import { ubuntu } from "./ubuntu.ts";
import { windowsServer } from "./windows-server.ts";

export const operatingSystems = {
  linux,
  ubuntu,
  debian,
  alpine,
  "red-hat": redHat,
  fedora,
  freebsd,
  "windows-server": windowsServer,
};
