import { disc, line, oval, poly, software } from "../../symbol.ts";

export const jenkins = software({
  name: "Jenkins",
  colours: ["#f0d6b7", "#335061", "#d33833"],
  parts: [
    ["accent", disc(5, 6.4, 3.5), poly(1.2, 0, 2, 2.6, 5, 3.4, 8, 2.6, 8.8, 0)],
    ["body", oval(5.2, 5.6, 2.6, 3)],
    ["light", poly(5, 1.9, 2.8, 3, 2.8, 0.8), poly(5, 1.9, 7.2, 3, 7.2, 0.8)],
    ["accent", disc(4.2, 6, 0.4), disc(6.4, 6, 0.4), line(0.4, 4.4, 4.2, 5.4, 3.9, 6.4, 4.3)],
  ],
});
