import { azureAks } from "./azure-aks.ts";
import { azureAppService } from "./azure-app-service.ts";
import { azureAppServicePlan } from "./azure-app-service-plan.ts";
import { azureAvailabilitySet } from "./azure-availability-set.ts";
import { azureContainerApps } from "./azure-container-apps.ts";
import { azureContainerRegistry } from "./azure-container-registry.ts";
import { azureFunctions } from "./azure-functions.ts";
import { azureVm } from "./azure-vm.ts";
import { azureVmScaleSet } from "./azure-vm-scale-set.ts";

export const compute = {
  "azure-vm": azureVm,
  "azure-vm-scale-set": azureVmScaleSet,
  "azure-app-service": azureAppService,
  "azure-functions": azureFunctions,
  "azure-aks": azureAks,
  "azure-container-apps": azureContainerApps,
  "azure-container-registry": azureContainerRegistry,
  "azure-availability-set": azureAvailabilitySet,
  "azure-app-service-plan": azureAppServicePlan,
};
