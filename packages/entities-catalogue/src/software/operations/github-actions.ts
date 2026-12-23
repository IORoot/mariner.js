import { disc, line, poly, software } from "../../symbol.ts";

export const githubActions = software({
  name: "GitHub Actions",
  colours: ["#2088ff", "#0b3a70", "#ffffff"],
  parts: [
    ["accent", line(0.9, 2.8, 5, 2.8, 2, 7, 2), line(0.9, 4, 7, 8, 7)],
    ["body", disc(3, 7, 2.9), disc(8.2, 7, 1.7), disc(7.4, 2, 1.9)],
    ["light", poly(2.2, 5.5, 2.2, 8.5, 4.7, 7), line(0.6, 6.5, 2, 7.2, 1.3, 8.4, 2.7)],
  ],
});
