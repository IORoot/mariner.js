import { airflow } from "./airflow.ts";
import { ansible } from "./ansible.ts";
import { argoCd } from "./argo-cd.ts";
import { consul } from "./consul.ts";
import { dockerEngine } from "./docker-engine.ts";
import { githubActions } from "./github-actions.ts";
import { gitlab } from "./gitlab.ts";
import { grafana } from "./grafana.ts";
import { helm } from "./helm.ts";
import { jenkins } from "./jenkins.ts";
import { kubernetes } from "./kubernetes.ts";
import { loki } from "./loki.ts";
import { minio } from "./minio.ts";
import { nomad } from "./nomad.ts";
import { opentelemetry } from "./opentelemetry.ts";
import { podman } from "./podman.ts";
import { portainer } from "./portainer.ts";
import { prometheus } from "./prometheus.ts";
import { proxmox } from "./proxmox.ts";
import { sentry } from "./sentry.ts";
import { terraform } from "./terraform.ts";
import { vault } from "./vault.ts";
import { vmware } from "./vmware.ts";

export const operations = {
  "docker-engine": dockerEngine,
  podman,
  kubernetes,
  helm,
  terraform,
  ansible,
  jenkins,
  gitlab,
  "github-actions": githubActions,
  "argo-cd": argoCd,
  nomad,
  airflow,
  prometheus,
  grafana,
  loki,
  opentelemetry,
  sentry,
  vault,
  consul,
  minio,
  proxmox,
  vmware,
  portainer,
};
