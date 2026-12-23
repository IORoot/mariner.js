import { disc, ring, software, word } from "../../symbol.ts";

export const wordpress = software({
  name: "WordPress",
  colours: ["#21759b", "#0d3344", "#ffffff"],
  parts: [
    ["body", disc(5, 5, 4.9)],
    ["light", ring(5, 5, 4.5, 0.5), ...word("W", [2.1, 2.8], 5.8, 4.4, 0.9)],
  ],
});
