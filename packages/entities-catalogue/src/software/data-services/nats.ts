import { poly, software, word } from "../../symbol.ts";

export const nats = software({
  name: "NATS",
  colours: ["#27aae1", "#375c93", "#ffffff"],
  parts: [
    ["body", poly(0.2, 2.4, 9.8, 2.4, 9.8, 9.8, 0.2, 9.8), poly(4.6, 2.6, 7.8, 2.6, 7.4, 0)],
    ["light", ...word("N", [2.8, 3.7], 4.4, 4.8, 1.2)],
  ],
});
