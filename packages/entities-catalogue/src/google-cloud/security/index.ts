import { gcpCloudArmor } from "./gcp-cloud-armor.ts";
import { gcpCloudFirewall } from "./gcp-cloud-firewall.ts";
import { gcpIam } from "./gcp-iam.ts";
import { gcpSecretManager } from "./gcp-secret-manager.ts";

export const security = {
  "gcp-cloud-firewall": gcpCloudFirewall,
  "gcp-cloud-armor": gcpCloudArmor,
  "gcp-iam": gcpIam,
  "gcp-secret-manager": gcpSecretManager,
};
