import { disc, line, poly, software } from "../../symbol.ts";

export const opentelemetry = software({
  name: "OpenTelemetry",
  colours: ["#f5a800", "#2f479e", "#ffffff"],
  parts: [
    ["accent", line(0.9, 4.4, 4.6, 2, 0), line(0.9, 5, 4.6, 7.4, 0)],
    ["body", poly(0.4, 3.4, 1.4, 1.8, 9, 6.4, 7, 9.8)],
    ["accent", poly(8.6, 5.8, 10, 6.6, 8, 10, 6.6, 9.2)],
    ["light", disc(4.8, 4.8, 0.8)],
  ],
});
