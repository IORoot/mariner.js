import { alienwareLaptop } from "./alienware-laptop.ts";
import { chromebook } from "./chromebook.ts";
import { dellXps } from "./dell-xps.ts";
import { frameworkLaptop } from "./framework-laptop.ts";
import { intelNuc } from "./intel-nuc.ts";
import { raspberryPi } from "./raspberry-pi.ts";
import { surface } from "./surface.ts";
import { thinkpad } from "./thinkpad.ts";
import { windowsPc } from "./windows-pc.ts";

export const computers = {
  "windows-pc": windowsPc,
  "alienware-laptop": alienwareLaptop,
  "dell-xps": dellXps,
  "framework-laptop": frameworkLaptop,
  thinkpad,
  surface,
  chromebook,
  "raspberry-pi": raspberryPi,
  "intel-nuc": intelNuc,
};
