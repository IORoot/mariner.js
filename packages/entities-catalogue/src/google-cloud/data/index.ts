import { gcpBigquery } from "./gcp-bigquery.ts";
import { gcpBigtable } from "./gcp-bigtable.ts";
import { gcpCloudSql } from "./gcp-cloud-sql.ts";
import { gcpCloudStorage } from "./gcp-cloud-storage.ts";
import { gcpFilestore } from "./gcp-filestore.ts";
import { gcpFirestore } from "./gcp-firestore.ts";
import { gcpMemorystore } from "./gcp-memorystore.ts";
import { gcpPersistentDisk } from "./gcp-persistent-disk.ts";
import { gcpSpanner } from "./gcp-spanner.ts";

export const data = {
  "gcp-cloud-storage": gcpCloudStorage,
  "gcp-persistent-disk": gcpPersistentDisk,
  "gcp-filestore": gcpFilestore,
  "gcp-cloud-sql": gcpCloudSql,
  "gcp-spanner": gcpSpanner,
  "gcp-firestore": gcpFirestore,
  "gcp-bigtable": gcpBigtable,
  "gcp-memorystore": gcpMemorystore,
  "gcp-bigquery": gcpBigquery,
};
