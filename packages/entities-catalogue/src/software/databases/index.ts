import { cassandra } from "./cassandra.ts";
import { clickhouse } from "./clickhouse.ts";
import { couchdb } from "./couchdb.ts";
import { influxdb } from "./influxdb.ts";
import { mariadb } from "./mariadb.ts";
import { mongodb } from "./mongodb.ts";
import { mysql } from "./mysql.ts";
import { neo4j } from "./neo4j.ts";
import { oracleDatabase } from "./oracle-database.ts";
import { postgresql } from "./postgresql.ts";
import { sqlServer } from "./sql-server.ts";
import { sqlite } from "./sqlite.ts";

export const databases = {
  mysql,
  mariadb,
  postgresql,
  sqlite,
  "sql-server": sqlServer,
  "oracle-database": oracleDatabase,
  mongodb,
  cassandra,
  clickhouse,
  neo4j,
  couchdb,
  influxdb,
};
