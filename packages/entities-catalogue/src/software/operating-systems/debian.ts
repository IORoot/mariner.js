import { software, spiral } from "../../symbol.ts";

export const debian = software({
  name: "Debian",
  colours: ["#d70a53", "#5c0a2a", "#ffd0df"],
  parts: [["body", spiral(1.1, [5.2, 5.2], [0.9, 4.4], [-60, 480])]],
});
