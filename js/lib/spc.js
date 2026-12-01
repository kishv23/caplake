/**
 * spc.js — Statistical Process Control math.
 *
 * X-bar / R control charts with the standard Shewhart constants, process
 * capability (Cp, Cpk), and Western-Electric run-rule detection. All pure
 * functions so they are trivially unit-testable.
 */

// Shewhart constants indexed by subgroup size n
const A2 = { 2: 1.880, 3: 1.023, 4: 0.729, 5: 0.577, 6: 0.483 };
const D4 = { 2: 3.267, 3: 2.574, 4: 2.282, 5: 2.114, 6: 2.004 };
const D3 = { 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
const d2 = { 2: 1.128, 3: 1.693, 4: 2.059, 5: 2.326, 6: 2.534 };

const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;

/**
 * Compute X-bar/R chart statistics and capability for a flat value array.
 * @param {number[]} vals  measurements in production order
 * @param {number}   n     subgroup size
 * @param {{lsl:number,usl:number}} spec specification limits
 */
export function control(vals, n, spec) {
  const groups = [];
  for (let i = 0; i + n <= vals.length; i += n) groups.push(vals.slice(i, i + n));
  const means = groups.map(mean);
  const ranges = groups.map((g) => Math.max(...g) - Math.min(...g));
  const xbar = mean(means);
  const rbar = mean(ranges);
  const sigma = rbar / d2[n];
  const ucl = xbar + A2[n] * rbar;
  const lcl = xbar - A2[n] * rbar;
  const rUcl = D4[n] * rbar;
  const rLcl = D3[n] * rbar;
  const cp = (spec.usl - spec.lsl) / (6 * sigma);
  const cpk = Math.min((spec.usl - xbar) / (3 * sigma), (xbar - spec.lsl) / (3 * sigma));
  const violations = westernElectric(means, xbar, (ucl - xbar) / 3);
  return { means, ranges, xbar, rbar, sigma, ucl, lcl, rUcl, rLcl, cp, cpk, violations };
}

/**
 * Western-Electric rules (subset) returning a boolean[] aligned to `means`.
 *  1. one point beyond 3σ
 *  2. two of three consecutive beyond 2σ (same side)
 *  3. four of five consecutive beyond 1σ (same side)
 *  4. eight consecutive on one side of centre
 */
export function westernElectric(means, cl, sd1) {
  const n = means.length;
  const flag = new Array(n).fill(false);
  const side = means.map((m) => (m > cl ? 1 : -1));
  const z = means.map((m) => (m - cl) / sd1);

  for (let i = 0; i < n; i++) if (Math.abs(z[i]) > 3) flag[i] = true;                     // rule 1
  for (let i = 0; i + 2 < n; i++) {                                                        // rule 2
    const w = [i, i + 1, i + 2];
    [1, -1].forEach((s) => {
      if (w.filter((k) => side[k] === s && Math.abs(z[k]) > 2).length >= 2) w.forEach((k) => { if (side[k] === s && Math.abs(z[k]) > 2) flag[k] = true; });
    });
  }
  for (let i = 0; i + 4 < n; i++) {                                                        // rule 3
    const w = [i, i + 1, i + 2, i + 3, i + 4];
    [1, -1].forEach((s) => {
      if (w.filter((k) => side[k] === s && Math.abs(z[k]) > 1).length >= 4) w.forEach((k) => { if (side[k] === s && Math.abs(z[k]) > 1) flag[k] = true; });
    });
  }
  for (let i = 0; i + 7 < n; i++) {                                                        // rule 4
    const w = Array.from({ length: 8 }, (_, k) => i + k);
    [1, -1].forEach((s) => { if (w.every((k) => side[k] === s)) w.forEach((k) => (flag[k] = true)); });
  }
  return flag;
}

/**
 * EWMA (exponentially weighted moving average) control statistic.
 * Returns the smoothed series plus the (symmetric) control limit.
 */
export function ewma(vals, lambda, targetMean, sigma, L = 3) {
  let z = targetMean;
  const out = [];
  vals.forEach((v) => { z = lambda * v + (1 - lambda) * z; out.push(z); });
  const limit = L * sigma * Math.sqrt(lambda / (2 - lambda));
  return { series: out, ucl: targetMean + limit, lcl: targetMean - limit, cl: targetMean };
}
