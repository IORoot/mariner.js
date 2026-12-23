import { poly, software, tile } from "../../symbol.ts";

export const elasticsearch = software({
  name: "Elasticsearch",
  colours: ["#00bfb3", "#343741", "#fec514"],
  parts: [
    ["light", poly(1.4, 6.8, 9, 6.8, 7.4, 9, 5, 9.8, 2.8, 9)],
    ["accent", tile(0.2, 3.8, 8, 6.2, 1.1)],
    ["body", poly(1.4, 3.2, 9, 3.2, 7.4, 1, 5, 0.2, 2.8, 1)],
  ],
});
