import { oval, poly, software } from "../../symbol.ts";

export const redHat = software({
  name: "Red Hat Enterprise Linux",
  colours: ["#ee0000", "#1d1d1f", "#ffffff"],
  parts: [
    ["body", oval(5, 3, 4.9, 1.7, -8), poly(2.3, 3.4, 3.2, 8, 4.4, 8.6, 5.4, 8, 6.8, 7.8, 7.8, 3)],
    ["accent", poly(2.3, 3.6, 2.6, 5, 7.4, 4.4, 7.8, 3)],
  ],
});
