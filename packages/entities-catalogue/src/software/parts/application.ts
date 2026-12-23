import { disc, rect, software, tile } from "../../symbol.ts";

export const application = software({
  name: "Application",
  colours: ["#8b5cf6", "#3b1f7a", "#ffffff"],
  parts: [
    ["body", tile(0.2, 0.2, 9.8, 9.8, 2.4)],
    ["light", rect(2, 5.4, 4.6, 8), rect(5.4, 5.4, 8, 8), rect(2, 2, 4.6, 4.6)],
    ["accent", disc(6.7, 3.3, 1.4)],
  ],
});
