import { line, poly, rect, software } from "../../symbol.ts";

export const moodle = software({
  name: "Moodle",
  colours: ["#f98012", "#3a3a3a", "#ffe0bf"],
  parts: [
    [
      "body",
      line(1.7, 1.4, 0.2, 1.4, 4.4, 2.6, 5.6, 4, 5.4, 5, 4.2, 5, 0.2),
      line(1.7, 5, 4.2, 6, 5.6, 7.4, 5.6, 8.6, 4.4, 8.6, 0.2),
    ],
    ["accent", poly(0, 8, 4.4, 6.2, 9, 8, 4.6, 9.8), rect(0.5, 5, 1, 8)],
  ],
});
