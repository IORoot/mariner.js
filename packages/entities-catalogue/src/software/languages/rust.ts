import { cog, software, word } from "../../symbol.ts";

export const rust = software({
  name: "Rust",
  colours: ["#b7410e", "#4a1a05", "#ffe3d1"],
  parts: [
    ["body", cog(5, 5, 5, 12, 0.8)],
    ["light", ...word("R", [3, 2.4], 4.2, 5.2, 1.2)],
  ],
});
