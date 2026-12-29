import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, vi } from "vitest";
import { createLiveControl } from "../src/live/control.ts";
import { mayControl } from "../src/live/plugin.ts";

test("the settings answer only this machine by a local name, and change only for the playground itself", () => {
  const from = (method: string, headers: Record<string, string>, remoteAddress = "::1") =>
    mayControl({ method, headers, socket: { remoteAddress } });
  const host = "localhost:5173";
  expect(from("GET", { host })).toBe(true);
  expect(from("POST", { host, origin: "http://localhost:5173" })).toBe(true);
  expect(from("POST", { host, origin: "http://evil.test" })).toBe(false);
  expect(from("POST", { host })).toBe(false);
  expect(from("GET", { host: "evil.test" })).toBe(false);
  expect(from("GET", { host }, "192.168.1.9")).toBe(false);
  // One named address is trusted as well, and it alone: a wildcard names nobody.
  vi.stubEnv("MARINER_TRUSTED_ADDRESS", "172.31.88.1");
  expect(from("GET", { host }, "::ffff:172.31.88.1")).toBe(true);
  expect(from("GET", { host }, "172.31.88.3")).toBe(false);
  vi.stubEnv("MARINER_TRUSTED_ADDRESS", "0.0.0.0");
  expect(from("GET", { host }, "192.168.1.9")).toBe(false);
  vi.unstubAllEnvs();
});

test("switching on runs an update server that the next dev server starts again, and switching off stops it", async () => {
  const env = { XDG_CONFIG_HOME: await mkdtemp(join(tmpdir(), "mariner-live-")) };
  // A port the system has free, found by listening on any and letting go.
  const { createServer } = await import("node:net");
  const port = await new Promise<number>((resolve) => {
    const probe = createServer().listen(0, "127.0.0.1", () => {
      const address = probe.address() as { port: number };
      probe.close(() => resolve(address.port));
    });
  });
  const send = () =>
    fetch(`http://127.0.0.1:${port}/update`, {
      method: "POST",
      headers: { "x-mariner-token": "s3cret" },
      body: JSON.stringify({ web: { up: true } }),
    });

  const first = await createLiveControl({ env, origins: [] });
  expect(first.status()).toMatchObject({ on: false, running: false, port: 8787, token: "dev-token" });
  await first.apply({ on: true, port, token: "s3cret" });
  expect((await send()).status).toBe(200);
  expect(first.status().lastReceived).toBeTypeOf("number");
  await first.close();

  const next = await createLiveControl({ env, origins: [] });
  expect(next.status()).toMatchObject({ on: true, running: true, port });
  await next.apply({ on: false, port, token: "s3cret" });
  const published = await createLiveControl({ env: { ...env, MARINER_PORT: "8802" }, origins: [] });
  expect((await published.apply({ on: false, port, token: "s3cret" })).port).toBe(8802);
  await expect(send()).rejects.toThrow();
  await rm(env.XDG_CONFIG_HOME, { recursive: true });
});
