import { cut, disc, oval, software } from "../../symbol.ts";

export const react = software({
  name: "React",
  colours: ["#149eca", "#0b4a60", "#ffffff"],
  parts: [
    [
      "body",
      cut(oval(5, 5, 5, 1.9), oval(5, 5, 4.4, 1.3)),
      cut(oval(5, 5, 5, 1.9, 60), oval(5, 5, 4.4, 1.3, 60)),
      cut(oval(5, 5, 5, 1.9, 120), oval(5, 5, 4.4, 1.3, 120)),
    ],
    ["light", disc(5, 5, 1.1)],
  ],
});
