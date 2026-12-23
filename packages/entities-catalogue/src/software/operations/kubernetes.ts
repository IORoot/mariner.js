import { disc, line, regular, ring, software } from "../../symbol.ts";

export const kubernetes = software({
  name: "Kubernetes",
  colours: ["#326ce5", "#14306b", "#ffffff"],
  parts: [
    ["body", regular(5, 5, 5, 7)],
    [
      "light",
      ring(5, 5, 2.9, 0.7),
      ...[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const a = Math.PI / 2 + (i * 2 * Math.PI) / 7;
        return line(0.55, 5, 5, 5 + Math.cos(a) * 3.8, 5 + Math.sin(a) * 3.8);
      }),
      disc(5, 5, 0.9),
    ],
  ],
});
