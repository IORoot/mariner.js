import { curve, disc, line, oval, poly, rect, software } from "../../symbol.ts";

export const minio = software({
  name: "MinIO",
  colours: ["#c72c48", "#5e0f1e", "#ffc9d3"],
  parts: [
    ["body", oval(3.6, 4.4, 3.4, 1.8, 12), curve(1.1, 6.2, 5.7, 1.3, -90, 60), curve(1.1, 6.6, 8.1, 1.3, 40, 240)],
    ["accent", poly(7, 9.4, 9.6, 8.6, 9.2, 6.6, 7.4, 8), rect(3.1, 0, 3.6, 3), line(0.5, 4.4, 3, 5.8, 1.6, 4.4, 0.4)],
    ["light", disc(6.7, 9, 0.35)],
  ],
});
