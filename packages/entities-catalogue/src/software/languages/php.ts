import { oval, software, word } from "../../symbol.ts";

export const php = software({
  name: "PHP",
  colours: ["#777bb3", "#3f436b", "#ffffff"],
  parts: [
    ["body", oval(5, 5, 5, 3.9)],
    ["light", ...word("PHP", [1.4, 3.1], 7.2, 3.8, 0.9)],
  ],
});
