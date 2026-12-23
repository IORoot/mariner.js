import { disc, line, software } from "../../symbol.ts";

export const scheduledJob = software({
  name: "Scheduled job",
  colours: ["#f59e0b", "#6b4300", "#ffffff"],
  parts: [
    ["body", disc(5, 4.8, 4.7), disc(1.6, 9, 1), disc(8.4, 9, 1)],
    ["light", disc(5, 4.8, 3.6)],
    ["accent", line(0.8, 5, 7.6, 5, 4.8, 7.2, 3.6)],
  ],
});
