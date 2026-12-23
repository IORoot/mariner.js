import { poly, rect, software } from "../../symbol.ts";

export const ruby = software({
  name: "Ruby",
  colours: ["#cc342d", "#7c1410", "#ff9d94"],
  parts: [
    ["body", poly(2.2, 9, 7.8, 9, 10, 6.2, 5, 0.2, 0, 6.2)],
    ["light", poly(2.4, 8.6, 4.4, 8.6, 3.2, 6.6, 0.9, 6.4), poly(3.8, 5.8, 6.2, 5.8, 5, 1.6)],
    ["accent", rect(0, 5.9, 10, 6.4)],
  ],
});
