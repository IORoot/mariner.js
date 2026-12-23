import { curve, cut, disc, oval, poly, software } from "../../symbol.ts";

export const bun = software({
  name: "Bun",
  colours: ["#fbf0df", "#4a3426", "#f39ab8"],
  parts: [
    ["body", cut(oval(5, 4.6, 4.8, 4), poly(5, 4.6, 5.01, 4.6, 5, 4.61)), disc(5, 6.4, 3)],
    ["accent", disc(3, 4.4, 0.7), disc(7, 4.4, 0.7), curve(0.6, 5, 4.2, 1, 190, 350)],
    ["light", oval(2, 3, 0.8, 0.5), oval(8, 3, 0.8, 0.5)],
  ],
});
