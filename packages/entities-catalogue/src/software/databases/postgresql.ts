import { disc, line, oval, poly, software } from "../../symbol.ts";

export const postgresql = software({
  name: "PostgreSQL",
  colours: ["#336791", "#1b3a54", "#ffffff"],
  parts: [
    [
      "body",
      disc(5, 6.6, 3.2),
      oval(2, 6.6, 1.9, 2.8),
      oval(8, 6.6, 1.9, 2.8),
      line(2, 5, 6, 5, 2, 6.2, 0.9, 7.4, 1.4),
    ],
    [
      "light",
      disc(3.9, 7, 0.55),
      disc(6.1, 7, 0.55),
      poly(3.8, 4.6, 3.2, 2.4, 4.2, 3.8),
      poly(6.2, 4.6, 6.8, 2.8, 5.8, 3.8),
    ],
  ],
});
