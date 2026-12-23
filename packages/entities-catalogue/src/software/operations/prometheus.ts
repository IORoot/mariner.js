import { disc, poly, rect, software } from "../../symbol.ts";

export const prometheus = software({
  name: "Prometheus",
  colours: ["#e6522c", "#6e1e0a", "#ffffff"],
  parts: [
    ["body", disc(5, 5, 4.9)],
    [
      "light",
      poly(3, 4.2, 2.6, 5.8, 3.6, 7, 4, 6.4, 5, 9, 6, 6.6, 6.8, 7.2, 7.4, 5.6, 7, 4.2),
      rect(2.8, 2.9, 7.2, 3.7),
      rect(3.8, 1.5, 6.2, 2.3),
    ],
  ],
});
