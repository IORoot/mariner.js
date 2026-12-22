import { awsAurora } from "./aws-aurora.ts";
import { awsDynamodb } from "./aws-dynamodb.ts";
import { awsEbs } from "./aws-ebs.ts";
import { awsEfs } from "./aws-efs.ts";
import { awsElasticache } from "./aws-elasticache.ts";
import { awsRds } from "./aws-rds.ts";
import { awsRedshift } from "./aws-redshift.ts";
import { awsS3 } from "./aws-s3.ts";

export const data = {
  "aws-s3": awsS3,
  "aws-ebs": awsEbs,
  "aws-efs": awsEfs,
  "aws-rds": awsRds,
  "aws-aurora": awsAurora,
  "aws-dynamodb": awsDynamodb,
  "aws-elasticache": awsElasticache,
  "aws-redshift": awsRedshift,
};
