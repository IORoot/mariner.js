import { disc, line, software } from "../../symbol.ts";

export const joomla = software({
  name: "Joomla",
  colours: ["#f44321", "#1a3867", "#7ac143"],
  parts: [
    ["body", line(1.7, 1.8, 1.8, 5, 5), disc(1.7, 1.7, 1.6)],
    ["light", line(1.7, 1.8, 8.2, 5, 5), disc(1.7, 8.3, 1.6)],
    ["accent", line(1.7, 8.2, 8.2, 5, 5), disc(8.3, 8.3, 1.6)],
    ["body", line(1.7, 8.2, 1.8, 5.6, 4.4), disc(8.3, 1.7, 1.6)],
  ],
});
