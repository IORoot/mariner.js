import { disc, oval, poly, software } from "../../symbol.ts";

export const ghost = software({
  name: "Ghost",
  colours: ["#eef0f4", "#15171a", "#30cf43"],
  parts: [
    ["body", disc(5, 6, 3.9), poly(1.1, 6, 8.9, 6, 8.9, 0.2, 7.6, 1.4, 6.3, 0.2, 5, 1.4, 3.7, 0.2, 2.4, 1.4, 1.1, 0.2)],
    ["accent", oval(3.6, 6.2, 0.7, 1), oval(6.4, 6.2, 0.7, 1)],
  ],
});
