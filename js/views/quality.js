/** views/quality.js — data-quality expectation suite (Great-Expectations style). */
import { fmt } from "../lib/format.js";
import { pipelineStats } from "./pipeline.js";

const EXPECTATIONS = [
  ["serial_number not null & unique", "critical", "pass", 100],
  ["c2 between 50 and 80", "critical", "pass", 99.4],
  ["tgd2 between 0 and 0.01", "critical", "pass", 99.8],
  ["ok_flags are boolean", "critical", "pass", 100],
  ["measuring_voltage == 3150", "warning", "pass", 99.9],
  ["ingest_ts freshness < 2h", "critical", "pass", 100],
  ["machine_number in dim_machine", "warning", "fail", 97.2],
  ["type in {A,B,C}", "warning", "pass", 99.6],
  ["row count within 3σ of 7d avg", "warning", "fail", 100],
  ["capacity_tolerance == 5", "info", "pass", 100],
  ["no future timestamps", "critical", "pass", 100],
  ["leakage_current >= 0", "critical", "fail", 99.1],
];

const COLS = [
  ["serial_number", 100], ["c2", 99.4], ["tgd2", 99.8], ["leakage_current", 99.1],
  ["machine_number", 97.2], ["ra_nr", 99.9], ["ok_flags", 100], ["ingest_ts", 100],
];

export function renderQuality() {
  const passed = EXPECTATIONS.filter((e) => e[2] === "pass").length;
  document.getElementById("dq_pass").textContent = `${passed}/${EXPECTATIONS.length}`;
  document.getElementById("dq_fail").textContent = EXPECTATIONS.filter((e) => e[1] === "critical" && e[2] === "fail").length;
  document.getElementById("dq_q").textContent = fmt(pipelineStats.reject);
  document.getElementById("dq_comp").textContent = "99.6%";

  document.getElementById("dqTable").innerHTML =
    "<tr><th>Expectation</th><th>Severity</th><th>Result</th><th class='num'>%</th></tr>" +
    EXPECTATIONS.map(([n, sev, res, p]) =>
      `<tr><td style="font-family:var(--mono);font-size:11.5px">${n}</td>
        <td><span class="tag t-${sev === "critical" ? "bad" : sev === "warning" ? "warn" : "info"}">${sev}</span></td>
        <td><span class="tag t-${res === "pass" ? "ok" : "bad"}">${res}</span></td>
        <td class="num">${p}</td></tr>`).join("");

  document.getElementById("dqCols").innerHTML = COLS.map(([c, p]) => {
    const col = p >= 99 ? "var(--ok)" : p >= 98 ? "var(--warn)" : "var(--bad)";
    return `<div class="dq"><span class="nm mono">${c}</span>
      <span class="meter"><i style="width:${p}%;background:${col}"></i></span>
      <span class="mono" style="color:${col};width:46px;text-align:right">${p}%</span></div>`;
  }).join("");
}
