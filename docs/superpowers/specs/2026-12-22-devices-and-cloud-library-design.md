# Devices, cloud products and a faster Library

Status: agreed in conversation on 2026-12-22. Spec only: nothing is to be built until Andy says so.

## Problem Statement

The Library has only generic Objects. Someone drawing their desk, rack or cloud account can't place a Mac Mini, a PowerEdge or an Azure Firewall: they place a `server` and label it.

The Library is also one long list that can't be folded away, so adding many more Entity types would make it hard to use. It is already slow to open: its pictures are drawn one at a time, and all of them again whenever the look changes. Measured in headless Chrome before this work: 68 pictures (60 Entity types, 8 templates), the first after 0.16 s and the last after 1.7 s, about a third of it PNG encoding.

## Solution

- 148 new Entity types: 36 devices, 37 for Azure, 40 for AWS and 35 for Google Cloud. Each is recognisable as the real product, in every Renderer.
- The Library becomes collapsible sections, in this order: **Standard, Devices, Shapes, Connections, Azure, AWS, Google Cloud, Templates**, with a search box above them.
- Pictures are drawn only for what is open, visible tiles first, started before the Library is opened, and saved in the browser.

## User Stories

### Finding things in the Library

1. As an author, I want today's main list in a section called Standard, so that it is set apart from the new ones.
2. As an author, I want to collapse and expand every section, so that a long Library stays manageable.
3. As an author, I want Standard, Shapes, Connections and Templates open to begin with and the rest closed, so that my first view is much like today's.
4. As an author, I want my open and closed sections remembered between reloads, so that I set them once.
5. As an author, I want to search the Library by name, so that I don't have to know which section holds something.
6. As an author, I want search to find things in closed sections, so that nothing is hidden from it.
7. As an author, I want clearing the search to put my sections back as they were, so that searching costs me nothing.
8. As a keyboard or screen reader user, I want section headings to be buttons that say whether they are open, so that I can use them too.
9. As a learner, I want lessons to work whatever I have collapsed or searched for, so that a lesson never gets stuck.

### Speed

10. As an author, I want the tiles I can see pictured almost at once when I open the Library, so that I'm not kept waiting.
11. As a returning author, I want pictures already drawn to appear immediately, so that the wait happens once.
12. As an author switching between Renderers, I want a look I have used before to come back immediately, so that comparing looks is quick.
13. As an author, I want closed sections to cost nothing until I open them, so that 148 more types don't slow down the rest.
14. As an author, I want drawing the pictures ahead of time not to interrupt my typing or dragging.

### Devices

15. As an author, I want one of each Apple product, so that I can draw an Apple home or office.
16. As an author, I want well-known PCs, laptops, servers, phones, consoles and smart home devices, so that I can draw what people really own.
17. As an author, I want a device recognisable from its shape, ports, screen and colour, so that it needs no logo.
18. As an author, I want an iPhone smaller than an iPad and an iPad smaller than an iMac, but all large enough to read, so that a mixed diagram looks right.
19. As an author, I want to type `mac-mini` or `dell-poweredge` in the Source, so that I can write diagrams without the Library.

### Cloud

20. As a cloud architect, I want an Object for each commonly drawn Azure, AWS and Google Cloud product, so that my diagram says what I actually run.
21. As a cloud architect, I want each product to have its own model, so that I can tell products apart without reading Labels.
22. As a cloud architect, I want VNets, VPCs, subnets, resource groups, accounts and projects to be Platforms, so that I can put resources inside them.
23. As a multi-cloud architect, I want each provider's names prefixed, so that an Azure subnet and an AWS subnet are never confused.

### Looks and compatibility

24. As an author, I want the new Objects in their real colours in most Renderers, so that they look like the product.
25. As an author, I want to recolour them and add an Icon as I can with any Object.
26. As an author using a Renderer with a limited palette, I want the new Objects kept to it, so that the look isn't broken.
27. As an author changing an Object's type in the properties panel, I want the menu grouped under the Library's headings, so that I can find one among some 200.
28. As an existing user, I want every diagram I have already written to draw exactly as it did.
29. As someone embedding `mariner-js`, I want the new types included with no setup, so that a `mariner` block just works.
30. As an agent using the MCP server, I want the reference to list the new types by section, so that I can choose among them.

## The catalogue

One of each product, not the whole range. *Italics* are Platforms; everything else is an Object. The names below are the Entity types as written in the Source.

### Devices (36)

- **Apple (13)**: `iphone`, `ipad`, `macbook-pro`, `imac`, `mac-mini`, `mac-studio`, `mac-pro`, `studio-display`, `apple-watch`, `airpods`, `vision-pro`, `apple-tv`, `homepod`
- **Computers (9)**: `windows-pc`, `alienware-laptop`, `dell-xps`, `framework-laptop`, `thinkpad`, `surface`, `chromebook`, `raspberry-pi`, `intel-nuc`
- **Servers and network (5)**: `dell-poweredge`, `hpe-proliant`, `supermicro-server`, `synology-nas`, `unifi-dream-machine`
- **Other (9)**: `samsung-galaxy`, `google-pixel`, `playstation-5`, `xbox-series-x`, `nintendo-switch`, `steam-deck`, `meta-quest`, `amazon-echo`, `nest-thermostat`

### Azure (37)

- **Compute (7)**: `azure-vm`, `azure-vm-scale-set`, `azure-app-service`, `azure-functions`, `azure-aks`, `azure-container-apps`, `azure-container-registry`
- **Data (6)**: `azure-storage-account`, `azure-managed-disk`, `azure-sql-database`, `azure-postgresql`, `azure-cosmos-db`, `azure-redis`
- **Network (9)**: `azure-app-gateway`, `azure-load-balancer`, `azure-front-door`, `azure-vpn-gateway`, `azure-expressroute`, `azure-dns`, `azure-bastion`, `azure-nat-gateway`, `azure-private-endpoint`
- **Security and identity (4)**: `azure-firewall`, `azure-nsg`, `azure-key-vault`, `azure-entra-id`
- **Messaging and integration (5)**: `azure-api-management`, `azure-service-bus`, `azure-event-hubs`, `azure-event-grid`, `azure-logic-apps`
- **Monitoring and AI (2)**: `azure-monitor`, `azure-ai-foundry`
- **Platforms (4)**: *`azure-subscription`*, *`azure-resource-group`*, *`azure-vnet`*, *`azure-subnet`*

### AWS (40)

- **Compute (7)**: `aws-ec2`, `aws-auto-scaling`, `aws-lambda`, `aws-ecs`, `aws-eks`, `aws-fargate`, `aws-ecr`
- **Data (8)**: `aws-s3`, `aws-ebs`, `aws-efs`, `aws-rds`, `aws-aurora`, `aws-dynamodb`, `aws-elasticache`, `aws-redshift`
- **Network (8)**: `aws-load-balancer`, `aws-api-gateway`, `aws-cloudfront`, `aws-route-53`, `aws-internet-gateway`, `aws-nat-gateway`, `aws-transit-gateway`, `aws-direct-connect`
- **Security and identity (6)**: `aws-security-group`, `aws-network-firewall`, `aws-waf`, `aws-iam`, `aws-cognito`, `aws-secrets-manager`
- **Messaging and integration (5)**: `aws-sqs`, `aws-sns`, `aws-eventbridge`, `aws-step-functions`, `aws-kinesis`
- **Monitoring and AI (2)**: `aws-cloudwatch`, `aws-bedrock`
- **Platforms (4)**: *`aws-account`*, *`aws-region`*, *`aws-vpc`*, *`aws-subnet`*

### Google Cloud (35)

- **Compute (6)**: `gcp-compute-engine`, `gcp-cloud-run`, `gcp-cloud-functions`, `gcp-gke`, `gcp-app-engine`, `gcp-artifact-registry`
- **Data (9)**: `gcp-cloud-storage`, `gcp-persistent-disk`, `gcp-filestore`, `gcp-cloud-sql`, `gcp-spanner`, `gcp-firestore`, `gcp-bigtable`, `gcp-memorystore`, `gcp-bigquery`
- **Network (7)**: `gcp-load-balancing`, `gcp-cloud-cdn`, `gcp-cloud-dns`, `gcp-cloud-nat`, `gcp-cloud-vpn`, `gcp-interconnect`, `gcp-cloud-router`
- **Security and identity (4)**: `gcp-cloud-firewall`, `gcp-cloud-armor`, `gcp-iam`, `gcp-secret-manager`
- **Messaging and integration (4)**: `gcp-pub-sub`, `gcp-workflows`, `gcp-dataflow`, `gcp-apigee`
- **Monitoring and AI (2)**: `gcp-cloud-monitoring`, `gcp-vertex-ai`
- **Platforms (3)**: *`gcp-project`*, *`gcp-vpc`*, *`gcp-subnet`*

The sub-headings here order the tiles. They are not shown in the Library.

## Implementation Decisions

### Entity types and Packs

- The new types live in their own internal Packs, apart from the starter Pack, and the main bundle registers them all. They could be split out later without changing a Source.
- Existing Entity types keep their names, sizes, Skins and colours. The generic `laptop`, `phone`, `firewall` and the rest stay in Standard.
- Each Pack has its own example Source holding one of each of its types. The starter Pack's all-entities example is not extended: it is the playground's opening diagram, and would become huge.
- The list of sections, and which types are in each, is defined once and exported by the main bundle. The Library, the properties panel's type menu and the MCP reference all read it. A type in no section, such as one registered by a host page, is listed under Standard.
- An Entity type can have a readable product name (for example "Azure Virtual Network"), used for search and as the tile's tooltip. Tiles go on showing the type name, since that is what is typed in the Source.

### Models

- Each new Object has one accurate drawing, shared by every modelled Renderer through the shared brush that later Objects already use. A Renderer applies its own materials, line work and light. This includes Storybook and Sketch, which do not turn the new Objects into buildings.
- The two pixel Renderers, `iso-pixel` and `gameboy`, share a voxel Skin for each type. It may be generated from the shared drawing or made by hand, but must be recognisable at that resolution.
- Cloud products are distinct models that echo the product's familiar symbol, such as a brick wall for a firewall or a shield for a network security group, in the provider's colours.
- No official icon files are bundled, and no logos are drawn on any model. An author can add one with the existing Icon picker, so every Object keeps at least one Icon slot.
- Sizes keep the real order but not the real scale: small things are enlarged until they read clearly.
- New Platforms use each Renderer's existing platform drawing, in the provider's colours.
- Models follow the existing rules: they fill their footprint and height, stay inside them, and have at least one named moving part, such as a power light.

### Colours

- An Entity type can carry its own default colour for each Colour role. The order of precedence is: a colour in the Source, then the type's own, then the Renderer's Theme. Existing types carry none, so nothing about them changes.
- A Renderer that keeps to a limited palette draws a type's own colours as the nearest in that palette: `iso-pixel`, `gameboy`, `sketch`, `duotone` and its cobalt variant. For the duotone pair, that means the few colours it paints Objects in, not every named colour in its Theme.
- Colours written in the Source are treated as they are now.

### Library sections

- Every section has the same look as today's Shapes card. Its heading is a button with `aria-expanded` and an open or closed marker.
- Open and closed state is kept in local storage. With nothing saved, Standard, Shapes, Connections and Templates are open; Devices, Azure, AWS and Google Cloud are closed.
- Dragging a tile, dropping it and loading a template work as they do now.

### Search

- A search box sits above the sections, in the style of the Infra tab's. It matches the type name, the product name, and the names of connections and templates, ignoring case.
- While there is text in it, sections with matches show them, even if closed, and sections without are hidden. If nothing matches, it says so. Searching never changes the saved open and closed state.
- When a lesson points at or drags a Library tile, the search is cleared and the tile's section opened first.

### Pictures

- Only tiles in open sections, or found by a search, are pictured. Those in sight come first, then the rest of the open sections. A closed section is pictured when it is first opened.
- Drawing starts in idle time after the diagram first appears, and again after the look changes, without waiting for the Library to be opened. It does one picture at a time and gives way to the author.
- Finished pictures are saved in the browser. A saved picture is used only if the type (or the template's Source), the look it was drawn with and the playground's build are all the same. Pictures from older builds are removed, and the total is limited, the least recently used going first.
- The development server does not reuse saved pictures between reloads, so an edited model is never shown out of date.
- If storage is unavailable or full, pictures are drawn as they are today, with no error shown.
- If the look changes part way through, pictures still waiting for the old look are dropped.
- The single offscreen View stays, shared with the Infra tab, because browsers allow few WebGL canvases.

### Properties panel and MCP

- The type menu is grouped under the Library's section headings. It still offers only Platforms for a Platform and only Objects for an Object.
- The MCP reference lists types under the same headings.

## Testing Decisions

A good test here goes through a public API and checks what a user of it would see, not how a model is put together. The project's rules hold: few, fast tests, existing ones extended first, and no screenshot or browser tests.

**The main seam is Source in, drawn Map out**, which the Pack, low-poly and style tests already use. They are extended to cover the new Packs:

- Every type in the catalogue parses from its Pack's example Source.
- Every type is in exactly one section.
- Every new Object has a model in every Renderer, not the plain box fallback, and stays inside its footprint.
- Icon slots lie on a solid surface, as for existing types.
- Colour precedence: Source, then type, then Theme, plus the nearest colour in a limited palette.

The full run should stay under the project's 10 seconds. If 137 models in every Renderer would break that, the tests draw many types in one Map rather than one at a time.

**Checked with the existing drive tool, not in the test suite:**

- `pnpm drive smoke` passes in all 16 Renderers with no console errors, and `pnpm drive lessons` still passes.
- Library speed, timed before and after in the same headless Chrome, in a production build. Targets: visible tiles pictured within 0.3 s on a first open, and within 0.1 s once saved.
- Sections, remembered state and search are tried by hand.

**What this can't prove:** that a model looks like the real product. Contact sheets of every new type in every Renderer are checked by eye, and Andy has the final say. Timings from headless Chrome don't promise the same on every machine.

## Out of Scope

- More than one model of a product, or choosing between generations.
- Official provider icons, and logos on devices.
- Azure, AWS and Google Cloud products not listed above, and other cloud providers.
- True-to-life scale.
- New models for existing Entity types, or changes to their names or colours.
- New templates that use the new types.
- Importing real infrastructure from a cloud account.
- Splitting the new Packs into separately installed packages.

## Further Notes

- **Package size.** The main bundle is about 1.07 MB unminified before this work. Record the size after each Pack is added.
- **Trademarks.** Product names are used only to say what an Object represents.
- **Suggested build order:** Library sections, search and speed; Devices; Azure; AWS; Google Cloud. Each leaves the playground working. The one stop for review is the checkpoint below.
- **Agreed checkpoint:** draw about six models (such as `iphone`, `mac-mini`, `dell-poweredge`, `azure-firewall`, `aws-lambda`, `gcp-cloud-run`) in all 16 Renderers, for Andy to approve before the rest are made, since the style is cheapest to change then.
- **Project instructions.** The hidden dependencies in `CLAUDE.md` describe adding a type to the starter Pack. Update them for the new Packs as part of the work.

### Filled in while writing, not discussed

These follow from what was agreed but were not put to Andy:

- the exact type names, from the agreed naming rule
- separate example Sources, leaving the opening diagram alone
- type names on tiles, with product names in tooltips and search
- unsectioned types appearing under Standard
- lessons clearing the search and opening the section they need
- how saved pictures expire
- the MCP reference being grouped
- which Renderers count as having a limited palette
