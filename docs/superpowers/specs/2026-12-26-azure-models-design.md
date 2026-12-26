# Azure models: eight new objects, and the NSG as a platform

## Problem Statement

The Azure Pack is missing several common resources that an infrastructure import produces: a Recovery Services vault, a MySQL flexible server, a public IP, a network interface, an NSG rule, a route table, an availability set, an App Service plan, and a Log Analytics query pack. Users who draw these get no picture, and the Library has no tile to drag.

The network security group is also drawn as a single object. In Azure an NSG is a container for rules, and it sits inside a subnet, so the diagram cannot show what it holds.

## Solution

Add eight Azure objects, each a cloud product drawn in the Azure stand. Make the NSG a platform, so that NSG rules can sit inside it as objects.

## User Stories

1. As an Azure user, I want a Recovery Services vault in the Library, so that I can show where backups are held.
2. As an Azure user, I want a MySQL flexible server in the Library, so that I can show a MySQL database alongside the Postgres and SQL ones.
3. As an Azure user, I want a public IP address in the Library, so that I can show which resources are reachable from the internet.
4. As an Azure user, I want a network interface in the Library, so that I can show how a virtual machine is connected to a subnet.
5. As an Azure user, I want an NSG rule in the Library, so that I can show the traffic rules a network security group allows or denies.
6. As an Azure user, I want a route table in the Library, so that I can show how traffic leaves a subnet.
7. As an Azure user, I want an availability set in the Library, so that I can show virtual machines spread across fault domains.
8. As an Azure user, I want an App Service plan in the Library, so that I can show the compute that hosts my web apps.
9. As an Azure user, I want a Log Analytics query pack in the Library, so that I can show saved log queries in monitoring.
10. As an Azure user, I want the network security group to be a platform, so that I can draw NSG rules inside it.
11. As an Azure user, I want an NSG to sit inside a subnet and hold its rules, so that the diagram shows which rules guard which subnet.
12. As an Azure user, I want each new type to appear in the Azure section of the Library under the zone that fits it, so that I can find it where I expect.
13. As an Azure user, I want the existing Azure web app template to keep working after the NSG change, so that the template I already use still draws.
14. As an Azure user, I want to know from the changelog that the NSG is now a platform and that new Azure types exist, so that I am not surprised.
15. As a maintainer, I want every new Azure type to be in the Pack and in the Azure example, so that the catalogue test covers it without new test code.

## Implementation Decisions

**New objects.** Each is one file under its group, calling `azureProduct` with a name, a height of 10, a draw and voxels. Each gets a line in its group's `index.ts` and a line in its zone of `examples/azure.mariner`.

| Type | Name | Group |
| --- | --- | --- |
| `azure-recovery-services-vault` | Azure Recovery Services vault | security |
| `azure-mysql-flexible-server` | Azure Database for MySQL flexible server | data |
| `azure-public-ip` | Azure Public IP address | network |
| `azure-network-interface` | Azure Network Interface | network |
| `azure-nsg-rule` | Azure NSG rule | security |
| `azure-route-table` | Azure Route Table | network |
| `azure-availability-set` | Azure Availability Set | compute |
| `azure-app-service-plan` | Azure App Service plan | compute |
| `azure-log-analytics-query-pack` | Azure Log Analytics query pack | monitoring |

Sketch for each model (to be checked on the sheet):
- Recovery Services vault: a box with a round, circular-arrow face (backup), so it reads apart from Key Vault's round door.
- MySQL flexible server: the database drum with a flexible band round it, in MySQL's blue/orange rather than Postgres's ice blue.
- Public IP: a globe with a short mast and a lit tip.
- Network interface: a flat board with port slots and a connector.
- NSG rule: a funnel, the filter a rule applies.
- Route table: a signpost with two arrows pointing different ways.
- Availability set: two server racks on separate bases, with a gap between.
- App Service plan: a stack of three server blades with lit dots.
- Log Analytics query pack: a stack of pages with a magnifying glass on top.

**The NSG becomes a platform.** The product file `azure-nsg.ts` is deleted and its entry removed from the security group's `index.ts`. In the platforms group, `azure-nsg` becomes `platform("Azure Network Security Group", "#50e6ff")`. Its colour is a chosen default, not yet confirmed: it is distinct from the existing Azure blues. The NSG is listed in the platforms zone of the example.

**Example and template.** In `examples/azure.mariner`, the NSG is nested inside an `azure-subnet`, with `azure-nsg-rule` objects inside it. The `azure-web-app` playground template keeps its `azure-nsg` line, now a platform inside the gateway subnet, and gains no new lines. The template must still parse.

**Changelog.** Two lines in the Unreleased section of `CHANGELOG.md`: one under `New features` for the new types, one under `Changes` for the NSG becoming a platform.

**Glossary.** `GLOSSARY.md`'s Platform entry gains "a network security group" in its list of examples, since an NSG is now a Platform that holds rules.

**Not renderer work.** These are cloud products, not generic types, so no change is needed in `renderer-iso-lowpoly`, `renderer-iso-styles` or the starter Pack.

## Testing Decisions

**What makes a good test here:** the catalogue is tested through its public surface only: each Pack's types, their colours and skins, and that each type is drawn in its example. No test inspects the drawing code.

**Seam.** The `catalogue` export of `packages/entities-catalogue/src/index.ts`, together with the example files it is matched to. This is the existing seam; no new seam is needed.

**Modules tested.** The entities-catalogue Pack and its examples.

**Existing tests.** `packages/entities-catalogue/test/pack.test.ts`:
- The "every type in %s" test covers all nine new objects and the NSG platform automatically, because they are in the Pack and the example.
- The nesting test gets one new row, `azure-subscription > azure-resource-group > azure-vnet > azure-subnet > azure-nsg`, with an `azure-nsg-rule` on the end, to show that a platform holds an object. This is an addition to an existing table, not a new test.

**Visual check.** `pnpm drive sheet` is run for the new types and the NSG, and the pictures are reviewed by a person. The tests cannot show whether a model reads as its Azure icon.

**Commands.** `pnpm format`, `pnpm lint`, `pnpm test`.

## Out of Scope

- Any other Azure resource.
- Generic types, or renderer models for them.
- The `docs/audits` baseline, which records the old `azure-nsg` file. It is a dated audit record and is left as it is.
- Changes to how platforms are drawn or nested.
- Colour and shape tuning beyond what the sheet review asks for.

## Further Notes

- The name "Recovery Services vault" was chosen because Key Vault already exists. If "vault" meant something else, the vault object can be renamed before merge.
- The NSG colour `#50e6ff` is a default, to be confirmed on the sheet review.
- The grilling round left the final scope confirmation (Q10) unanswered; this spec records it as the working scope.
