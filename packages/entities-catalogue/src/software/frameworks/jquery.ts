import { curve, software } from "../../symbol.ts";

export const jquery = software({
  name: "jQuery",
  colours: ["#0769ad", "#04324f", "#7acef4"],
  parts: [
    ["body", curve(1.4, 5.4, 5.6, 4.6, 130, 330)],
    ["light", curve(1.1, 6, 6.6, 3, 130, 330)],
    ["body", curve(0.9, 6.6, 7.6, 1.6, 130, 330)],
  ],
});
