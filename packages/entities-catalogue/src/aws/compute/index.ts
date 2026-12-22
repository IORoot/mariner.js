import { awsAutoScaling } from "./aws-auto-scaling.ts";
import { awsEc2 } from "./aws-ec2.ts";
import { awsEcr } from "./aws-ecr.ts";
import { awsEcs } from "./aws-ecs.ts";
import { awsEks } from "./aws-eks.ts";
import { awsFargate } from "./aws-fargate.ts";
import { awsLambda } from "./aws-lambda.ts";

export const compute = {
  "aws-ec2": awsEc2,
  "aws-auto-scaling": awsAutoScaling,
  "aws-lambda": awsLambda,
  "aws-ecs": awsEcs,
  "aws-eks": awsEks,
  "aws-fargate": awsFargate,
  "aws-ecr": awsEcr,
};
