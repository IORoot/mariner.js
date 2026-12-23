import { cog, disc, software } from "../../symbol.ts";

export const etcd = software({
  name: "etcd",
  colours: ["#419eda", "#1a4a6b", "#ffffff"],
  parts: [
    ["body", cog(5, 5, 5, 6, 1)],
    ["light", disc(3.4, 5.2, 0.9), disc(6.6, 5.2, 0.9)],
  ],
});
