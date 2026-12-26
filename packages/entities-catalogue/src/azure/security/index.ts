import { azureRecoveryServicesVault } from "./azure-recovery-services-vault.ts";
import { azureNsgRule } from "./azure-nsg-rule.ts";
import { azureEntraId } from "./azure-entra-id.ts";
import { azureFirewall } from "./azure-firewall.ts";
import { azureKeyVault } from "./azure-key-vault.ts";

export const security = {
  "azure-firewall": azureFirewall,
  "azure-key-vault": azureKeyVault,
  "azure-entra-id": azureEntraId,
  "azure-nsg-rule": azureNsgRule,
  "azure-recovery-services-vault": azureRecoveryServicesVault,
};
