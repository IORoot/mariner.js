import { cog, software, spiral } from "../../symbol.ts";

export const grafana = software({
  name: "Grafana",
  colours: ["#f46800", "#7a2b00", "#ffd23f"],
  parts: [
    ["body", cog(5, 5, 5, 9, 1.1)],
    ["light", spiral(0.95, [5, 5], [0.7, 3], [-30, 400])],
  ],
});
