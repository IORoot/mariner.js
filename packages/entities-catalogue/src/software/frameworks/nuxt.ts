import { poly, software } from "../../symbol.ts";

export const nuxt = software({
  name: "Nuxt",
  colours: ["#00dc82", "#00573a", "#c8ffe8"],
  parts: [
    ["body", poly(0, 1, 3.8, 8, 5.2, 8, 6.2, 6.2, 3.4, 1), poly(4.6, 1, 7.4, 6.2, 10, 1)],
    ["light", poly(3.4, 7.2, 4.4, 7.2, 4.9, 6.4, 3.9, 4.6, 2.9, 6.4)],
  ],
});
