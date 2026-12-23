import { disc, oval, rect, software, tile } from "../../symbol.ts";

export const golang = software({
  name: "Go",
  colours: ["#00add8", "#0b4a5c", "#ffffff"],
  parts: [
    ["body", tile(1.4, 0, 8.6, 9.2, 3.4), disc(2, 8.4, 1.2), disc(8, 8.4, 1.2)],
    ["light", disc(3.4, 6.9, 1.5), disc(6.6, 6.9, 1.5), rect(4.4, 3.8, 5.6, 4.9)],
    ["accent", disc(3.8, 6.9, 0.6), disc(6.2, 6.9, 0.6), oval(5, 5.3, 1.1, 0.6)],
  ],
});
