import { disc, poly, software } from "../../symbol.ts";

export const fastapi = software({
  name: "FastAPI",
  colours: ["#009688", "#00443e", "#ffffff"],
  parts: [
    ["body", disc(5, 5, 4.9)],
    ["light", poly(5.8, 8.6, 2.6, 4.4, 4.8, 4.4, 4.2, 1.4, 7.4, 5.6, 5.2, 5.6)],
  ],
});
