import { line, poly, ring, software } from "../../symbol.ts";

export const opensearch = software({
  name: "OpenSearch",
  colours: ["#2a7bd1", "#003b5c", "#b9d9eb"],
  parts: [
    ["body", ring(4.6, 5.6, 4.3, 1.2)],
    ["light", poly(2.4, 4.4, 3.8, 5.6, 5.4, 5.8, 6.8, 7, 6.2, 5, 4.6, 4, 3.2, 3.8)],
    ["accent", line(1.6, 7.6, 2.6, 9.6, 0.6)],
  ],
});
