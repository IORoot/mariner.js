import { disc, rect, ring, software, tile } from "../../symbol.ts";

export const virtualHost = software({
  name: "Virtual host",
  colours: ["#5b7cfa", "#24336e", "#ffffff"],
  parts: [
    ["body", tile(0.2, 1, 9.8, 9.2, 0.8)],
    ["light", rect(1, 1.8, 9, 6.6), disc(1.5, 7.9, 0.45), disc(2.8, 7.9, 0.45), rect(4, 7.5, 9, 8.3)],
    ["body", ring(5, 4.2, 2, 0.5), rect(3.2, 3.95, 6.8, 4.45), rect(4.75, 2.4, 5.25, 6)],
  ],
});
