import { curve, poly, software } from "../../symbol.ts";

export const rails = software({
  name: "Ruby on Rails",
  colours: ["#cc0000", "#5e0000", "#ffb3b3"],
  parts: [
    [
      "light",
      poly(0.8, 2.4, 3.6, 1.6, 3.4, 0.9, 0.8, 1.5),
      poly(1.8, 5.2, 4.2, 3.6, 3.8, 3, 1.4, 4.4),
      poly(3.8, 7.8, 5.2, 5.4, 4.6, 5, 3, 7.2),
      poly(6.8, 9.6, 7, 6.6, 6.2, 6.6, 5.8, 9.4),
    ],
    ["body", curve(1, 10, 0, 8.6, 95, 180), curve(1, 10, 0, 5.8, 95, 180)],
  ],
});
