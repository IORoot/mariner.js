import { curve, disc, line, software } from "../../symbol.ts";

export const argoCd = software({
  name: "Argo CD",
  colours: ["#ef7b4d", "#7a2c0e", "#ffffff"],
  parts: [
    [
      "body",
      disc(5, 6.2, 3.7),
      line(1.1, 2.4, 5, 2, 1.6, 0.8, 0.6),
      line(1.1, 4.2, 4, 4, 0.2),
      line(1.1, 5.8, 4, 6, 0.2),
      line(1.1, 7.6, 5, 8, 1.6, 9.2, 0.6),
    ],
    ["light", disc(3.6, 6.2, 1.2), disc(6.4, 6.2, 1.2)],
    ["accent", disc(3.8, 6.2, 0.5), disc(6.2, 6.2, 0.5), curve(0.4, 5, 4.4, 0.8, 200, 340)],
  ],
});
