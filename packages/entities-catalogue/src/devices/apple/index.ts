import { airpods } from "./airpods.ts";
import { appleTv } from "./apple-tv.ts";
import { appleWatch } from "./apple-watch.ts";
import { homepod } from "./homepod.ts";
import { imac } from "./imac.ts";
import { ipad } from "./ipad.ts";
import { iphone } from "./iphone.ts";
import { macMini } from "./mac-mini.ts";
import { macPro } from "./mac-pro.ts";
import { macStudio } from "./mac-studio.ts";
import { macbookPro } from "./macbook-pro.ts";
import { studioDisplay } from "./studio-display.ts";
import { visionPro } from "./vision-pro.ts";

export const apple = {
  iphone,
  ipad,
  "macbook-pro": macbookPro,
  imac,
  "mac-mini": macMini,
  "mac-studio": macStudio,
  "mac-pro": macPro,
  "studio-display": studioDisplay,
  "apple-watch": appleWatch,
  airpods,
  "vision-pro": visionPro,
  "apple-tv": appleTv,
  homepod,
};
