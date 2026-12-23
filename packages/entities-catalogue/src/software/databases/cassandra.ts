import { disc, line, poly, software } from "../../symbol.ts";

export const cassandra = software({
  name: "Apache Cassandra",
  colours: ["#1287b1", "#0b3e52", "#ffffff"],
  parts: [
    [
      "accent",
      line(0.6, 2, 6.6, 1, 9),
      line(0.6, 4, 7.6, 3.6, 9.8),
      line(0.6, 6, 7.6, 6.4, 9.8),
      line(0.6, 8, 6.6, 9, 9),
    ],
    ["body", poly(0, 4.6, 2.4, 7, 5, 7.8, 7.6, 7, 10, 4.6, 7.6, 2.2, 5, 1.4, 2.4, 2.2)],
    ["light", disc(5, 4.6, 2.4)],
    ["accent", disc(5, 4.6, 1.2)],
  ],
});
