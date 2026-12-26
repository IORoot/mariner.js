import { azureCosmosDb } from "./azure-cosmos-db.ts";
import { azureManagedDisk } from "./azure-managed-disk.ts";
import { azureMysqlFlexibleServer } from "./azure-mysql-flexible-server.ts";
import { azurePostgresql } from "./azure-postgresql.ts";
import { azureRedis } from "./azure-redis.ts";
import { azureSqlDatabase } from "./azure-sql-database.ts";
import { azureStorageAccount } from "./azure-storage-account.ts";

export const data = {
  "azure-storage-account": azureStorageAccount,
  "azure-managed-disk": azureManagedDisk,
  "azure-sql-database": azureSqlDatabase,
  "azure-postgresql": azurePostgresql,
  "azure-cosmos-db": azureCosmosDb,
  "azure-redis": azureRedis,
  "azure-mysql-flexible-server": azureMysqlFlexibleServer,
};
