import { disc, poly, software, star } from "../../symbol.ts";

export const nestjs = software({
  name: "NestJS",
  colours: ["#e0234e", "#6d0d23", "#ffd9e2"],
  parts: [
    ["body", star(5, 5, 5, 3.9, 11)],
    ["light", disc(5, 4.6, 2.8), poly(2.4, 5.6, 2.6, 8, 4.4, 7), poly(7.6, 5.6, 7.4, 8, 5.6, 7)],
    ["accent", disc(4, 5, 0.45), disc(6, 5, 0.45), poly(4.3, 4, 5.7, 4, 5, 3)],
  ],
});
