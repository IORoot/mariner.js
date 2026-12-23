import { line, regular, software } from "../../symbol.ts";

export const keycloak = software({
  name: "Keycloak",
  colours: ["#4d5560", "#1d2126", "#33c6e9"],
  parts: [
    ["body", regular(5, 5, 5, 6, 30)],
    ["light", line(1.1, 4, 8, 2.4, 5, 4, 2), line(1.1, 6, 8, 7.6, 5, 6, 2)],
  ],
});
