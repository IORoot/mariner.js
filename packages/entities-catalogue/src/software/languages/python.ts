import { disc, rect, software, tile } from "../../symbol.ts";

export const python = software({
  name: "Python",
  colours: ["#3776ab", "#ffd43b", "#ffffff"],
  parts: [
    ["body", tile(2.9, 5.4, 7.1, 9.8, 1.4), tile(0.3, 3, 5, 7, 1.4), rect(2.9, 4.8, 7, 6.8)],
    ["accent", tile(2.9, 0.2, 7.1, 4.6, 1.4), tile(5, 3, 9.7, 7, 1.4), rect(3, 3.2, 7.1, 4.8)],
    ["light", disc(4.2, 8.4, 0.55), disc(5.8, 1.6, 0.55)],
  ],
});
