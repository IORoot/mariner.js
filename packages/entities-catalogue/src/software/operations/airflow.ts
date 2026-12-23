import { poly, software } from "../../symbol.ts";

export const airflow = software({
  name: "Apache Airflow",
  colours: ["#017cee", "#e43921", "#00ad46"],
  parts: [
    ["body", poly(5, 5, 0.2, 9.8, 6.6, 8.4), poly(5, 5, 9.8, 0.2, 3.4, 1.6)],
    ["accent", poly(5, 5, 9.8, 9.8, 8.4, 3.4)],
    ["light", poly(5, 5, 0.2, 0.2, 1.6, 6.6)],
  ],
});
