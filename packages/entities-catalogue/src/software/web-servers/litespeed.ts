import { poly, regular, software } from "../../symbol.ts";

export const litespeed = software({
  name: "LiteSpeed",
  colours: ["#2a5caa", "#14305c", "#ffb400"],
  parts: [
    ["body", regular(5, 5, 5, 4)],
    ["light", poly(6.2, 8.8, 2.6, 4.4, 4.9, 4.4, 3.8, 1.2, 7.4, 5.6, 5.1, 5.6)],
  ],
});
