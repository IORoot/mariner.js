import { line, rect, ring, software, tile } from "../../symbol.ts";

export const django = software({
  name: "Django",
  colours: ["#0c4b33", "#06261a", "#44d19b"],
  parts: [
    ["body", tile(0.2, 0.2, 9.8, 9.8, 1)],
    [
      "light",
      ring(3.4, 4.2, 2, 1),
      rect(4.4, 2.4, 5.4, 8.4),
      line(1, 7.6, 6.4, 7.6, 2.4, 6.4, 1.4),
      rect(7.1, 7.2, 8.1, 8.3),
    ],
  ],
});
