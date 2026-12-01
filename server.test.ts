import { afterAll, beforeAll, expect, test } from "bun:test";
import { startServer } from "./server";

let server: ReturnType<typeof startServer>;

beforeAll(() => {
  server = startServer(0);
});

afterAll(() => server.stop(true));

test("GET /api/usage returns normalized JSON with the dashboard totals", async () => {
  const response = await fetch(new URL("/api/usage", server.url));
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toContain("application/json");

  const { rows, duplicates } = await response.json();
  expect(duplicates).toBe(1);
  expect(rows).toHaveLength(240);
  expect(rows[0]).toEqual({
    date: "2026-10-01",
    service: "auth-api",
    region: "ap-south-1",
    requests: 179502,
    errors: 263,
    p95_ms: 89,
    cost_usd: 39.13,
  });
  expect(rows.reduce((sum, row) => sum + row.requests, 0)).toBe(44_817_354);
  expect(rows.reduce((sum, row) => sum + row.errors, 0)).toBe(168_255);
  expect(rows.reduce((sum, row) => sum + Math.round(row.cost_usd * 100), 0)).toBe(1_673_000);
});

test("usage supports HEAD and rejects writes and unknown routes", async () => {
  const usageUrl = new URL("/api/usage", server.url);
  const head = await fetch(usageUrl, { method: "HEAD" });
  expect(head.status).toBe(200);
  expect(head.headers.get("content-type")).toContain("application/json");
  expect(await head.text()).toBe("");

  const post = await fetch(usageUrl, { method: "POST" });
  expect(post.status).toBe(405);
  expect(post.headers.get("allow")).toBe("GET, HEAD");

  const missing = await fetch(new URL("/api/missing", server.url));
  expect(missing.status).toBe(404);
});
