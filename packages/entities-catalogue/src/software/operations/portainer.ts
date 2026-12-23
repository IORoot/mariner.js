import { line, rect, software, tile } from "../../symbol.ts";

export const portainer = software({
  name: "Portainer",
  colours: ["#13bef9", "#075571", "#ffffff"],
  parts: [
    ["accent", rect(4.4, 0, 5.4, 10), line(0.6, 0.6, 7.6, 5, 9.6, 9.6, 7.6), rect(0.4, 7, 9.8, 7.9)],
    ["body", tile(0.8, 1, 9, 4.6, 0.6)],
    ["light", rect(2, 1.8, 2.9, 3.8), rect(3.6, 1.8, 4.5, 3.8), rect(5.3, 1.8, 6.2, 3.8), rect(6.9, 1.8, 7.8, 3.8)],
  ],
});
