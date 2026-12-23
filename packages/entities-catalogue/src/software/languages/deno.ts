import { disc, poly, software } from "../../symbol.ts";

export const deno = software({
  name: "Deno",
  colours: ["#2b2b30", "#0f0f12", "#ffffff"],
  parts: [
    ["body", disc(5, 5, 4.9)],
    ["light", poly(3.6, 0.4, 3.8, 4.4, 2.4, 5, 2, 6.4, 3, 7.8, 5, 8.2, 6.8, 7, 7.6, 4.6, 8.2, 1.4, 6.2, 0.4)],
    ["body", disc(4.4, 6.6, 0.5)],
  ],
});
