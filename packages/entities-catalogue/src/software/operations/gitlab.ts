import { poly, software } from "../../symbol.ts";

export const gitlab = software({
  name: "GitLab",
  colours: ["#fc6d26", "#a3300b", "#fca326"],
  parts: [
    ["light", poly(5, 0.4, 0, 4, 1, 6.8), poly(5, 0.4, 10, 4, 9, 6.8)],
    ["body", poly(5, 0.4, 0.8, 6.4, 2.4, 9.8, 3.6, 6.4, 6.4, 6.4, 7.6, 9.8, 9.2, 6.4)],
    ["accent", poly(5, 0.4, 3.5, 5.4, 6.5, 5.4)],
  ],
});
