import { disc, line, oval, poly, software } from "../../symbol.ts";

export const podman = software({
  name: "Podman",
  colours: ["#892ca0", "#45125a", "#f0d6ff"],
  parts: [
    ["body", disc(5, 5, 4.6), poly(1.6, 7, 1.4, 9.8, 4, 9.2), poly(8.4, 7, 8.6, 9.8, 6, 9.2)],
    ["light", oval(5, 3.6, 2.6, 1.9), disc(3.2, 6.4, 0.8), disc(6.8, 6.4, 0.8)],
    [
      "accent",
      oval(5, 4.6, 0.9, 0.6),
      line(0.3, 3.8, 3.6, 0.8, 4),
      line(0.3, 3.8, 3, 0.8, 2.6),
      line(0.3, 6.2, 3.6, 9.2, 4),
      line(0.3, 6.2, 3, 9.2, 2.6),
    ],
  ],
});
