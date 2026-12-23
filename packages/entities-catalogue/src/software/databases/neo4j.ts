import { disc, line, software } from "../../symbol.ts";

export const neo4j = software({
  name: "Neo4j",
  colours: ["#018bff", "#014063", "#8fd0ff"],
  parts: [
    ["accent", line(0.8, 2.4, 2.4, 5.4, 7.4, 8.2, 3)],
    ["body", disc(5.4, 7.4, 2.5), disc(2.2, 2.3, 1.9)],
    ["light", disc(8.2, 3, 1.5)],
  ],
});
