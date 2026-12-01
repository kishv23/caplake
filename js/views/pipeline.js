/** views/pipeline.js — medallion pipeline overview + ingestion throughput. */
import { DATA, META, FPY, gauss } from "../data/engine.js";
import { fmt, pct, mount, table } from "../lib/format.js";
import { line } from "../lib/charts.js";

const REJECT = Math.round(META.n * 0.018);
const SILVER = META.n - REJECT;
const GOLD = SILVER - Math.round(SILVER * 0.002);

export const pipelineStats = { reject: REJECT, silver: SILVER, gold: GOLD };

const STAGES = [
  { ic: "⇪", cls: "lsrc",    h: "Source · SQL Server", m: () => fmt(META.n + REJECT), ml: "rows read · machine153", note: "TESTERxx_YYYY_WW.csv" },
  { ic: "B", cls: "lbronze", h: "Bronze · raw",         m: () => fmt(META.n),          ml: "landed · +schema, +_ingest_ts", note: "EU decimal → float, dedup" },
  { ic: "S", cls: "lsilver", h: "Silver · conformed",   m: () => fmt(SILVER),          ml: "validated · typed", note: `DQ gate · ${REJECT} quarantined` },
  { ic: "G", cls: "lgold",   h: "Gold · marts",         m: () => fmt(GOLD),            ml: "fct_test · dim_machine", note: "SPC · yield · genealogy" },
  { ic: "◎", cls: "lserve",  h: "Serving",              m: () => "4",                  ml: "dashboards · alerts", note: "this page · email · API" },
];

function renderFlow() {
  const f = document.getElementById("flow");
  f.innerHTML = "";
  STAGES.forEach((st, i) => {
    const d = document.createElement("div");
    d.className = "stage";
    d.innerHTML = `<div class="st-h"><span class="ic ${st.cls}">${st.ic}</span>${st.h}</div>
      <div class="metric">${st.m()}</div><div class="ml">${st.ml}</div>
      <div class="tiny" style="margin-top:9px">${st.note}</div>`;
    f.appendChild(d);
    if (i < STAGES.length - 1) {
      const a = document.createElement("div");
      a.className = "arrow"; a.textContent = "→";
      f.appendChild(a);
    }
  });
}

function renderKpis() {
  document.getElementById("k_ing").textContent = fmt(META.n);
  document.getElementById("k_ing_d").textContent = "▲ " + fmt(REJECT) + " quarantined";
  document.getElementById("k_fpy").textContent = pct(FPY);
  const fd = document.getElementById("k_fpy_d");
  fd.className = "delta " + (FPY > 95 ? "up" : "down");
  fd.textContent = (FPY > 95 ? "▲" : "▼") + " target 96.0%";
  document.getElementById("k_dq").textContent = pct((100 * (36 - 3)) / 36);
  document.getElementById("k_al").textContent = "7";
  document.getElementById("k_al_d").textContent = "▲ 2 vs yesterday";
}

function renderThroughput() {
  const pts = [];
  for (let h = 0; h < 7 * 24; h += 3) {
    const base = Math.sin((h / 24) * 6.28) * 0.5 + 1;
    pts.push({ y: Math.round(base * 28 + gauss(0, 4)) });
  }
  mount("chTput", line([{ c: "var(--info)", pts, w: 1.6 }], { h: 230, min: 0, xlab: (i) => "d" + Math.floor((i * 3) / 24 + 1) }));
}

function renderRejects() {
  const rows = [
    ["EU decimal parse (comma)", Math.round(REJECT * 0.34), "warn"],
    ["Null serial_number", Math.round(REJECT * 0.08), "bad"],
    ["Out-of-range C2 (>80 µF)", Math.round(REJECT * 0.21), "warn"],
    ["Duplicate serial (idempotent MERGE)", Math.round(REJECT * 0.27), "info"],
    ["Unknown machine code", Math.round(REJECT * 0.10), "warn"],
  ].map(([r, c, t]) => [r, { num: true, html: fmt(c) }, { html: `<span class="tag t-${t}">quarantine</span>` }]);
  mount("tReject", table([{ label: "Reject reason" }, { label: "Rows", num: true }, { label: "Action" }], rows));
}

export function renderPipeline() {
  renderFlow();
  renderKpis();
  renderThroughput();
  renderRejects();
}
