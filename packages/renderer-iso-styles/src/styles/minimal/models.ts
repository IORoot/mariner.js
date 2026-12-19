/** This style's own model of each object type. */
import type { Model } from "../../style.ts";
import { container, lambda, server, vm } from "./compute.ts";
import { gadgets } from "./gadgets.ts";
import { bucket, cache, database, queue } from "./data.ts";
import { cdn, cloud, dns, firewall, gateway, loadBalancer, networkSwitch, router } from "./network.ts";
import { client, laptop, phone, user } from "./people.ts";

export const models: Readonly<Record<string, Model>> = {
  server,
  vm,
  container,
  function: lambda,
  database,
  cache,
  bucket,
  queue,
  "load-balancer": loadBalancer,
  firewall,
  router,
  switch: networkSwitch,
  gateway,
  dns,
  cdn,
  cloud,
  user,
  client,
  laptop,
  phone,
  ...gadgets,
};
