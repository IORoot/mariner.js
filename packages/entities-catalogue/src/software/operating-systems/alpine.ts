import { line, regular, software } from "../../symbol.ts";

export const alpine = software({
  name: "Alpine Linux",
  colours: ["#0d7ea3", "#063c4f", "#ffffff"],
  parts: [
    ["body", regular(5, 5, 4.9, 6, 30)],
    ["light", line(0.9, 1.6, 3.2, 4.2, 6.6, 7, 3.2), line(0.9, 5.4, 6, 6.2, 6.8, 8.6, 3.6)],
  ],
});
