import { software, tile, word } from "../../symbol.ts";

export const typescript = software({
  name: "TypeScript",
  colours: ["#3178c6", "#163a63", "#ffffff"],
  parts: [
    ["body", tile(0.2, 0.2, 9.8, 9.8, 0.6)],
    ["light", ...word("TS", [2.2, 1.2], 6.6, 5.2, 1.2)],
  ],
});
