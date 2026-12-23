import { software, tile, word } from "../../symbol.ts";

export const javascript = software({
  name: "JavaScript",
  colours: ["#f7df1e", "#323330", "#ffffff"],
  parts: [
    ["body", tile(0.2, 0.2, 9.8, 9.8, 0.6)],
    ["accent", ...word("JS", [2.4, 1.2], 6.4, 5.2, 1.2)],
  ],
});
