import { poly, software } from "../../symbol.ts";

export const windowsServer = software({
  name: "Windows Server",
  colours: ["#0a84d8", "#004e8c", "#bfe4ff"],
  parts: [
    [
      "body",
      poly(0.4, 1.4, 4.6, 0.8, 4.6, 4.7, 0.4, 4.7),
      poly(5.2, 0.7, 9.6, 0, 9.6, 4.7, 5.2, 4.7),
      poly(0.4, 5.3, 4.6, 5.3, 4.6, 9.2, 0.4, 8.6),
      poly(5.2, 5.3, 9.6, 5.3, 9.6, 10, 5.2, 9.3),
    ],
  ],
});
