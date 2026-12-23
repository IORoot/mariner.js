import { poly, rect, software } from "../../symbol.ts";

export const vault = software({
  name: "HashiCorp Vault",
  colours: ["#ffcf25", "#5c4700", "#1d1d1f"],
  parts: [
    ["body", poly(0, 9.4, 10, 9.4, 5, 0)],
    [
      "light",
      rect(3.1, 6.7, 4.2, 7.8),
      rect(4.5, 6.7, 5.6, 7.8),
      rect(5.9, 6.7, 7, 7.8),
      rect(4.5, 5.3, 5.6, 6.4),
      rect(4.5, 3.9, 5.6, 5),
    ],
  ],
});
