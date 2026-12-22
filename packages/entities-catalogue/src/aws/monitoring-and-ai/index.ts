import { awsBedrock } from "./aws-bedrock.ts";
import { awsCloudwatch } from "./aws-cloudwatch.ts";

export const monitoringAndAi = {
  "aws-cloudwatch": awsCloudwatch,
  "aws-bedrock": awsBedrock,
};
