import { poly, software, word } from "../../symbol.ts";

export const angular = software({
  name: "Angular",
  colours: ["#dd0031", "#6d0018", "#ffffff"],
  parts: [
    ["body", poly(5, 10, 9.6, 8.4, 8.8, 2.2, 5, 0, 1.2, 2.2, 0.4, 8.4)],
    ["light", ...word("A", [2.6, 2.4], 4.8, 5.8, 1.1)],
  ],
});
