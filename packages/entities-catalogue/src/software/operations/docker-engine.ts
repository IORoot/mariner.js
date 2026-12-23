import { poly, rect, software } from "../../symbol.ts";

export const dockerEngine = software({
  name: "Docker",
  colours: ["#2496ed", "#0b4a7f", "#d6eeff"],
  parts: [
    [
      "light",
      rect(1.4, 4.6, 2.9, 6.1),
      rect(3.2, 4.6, 4.7, 6.1),
      rect(5, 4.6, 6.5, 6.1),
      rect(3.2, 6.4, 4.7, 7.9),
      rect(5, 6.4, 6.5, 7.9),
      rect(5, 8.2, 6.5, 9.7),
    ],
    ["body", poly(0, 4.4, 7.6, 4.4, 8.2, 6.4, 9, 5.4, 10, 5.2, 9.2, 4, 8.2, 3.6, 6.6, 1.2, 4, 0.2, 1.8, 0.8, 0.4, 2.4)],
  ],
});
