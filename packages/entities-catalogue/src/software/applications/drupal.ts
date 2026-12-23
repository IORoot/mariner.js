import { curve, disc, oval, poly, software } from "../../symbol.ts";

export const drupal = software({
  name: "Drupal",
  colours: ["#0678be", "#053a5c", "#ffffff"],
  parts: [
    ["body", disc(5, 3.9, 3.9), poly(1.6, 5.6, 3.6, 7.8, 5, 10, 6.4, 7.8, 8.4, 5.6)],
    ["light", oval(3.4, 3.8, 1.3, 1.1), oval(6.6, 3.8, 1.3, 1.1), curve(0.6, 5, 2.4, 1.1, 200, 340)],
  ],
});
