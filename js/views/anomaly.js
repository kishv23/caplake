/** views/anomaly.js — EWMA drift monitor + routed alert feed. */
import { DATA, SPEC } from "../data/engine.js";
import { ewma } from "../lib/spc.js";
import { line } from "../lib/charts.js";
import { mount } from "../lib/format.js";

const ALERTS = [
  ["critical", "WM-05", "tgD2 EWMA breach — rising drift since day 4", "Process Eng · Winding", "18m ago"],
  ["critical", "WM-05", "Cpk(tgD2) fell below 1.00 (0.91)", "Quality · Shift B", "52m ago"],
  ["warning", "Metalizing", "FPY trend down 0.9% over 5 days", "Metalizing lead", "2h ago"],
  ["warning", "WM-03", "2 of 3 subgroup means beyond 2σ (WE rule 2)", "Process Eng", "3h ago"],
  ["warning", "Ingest", "97.2% machine_number match — unknown code MC-11", "Data Platform", "4h ago"],
  ["warning", "Leakage", "3 rows leakage_current < 0 quarantined", "Data Platform", "5h ago"],
  ["info", "WM-07", "Back within control after tool change", "—", "7h ago"],
];

export function renderAnomaly() {
  const seq = DATA.map((d) => d.tgd);
  const { series, ucl, cl } = ewma(seq, 0.2, SPEC.tgD2.target, 0.00013, 3);
  // down-sample for a clean chart
  const pts = [];
  for (let i = 0; i < series.length; i += 12) pts.push({ y: series[i], bad: series[i] > ucl });

  mount("chEwma", line([{ c: "var(--purple)", pts, w: 1.7, dots: true }], {
    h: 250, dy: 5, fmtY: (v) => v.toFixed(5),
    hlines: [{ y: cl, c: "var(--muted)", lab: "target", dash: "2 3" }, { y: ucl, c: "var(--bad)", lab: "EWMA UCL" }],
    xlab: () => "",
  }));

  document.getElementById("an_c").textContent = ALERTS.filter((a) => a[0] === "critical").length;
  document.getElementById("an_w").textContent = ALERTS.filter((a) => a[0] === "warning").length;
  document.getElementById("an_mttd").textContent = "38 min";

  document.getElementById("alertFeed").innerHTML = ALERTS.map(([sev, src, msg, own, t]) =>
    `<div class="dq">
      <span class="tag t-${sev === "critical" ? "bad" : sev === "warning" ? "warn" : "ok"}" style="width:62px;text-align:center">${sev}</span>
      <span class="nm"><b class="mono">${src}</b> — ${msg}<br><span class="tiny">→ ${own}</span></span>
      <span class="tiny">${t}</span></div>`).join("");
}
