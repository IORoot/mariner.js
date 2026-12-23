import { poly, software } from "../../symbol.ts";

export const laravel = software({
  name: "Laravel",
  colours: ["#ff2d20", "#7c0f09", "#ffd4d1"],
  parts: [
    [
      "body",
      poly(0.2, 9.4, 1.8, 10, 3.4, 9.4, 3.4, 4, 6, 2.6, 6, 0.4, 0.2, 3.2),
      poly(5.2, 7.4, 7.6, 8.4, 9.9, 7.4, 9.9, 4.8, 7.6, 3.6, 5.2, 4.8),
    ],
    ["light", poly(0.8, 9.2, 1.8, 9.6, 2.8, 9.2, 1.8, 8.8), poly(5.9, 7.4, 7.6, 8.1, 9.2, 7.4, 7.6, 6.7)],
  ],
});
