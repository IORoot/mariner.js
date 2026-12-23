import { poly, rect, software } from "../../symbol.ts";

export const mongodb = software({
  name: "MongoDB",
  colours: ["#47a248", "#1c4a2c", "#b6e3a8"],
  parts: [
    ["body", poly(5, 10, 6.8, 7.8, 7.8, 5.4, 7.4, 3.2, 5.4, 1.2, 4.6, 1.2, 2.6, 3.2, 2.2, 5.4, 3.2, 7.8)],
    ["light", poly(5, 9.4, 6.6, 7.6, 7.5, 5.4, 7.1, 3.4, 5.4, 1.6, 5, 1.6)],
    ["accent", rect(4.6, 0, 5.4, 5)],
  ],
});
