import { awsApiGateway } from "./aws-api-gateway.ts";
import { awsCloudfront } from "./aws-cloudfront.ts";
import { awsDirectConnect } from "./aws-direct-connect.ts";
import { awsInternetGateway } from "./aws-internet-gateway.ts";
import { awsLoadBalancer } from "./aws-load-balancer.ts";
import { awsNatGateway } from "./aws-nat-gateway.ts";
import { awsRoute53 } from "./aws-route-53.ts";
import { awsTransitGateway } from "./aws-transit-gateway.ts";

export const network = {
  "aws-load-balancer": awsLoadBalancer,
  "aws-api-gateway": awsApiGateway,
  "aws-cloudfront": awsCloudfront,
  "aws-route-53": awsRoute53,
  "aws-internet-gateway": awsInternetGateway,
  "aws-nat-gateway": awsNatGateway,
  "aws-transit-gateway": awsTransitGateway,
  "aws-direct-connect": awsDirectConnect,
};
