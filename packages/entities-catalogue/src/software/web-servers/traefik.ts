import { disc, rect, software, tile } from "../../symbol.ts";

export const traefik = software({
  name: "Traefik",
  colours: ["#24a1c1", "#12566b", "#ffffff"],
  parts: [
    ["body", tile(2, 2.4, 8, 8.2, 2.6), disc(2.4, 8, 1.2), disc(7.6, 8, 1.2)],
    ["accent", rect(0.4, 0.4, 9.6, 1.5), rect(4.4, 1, 5.6, 2.8), disc(2.4, 8, 0.5), disc(7.6, 8, 0.5)],
    ["light", disc(3.7, 6, 1.1), disc(6.3, 6, 1.1), rect(4.4, 3, 5.6, 4.2)],
    ["accent", disc(4, 6, 0.5), disc(6, 6, 0.5)],
  ],
});
