import { curve, line, oval, poly, software } from "../../symbol.ts";

export const java = software({
  name: "Java",
  colours: ["#5382a1", "#e76f00", "#dcebf5"],
  parts: [
    [
      "body",
      poly(1.4, 5, 7.6, 5, 7, 1.6, 6, 0.8, 3, 0.8, 2, 1.6),
      curve(0.8, 7.4, 3.6, 1.5, -100, 90),
      oval(4.6, 0.5, 4, 0.5),
    ],
    ["accent", line(0.9, 3.4, 5.8, 2.8, 6.8, 4, 8, 3.4, 9.6), line(0.9, 5.8, 5.8, 5.2, 6.8, 6.4, 8, 5.8, 9.6)],
  ],
});
