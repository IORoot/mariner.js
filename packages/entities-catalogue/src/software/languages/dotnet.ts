import { disc, rect, software, word } from "../../symbol.ts";

export const dotnet = software({
  name: ".NET",
  colours: ["#512bd4", "#2b1575", "#ffffff"],
  parts: [
    ["body", disc(5, 5, 4.9)],
    ["light", ...word("NET", [1.8, 3.3], 7.2, 3.4, 0.85), rect(0.8, 3.3, 1.5, 4)],
  ],
});
