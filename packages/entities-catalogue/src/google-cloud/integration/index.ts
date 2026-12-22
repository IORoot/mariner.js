import { gcpApigee } from "./gcp-apigee.ts";
import { gcpDataflow } from "./gcp-dataflow.ts";
import { gcpPubSub } from "./gcp-pub-sub.ts";
import { gcpWorkflows } from "./gcp-workflows.ts";

export const integration = {
  "gcp-pub-sub": gcpPubSub,
  "gcp-workflows": gcpWorkflows,
  "gcp-dataflow": gcpDataflow,
  "gcp-apigee": gcpApigee,
};
