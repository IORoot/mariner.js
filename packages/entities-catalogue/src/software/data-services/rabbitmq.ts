import { poly, rect, software } from "../../symbol.ts";

export const rabbitmq = software({
  name: "RabbitMQ",
  colours: ["#ff6600", "#7a2f00", "#ffffff"],
  parts: [
    ["body", poly(0.4, 0.2, 9.6, 0.2, 9.6, 5.8, 6.2, 5.8, 6.2, 9.8, 4, 9.8, 4, 5.8, 2.8, 5.8, 2.8, 9.8, 0.4, 9.8)],
    ["light", rect(6.4, 2, 8, 3.6)],
  ],
});
