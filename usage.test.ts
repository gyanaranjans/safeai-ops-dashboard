import { expect, test } from "bun:test";
import source from "./data/service-usage.json";
import { cleanUsage } from "./usage";

test("normalizes service names and deduplicates identical readings", () => {
  const row = source[0];
  const result = cleanUsage([
    row,
    { ...row, service: " AUTH-API " },
    { ...row, region: "us-east-1" },
  ]);
  expect(result.duplicates).toBe(1);
  expect(result.rows).toEqual([row, { ...row, region: "us-east-1" }]);
});

test("preserves missing latency and signed adjustments in the supplied export", () => {
  const { rows, duplicates } = cleanUsage(source);
  expect(duplicates).toBe(1);
  expect(rows).toHaveLength(240);
  expect(new Set(rows.map((row) => row.service)).size).toBe(8);
  expect(rows.filter((row) => row.p95_ms === null)).toHaveLength(2);
  expect(rows.some((row) => row.cost_usd === -130.28)).toBe(true);
  expect(rows.filter((row) => row.service === "web-gateway")).toHaveLength(29);
});
