import { cut, software, tile } from "../../symbol.ts";

export const oracleDatabase = software({
  name: "Oracle Database",
  colours: ["#c74634", "#5e1b12", "#ffd2ca"],
  parts: [["body", cut(tile(0, 1.8, 10, 8.2, 3), tile(1.9, 3.7, 8.1, 6.3, 1.25))]],
});
