import { disc, line, ring, software } from "../../symbol.ts";

export const helm = software({
  name: "Helm",
  colours: ["#277a9f", "#0f1689", "#ffffff"],
  parts: [
    [
      "accent",
      ...[0, 1, 2, 3].map((i) => {
        const [x, y] = [Math.cos((i * Math.PI) / 4) * 5, Math.sin((i * Math.PI) / 4) * 5];
        return line(1, 5 - x, 5 - y, 5 + x, 5 + y);
      }),
    ],
    ["body", ring(5, 5, 3.6, 1.2), disc(5, 5, 1.3)],
    ["light", disc(5, 5, 0.6)],
  ],
});
