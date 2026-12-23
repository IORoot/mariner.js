import { regular, software, word } from "../../symbol.ts";

export const nginx = software({
  name: "NGINX",
  colours: ["#009639", "#00572a", "#ffffff"],
  parts: [
    ["body", regular(5, 5, 5, 6)],
    ["light", ...word("N", [2.8, 2.4], 4.4, 5.2, 1.2)],
  ],
});
