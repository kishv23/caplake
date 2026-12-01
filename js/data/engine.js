/**
 * engine.js — deterministic synthetic data generator.
 *
 * Produces a realistic 7-day window of MKP film-capacitor test records whose
 * distributions are seeded from the real Inomech tester exports:
 *   C2  (capacitance)      nominal 64 µF, tolerance ±5%  → spec 60.8 .. 67.2
 *   tgD2 (dissipation)     ~0.0015, hard max 0.00182
 *   OK flags              Self_healing, C1, tgD1, I_HVDC, U_HVDC, C2, tgD, Coil
 *
 * The generator is seeded so every page load is reproducible (important for a
 * demo that cites specific numbers). One winding machine (WM-05) is deliberately
 * made to drift on tgD2 after day 4 so the SPC and anomaly views have a real
 * assignable cause to catch.
 */

// --- reproducible LCG PRNG --------------------------------------------------
function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a * 1664525 + 1013904223) % 4294967296;
    return a / 4294967296;
  };
}
const rng = makeRng(20180904); // date of the first real record in the export

/** Box–Muller gaussian */
function gauss(mean, sd) {
  let u = 0, v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export const SPEC = {
  C2:  { target: 64.0,   lsl: 60.8, usl: 67.2, unit: "µF", dec: 2 },
  tgD2:{ target: 0.00150, lsl: 0,    usl: 0.00182, unit: "",  dec: 5 },
};

export const MACHINES = ["WM-02", "WM-03", "WM-05", "WM-07", "WM-09"];
export const STATIONS = ["Winding", "Grinding", "Metalizing", "Tempering"];
export const FLAGS = [
  "Self_healing_OK", "C1_OK", "tgD1_OK", "I_HVDC_OK",
  "U_HVDC_OK", "C2_OK", "tgD_OK", "Coil_OK",
];

// per winding-machine process fingerprint
const MC_PROFILE = {
  "WM-02": { c2: 0.0,  sd: 0.75, tgd: 0.00002, bad: 0.012 },
  "WM-03": { c2: -0.3, sd: 0.90, tgd: 0.00003, bad: 0.018 },
  "WM-05": { c2: 0.2,  sd: 1.40, tgd: 0.00008, bad: 0.045 }, // the problem child
  "WM-07": { c2: 0.1,  sd: 0.80, tgd: 0.00002, bad: 0.011 },
  "WM-09": { c2: -0.1, sd: 1.00, tgd: 0.00004, bad: 0.022 },
};

const DAY_MS = 86_400_000;
const WINDOW_DAYS = 7;
const N = 4200;

/** Generate the dataset once and freeze it. */
function generate() {
  const t0 = Date.now() - WINDOW_DAYS * DAY_MS;
  const rows = [];
  let serial = 1540;

  for (let i = 0; i < N; i++) {
    const mc = MACHINES[Math.floor(rng() * MACHINES.length)];
    const p = MC_PROFILE[mc];
    const ts = t0 + Math.floor(rng() * WINDOW_DAYS * DAY_MS);
    const dayFrac = (ts - t0) / (WINDOW_DAYS * DAY_MS);

    // WM-05 develops a slow upward tgD2 drift after ~day 4
    const drift = mc === "WM-05" && dayFrac > 0.55 ? (dayFrac - 0.55) * 0.0006 : 0;

    const c2 = gauss(SPEC.C2.target + p.c2, p.sd);
    const tgd = Math.max(0.0008, gauss(SPEC.tgD2.target + p.tgd + drift, 0.00013));
    const leak = Math.max(0, gauss(2.0, 0.6));
    const ibb = gauss(-0.366, 0.02);

    const f = {};
    f.C2_OK = c2 >= SPEC.C2.lsl && c2 <= SPEC.C2.usl;
    f.tgD_OK = tgd <= SPEC.tgD2.usl;
    f.tgD1_OK = rng() > 0.006;
    f.C1_OK = rng() > 0.004;
    f.Self_healing_OK = rng() > p.bad * 0.7;
    f.I_HVDC_OK = leak < 4.2 && rng() > 0.004;
    f.U_HVDC_OK = rng() > p.bad * 0.5;
    f.Coil_OK = rng() > 0.003;
    const pass = FLAGS.every((k) => f[k]);

    rows.push({
      sn: String(serial++),
      ts, mc, c2, tgd, leak, ibb, f, pass,
      ra: "32" + (430 + Math.floor(rng() * 18)),
      bk: "200617" + (Math.floor(rng() * 40) + 10),
      type: rng() > 0.5 ? "A" : "B",
      gm: "GM-0" + (1 + Math.floor(rng() * 3)),
      mm: "MM-0" + (1 + Math.floor(rng() * 2)),
      tf: "TF-0" + (1 + Math.floor(rng() * 2)),
    });
  }
  rows.sort((a, b) => a.ts - b.ts);
  return rows;
}

export const DATA = Object.freeze(generate());
export const META = Object.freeze({
  n: DATA.length,
  windowDays: WINDOW_DAYS,
  t0: DATA[0].ts,
  t1: DATA[DATA.length - 1].ts,
  passed: DATA.filter((d) => d.pass).length,
});
export const FPY = (100 * META.passed) / META.n;

// re-export for views that only need the gaussian (e.g. seeded trends)
export { gauss, rng };
