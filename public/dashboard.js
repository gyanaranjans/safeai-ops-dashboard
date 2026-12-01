const byId = (id) => document.getElementById(id);
const number = new Intl.NumberFormat("en-US");
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 2 });
const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const displayRate = (rate) => rate === null ? "—" : percent.format(rate);
const day = 86_400_000;
const dayIndex = (date) => Date.parse(date) / day;
const rate = (errors, requests) => requests ? errors / requests : null;

function summarize(rows) {
  let requests = 0;
  let errors = 0;
  let cents = 0;
  let peak = null;
  for (const row of rows) {
    requests += row.requests;
    errors += row.errors;
    cents += Math.round(row.cost_usd * 100);
    if (row.p95_ms !== null) peak = Math.max(peak ?? 0, row.p95_ms);
  }
  return { requests, errors, cents, peak, rate: rate(errors, requests) };
}

function findIncrease(groups, end, start) {
  if (end - start < 13) return null;
  let biggest = null;
  for (const [service, rows] of groups) {
    const latest = rows.filter((row) => dayIndex(row.date) >= end - 6);
    const prior = rows.filter((row) => {
      const date = dayIndex(row.date);
      return date >= end - 13 && date <= end - 7;
    });
    if ([latest, prior].some((week) => new Set(week.map((row) => row.date)).size !== 7)) continue;
    const current = summarize(latest).rate;
    const previous = summarize(prior).rate;
    if (current === null || previous === null) continue;
    const change = current - previous;
    if (change > (biggest?.change ?? 0)) biggest = { service, current, previous, change };
  }
  return biggest;
}

const from = byId("from");
const through = byId("through");
const service = byId("service");
const status = byId("status");

try {
  const response = await fetch("/api/usage");
  if (!response.ok) throw new Error("Usage API unavailable");
  const { rows, duplicates } = await response.json();
  const dates = rows.map((row) => row.date).sort();
  for (const input of [from, through]) {
    input.min = dates[0];
    input.max = dates.at(-1);
  }
  from.defaultValue = from.min;
  through.defaultValue = through.max;

  const services = [...new Set(rows.map((row) => row.service))].sort();
  for (const name of services) service.add(new Option(name, name));
  const missingLatency = rows.filter((row) => row.p95_ms === null).length;
  byId("notes").textContent = `In the full export, ${duplicates} duplicate row was removed and service names were normalized. ${missingLatency} rows have no latency sample. Negative costs are included as adjustments to net spend. Missing service days stay missing.`;

  function render() {
    const selected = rows.filter((row) => (!service.value || row.service === service.value)
      && (!from.value || row.date >= from.value)
      && (!through.value || row.date <= through.value));
    byId("results").hidden = selected.length === 0;
    byId("empty").hidden = selected.length > 0;
    if (!selected.length) {
      byId("empty").textContent = from.value && through.value && from.value > through.value
        ? "Choose a start date on or before the end date."
        : "No usage matched these filters.";
      return;
    }

    const totals = summarize(selected);
    byId("requests").textContent = number.format(totals.requests);
    byId("error-rate").textContent = displayRate(totals.rate);
    byId("spend").textContent = dollars.format(totals.cents / 100);

    const groups = new Map((service.value ? [service.value] : services).map((name) => [name, []]));
    for (const row of selected) groups.get(row.service).push(row);

    const start = dayIndex(from.value || from.min);
    const end = dayIndex(through.value || through.max);
    byId("coverage").textContent = "Ranked by error rate. Days shows reported days out of the selected range.";
    const trend = findIncrease(groups, end, start);
    byId("trend").hidden = !trend;
    if (trend) {
      byId("trend").textContent = `Check ${trend.service}: its error rate rose from ${displayRate(trend.previous)} to ${displayRate(trend.current)} in the last 7 days versus the prior 7 days.`;
    }

    const summaries = [...groups].map(([name, samples]) => ({
      name, days: new Set(samples.map((row) => row.date)).size, ...summarize(samples),
    }));
    summaries.sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1));
    byId("services").replaceChildren(...summaries.map((summary) => {
      const tr = document.createElement("tr");
      const th = document.createElement("th");
      th.scope = "row";
      th.textContent = summary.name;
      tr.append(th);
      const values = [
        `${summary.days} / ${end - start + 1}`,
        summary.days ? number.format(summary.requests) : "—",
        summary.days ? number.format(summary.errors) : "—",
        displayRate(summary.rate),
        summary.peak === null ? "—" : `${number.format(summary.peak)} ms`,
        summary.days ? dollars.format(summary.cents / 100) : "—",
      ];
      for (const value of values) tr.insertCell().textContent = value;
      return tr;
    }));
  }

  const filters = byId("filters");
  filters.addEventListener("submit", (event) => event.preventDefault());
  filters.addEventListener("input", render);
  filters.addEventListener("reset", (event) => {
    event.preventDefault();
    service.value = "";
    from.value = from.defaultValue;
    through.value = through.defaultValue;
    render();
  });
  render();
  status.hidden = true;
  byId("dashboard").hidden = false;
} catch {
  status.textContent = "Service usage could not be loaded. Reload the page to try again.";
}
