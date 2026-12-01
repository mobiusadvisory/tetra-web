/* Tetra oil price forecast model. Shared by forecast.html and report.html.
 *
 * Model: log price in real terms reverts towards a baseline (Ornstein-Uhlenbeck on
 * z = ln(price / baseline)), stepped monthly with the exact OU transition.
 * Volatility starts at the recent level and fades to the long-run level.
 * The median (P50) path follows the baseline once the starting gap has decayed;
 * the mean sits above it. Nominal = real x (1 + inflation)^years.
 * Percentile convention follows PRMS: P90 = low case (90% chance of exceeding),
 * P10 = high case.
 */
(function (g) {
  'use strict';
  const YEAR = 31557600; // seconds in a Julian year

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function normals(rand) {
    let spare = null;
    return function () {
      if (spare !== null) { const s = spare; spare = null; return s; }
      let u = 0, v = 0;
      while (u === 0) u = rand();
      v = rand();
      const r = Math.sqrt(-2 * Math.log(u)), th = 2 * Math.PI * v;
      spare = r * Math.sin(th);
      return r * Math.cos(th);
    };
  }
  function quantile(sorted, q) {
    const pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  }
  function stdev(a) {
    const m = a.reduce((s, v) => s + v, 0) / a.length;
    return Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / (a.length - 1));
  }
  function ymd(t) { return new Date(t * 1000).toISOString().slice(0, 10); }

  /* Monthly averages of a daily series: [{key:'YYYY-MM', t, v}] */
  function monthly(t, v) {
    const out = [], idx = {};
    for (let i = 0; i < t.length; i++) {
      if (v[i] == null || !(v[i] > 0)) continue;
      const k = ymd(t[i]).slice(0, 7);
      if (!(k in idx)) { idx[k] = out.length; out.push({ key: k, t: Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, 1) / 1000, s: 0, n: 0 }); }
      const o = out[idx[k]]; o.s += v[i]; o.n++;
    }
    return out.map(o => ({ key: o.key, t: o.t, v: o.s / o.n }));
  }

  /* Parameters estimated from the data. bench = D.brent or D.wti; longrun = D.longrun */
  function estimate(bench, longrun, lrYears) {
    const n = bench.t.length, last = bench.t[n - 1];
    // recent volatility: last 63 trading days of daily log returns, annualised
    const r = [];
    for (let i = Math.max(1, n - 63); i < n; i++) if (bench.p[i] > 0 && bench.p[i - 1] > 0) r.push(Math.log(bench.p[i] / bench.p[i - 1]));
    const volRecent = stdev(r) * Math.sqrt(252);
    // long-run: monthly real prices from 1986 (spliced long-run series)
    const y = [];
    for (let i = 0; i < longrun.t.length; i++) if (longrun.t[i] >= 504921600 && longrun.r[i] > 0) y.push(Math.log(longrun.r[i]));
    const dy = [], x = [];
    for (let i = 1; i < y.length; i++) { dy.push(y[i] - y[i - 1]); x.push(y[i - 1]); }
    const volLong = stdev(dy) * Math.sqrt(12);
    const mx = x.reduce((s, v) => s + v, 0) / x.length, md = dy.reduce((s, v) => s + v, 0) / dy.length;
    let sxy = 0, sxx = 0;
    for (let i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (dy[i] - md); sxx += (x[i] - mx) * (x[i] - mx); }
    const kappa = Math.max(0.02, -(sxy / sxx) * 12);
    // long-run level: median of monthly real averages over the chosen window
    const mon = monthly(bench.t, bench.r).filter(m => m.t >= last - lrYears * YEAR).map(m => m.v).sort((a, b) => a - b);
    const level = quantile(mon, 0.5);
    return { volRecent, volLong, kappa, halfLife: Math.log(2) / kappa, level, start: bench.r[n - 1], startNominal: bench.p[n - 1], lastT: last };
  }

  /* opts: {start, lastT, years, halfLife (yrs, 0 = no reversion), volRecent, volLong, volFade (yrs),
   *        level (real $) or deck ({year: real $}), inflation, paths, seed} */
  function simulate(o) {
    const dt = 1 / 12;
    const kappa = o.halfLife > 0 ? Math.log(2) / o.halfLife : 0;
    const decay = Math.exp(-kappa * dt);
    const stepSd = kappa > 0 ? Math.sqrt((1 - Math.exp(-2 * kappa * dt)) / (2 * kappa)) : Math.sqrt(dt);
    const lastDate = new Date(o.lastT * 1000);
    const y0 = lastDate.getUTCFullYear(), m0 = lastDate.getUTCMonth();
    const months = o.years * 12 + (11 - m0); // run to December of the last forecast year
    // month grid: first forecast month is the month after the last data
    const grid = [];
    for (let k = 1; k <= months; k++) {
      const yy = y0 + Math.floor((m0 + k) / 12), mm = (m0 + k) % 12;
      grid.push({ t: Date.UTC(yy, mm, 15) / 1000, year: yy, yrs: k / 12 });
    }
    const baseAt = (year, yrs) => {
      if (!o.deck) return o.level;
      const ys = Object.keys(o.deck).map(Number).sort((a, b) => a - b);
      if (year <= ys[0]) return o.deck[ys[0]];
      if (year >= ys[ys.length - 1]) return o.deck[ys[ys.length - 1]];
      for (let i = 1; i < ys.length; i++) if (year <= ys[i]) {
        const f = (year - ys[i - 1]) / (ys[i] - ys[i - 1]);
        return Math.exp(Math.log(o.deck[ys[i - 1]]) * (1 - f) + Math.log(o.deck[ys[i]]) * f);
      }
    };
    const base = grid.map(gp => baseAt(gp.year, gp.yrs));
    const sig = grid.map(gp => o.volLong + (o.volRecent - o.volLong) * Math.exp(-Math.LN2 * (gp.yrs - dt) / o.volFade));
    const P = o.paths, M = grid.length;
    const real = new Float64Array(P * M);
    const rnd = normals(mulberry32(o.seed >>> 0));
    const z0 = Math.log(o.start / baseAt(y0, 0));
    for (let p = 0; p < P; p++) {
      let z = z0;
      for (let k = 0; k < M; k++) {
        z = z * decay + sig[k] * stepSd * rnd();
        real[p * M + k] = base[k] * Math.exp(z);
      }
    }
    const infl = grid.map(gp => Math.pow(1 + o.inflation, gp.yrs));
    // monthly percentiles (real)
    const mq = { p90: [], p50: [], p10: [], mean: [] }, col = new Float64Array(P);
    for (let k = 0; k < M; k++) {
      let s = 0;
      for (let p = 0; p < P; p++) { col[p] = real[p * M + k]; s += col[p]; }
      col.sort();
      mq.p90.push(quantile(col, 0.10)); mq.p50.push(quantile(col, 0.50)); mq.p10.push(quantile(col, 0.90)); mq.mean.push(s / P);
    }
    // annual averages per path, then percentiles across paths (full calendar years only)
    const years = [];
    for (let yr = y0 + 1; yr <= y0 + o.years; yr++) {
      const ks = []; for (let k = 0; k < M; k++) if (grid[k].year === yr) ks.push(k);
      if (ks.length < 12) continue;
      const av = new Float64Array(P), avn = new Float64Array(P);
      let s = 0, sn = 0;
      for (let p = 0; p < P; p++) {
        let a = 0, an = 0;
        for (const k of ks) { a += real[p * M + k]; an += real[p * M + k] * infl[k]; }
        av[p] = a / 12; avn[p] = an / 12; s += av[p]; sn += avn[p];
      }
      av.sort(); avn.sort();
      years.push({
        year: yr,
        real: { p90: quantile(av, 0.10), p50: quantile(av, 0.50), p10: quantile(av, 0.90), mean: s / P },
        nominal: { p90: quantile(avn, 0.10), p50: quantile(avn, 0.50), p10: quantile(avn, 0.90), mean: sn / P }
      });
    }
    return { grid, monthly: mq, years, sigma: sig, base, kappa };
  }

  function defaults(D, benchKey) {
    const e = estimate(D[benchKey], D.longrun, 10);
    return {
      bench: benchKey, years: 20, paths: 5000, seed: 20261, inflation: 0.025,
      baseline: 'revert', lrYears: 10, level: +e.level.toFixed(2), halfLife: +e.halfLife.toFixed(1),
      volRecent: +e.volRecent.toFixed(3), volLong: +e.volLong.toFixed(3), volFade: 0.5, deck: null
    };
  }

  /* Settings <-> URL query, so the report reproduces the forecast page exactly */
  function toQuery(s) {
    const q = new URLSearchParams();
    ['bench', 'years', 'paths', 'seed', 'inflation', 'baseline', 'lrYears', 'level', 'halfLife', 'volRecent', 'volLong', 'volFade'].forEach(k => q.set(k, s[k]));
    if (s.deck) q.set('deck', Object.entries(s.deck).map(([y, v]) => y + ':' + v).join(','));
    return q.toString();
  }
  function fromQuery(str, base) {
    const q = new URLSearchParams(str), s = Object.assign({}, base);
    ['years', 'paths', 'seed', 'inflation', 'lrYears', 'level', 'halfLife', 'volRecent', 'volLong', 'volFade'].forEach(k => { if (q.has(k) && isFinite(+q.get(k))) s[k] = +q.get(k); });
    if (q.has('bench')) s.bench = q.get('bench') === 'wti' ? 'wti' : 'brent';
    if (q.has('baseline')) s.baseline = q.get('baseline');
    if (q.has('deck')) { s.deck = {}; q.get('deck').split(',').forEach(p => { const [y, v] = p.split(':'); if (+y && +v > 0) s.deck[+y] = +v; }); }
    return s;
  }
  function run(D, s) {
    const b = D[s.bench], n = b.t.length;
    return simulate({
      start: b.r[n - 1], lastT: b.t[n - 1], years: s.years,
      halfLife: s.baseline === 'flat' ? 0 : s.halfLife,
      volRecent: s.volRecent, volLong: s.volLong, volFade: s.volFade,
      level: s.level, deck: s.baseline === 'deck' ? s.deck : null,
      inflation: s.inflation, paths: s.paths, seed: s.seed
    });
  }
  function toCSV(res, s, D) {
    let o = 'year,real_P90_low,real_P50,real_P10_high,real_mean,nominal_P90_low,nominal_P50,nominal_P10_high,nominal_mean\n';
    res.years.forEach(y => { o += [y.year, y.real.p90, y.real.p50, y.real.p10, y.real.mean, y.nominal.p90, y.nominal.p50, y.nominal.p10, y.nominal.mean].map((v, i) => i ? v.toFixed(2) : v).join(',') + '\n'; });
    o += '\n# Benchmark ' + (s.bench === 'wti' ? 'WTI' : 'Brent') + '; real terms in ' + D.cpiMonth + ' US$/bbl; nominal at ' + (s.inflation * 100).toFixed(1) + '% a year';
    o += '\n# Baseline ' + s.baseline + (s.baseline === 'revert' ? ' $' + s.level : '') + '; half-life ' + s.halfLife + ' y; volatility ' + (s.volRecent * 100).toFixed(0) + '% fading to ' + (s.volLong * 100).toFixed(0) + '%; ' + s.paths + ' paths, seed ' + s.seed + '\n';
    return o;
  }

  g.TetraForecast = { estimate, simulate, defaults, run, toQuery, fromQuery, toCSV, monthly, YEAR };
})(typeof window !== 'undefined' ? window : globalThis);
