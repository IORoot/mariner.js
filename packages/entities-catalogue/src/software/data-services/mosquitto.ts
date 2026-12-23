import { disc, line, oval, rect, software } from "../../symbol.ts";

export const mosquitto = software({
  name: "Eclipse Mosquitto",
  colours: ["#3c5280", "#1c2742", "#b7c9f2"],
  parts: [
    ["light", oval(2.4, 7.2, 2.6, 1, -30), oval(7.6, 7.2, 2.6, 1, 30)],
    [
      "accent",
      line(0.45, 5, 5, 1.4, 4.4, 0.6, 0.2),
      line(0.45, 5, 5, 8.6, 4.4, 9.4, 0.2),
      line(0.45, 5, 4, 3, 2.6, 2.8, 0),
      line(0.45, 5, 4, 7, 2.6, 7.2, 0),
      rect(4.75, 8, 5.25, 10),
    ],
    ["body", oval(5, 3.6, 1, 3.2), disc(5, 6.4, 1.4), disc(5, 8.2, 0.9)],
  ],
});
