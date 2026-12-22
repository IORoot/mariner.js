import { azureEntraId } from "./azure-entra-id.ts";
import { azureFirewall } from "./azure-firewall.ts";
import { azureKeyVault } from "./azure-key-vault.ts";
import { azureNsg } from "./azure-nsg.ts";

export const security = {
  "azure-firewall": azureFirewall,
  "azure-nsg": azureNsg,
  "azure-key-vault": azureKeyVault,
  "azure-entra-id": azureEntraId,
};
