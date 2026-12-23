import { disc, line, software } from "../../symbol.ts";

export const varnish = software({
  name: "Varnish",
  colours: ["#1a6fc4", "#0c3a69", "#ffffff"],
  parts: [
    ["body", disc(5, 5, 4.8)],
    ["light", line(1.5, 2.2, 7.8, 5, 2.4, 7.8, 7.8)],
  ],
});
