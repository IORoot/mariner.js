import { awsEventbridge } from "./aws-eventbridge.ts";
import { awsKinesis } from "./aws-kinesis.ts";
import { awsSns } from "./aws-sns.ts";
import { awsSqs } from "./aws-sqs.ts";
import { awsStepFunctions } from "./aws-step-functions.ts";

export const integration = {
  "aws-sqs": awsSqs,
  "aws-sns": awsSns,
  "aws-eventbridge": awsEventbridge,
  "aws-step-functions": awsStepFunctions,
  "aws-kinesis": awsKinesis,
};
