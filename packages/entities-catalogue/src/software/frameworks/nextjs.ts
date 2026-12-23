import { disc, software, word } from "../../symbol.ts";

export const nextjs = software({
  name: "Next.js",
  colours: ["#1f1f23", "#6b7280", "#ffffff"],
  parts: [
    ["body", disc(5, 5, 4.9)],
    ["light", ...word("N", [2.8, 2.4], 4.4, 5.2, 1.1)],
  ],
});
