import { rect, software, tile } from "../../symbol.ts";

export const couchdb = software({
  name: "CouchDB",
  colours: ["#e42528", "#6e0d0e", "#ffb3b4"],
  parts: [
    [
      "body",
      tile(1.6, 3.4, 8.4, 9, 1.2),
      tile(0, 1.2, 2.2, 6.4, 1),
      tile(7.8, 1.2, 10, 6.4, 1),
      rect(1.6, 1.2, 8.4, 4),
    ],
    ["light", tile(2.3, 3, 4.85, 4.6, 0.5), tile(5.15, 3, 7.7, 4.6, 0.5)],
    ["accent", rect(0.8, 0, 1.8, 1.3), rect(8.2, 0, 9.2, 1.3)],
  ],
});
