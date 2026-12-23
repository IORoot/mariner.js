import { line, software } from "../../symbol.ts";

export const loki = software({
  name: "Grafana Loki",
  colours: ["#f5a800", "#6b3f00", "#ff5e3a"],
  parts: [
    ["body", line(1.3, 2, 0.2, 0.8, 8), line(1.3, 4.1, 0.2, 2.9, 9), line(1.3, 6.2, 0.2, 5, 10)],
    ["light", line(1.3, 8.4, 0.2, 8, 3), line(1.3, 7.8, 4, 7.1, 9)],
  ],
});
