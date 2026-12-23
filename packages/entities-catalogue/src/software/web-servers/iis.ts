import { cut, disc, oval, rect, ring, software } from "../../symbol.ts";

export const iis = software({
  name: "Internet Information Services",
  colours: ["#2f8fd8", "#0b4a7a", "#d8f0ff"],
  parts: [
    ["body", disc(5, 5, 4.8)],
    [
      "light",
      ring(5, 5, 4.4, 0.5),
      cut(oval(5, 5, 2.3, 4.4), oval(5, 5, 1.6, 3.8)),
      rect(0.8, 4.65, 9.2, 5.3),
      rect(1.7, 7, 8.3, 7.6),
      rect(1.7, 2.4, 8.3, 3),
    ],
  ],
});
