import { disc, oval, poly, software } from "../../symbol.ts";

export const freebsd = software({
  name: "FreeBSD",
  colours: ["#c0312c", "#6d1210", "#ffffff"],
  parts: [
    ["body", disc(5, 4.4, 4.2), poly(1.2, 5.6, 0.6, 9.6, 4.4, 8), poly(8.8, 5.6, 9.4, 9.6, 5.6, 8)],
    ["light", oval(3.4, 6, 1.2, 0.7, 40)],
  ],
});
