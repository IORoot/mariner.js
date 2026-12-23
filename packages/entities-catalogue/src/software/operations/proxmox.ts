import { line, software } from "../../symbol.ts";

export const proxmox = software({
  name: "Proxmox VE",
  colours: ["#e57000", "#2b2b30", "#ffd9b0"],
  parts: [
    ["accent", line(1.7, 0.8, 8.6, 5, 4.4, 9.2, 8.6), line(1.7, 0.8, 1.4, 5, 5.6, 9.2, 1.4)],
    ["body", line(1.7, 0.6, 7, 3.4, 5, 0.6, 3), line(1.7, 9.4, 7, 6.6, 5, 9.4, 3)],
  ],
});
