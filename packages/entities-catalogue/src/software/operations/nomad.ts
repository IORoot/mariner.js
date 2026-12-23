import { poly, regular, software } from "../../symbol.ts";

export const nomad = software({
  name: "Nomad",
  colours: ["#00bc7f", "#004d35", "#d2ffee"],
  parts: [
    ["body", regular(5, 5, 5, 6)],
    ["light", poly(5, 8.2, 7.4, 6.8, 5, 5.4, 2.6, 6.8)],
    ["accent", poly(2.3, 6.2, 4.7, 4.8, 4.7, 2, 2.3, 3.4)],
  ],
});
