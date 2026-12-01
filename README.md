# Service health

A small operations dashboard for the SafeAI take-home. It shows request volume, weighted error rate, and net spend for the selected service and date range.

Run from the repo root with Bun installed:

```sh
bun server.ts
```

Open http://127.0.0.1:3000. Run the tests with `bun test`.

## API

`GET /api/usage` returns `{ rows, duplicates }` as JSON. Each row includes the UTC calendar date (`YYYY-MM-DD`), normalized service, region, requests, errors, nullable `p95_ms`, and signed `cost_usd`. The dashboard filters the full export locally. `HEAD` returns the response headers, and writes return `405 Method Not Allowed`.

## How to read it

- Error rate is total errors divided by total requests. The breakdown orders services from highest to lowest error rate.
- The trend calls out the largest increase between two consecutive seven-day windows ending on the selected end date. Both windows need seven reported dates for that service.
- Peak daily p95 is the largest reported daily p95 in the range. Calculating a period p95 would require request-level samples or histograms.

## Data decisions

The API reads the supplied export at startup, trims and lowercases service names, and removes identical readings after normalization. The 241 source rows yield 240 readings across eight services. The table shows reported-day coverage because web-gateway has a missing day. Two missing p95 values are excluded from the latency calculation. The signed cost adjustment stays in net spend, which is summed in cents.

With more time, I would use service-specific error budgets to decide which increases warrant an alert.
