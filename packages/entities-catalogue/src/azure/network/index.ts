import { azureRouteTable } from "./azure-route-table.ts";
import { azureNetworkInterface } from "./azure-network-interface.ts";
import { azurePublicIp } from "./azure-public-ip.ts";
import { azureAppGateway } from "./azure-app-gateway.ts";
import { azureBastion } from "./azure-bastion.ts";
import { azureDns } from "./azure-dns.ts";
import { azureExpressroute } from "./azure-expressroute.ts";
import { azureFrontDoor } from "./azure-front-door.ts";
import { azureLoadBalancer } from "./azure-load-balancer.ts";
import { azureNatGateway } from "./azure-nat-gateway.ts";
import { azurePrivateEndpoint } from "./azure-private-endpoint.ts";
import { azureVpnGateway } from "./azure-vpn-gateway.ts";

export const network = {
  "azure-app-gateway": azureAppGateway,
  "azure-load-balancer": azureLoadBalancer,
  "azure-front-door": azureFrontDoor,
  "azure-vpn-gateway": azureVpnGateway,
  "azure-expressroute": azureExpressroute,
  "azure-dns": azureDns,
  "azure-bastion": azureBastion,
  "azure-nat-gateway": azureNatGateway,
  "azure-private-endpoint": azurePrivateEndpoint,
  "azure-public-ip": azurePublicIp,
  "azure-network-interface": azureNetworkInterface,
  "azure-route-table": azureRouteTable,
};
