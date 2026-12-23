import { disc, ring, software } from "../../symbol.ts";

export const ubuntu = software({
  name: "Ubuntu",
  colours: ["#e95420", "#77216f", "#ffffff"],
  parts: [
    ["body", ring(5, 5, 3.7, 1.3)],
    ["light", disc(1.8, 5, 1.7), disc(6.8, 8.1, 1.7), disc(6.8, 1.9, 1.7)],
    ["body", disc(1.8, 5, 1.2), disc(6.8, 8.1, 1.2), disc(6.8, 1.9, 1.2)],
  ],
});
