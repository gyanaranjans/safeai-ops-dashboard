export type Usage = {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95_ms: number | null;
  cost_usd: number;
};

export function cleanUsage(source: Usage[]) {
  const seen = new Set<string>();
  let duplicates = 0;

  const rows = source.flatMap((row) => {
    const service = row.service.trim().toLowerCase();
    const { date, region, requests, errors, p95_ms, cost_usd } = row;
    const key = JSON.stringify([date, service, region, requests, errors, p95_ms, cost_usd]);
    if (seen.has(key)) {
      duplicates++;
      return [];
    }
    seen.add(key);
    return [{ ...row, service }];
  });

  return { rows, duplicates };
}
