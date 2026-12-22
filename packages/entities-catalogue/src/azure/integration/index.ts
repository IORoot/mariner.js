import { azureApiManagement } from "./azure-api-management.ts";
import { azureEventGrid } from "./azure-event-grid.ts";
import { azureEventHubs } from "./azure-event-hubs.ts";
import { azureLogicApps } from "./azure-logic-apps.ts";
import { azureServiceBus } from "./azure-service-bus.ts";

export const integration = {
  "azure-api-management": azureApiManagement,
  "azure-service-bus": azureServiceBus,
  "azure-event-hubs": azureEventHubs,
  "azure-event-grid": azureEventGrid,
  "azure-logic-apps": azureLogicApps,
};
