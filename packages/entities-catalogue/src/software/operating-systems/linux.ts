import { disc, oval, poly, software } from "../../symbol.ts";

export const linux = software({
  name: "Linux",
  colours: ["#2b2b30", "#f4b400", "#ffffff"],
  parts: [
    ["body", oval(5, 4.1, 3.4, 3.9), disc(5, 7.6, 2.3)],
    ["light", oval(5, 3.7, 2.2, 2.9), disc(4.2, 8, 0.6), disc(5.8, 8, 0.6)],
    ["accent", poly(4, 7.2, 6, 7.2, 5, 6), oval(2.9, 0.7, 1.8, 0.7), oval(7.1, 0.7, 1.8, 0.7)],
  ],
});
