import { disc, line, software } from "../../symbol.ts";

export const ansible = software({
  name: "Ansible",
  colours: ["#ee0000", "#5c0000", "#ffffff"],
  parts: [
    ["body", disc(5, 5, 4.9)],
    ["light", line(1.1, 2.8, 2.2, 5.2, 7.8, 7.4, 2.4, 3.8, 5.2)],
  ],
});
