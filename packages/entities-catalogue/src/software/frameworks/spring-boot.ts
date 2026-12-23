import { curve, rect, regular, software } from "../../symbol.ts";

export const springBoot = software({
  name: "Spring Boot",
  colours: ["#6db33f", "#2f5518", "#ffffff"],
  parts: [
    ["body", regular(5, 5, 5, 6, 30)],
    ["light", curve(1, 5, 4.8, 2.6, 130, 410), rect(4.5, 5, 5.5, 8.4)],
  ],
});
