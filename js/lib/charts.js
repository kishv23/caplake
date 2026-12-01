/**
 * charts.js — a tiny dependency-free SVG chart kit.
 *
 * Hand-rolled instead of pulling a charting library so the whole app ships as
 * static files with zero build step, and so every pixel is under our control
 * for the "control-room" look. Exposes: line, bar, histogram, gauge.
 */
const NS = "http://www.w3.org/2000/svg";

function svg(w, h) {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", `0 0 ${w} ${h}`);
  s.setAttribute("width", "100%");
  s.style.display = "block";
  s.style.maxHeight = h + "px";
  return s;
}
function el(tag, attrs) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
}
function text(x, y, str, fill, anchor = "middle", size = 11, weight = 400) {
  const e = el("text", { x, y, fill, "text-anchor": anchor, "font-size": size, "font-weight": weight, "font-family": "var(--mono)" });
  e.textContent = str;
  return e;
}

/**
 * Multi-series line chart with optional horizontal reference lines
 * (control limits / spec limits) and flagged "bad" points.
 */
export function line(series, opts = {}) {
  const W = opts.w || 740, H = opts.h || 250, pad = { l: 52, r: 16, t: 14, b: 28 };
  const s = svg(W, H);
  const all = [];
  series.forEach((se) => se.pts.forEach((p) => all.push(p.y)));
  (opts.hlines || []).forEach((h) => all.push(h.y));
  let min = opts.min != null ? opts.min : Math.min(...all);
  let max = opts.max != null ? opts.max : Math.max(...all);
  const r = (max - min) || 1;
  min -= r * 0.08; max += r * 0.08;
  const n = Math.max(...series.map((se) => se.pts.length));
  const X = (i) => pad.l + (W - pad.l - pad.r) * (n <= 1 ? 0 : i / (n - 1));
  const Y = (v) => pad.t + (H - pad.t - pad.b) * (1 - (v - min) / (max - min));

  for (let g = 0; g <= 4; g++) {
    const v = min + (max - min) * g / 4, y = Y(v);
    s.appendChild(el("line", { x1: pad.l, x2: W - pad.r, y1: y, y2: y, stroke: "#1f2b39" }));
    s.appendChild(text(pad.l - 7, y + 3, opts.fmtY ? opts.fmtY(v) : v.toFixed(opts.dy || 0), "#5e6e82", "end", 10));
  }
  (opts.hlines || []).forEach((h) => {
    const y = Y(h.y);
    s.appendChild(el("line", { x1: pad.l, x2: W - pad.r, y1: y, y2: y, stroke: h.c, "stroke-width": 1.3, "stroke-dasharray": h.dash || "5 4" }));
    if (h.lab) s.appendChild(text(W - pad.r - 2, y - 4, h.lab, h.c, "end", 9.5));
  });
  series.forEach((se) => {
    let d = "";
    se.pts.forEach((p, i) => { d += (i ? "L" : "M") + X(i) + " " + Y(p.y) + " "; });
    s.appendChild(el("path", { d, fill: "none", stroke: se.c, "stroke-width": se.w || 1.8, "stroke-linejoin": "round" }));
    if (se.dots) se.pts.forEach((p, i) =>
      s.appendChild(el("circle", { cx: X(i), cy: Y(p.y), r: p.bad ? 3.4 : 2, fill: p.bad ? "#f87171" : se.c })));
  });
  if (opts.xlab) {
    const step = Math.ceil(n / 6);
    for (let i = 0; i < n; i += step) s.appendChild(text(X(i), H - 9, opts.xlab(i), "#5e6e82", "middle", 9.5));
  }
  return s;
}

/** Vertical bar chart, optionally with a cumulative Pareto line. */
export function bar(items, opts = {}) {
  const W = opts.w || 740, H = opts.h || 250, pad = { l: opts.l || 46, r: 16, t: 12, b: 46 };
  const s = svg(W, H);
  const max = opts.max || Math.max(...items.map((i) => i.v)) * 1.12;
  const bw = (W - pad.l - pad.r) / items.length;
  for (let g = 0; g <= 4; g++) {
    const v = max * g / 4, y = pad.t + (H - pad.t - pad.b) * (1 - g / 4);
    s.appendChild(el("line", { x1: pad.l, x2: W - pad.r, y1: y, y2: y, stroke: "#1f2b39" }));
    s.appendChild(text(pad.l - 7, y + 3, opts.fmtY ? opts.fmtY(v) : v.toFixed(0), "#5e6e82", "end", 10));
  }
  items.forEach((it, i) => {
    const h = (H - pad.t - pad.b) * (it.v / max), x = pad.l + bw * i + bw * 0.18, y = H - pad.b - h, w = bw * 0.64;
    s.appendChild(el("rect", { x, y, width: w, height: Math.max(0, h), rx: 4, fill: it.c || "var(--accent)" }));
    s.appendChild(text(x + w / 2, y - 5, opts.fmtV ? opts.fmtV(it.v) : it.v.toFixed(0), it.c || "#2dd4bf", "middle", 10.5, 600));
    s.appendChild(text(x + w / 2, H - pad.b + 15, it.k, "#8b9bb0", "middle", 10.5));
    if (it.k2) s.appendChild(text(x + w / 2, H - pad.b + 28, it.k2, "#5e6e82", "middle", 9));
  });
  if (opts.line) {
    const pts = items.map((it, i) => ({ x: pad.l + bw * i + bw * 0.5, y: pad.t + (H - pad.t - pad.b) * (1 - it.cum / 100) }));
    let d = "";
    pts.forEach((p, i) => (d += (i ? "L" : "M") + p.x + " " + p.y + " "));
    s.appendChild(el("path", { d, fill: "none", stroke: "var(--warn)", "stroke-width": 1.8 }));
    pts.forEach((p) => s.appendChild(el("circle", { cx: p.x, cy: p.y, r: 2.6, fill: "var(--warn)" })));
  }
  return s;
}

/** Histogram with LSL/USL spec markers; bars outside spec turn red. */
export function histogram(vals, lsl, usl) {
  const W = 740, H = 250, pad = { l: 40, r: 16, t: 12, b: 28 };
  const s = svg(W, H);
  const min = Math.min(...vals, lsl), max = Math.max(...vals, usl), bins = 26;
  const bw = (max - min) / bins;
  const h = new Array(bins).fill(0);
  vals.forEach((v) => { h[Math.min(bins - 1, Math.floor((v - min) / bw))]++; });
  const hmax = Math.max(...h);
  const X = (v) => pad.l + (W - pad.l - pad.r) * (v - min) / (max - min);
  const bwp = (W - pad.l - pad.r) / bins;
  h.forEach((c, i) => {
    const bh = (H - pad.t - pad.b) * (c / hmax), x = pad.l + bwp * i, y = H - pad.b - bh;
    const cv = min + bw * (i + 0.5);
    const col = cv < lsl || cv > usl ? "#f87171" : "#2dd4bf";
    s.appendChild(el("rect", { x: x + 1, y, width: bwp - 2, height: bh, fill: col, opacity: 0.82, rx: 2 }));
  });
  [["LSL", lsl], ["USL", usl]].forEach(([lab, v]) => {
    if (v > min && v < max) {
      s.appendChild(el("line", { x1: X(v), x2: X(v), y1: pad.t, y2: H - pad.b, stroke: "#f87171", "stroke-width": 1.5, "stroke-dasharray": "5 4" }));
      s.appendChild(text(X(v), pad.t + 10, lab, "#f87171", "middle", 9.5, 600));
    }
  });
  return s;
}

/** Half-circle gauge for a single capability index. */
export function gauge(val, lo, hi, good) {
  const W = 180, H = 120;
  const s = svg(W, H);
  const cx = 90, cy = 100, r = 72, a0 = Math.PI, a1 = 0;
  const frac = Math.max(0, Math.min(1, (val - lo) / (hi - lo)));
  const arc = (f0, f1, c, w) => {
    const b = a0 + (a1 - a0) * f0, e = a0 + (a1 - a0) * f1;
    const x1 = cx + r * Math.cos(b), y1 = cy + r * Math.sin(b);
    const x2 = cx + r * Math.cos(e), y2 = cy + r * Math.sin(e);
    return el("path", { d: `M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round" });
  };
  s.appendChild(arc(0, 1, "#1f2b39", 10));
  const col = val >= good ? "#34d399" : val >= good * 0.8 ? "#fbbf24" : "#f87171";
  s.appendChild(arc(0, frac, col, 10));
  s.appendChild(text(cx, cy - 6, val.toFixed(2), col, "middle", 26, 700));
  return s;
}
