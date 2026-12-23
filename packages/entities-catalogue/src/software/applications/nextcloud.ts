import { curve, rect, ring, software } from "../../symbol.ts";

export const nextcloud = software({
  name: "Nextcloud",
  colours: ["#0082c9", "#003d5e", "#bfe8ff"],
  parts: [
    [
      "body",
      ring(5, 5, 3, 1.1),
      ring(1.4, 5, 1.8, 0.8),
      ring(8.6, 5, 1.8, 0.8),
      rect(0, 0, 10, 1),
      curve(0.7, 5, 5, 4.5, 50, 130),
    ],
  ],
});
