import { line, regular, software } from "../../symbol.ts";

export const influxdb = software({
  name: "InfluxDB",
  colours: ["#4591ed", "#14305c", "#ffffff"],
  parts: [
    ["body", regular(5, 5, 5, 7)],
    ["light", line(0.8, 1.6, 4.2, 3.2, 4.2, 4.2, 7.6, 5.6, 2.4, 6.6, 5.4, 8.4, 5.4)],
  ],
});
