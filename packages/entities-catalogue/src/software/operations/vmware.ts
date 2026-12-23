import { cut, software, tile } from "../../symbol.ts";

export const vmware = software({
  name: "VMware ESXi",
  colours: ["#0091da", "#3d4a52", "#78be20"],
  parts: [
    ["accent", cut(tile(0.2, 3.2, 6.6, 9.6, 1), tile(1.4, 4.4, 5.4, 8.4, 0.5))],
    ["light", cut(tile(3.4, 0.2, 9.8, 6.6, 1), tile(4.6, 1.4, 8.6, 5.4, 0.5))],
    ["body", tile(3.4, 3.2, 6.6, 6.6, 0.4)],
  ],
});
