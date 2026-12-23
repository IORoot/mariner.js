import { curve, line, software } from "../../symbol.ts";

export const sentry = software({
  name: "Sentry",
  colours: ["#6c5fc7", "#362d59", "#e1d8ff"],
  parts: [
    ["body", line(1.1, 0.8, 1, 5, 9, 9.2, 1, 7.2, 1), line(1, 0.8, 1, 3, 1), curve(1, 0.4, 0.8, 5.4, 2, 58)],
    ["light", curve(0.9, 0.4, 0.8, 3, 2, 58)],
  ],
});
