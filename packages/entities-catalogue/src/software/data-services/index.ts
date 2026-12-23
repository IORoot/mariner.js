import { elasticsearch } from "./elasticsearch.ts";
import { etcd } from "./etcd.ts";
import { kafka } from "./kafka.ts";
import { memcached } from "./memcached.ts";
import { mosquitto } from "./mosquitto.ts";
import { nats } from "./nats.ts";
import { opensearch } from "./opensearch.ts";
import { rabbitmq } from "./rabbitmq.ts";
import { redis } from "./redis.ts";
import { valkey } from "./valkey.ts";

export const dataServices = {
  redis,
  valkey,
  memcached,
  elasticsearch,
  opensearch,
  kafka,
  rabbitmq,
  nats,
  mosquitto,
  etcd,
};
