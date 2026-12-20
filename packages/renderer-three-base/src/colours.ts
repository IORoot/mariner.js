/** Which of a theme's colours a thing is drawn in, by palette name. */
import type { Theme } from "@mariner/core";

/** The older type each later one takes its colours from, where a theme names none for it. */
const KIN: Readonly<Record<string, string>> = {
  nas: "database",
  "wifi-hotspot": "router",
  camera: "gateway",
  tv: "cdn",
  tablet: "vm",
  lightbulb: "queue",
  "power-strip": "function",
  speaker: "bucket",
  modem: "switch",
  "access-point": "load-balancer",
  "patch-panel": "switch",
  ups: "server",
  printer: "container",
  "cell-tower": "firewall",
  "satellite-dish": "cdn",
  "desk-phone": "user",
  "iot-hub": "dns",
  "games-console": "cache",
  "printer-3d": "function",
  "laser-cutter": "server",
  vpn: "queue",
  proxy: "gateway",
  tunnel: "container",
};

/** What a theme says of a type's role: its own word first, else its kin's. */
const said = ({ roles }: Theme, type: string, role: string) =>
  roles[`${type}.${role}`] ?? (KIN[type] === undefined ? undefined : roles[`${KIN[type]}.${role}`]);

/** The theme's colour for a role of an entity type. */
export const roleName = (theme: Theme, type: string, role: string): string =>
  said(theme, type, role) ?? theme.roles[role] ?? said(theme, type, "body") ?? theme.roles.body!;

/** The body colour of a type drawn as a plain box: the theme's own, else one that is stable per type. */
export const boxName = (theme: Theme, type: string): string => {
  let hash = 0;
  for (const char of type) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return said(theme, type, "body") ?? theme.boxes[hash % theme.boxes.length]!;
};
