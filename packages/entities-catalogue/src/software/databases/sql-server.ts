import { line, oval, software, tile } from "../../symbol.ts";

export const sqlServer = software({
  name: "Microsoft SQL Server",
  colours: ["#cc2927", "#6d1110", "#ffc2c1"],
  parts: [
    ["body", tile(1.2, 0.2, 8.8, 9.6, 1.8)],
    [
      "light",
      oval(5, 8.4, 3.4, 1.1),
      line(0.7, 1.4, 6, 3, 5.2, 7, 5.2, 8.6, 6),
      line(0.7, 1.4, 3.2, 3, 2.4, 7, 2.4, 8.6, 3.2),
    ],
  ],
});
