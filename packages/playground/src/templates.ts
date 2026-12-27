/** Complete editable Sources for the Library's templates. */
import homeNetwork from "./templates/home-network.mariner?raw";
import nomad from "./templates/nomad.mariner?raw";
import kubernetes from "./templates/kubernetes.mariner?raw";
import docker from "./templates/docker.mariner?raw";
import homelab from "./templates/homelab.mariner?raw";
import smallWebBusiness from "./templates/small-web-business.mariner?raw";
import mediumBusiness from "./templates/medium-business.mariner?raw";
import largeBusiness from "./templates/large-business.mariner?raw";
import webServer from "./templates/web-server.mariner?raw";
import threeTierWeb from "./templates/three-tier-web.mariner?raw";
import microservices from "./templates/microservices.mariner?raw";
import serverlessApi from "./templates/serverless-api.mariner?raw";
import ciCd from "./templates/ci-cd.mariner?raw";
import siteToSiteVpn from "./templates/site-to-site-vpn.mariner?raw";
import dataCentreRack from "./templates/data-centre-rack.mariner?raw";
import awsWebApp from "./templates/aws-web-app.mariner?raw";
import azureWebApp from "./templates/azure-web-app.mariner?raw";
import lampStack from "./templates/lamp-stack.mariner?raw";
import shopCode from "./templates/shop-code.mariner?raw";
import officeBuilding from "./templates/office-building.mariner?raw";
import gcpWebApp from "./templates/gcp-web-app.mariner?raw";

export const templates: readonly {
  readonly id: string;
  readonly name: string;
  readonly source: string;
}[] = [
  { id: "home-network", name: "Home network", source: homeNetwork },
  { id: "nomad", name: "Nomad", source: nomad },
  { id: "kubernetes", name: "Kubernetes cluster", source: kubernetes },
  { id: "docker", name: "Docker infrastructure", source: docker },
  { id: "homelab", name: "Small homelab", source: homelab },
  { id: "small-web-business", name: "Small web business", source: smallWebBusiness },
  { id: "medium-business", name: "Medium business", source: mediumBusiness },
  { id: "large-business", name: "Large business", source: largeBusiness },
  { id: "web-server", name: "Web server", source: webServer },
  { id: "three-tier-web", name: "Three-tier web", source: threeTierWeb },
  { id: "microservices", name: "Microservices", source: microservices },
  { id: "serverless-api", name: "Serverless API", source: serverlessApi },
  { id: "ci-cd", name: "CI/CD pipeline", source: ciCd },
  { id: "site-to-site-vpn", name: "Site-to-site VPN", source: siteToSiteVpn },
  { id: "data-centre-rack", name: "Data centre rack", source: dataCentreRack },
  { id: "aws-web-app", name: "AWS web application", source: awsWebApp },
  { id: "azure-web-app", name: "Azure web application", source: azureWebApp },
  { id: "gcp-web-app", name: "Google Cloud application", source: gcpWebApp },
  { id: "lamp-stack", name: "LAMP stack", source: lampStack },
  { id: "shop-code", name: "Shop code", source: shopCode },
  { id: "office-building", name: "Office building", source: officeBuilding },
];
