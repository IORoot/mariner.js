import { apache } from "./apache.ts";
import { caddy } from "./caddy.ts";
import { envoy } from "./envoy.ts";
import { haproxy } from "./haproxy.ts";
import { iis } from "./iis.ts";
import { litespeed } from "./litespeed.ts";
import { nginx } from "./nginx.ts";
import { tomcat } from "./tomcat.ts";
import { traefik } from "./traefik.ts";
import { varnish } from "./varnish.ts";

export const webServers = { apache, nginx, litespeed, iis, caddy, traefik, haproxy, envoy, varnish, tomcat };
