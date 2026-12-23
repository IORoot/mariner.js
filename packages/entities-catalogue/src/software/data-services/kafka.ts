import { disc, line, software } from "../../symbol.ts";

export const kafka = software({
  name: "Apache Kafka",
  colours: ["#3b3b42", "#8a8f98", "#ffffff"],
  parts: [
    ["accent", line(0.7, 3.2, 1.4, 3.2, 8.6), line(0.7, 3.2, 5, 7.6, 7.4), line(0.7, 3.2, 5, 7.6, 2.6)],
    ["body", disc(3.2, 5, 2.1), disc(3.2, 8.6, 1.4), disc(3.2, 1.4, 1.4), disc(7.6, 7.4, 1.5), disc(7.6, 2.6, 1.5)],
    ["light", disc(3.2, 5, 1.1), disc(3.2, 8.6, 0.65), disc(3.2, 1.4, 0.65), disc(7.6, 7.4, 0.7), disc(7.6, 2.6, 0.7)],
  ],
});
