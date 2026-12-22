import { awsCognito } from "./aws-cognito.ts";
import { awsIam } from "./aws-iam.ts";
import { awsNetworkFirewall } from "./aws-network-firewall.ts";
import { awsSecretsManager } from "./aws-secrets-manager.ts";
import { awsSecurityGroup } from "./aws-security-group.ts";
import { awsWaf } from "./aws-waf.ts";

export const security = {
  "aws-security-group": awsSecurityGroup,
  "aws-network-firewall": awsNetworkFirewall,
  "aws-waf": awsWaf,
  "aws-iam": awsIam,
  "aws-cognito": awsCognito,
  "aws-secrets-manager": awsSecretsManager,
};
