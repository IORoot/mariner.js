import { poly, software } from "../../symbol.ts";

export const magento = software({
  name: "Magento",
  colours: ["#ee672f", "#6e2508", "#ffe1d3"],
  parts: [
    [
      "body",
      poly(5, 10, 9.4, 7.5, 9.4, 2.5, 7.8, 1.6, 7.8, 6.6, 5, 8.2, 2.2, 6.6, 2.2, 1.6, 0.6, 2.5, 0.6, 7.5),
      poly(3.4, 5.8, 4.4, 6.3, 4.4, 1.6, 5, 1.2, 5.6, 1.6, 5.6, 6.3, 6.6, 5.8, 6.6, 0.9, 5, 0, 3.4, 0.9),
    ],
  ],
});
