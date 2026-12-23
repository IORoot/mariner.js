import { disc, poly, software } from "../../symbol.ts";

export const mariadb = software({
  name: "MariaDB",
  colours: ["#2b7a99", "#8a5a44", "#ffffff"],
  parts: [
    [
      "body",
      poly(0, 1, 2, 2, 4, 2.4, 5.6, 4.4, 5.8, 7, 7, 9, 8.6, 9.2, 10, 7.8, 9, 7, 8.8, 4, 7.6, 1.6, 5.6, 0.6, 2.6, 0.4),
    ],
    ["light", disc(8.2, 8, 0.45)],
    ["accent", poly(6.6, 4, 8, 3.6, 5.6, 0.2, 4.8, 0.6)],
  ],
});
