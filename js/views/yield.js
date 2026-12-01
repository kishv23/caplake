/** views/yield.js — yield by machine, failure-mode Pareto, station trend, worst lots. */
import { DATA, MACHINES, STATIONS, FLAGS, gauss, rng } from "../data/engine.js";
import { bar, line } from "../lib/charts.js";
import { fmt, mount, table } from "../lib/format.js";

const PALETTE = ["#2dd4bf", "#38bdf8", "#a78bfa", "#fbbf24"];
const UNIT_COST = 0.42;

function fpyBy(key) {
  const m = {};
  DATA.forEach((d) => {
    const k = d[key];
    (m[k] = m[k] || { t: 0, p: 0 });
    m[k].t++;
    if (d.pass) m[k].p++;
  });
  return m;
}

function renderYieldByMachine() {
  const by = fpyBy("mc");
  const items = MACHINES.map((m) => {
    const y = (100 * by[m].p) / by[m].t;
    return { k: m, k2: fmt(by[m].t) + " tested", v: y, c: y >= 96 ? "var(--ok)" : y >= 93 ? "var(--warn)" : "var(--bad)" };
  });
  mount("chYieldMc", bar(items, { h: 250, max: 100, fmtV: (v) => v.toFixed(1) + "%", fmtY: (v) => v.toFixed(0) + "%" }));
}

function renderPareto() {
  const fm = {};
  DATA.filter((d) => !d.pass).forEach((d) => FLAGS.forEach((f) => { if (!d.f[f]) fm[f] = (fm[f] || 0) + 1; }));
  const arr = Object.entries(fm).sort((a, b) => b[1] - a[1]);
  const tot = arr.reduce((a, b) => a + b[1], 0);
  let cum = 0;
  const items = arr.map(([k, v]) => {
    cum += v;
    return { k: k.replace("_OK", "").replace("_", " "), v, cum: (100 * cum) / tot, c: "var(--bad)" };
  });
  mount("chPareto", bar(items, { h: 250, line: true, fmtV: (v) => fmt(v), fmtY: (v) => fmt(v) }));
}

function renderStationTrend() {
  const days = 7;
  const series = STATIONS.map((st, si) => {
    const pts = [];
    for (let d = 0; d < days; d++) {
      const base = 99.2 - si * 0.4;
      const drift = st === "Metalizing" ? -d * 0.18 : 0;
      pts.push({ y: Math.max(95, base + drift + gauss(0, 0.2)) });
    }
    return { c: PALETTE[si], pts, w: 1.7, dots: true };
  });
  mount("chStation", line(series, { h: 250, dy: 1, fmtY: (v) => v.toFixed(1) + "%", xlab: (i) => "d" + (i + 1) }));
  document.getElementById("stationLegend").innerHTML =
    STATIONS.map((s, i) => `<span><i class="ln" style="background:${PALETTE[i]}"></i>${s}</span>`).join("");
}

function renderWorstLots() {
  const by = fpyBy("ra");
  const lots = Object.entries(by)
    .map(([ra, o]) => ({ ra, t: o.t, fpy: (100 * o.p) / o.t, scrap: o.t - o.p, dollars: (o.t - o.p) * UNIT_COST * 180 }))
    .sort((a, b) => b.dollars - a.dollars)
    .slice(0, 8);
  const rows = lots.map((l) => [
    { html: `<span class="mono">${l.ra}</span>` },
    { num: true, html: fmt(l.t) },
    { num: true, html: `<span style="color:${l.fpy >= 96 ? "var(--ok)" : l.fpy >= 93 ? "var(--warn)" : "var(--bad)"}">${l.fpy.toFixed(1)}%</span>` },
    { num: true, html: l.scrap },
    { num: true, html: "$" + fmt(l.dollars) },
    STATIONS[Math.floor(rng() * 4)],
  ]);
  mount("tLots", table(
    [{ label: "Ra_Nr" }, { label: "Tested", num: true }, { label: "FPY", num: true }, { label: "Scrap", num: true }, { label: "$ exposure", num: true }, { label: "Owner station" }],
    rows
  ));
}

export function renderYield() {
  renderYieldByMachine();
  renderPareto();
  renderStationTrend();
  renderWorstLots();
}
