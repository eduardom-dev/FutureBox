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

const { parseLetter, parseCover, readFields, parseId } = await import("../dist/src/validation.js");

const letter = {
  title: " Future plans ",
  message: "Hello!",
  paper: "lilac",
  unlock_at: new Date(Date.now() + 86400000).toISOString(),
};

test("only complete future letters with server-assigned owners are accepted", () => {
  assert.equal(parseLetter(letter).title, "Future plans");
  for (const change of [
    { user_id: "ignored" },
    { opened: true },
    { message: "  " },
    { message: "a".repeat(4001) },
    { paper: "invalid" },
    { title: "t".repeat(81) },
    { unlock_at: "yesterday" },
    { unlock_at: new Date(0).toISOString() },
  ]) {
    assert.throws(() => parseLetter({ ...letter, ...change }), { status: 400 });
  }
});

test("a cover edit cannot contain a message or change the unlock date", () => {
  assert.throws(() => readFields(letter, ["title", "paper"]), { status: 400 });
  assert.deepEqual(parseCover({ title: " After graduation ", paper: "peach" }), {
    title: "After graduation",
    paper: "peach",
  });
  assert.throws(() => parseId("0"), { status: 400 });
});

test("all private operations check for a session first", async () => {
  for (const [method, path] of [
    ["POST", ""],
    ["PATCH", "/1"],
    ["DELETE", "/1"],
    ["POST", "/1/open"],
  ]) {
    const r = await fetch(base + "/letters" + path, { method });
    assert.equal(r.status, 401);
  }
});

// The verifier is replaced by a local HTTP fixture. No hosted keys or requests.
test("an unverified session is refused before the database is queried", async (t) => {
  const { createServer } = await import("node:http");
  const calls = [];
  const verifier = createServer((request, response) => {
    calls.push(request.url);
    response.writeHead(401, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ message: "Session unavailable" }));
  }).listen(0, "127.0.0.1");
  await once(verifier, "listening");
  t.after(() => verifier.close());
  process.env.SUPABASE_URL = `http://127.0.0.1:${verifier.address().port}`;
  process.env.SUPABASE_SECRET_KEY = "test-verifier";
  process.env.SUPABASE_PUBLISHABLE_KEY = "test-site";
  const response = await fetch(base + "/letters", {
    headers: { Authorization: "Bearer test-session" },
  });
  assert.equal(response.status, 401);
  assert.deepEqual(calls, ["/auth/v1/user"]);
});
