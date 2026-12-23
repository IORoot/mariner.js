# Infrastructure templates

The playground already offers eight templates: Home network, Nomad, Kubernetes cluster, Docker infrastructure, Small homelab, Small web business, Medium business and Large business. Those cover a household, a cluster, a Docker host and three sizes of company. Someone drawing a public website, a CI pipeline, a VPN, a rack, or a cloud account still starts from a blank page, or from a template that is the wrong shape.

Add ten complete, editable Sources as further Library and welcome-modal templates. Each is a realistic starting point: globally unique Node and Link IDs, a header comment, undirected physical or network Links, directed application-request Links, and every leaf Object on at least one Link. Nest Platforms by location, network boundary and responsibility. Place external access first, networking next, workloads below, with sibling Placement for readability. Smaller diagrams show devices individually; none tries to draw every replica.

No new Entity types, dependencies, or Library behaviour. Templates stay standalone `.mariner` files, catalogued in `packages/playground/src/templates.ts` after the existing eight.

## The ten

1. **Web server.** The smallest public site: visitors, DNS, a host firewall, a TLS reverse proxy, the application, Postgres, and nightly backups.
2. **Three-tier web.** CDN in front of a production VPC: public load balancer, two web servers, Redis, Postgres primary and standby, and backups.
3. **Microservices.** An API gateway in front of user, order and payment services, with a queue, a cache, and a database per service that owns data.
4. **Serverless API.** CDN and an API gateway, functions, a queue, a database and object storage, with no servers to draw.
5. **CI/CD pipeline.** A developer, Git, a CI runner, a container registry, staging and production, with the promote path drawn as requests.
6. **Site-to-site VPN.** An office and a hosted network, each with a VPN gateway, joined by an encrypted tunnel, with staff reaching the hosted app.
7. **Data centre rack.** A rack with a firewall, patch panel, switches, UPS, two servers and a NAS, using catalogue device types where they fit.
8. **AWS web application.** A production account: Route 53, CloudFront, WAF, an Application Load Balancer, ECS, ElastiCache, RDS, S3, secrets and CloudWatch, inside Account / Region / VPC / Subnet Platforms.
9. **Azure web application.** A subscription: Front Door, Application Gateway, App Service, PostgreSQL, Redis, Storage, Key Vault and Entra ID, inside Subscription / Resource group / VNet / Subnet Platforms.
10. **Google Cloud application.** A project: Cloud DNS, Cloud CDN, Load Balancing, Cloud Armor, Cloud Run, Cloud SQL, Memorystore, Cloud Storage and Secret Manager, inside Project / VPC / Subnet Platforms.

The three cloud templates use the catalogue types added for those providers, so an author can start from the products they actually run.

## Catalog order

Keep the existing eight first, in their current order. Then: Web server; Three-tier web; Microservices; Serverless API; CI/CD pipeline; Site-to-site VPN; Data centre rack; AWS web application; Azure web application; Google Cloud application.

## Verification

Parse every template through the public parse API: it succeeds, Node and Link IDs are unique, positions are finite, every Link names its ends, and every leaf Object is an end of a Link. Typecheck, formatting check and the fast test suite pass. Picture the new templates with the existing drive tool and look at the diagrams. No new browser tests.
