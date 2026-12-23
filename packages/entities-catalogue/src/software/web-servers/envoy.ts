import { poly, software } from "../../symbol.ts";

export const envoy = software({
  name: "Envoy",
  colours: ["#ac6199", "#5a2f52", "#f3c9e6"],
  parts: [
    ["body", poly(0.4, 6.4, 5, 3.6, 9.6, 6.4, 5, 9.4)],
    ["light", poly(0.4, 4.2, 5, 1.4, 9.6, 4.2, 9.6, 5.6, 5, 2.8, 0.4, 5.6)],
    ["body", poly(0.4, 2, 5, -0.8, 9.6, 2, 9.6, 3.4, 5, 0.6, 0.4, 3.4)],
  ],
});
