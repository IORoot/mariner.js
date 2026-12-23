import { rect, regular, ring, software } from "../../symbol.ts";

export const valkey = software({
  name: "Valkey",
  colours: ["#6983ff", "#30206b", "#ffffff"],
  parts: [
    ["body", regular(5, 5, 5, 6)],
    ["light", ring(5, 6.4, 1.9, 0.9), rect(4.5, 1.6, 5.5, 4.8), rect(5.3, 1.8, 6.8, 2.7), rect(5.3, 3.2, 6.4, 4)],
  ],
});
