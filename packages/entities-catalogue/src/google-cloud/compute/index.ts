import { gcpAppEngine } from "./gcp-app-engine.ts";
import { gcpArtifactRegistry } from "./gcp-artifact-registry.ts";
import { gcpCloudFunctions } from "./gcp-cloud-functions.ts";
import { gcpCloudRun } from "./gcp-cloud-run.ts";
import { gcpComputeEngine } from "./gcp-compute-engine.ts";
import { gcpGke } from "./gcp-gke.ts";

export const compute = {
  "gcp-compute-engine": gcpComputeEngine,
  "gcp-cloud-run": gcpCloudRun,
  "gcp-cloud-functions": gcpCloudFunctions,
  "gcp-gke": gcpGke,
  "gcp-app-engine": gcpAppEngine,
  "gcp-artifact-registry": gcpArtifactRegistry,
};
