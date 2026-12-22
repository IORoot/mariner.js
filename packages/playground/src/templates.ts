/** Complete editable Sources for the Library's infrastructure templates. */
import homeNetwork from "./templates/home-network.mariner?raw";
import nomad from "./templates/nomad.mariner?raw";
import kubernetes from "./templates/kubernetes.mariner?raw";
import docker from "./templates/docker.mariner?raw";
import homelab from "./templates/homelab.mariner?raw";
import smallWebBusiness from "./templates/small-web-business.mariner?raw";
import mediumBusiness from "./templates/medium-business.mariner?raw";
import largeBusiness from "./templates/large-business.mariner?raw";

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
];
