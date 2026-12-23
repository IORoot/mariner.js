import { oval, poly, software, star } from "../../symbol.ts";

export const redis = software({
  name: "Redis",
  colours: ["#d82c20", "#7a130c", "#ffffff"],
  parts: [
    [
      "body",
      poly(0, 2.4, 5, 0, 10, 2.4, 10, 3.6, 5, 1.6, 0, 3.6),
      poly(0, 4.8, 5, 2.4, 10, 4.8, 10, 6, 5, 4, 0, 6),
      poly(0, 7.4, 5, 5, 10, 7.4, 5, 9.8),
    ],
    ["light", star(4.4, 7.6, 1.3, 0.55, 5), oval(7, 7.2, 1, 0.45)],
  ],
});
