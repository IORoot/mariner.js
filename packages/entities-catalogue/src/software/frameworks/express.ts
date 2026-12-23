import { software, tile, word } from "../../symbol.ts";

export const express = software({
  name: "Express",
  colours: ["#3a3a40", "#16161a", "#ffffff"],
  parts: [
    ["body", tile(0.1, 1.6, 9.9, 8.4, 0.8)],
    ["light", ...word("EX", [1.6, 3], 6.8, 4, 1)],
  ],
});
