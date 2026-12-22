import { amazonEcho } from "./amazon-echo.ts";
import { googlePixel } from "./google-pixel.ts";
import { metaQuest } from "./meta-quest.ts";
import { nestThermostat } from "./nest-thermostat.ts";
import { nintendoSwitch } from "./nintendo-switch.ts";
import { playstation5 } from "./playstation-5.ts";
import { samsungGalaxy } from "./samsung-galaxy.ts";
import { steamDeck } from "./steam-deck.ts";
import { xboxSeriesX } from "./xbox-series-x.ts";

export const other = {
  "samsung-galaxy": samsungGalaxy,
  "google-pixel": googlePixel,
  "playstation-5": playstation5,
  "xbox-series-x": xboxSeriesX,
  "nintendo-switch": nintendoSwitch,
  "steam-deck": steamDeck,
  "meta-quest": metaQuest,
  "amazon-echo": amazonEcho,
  "nest-thermostat": nestThermostat,
};
