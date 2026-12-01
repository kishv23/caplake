/** views/catalog.js — data catalog, column-level lineage, semantic metric layer. */
import { META } from "../data/engine.js";
import { fmt, table } from "../lib/format.js";
import { pipelineStats } from "./pipeline.js";

export function renderCatalog() {
  document.getElementById("lineage").innerHTML = `
    <span class="node lsrc">machine153.dbo.MeasureResult</span> →
    <span class="node lbronze">bronze.inomech_raw</span> →
    <span class="node lsilver">silver.test_record</span> →
    <span class="node lgold">gold.fct_test</span> →
    <span class="node lserve">mart.yield_spc</span><br>
    <span class="tiny">C2 → cast(replace(C2, ',', '.') as float) → spc.cpk · fct_test.c2 · certified metric "capacitance_cpk"</span>`;

  const tables = [
    ["bronze.inomech_raw", "Bronze", fmt(META.n), "@hourly", "Data Platform", "✓ fresh"],
    ["silver.test_record", "Silver", fmt(pipelineStats.silver), "@hourly", "Data Platform", "✓ fresh"],
    ["gold.fct_test", "Gold", fmt(pipelineStats.gold), "@hourly", "Quality Eng", "✓ fresh"],
    ["gold.dim_machine", "Gold", "5", "@daily", "Mfg Eng", "✓ fresh"],
    ["mart.yield_spc", "Mart", fmt(pipelineStats.gold), "@hourly", "Quality Eng", "✓ fresh"],
  ].map(([a, l, r, s, o, st]) => [
    { html: `<span class="mono">${a}</span>` },
    { html: `<span class="tag t-info">${l}</span>` },
    { num: true, html: r },
    { html: `<span class="mono tiny">${s}</span>` },
    o,
    { html: `<span class="tag t-ok">${st}</span>` },
  ]);
  document.getElementById("catTable").replaceChildren(
    table([{ label: "Asset" }, { label: "Layer" }, { label: "Rows", num: true }, { label: "SLA" }, { label: "Owner" }, { label: "Status" }], tables)
  );

  const metrics = [
    ["first_pass_yield", "passed / tested", "%", "Quality"],
    ["capacitance_cpk", "min((USL−x̄)/3σ, (x̄−LSL)/3σ)", "idx", "Quality"],
    ["scrap_cost", "scrap × unit_cost × voltage_factor", "$", "Finance"],
    ["tgd_drift_ewma", "λ-weighted mean of tgD2", "—", "Process"],
  ].map(([m, d, u, dom]) => [
    { html: `<span class="mono">${m}</span>` },
    { html: `<span class="tiny">${d}</span>` },
    { html: `<span class="mono">${u}</span>` },
    dom,
  ]);
  document.getElementById("metricTable").replaceChildren(
    table([{ label: "Metric" }, { label: "Definition" }, { label: "Unit" }, { label: "Domain" }], metrics)
  );
}
