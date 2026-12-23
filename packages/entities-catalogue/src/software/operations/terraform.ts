import { poly, software } from "../../symbol.ts";

export const terraform = software({
  name: "Terraform",
  colours: ["#7b42bc", "#3b1a63", "#c9a4f2"],
  parts: [
    ["body", poly(3.5, 8, 6.4, 6.4, 6.4, 3.4, 3.5, 5), poly(3.5, 4.6, 6.4, 3, 6.4, 0, 3.5, 1.6)],
    ["light", poly(0.2, 9.9, 3.1, 8.3, 3.1, 5.3, 0.2, 6.9)],
    ["accent", poly(6.8, 3.4, 9.7, 5, 9.7, 8, 6.8, 6.4)],
  ],
});
