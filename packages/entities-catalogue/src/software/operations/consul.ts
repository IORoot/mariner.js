import { curve, disc, software } from "../../symbol.ts";

export const consul = software({
  name: "Consul",
  colours: ["#e03875", "#6b1034", "#ffc2d8"],
  parts: [
    ["body", curve(1.7, 4.8, 5, 4, 50, 310), disc(5, 5, 1.2)],
    ["light", disc(7.8, 5, 0.7), disc(9.4, 6, 0.55), disc(9.4, 4, 0.55)],
  ],
});
