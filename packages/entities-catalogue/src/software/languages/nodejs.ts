import { regular, software, word } from "../../symbol.ts";

export const nodejs = software({
  name: "Node.js",
  colours: ["#5fa04e", "#2c5a22", "#ffffff"],
  parts: [
    ["body", regular(5, 5, 5, 6)],
    ["light", ...word("JS", [2.4, 2.8], 5.2, 4.4, 1)],
  ],
});
