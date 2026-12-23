import { rect, software, tile } from "../../symbol.ts";

export const table = software({
  name: "Table",
  colours: ["#2f9e8f", "#12453e", "#ffffff"],
  parts: [
    ["light", tile(0.2, 0.4, 9.8, 9.6, 0.5)],
    [
      "body",
      rect(0.2, 7.4, 9.8, 9.6),
      rect(3, 0.4, 3.6, 8),
      rect(6.4, 0.4, 7, 8),
      rect(0.2, 2.6, 9.8, 3.1),
      rect(0.2, 5, 9.8, 5.5),
    ],
  ],
});
