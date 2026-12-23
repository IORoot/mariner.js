import { disc, poly, rect, software } from "../../symbol.ts";

export const configFile = software({
  name: "Configuration file",
  colours: ["#64748b", "#29323f", "#ffffff"],
  parts: [
    ["light", poly(1.2, 0, 8.8, 0, 8.8, 7.4, 6.4, 10, 1.2, 10)],
    [
      "body",
      poly(6.4, 9.6, 6.4, 7.4, 8.4, 7.4),
      rect(2.2, 6.4, 7.8, 7),
      rect(2.2, 4.2, 7.8, 4.8),
      rect(2.2, 2, 7.8, 2.6),
      disc(4, 6.7, 0.9),
      disc(6.4, 4.5, 0.9),
      disc(3.4, 2.3, 0.9),
    ],
  ],
});
