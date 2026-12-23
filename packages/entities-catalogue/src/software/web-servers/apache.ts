import { line, poly, software } from "../../symbol.ts";

export const apache = software({
  name: "Apache HTTP Server",
  colours: ["#d22128", "#6d1a36", "#f69824"],
  parts: [
    ["body", poly(1.6, 2, 2, 5, 3.6, 7.6, 6.4, 9.4, 9.4, 9.9, 8.8, 7.4, 7.4, 5, 5.2, 3, 3, 2)],
    ["light", poly(2.4, 3.6, 3.6, 6.4, 6, 8.6, 9.2, 9.7, 6.4, 6.6)],
    ["accent", line(0.7, 0.6, 0.2, 3.4, 3.8, 7.8, 8.4)],
  ],
});
