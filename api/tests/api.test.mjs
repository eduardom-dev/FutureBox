import { test, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";

process.env.CORS_ORIGINS = "http://localhost:5173,https://site.example";
const { default: app } = await import("../dist/src/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = `http://127.0.0.1:${server.address().port}`;
after(() => server.close());

test("health and identity work without credentials", async () => {
  const health = await (await fetch(base + "/health")).json();
  assert.equal(health.status, "ok");
  assert.ok(Date.parse(health.now));
  assert.equal((await (await fetch(base)).json()).name, "FutureBox");
});

test("the configured site can send authorization headers", async () => {
  const response = await fetch(base + "/letters", {
    method: "OPTIONS",
    headers: {
      Origin: "https://site.example",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "authorization,content-type",
    },
  });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-origin"), "https://site.example");
  assert.match(response.headers.get("access-control-allow-headers"), /authorization/i);
});

test("unlisted origins get no CORS access", async () => {
  const r = await fetch(base + "/health", { headers: { Origin: "https://other.example" } });
  assert.equal(r.headers.get("access-control-allow-origin"), null);
});

test("missing routes respond with JSON", async () => {
  const r = await fetch(base + "/unknown");
  assert.equal(r.status, 404);
  assert.equal((await r.json()).error, "Route not found.");
});

test("letters need a session before the route runs", async () => {
  const response = await fetch(base + "/letters");
  assert.equal(response.status, 401);
  assert.match((await response.json()).error, /sign in/i);
  assert.match(response.headers.get("cache-control"), /no-store/);
});
