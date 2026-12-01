/**
 * Pure unit tests for the SPC math. No dependencies — run with:
 *   node --test
 */
import test from "node:test";
import assert from "node:assert/strict";
import { control, westernElectric, ewma } from "../js/lib/spc.js";

test("control: centre line equals grand mean for a stable process", () => {
  // five subgroups of 5, all centred on 10 with small spread
  const vals = [];
  for (let g = 0; g < 20; g++) for (let i = 0; i < 5; i++) vals.push(10 + (i - 2) * 0.1);
  const r = control(vals, 5, { lsl: 9, usl: 11 });
  assert.ok(Math.abs(r.xbar - 10) < 1e-9, "x-bar should be 10");
  assert.ok(r.ucl > r.xbar && r.lcl < r.xbar, "limits bracket the centre");
  assert.ok(r.cp > 0 && r.cpk > 0, "capability indices positive");
});

test("control: Cpk < Cp when the process is off-centre", () => {
  const vals = [];
  for (let g = 0; g < 20; g++) for (let i = 0; i < 5; i++) vals.push(10.5 + (i - 2) * 0.1);
  const r = control(vals, 5, { lsl: 9, usl: 11 }); // target midpoint 10, mean 10.5
  assert.ok(r.cpk < r.cp, "off-centre process: Cpk must be below Cp");
});

test("westernElectric: flags a single point beyond 3 sigma (rule 1)", () => {
  const means = [10, 10, 10, 10, 16, 10, 10]; // the 16 is a gross outlier
  const flags = westernElectric(means, 10, 1); // cl=10, 1-sigma=1
  assert.equal(flags[4], true, "the outlier must be flagged");
  assert.equal(flags[0], false, "in-control points must not be flagged");
});

test("westernElectric: flags 8 consecutive on one side (rule 4)", () => {
  const means = [11, 11, 11, 11, 11, 11, 11, 11]; // all above centre
  const flags = westernElectric(means, 10, 2);
  assert.ok(flags.every(Boolean), "a run of 8 on one side is a violation");
});

test("ewma: smoothed series stays within limits for on-target data", () => {
  const vals = new Array(200).fill(0).map((_, i) => 0.0015 + (i % 2 ? 0.00001 : -0.00001));
  const { series, ucl, lcl } = ewma(vals, 0.2, 0.0015, 0.00013, 3);
  assert.ok(series.every((z) => z <= ucl && z >= lcl), "on-target EWMA must not breach");
});

test("ewma: detects a sustained upward shift", () => {
  const vals = new Array(100).fill(0.0015).concat(new Array(100).fill(0.0019));
  const { series, ucl } = ewma(vals, 0.2, 0.0015, 0.00013, 3);
  assert.ok(series.some((z) => z > ucl), "a sustained shift must eventually breach the UCL");
});
