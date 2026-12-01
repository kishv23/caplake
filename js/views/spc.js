/** views/spc.js — interactive X-bar/R control charts, Cp/Cpk, histogram. */
import { DATA, SPEC, MACHINES } from "../data/engine.js";
import { control } from "../lib/spc.js";
import { line, histogram } from "../lib/charts.js";
import { mount } from "../lib/format.js";

let wired = false;

function wire() {
  if (wired) return;
  const mc = document.getElementById("spcMc");
  MACHINES.forEach((m) => {
    const o = document.createElement("option");
    o.value = m; o.textContent = m;
    mc.appendChild(o);
  });
  document.getElementById("spcChar").onchange = renderSPC;
  document.getElementById("spcMc").onchange = renderSPC;
  document.getElementById("spcRecalc").onclick = renderSPC;
  wired = true;
}

export function renderSPC() {
  wire();
  const ch = document.getElementById("spcChar").value;
  const mc = document.getElementById("spcMc").value;
  const spec = SPEC[ch];
  const dec = spec.dec;
  const rows = DATA.filter((d) => mc === "ALL" || d.mc === mc);
  const vals = rows.map((d) => (ch === "C2" ? d.c2 : d.tgd));
  const r = control(vals, 5, spec);

  document.getElementById("xbarTitle").textContent = `X̄ chart — ${ch} subgroup means (${mc})`;
  document.getElementById("m_cpk").textContent = r.cpk.toFixed(2);
  document.getElementById("m_cp").textContent = r.cp.toFixed(2);
  document.getElementById("m_mean").textContent = r.xbar.toFixed(dec);
  document.getElementById("m_tgt").textContent = "tgt " + spec.target.toFixed(dec);
  const ooc = r.violations.filter(Boolean).length;
  document.getElementById("m_ooc").textContent = ooc;

  const cpkCol = r.cpk >= 1.33 ? "var(--ok)" : r.cpk >= 1.0 ? "var(--warn)" : "var(--bad)";
  document.getElementById("cpk_bar").style.background = cpkCol;
  const cpkEl = document.getElementById("m_cpk");
  cpkEl.style.color = cpkCol;
  const t = document.getElementById("m_cpk_t");
  t.textContent = r.cpk >= 1.33 ? "capable ✓" : r.cpk >= 1.0 ? "marginal" : "not capable";
  t.className = "delta " + (r.cpk >= 1.33 ? "up" : "down");

  // X-bar chart
  const pts = r.means.map((m, i) => ({ y: m, bad: r.violations[i] }));
  const hlines = [
    { y: r.xbar, c: "var(--muted)", lab: "CL", dash: "2 3" },
    { y: r.ucl, c: "var(--warn)", lab: "UCL" },
    { y: r.lcl, c: "var(--warn)", lab: "LCL" },
    { y: spec.usl, c: "var(--bad)", lab: "USL" },
  ];
  if (spec.lsl > 0) hlines.push({ y: spec.lsl, c: "var(--bad)", lab: "LSL" });
  mount("chXbar", line([{ c: "var(--accent)", pts, w: 1.6, dots: true }], {
    h: 250, dy: dec, fmtY: (v) => v.toFixed(dec), hlines, xlab: (i) => "g" + (i + 1),
  }));

  // R chart
  mount("chR", line([{ c: "var(--info)", pts: r.ranges.map((v) => ({ y: v })), w: 1.5, dots: true }], {
    h: 220, min: 0, dy: dec, fmtY: (v) => v.toFixed(dec),
    hlines: [{ y: r.rbar, c: "var(--muted)", lab: "R̄", dash: "2 3" }, { y: r.rUcl, c: "var(--warn)", lab: "UCL" }],
    xlab: (i) => "g" + (i + 1),
  }));

  // histogram
  mount("chHist", histogram(vals, spec.lsl, spec.usl));
}
