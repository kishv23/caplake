# CapLake — Capacitor Test-Data Lakehouse & SPC Quality Intelligence

A zero-build, client-side **data-engineering platform** for high-voltage **MKP film-capacitor** tester data. It takes the kind of messy SQL-Server exports a test cell actually produces and turns them into a governed, queryable quality product: a **medallion ELT pipeline**, a **data-quality gate**, **SPC control charts + process capability (Cp/Cpk)**, **yield genealogy**, and **anomaly detection with routed alerts**.

> Live demo: deployed on Vercel. Everything runs in the browser — no server, no backend, no tracking.

---

## Why this exists

A capacitor test cell (Inomech) exports one CSV per tester per ISO week:

```
TESTER03_2018_36.csv        ; semicolon-delimited, European decimals (64,0787)
Changed database context to 'machine153'.   <- junk preamble line
IdRecordNr ;IdTime ;Serial_number ;... ;C2 ;tgD2 ;... ;C2_OK ;tgD_OK ;Coil_OK
```

Each row is one tested capacitor with its **machine genealogy** (winding → grinding → metalizing → tempering), its electricals (**C2** capacitance, **tgD2** dissipation factor, leakage, HV DC), and eight boolean **OK flags**. CapLake models the full journey from that raw dump to decisions on the shop floor.

## Architecture (medallion)

```
SQL Server (machine153)
      │  raw CSV export
      ▼
┌───────────┐   strip preamble, EU-decimal → float, add _ingest_ts, dedup
│  BRONZE   │   bronze.inomech_raw
└─────┬─────┘
      ▼          type + conform + DQ gate (quarantine failures)
┌───────────┐
│  SILVER   │   silver.test_record
└─────┬─────┘
      ▼          facts + dims: fct_test, dim_machine
┌───────────┐
│   GOLD    │   gold.fct_test
└─────┬─────┘
      ▼          certified metrics: FPY, Cpk, scrap_cost, tgd_drift
┌───────────┐
│  SERVING  │   this dashboard · email · API
└───────────┘
```

## Features

| Area | What it does |
|------|--------------|
| **Pipeline** | Live medallion run with row counts, ingestion throughput, and a quarantine table of schema-drift / parse rejects |
| **Data Quality** | 12-expectation suite (null/unique keys, spec ranges, freshness SLA, referential integrity) with per-column completeness meters |
| **SPC & Cpk** | Interactive X̄–R charts for C2 and tgD2, by machine; Cp/Cpk; Western-Electric run-rule violations; distribution vs spec |
| **Yield & Genealogy** | First-pass yield by machine, failure-mode Pareto from the OK flags, per-station yield trend, worst lots by scrap-$ |
| **Anomalies** | EWMA drift monitor, routed alert feed with owners and MTTD |
| **Catalog & Lineage** | Registered assets with owners/SLAs, column-level lineage, and a semantic metric layer |

The demo is seeded (reproducible) so figures are stable — and one winding machine (**WM-05**) deliberately drifts on tgD2 after day 4 so the SPC and anomaly views have a real assignable cause to catch.

## Tech

- **Vanilla ES modules** — no framework, no bundler, no `node_modules` to ship.
- **Hand-rolled SVG chart kit** (`js/lib/charts.js`) — line / bar / histogram / gauge.
- **SPC math** (`js/lib/spc.js`) — Shewhart constants, Cp/Cpk, Western-Electric rules, EWMA. Pure functions, unit-testable.
- **Hash router** (`js/app.js`) — shareable deep links to each view, lazy rendering.

## Project layout

```
caplake/
├── index.html            # shell + view containers
├── css/styles.css        # control-room theme
├── js/
│   ├── app.js            # bootstrap + hash router
│   ├── data/engine.js    # seeded data generator (real tester ranges)
│   ├── lib/
│   │   ├── charts.js     # SVG chart kit
│   │   ├── spc.js        # SPC / capability / EWMA math
│   │   └── format.js     # number + table helpers
│   └── views/            # one module per tab
│       ├── pipeline.js  quality.js  spc.js  yield.js  anomaly.js  catalog.js
├── data/schema.json      # the tester data contract
└── vercel.json           # static hosting + security headers
```

## Run locally

```bash
# any static server works (ES modules need http://, not file://)
npx serve .
# → http://localhost:3000
```

## Deploy (Vercel)

```bash
npm i -g vercel
vercel --prod        # name the project "caplake" → caplake.vercel.app
```

## License

MIT © Kishorekumar
