import { disc, poly, software, tile } from "../../symbol.ts";

export const flask = software({
  name: "Flask",
  colours: ["#3babc3", "#1c5563", "#e6fbff"],
  parts: [
    ["light", poly(3.6, 9, 6.4, 9, 6.4, 6, 9.4, 1, 8.6, 0, 1.4, 0, 0.6, 1, 3.6, 6)],
    ["body", poly(2.9, 4, 7.1, 4, 8.8, 1.1, 8.2, 0.5, 1.8, 0.5, 1.2, 1.1)],
    ["accent", tile(3, 8.8, 7, 10, 0.4)],
    ["light", disc(4, 1.8, 0.5), disc(5.8, 2.8, 0.6)],
  ],
});
