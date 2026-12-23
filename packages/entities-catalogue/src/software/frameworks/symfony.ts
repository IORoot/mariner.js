import { disc, software, word } from "../../symbol.ts";

export const symfony = software({
  name: "Symfony",
  colours: ["#2b2b30", "#0f0f12", "#ffffff"],
  parts: [
    ["body", disc(5, 5, 4.9)],
    ["light", ...word("S", [1.8, 2], 2.9, 4.8, 0.95), ...word("F", [5.2, 3.2], 3, 4.8, 0.95)],
  ],
});
