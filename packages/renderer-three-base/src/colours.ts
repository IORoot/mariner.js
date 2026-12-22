/**
 * Which colour a thing is drawn in where the Source gives none: its type's own,
 * else one of the theme's, by palette name.
 */
import { getEntityType, type Theme } from "@mariner/core";
import { Color } from "three";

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

/** The palette name nearest to a hex colour, of `names` alone if given. */
export const nearest = ({ palette }: Theme, hex: string, names: readonly string[] = Object.keys(palette)): string => {
  const wanted = new Color(hex);
  const distance = (name: string) => {
    const { r, g, b } = new Color(palette[name]);
    return (r - wanted.r) ** 2 + (g - wanted.g) ** 2 + (b - wanted.b) ** 2;
  };
  return names.reduce((best, next) => (distance(next) < distance(best) ? next : best));
};

/** A type's own colour for a role: its hex, or the nearest of the palette names in `limit`. */
const ownName = (theme: Theme, type: string, role: string, limit?: readonly string[]) => {
  const hex = getEntityType(type)?.colours?.[role];
  return hex && limit ? nearest(theme, hex, limit) : hex;
};

/**
 * The colour for a role of an entity type: a palette name, or the type's own as
 * hex. A renderer with few colours says which in `limit`, and gets one of those.
 */
export const roleName = (theme: Theme, type: string, role: string, limit?: readonly string[]): string =>
  ownName(theme, type, role, limit) ??
  said(theme, type, role) ??
  theme.roles[role] ??
  said(theme, type, "body") ??
  theme.roles.body!;

/** The body colour of a type drawn as a plain box: its own or the theme's, else one that is stable per type. */
export const boxName = (theme: Theme, type: string, limit?: readonly string[]): string => {
  let hash = 0;
  for (const char of type) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return ownName(theme, type, "body", limit) ?? said(theme, type, "body") ?? theme.boxes[hash % theme.boxes.length]!;
};
