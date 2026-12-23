import { disc, line, software } from "../../symbol.ts";

export const haproxy = software({
  name: "HAProxy",
  colours: ["#106da9", "#0a3f63", "#9fd6ff"],
  parts: [
    ["accent", line(0.7, 1.8, 5, 8, 8.4), line(0.7, 1.8, 5, 8, 5), line(0.7, 1.8, 5, 8, 1.6)],
    ["body", disc(2.2, 5, 2.1)],
    ["light", disc(8.2, 8.4, 1.4), disc(8.2, 5, 1.4), disc(8.2, 1.6, 1.4)],
  ],
});
