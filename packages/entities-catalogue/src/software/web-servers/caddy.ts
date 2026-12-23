import { curve, disc, poly, rect, software, tile } from "../../symbol.ts";

export const caddy = software({
  name: "Caddy",
  colours: ["#1f88c0", "#0b3f5e", "#22c55e"],
  parts: [
    ["accent", curve(1.3, 5, 6, 2.6, 0, 180), rect(1.75, 4.6, 3.05, 6), rect(6.95, 4.6, 8.25, 6)],
    ["body", tile(1, 0.2, 9, 5.8, 1)],
    ["light", disc(5, 3.6, 1), poly(4.6, 3.4, 5.4, 3.4, 5.8, 1.2, 4.2, 1.2)],
  ],
});
