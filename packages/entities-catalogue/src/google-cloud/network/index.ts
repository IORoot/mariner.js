import { gcpCloudCdn } from "./gcp-cloud-cdn.ts";
import { gcpCloudDns } from "./gcp-cloud-dns.ts";
import { gcpCloudNat } from "./gcp-cloud-nat.ts";
import { gcpCloudRouter } from "./gcp-cloud-router.ts";
import { gcpCloudVpn } from "./gcp-cloud-vpn.ts";
import { gcpInterconnect } from "./gcp-interconnect.ts";
import { gcpLoadBalancing } from "./gcp-load-balancing.ts";

export const network = {
  "gcp-load-balancing": gcpLoadBalancing,
  "gcp-cloud-cdn": gcpCloudCdn,
  "gcp-cloud-dns": gcpCloudDns,
  "gcp-cloud-nat": gcpCloudNat,
  "gcp-cloud-vpn": gcpCloudVpn,
  "gcp-interconnect": gcpInterconnect,
  "gcp-cloud-router": gcpCloudRouter,
};
