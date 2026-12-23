import { disc, line, software } from "../../symbol.ts";

export const fedora = software({
  name: "Fedora",
  colours: ["#3c6eb4", "#294172", "#ffffff"],
  parts: [
    ["body", disc(5, 5, 4.7)],
    ["light", line(1.1, 7.6, 7.9, 6.2, 8, 5.2, 7, 5.2, 3, 4.2, 2, 2.6, 2.4), line(1.1, 3, 5, 7.4, 5)],
  ],
});
