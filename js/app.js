/**
 * app.js — bootstrap + hash router. Wires the tab bar to the view modules and
 * keeps the active view in location.hash so links are shareable.
 */
import { META, FPY } from "./data/engine.js";
import { fmt, pct } from "./lib/format.js";
import { renderPipeline } from "./views/pipeline.js";
import { renderQuality } from "./views/quality.js";
import { renderSPC } from "./views/spc.js";
import { renderYield } from "./views/yield.js";
import { renderAnomaly } from "./views/anomaly.js";
import { renderCatalog } from "./views/catalog.js";

const VIEWS = {
  pipe: renderPipeline,
  dq: renderQuality,
  spc: renderSPC,
  yield: renderYield,
  anom: renderAnomaly,
  cat: renderCatalog,
};
const rendered = new Set();

function show(id) {
  if (!VIEWS[id]) id = "pipe";
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.s === id));
  document.querySelectorAll("section").forEach((s) => s.classList.toggle("active", s.id === id));
  // render lazily, but always re-render SPC (it has interactive controls)
  if (!rendered.has(id) || id === "spc") {
    VIEWS[id]();
    rendered.add(id);
  }
}

function boot() {
  document.getElementById("recCount").textContent = fmt(META.n) + " records";
  document.getElementById("footer").textContent =
    `CapLake · seeded from Inomech MKP tester ranges (C2 60.8–67.2 µF spec, tgD2 ≤ 0.00182) · ${fmt(META.n)} records · medallion ELT · demo build`;

  document.querySelectorAll(".tab").forEach((t) =>
    (t.onclick = () => { location.hash = t.dataset.s; }));
  window.addEventListener("hashchange", () => show(location.hash.slice(1)));

  // live clock in the header
  const tick = () => (document.getElementById("clock").textContent = "ingesting · " + new Date().toLocaleTimeString("en-GB"));
  tick();
  setInterval(tick, 1000);

  show(location.hash.slice(1) || "pipe");
}

document.addEventListener("DOMContentLoaded", boot);
