/** The themes iso-lowpoly ships, and how a colour is picked from one. */
import type { Theme } from "@infrastructuremap/core";

export const navy: Theme = {
  name: "navy",
  background: "#121a3a",
  // There is no outline pass or flat shading here: lights do both jobs.
  outline: "#070b1c",
  shades: {},
  text: "#eef3ff",
  textBackground: "#070b1c",
  palette: {
    black: "#10131f",
    "dark-blue": "#2b3a78",
    "dark-purple": "#6b2f8f",
    "dark-green": "#1f8f6a",
    brown: "#b06a3b",
    "dark-grey": "#4b5578",
    grey: "#b9c4e0",
    white: "#f4f7ff",
    red: "#ff4d6d",
    orange: "#ff9f1c",
    yellow: "#ffd93d",
    green: "#3ddc84",
    blue: "#2fa8ff",
    lavender: "#8b7fd6",
    pink: "#ff7ab6",
    peach: "#ffc9a3",
    teal: "#25c9c3",
  },
  roles: {
    body: "grey",
    accent: "dark-grey",
    light: "green",
    link: "white",
    highlight: "yellow",
    "server.body": "orange",
    "database.body": "blue",
    "router.body": "green",
    "router.light": "yellow",
    "firewall.accent": "dark-purple",
    "firewall.light": "yellow",
    "cloud.accent": "blue",
    "cloud.light": "teal",
    "cache.body": "pink",
    "cache.light": "yellow",
    "vm.body": "lavender",
    "vm.light": "teal",
    "container.body": "blue",
    "function.body": "orange",
    "function.light": "yellow",
    "bucket.body": "green",
    "bucket.light": "yellow",
    "queue.body": "yellow",
    "queue.light": "teal",
    "load-balancer.body": "lavender",
    "load-balancer.light": "teal",
    "switch.body": "teal",
    "gateway.body": "lavender",
    "gateway.light": "yellow",
    "dns.body": "teal",
    "dns.light": "yellow",
    "cdn.body": "blue",
    "user.body": "peach",
    "user.accent": "blue",
    "user.light": "yellow",
    "client.light": "teal",
    "laptop.light": "blue",
    "phone.light": "pink",
    "cloud.body": "white",
    "firewall.body": "red",
    // Platforms: `body` is the tiles, `accent` the slab under them.
    "zone.body": "lavender",
    "zone.accent": "dark-purple",
    "region.body": "teal",
    "region.accent": "dark-green",
    "vpc.body": "dark-purple",
    "vpc.accent": "dark-blue",
    "vpc.light": "teal",
    "subnet.body": "dark-blue",
    "subnet.accent": "dark-grey",
    "rack.body": "brown",
    "rack.accent": "dark-grey",
    "cluster.body": "pink",
    "cluster.accent": "dark-purple",
  },
  boxes: ["blue", "green", "orange", "pink", "yellow", "teal"],
};

const HEX = /^#([\da-f]{3}){1,2}$/i;

/**
 * The CSS hex for a colour written in the Source: a palette name, or a hex value
 * used exactly as written. Anything else gets the palette's `fallback`.
 */
export const hexFor = ({ palette }: Theme, written: string | undefined, fallback: string): string => {
  if (written !== undefined && Object.hasOwn(palette, written)) return palette[written]!;
  if (written !== undefined && HEX.test(written)) return written;
  return palette[fallback] ?? fallback;
};
