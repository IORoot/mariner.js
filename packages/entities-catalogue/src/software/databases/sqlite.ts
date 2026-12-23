import { line, poly, software, tile } from "../../symbol.ts";

export const sqlite = software({
  name: "SQLite",
  colours: ["#0f80cc", "#003b57", "#cfeaff"],
  parts: [
    ["body", tile(0.4, 0.2, 7.4, 8.6, 1)],
    ["light", poly(3.4, 2.2, 4, 5.4, 6.4, 8.8, 9.8, 10, 9, 6.8, 7, 4, 4.4, 2.4)],
    ["accent", line(0.5, 2.6, 0.8, 4.4, 4, 8.6, 9)],
  ],
});
