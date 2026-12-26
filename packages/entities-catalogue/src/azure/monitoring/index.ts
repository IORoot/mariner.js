import { azureLogAnalyticsQueryPack } from "./azure-log-analytics-query-pack.ts";
import { azureAiFoundry } from "./azure-ai-foundry.ts";
import { azureMonitor } from "./azure-monitor.ts";

export const monitoring = {
  "azure-monitor": azureMonitor,
  "azure-ai-foundry": azureAiFoundry,
  "azure-log-analytics-query-pack": azureLogAnalyticsQueryPack,
};
