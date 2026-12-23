import { line, oval, poly, software } from "../../symbol.ts";

export const tomcat = software({
  name: "Apache Tomcat",
  colours: ["#f8c944", "#5a4210", "#1d1d1f"],
  parts: [
    ["body", oval(5, 4.4, 4.3, 3.9), poly(0.9, 5, 1, 9.6, 4.2, 7.8), poly(9.1, 5, 9, 9.6, 5.8, 7.8)],
    [
      "light",
      oval(3.2, 5.2, 0.6, 0.9),
      oval(6.8, 5.2, 0.6, 0.9),
      poly(4.3, 3.8, 5.7, 3.8, 5, 2.9),
      line(0.4, 0.2, 3.9, 3, 3.3),
      line(0.4, 0.2, 2.2, 3, 2.6),
      line(0.4, 9.8, 3.9, 7, 3.3),
      line(0.4, 9.8, 2.2, 7, 2.6),
    ],
  ],
});
