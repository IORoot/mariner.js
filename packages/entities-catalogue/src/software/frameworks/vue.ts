import { poly, software } from "../../symbol.ts";

export const vue = software({
  name: "Vue",
  colours: ["#42b883", "#35495e", "#d5fff0"],
  parts: [
    ["body", poly(0, 9.2, 5, 0.4, 10, 9.2, 8, 9.2, 5, 4, 2, 9.2)],
    ["accent", poly(2, 9.2, 5, 4, 8, 9.2, 6.1, 9.2, 5, 7.4, 3.9, 9.2)],
  ],
});
