import { rect, software } from "../../symbol.ts";

export const clickhouse = software({
  name: "ClickHouse",
  colours: ["#fadb14", "#5b4f00", "#ff3b30"],
  parts: [
    ["body", rect(0.4, 0, 1.8, 10), rect(2.4, 0, 3.8, 10), rect(4.4, 0, 5.8, 10), rect(6.4, 0, 7.8, 10)],
    ["light", rect(8.4, 3.9, 9.8, 6.1)],
  ],
});
