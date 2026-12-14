import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import test from "node:test";
import worker from "../worker/index.js";

test("serves existing static assets without a fallback", async () => {
  const calls = [];
  const response = await worker.fetch(new Request("https://example.test/assets/app.js"), {
    ASSETS: {
      fetch: async (request) => {
        calls.push(new URL(request.url).pathname);
        return new Response("asset", { status: 200 });
      },
    },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(calls, ["/assets/app.js"]);
});

test("falls back to the app shell (/app) for an unknown app route", async () => {
  const calls = [];
  const response = await worker.fetch(
    new Request("https://example.test/flow/step-two?source=share", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async (request) => {
          const url = new URL(request.url);
          calls.push(url.pathname + url.search);
          return new Response(url.pathname === "/app" ? "app" : "missing", {
            status: url.pathname === "/app" ? 200 : 404,
          });
        },
      },
    },
  );

  assert.equal(response.status, 200);
  assert.deepEqual(calls, ["/flow/step-two?source=share", "/app"]);
});

test("does not turn missing API or write requests into the app shell", async () => {
  for (const request of [
    new Request("https://example.test/api/missing", { headers: { accept: "application/json" } }),
    new Request("https://example.test/flow", { method: "POST", headers: { accept: "text/html" } }),
  ]) {
    let calls = 0;
    const response = await worker.fetch(request, {
      ASSETS: {
        fetch: async () => {
          calls += 1;
          return new Response("missing", { status: 404 });
        },
      },
    });

    assert.equal(response.status, 404);
    assert.equal(calls, 1);
  }
});

test("emits the files required by Sites packaging", async () => {
  await access(new URL("../dist/client/index.html", import.meta.url)); // 소개 사이트(intro-site/)
  await access(new URL("../dist/client/app.html", import.meta.url)); // 앱 틀
  await access(new URL("../dist/server/index.js", import.meta.url));
  await access(new URL("../dist/.openai/hosting.json", import.meta.url));
});

test("Pages rewrites app routes to /app so deep links are not redirected", async () => {
  const { readFile } = await import("node:fs/promises");
  const rules = (await readFile(new URL("../public/_redirects", import.meta.url), "utf8"))
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.split(/\s+/));

  for (const route of ["/login", "/join", "/r", "/r/*", "/guide"]) {
    assert.ok(rules.some(([from]) => from === route), `missing rewrite for ${route}`);
  }
  for (const [from, to, status] of rules) {
    // Pages redirects /index.html to / (308), so a rewrite to /index.html sends deep links to the landing page.
    assert.notEqual(to, "/index.html", `${from} must not rewrite to /index.html`);
    assert.equal(status, "200", `${from} must be a rewrite, not a redirect`);
    // 사이트 뿌리(/)는 소개 사이트라서 앱 주소는 앱 틀(app.html → /app)로 다시 씁니다.
    assert.equal(to, "/app", `${from} must rewrite to the app shell /app`);
  }
});
