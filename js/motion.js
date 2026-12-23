/* Motion figures: the physics of a calculator played in time, from the current inputs.
   Each entry: cap(v, r) = what is shown and how it is exaggerated; f(W, H, v, r, t) = SVG at time t (s).
   K carries the drawing helpers of app.js. Everything here is schematic; the printed numbers are computed. */
function makeMotion(K) {
  const { SK, SKDEFS, MET, GLS, fq, esc, D2R } = K;
  const { sin, cos, PI, max, min, abs, sqrt, asin, atan2 } = Math;
  const swing = (t, T) => (1 - cos(2 * PI * t / T)) / 2;                       // 0 → 1 → 0, smooth
  const P = (pts, at) => `<path d="M${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L')}" fill="none" ${at}/>`;
  const RAY = 'stroke="var(--s2)" stroke-width="2"', THIN = 'stroke="var(--text-3)" stroke-dasharray="5 4"';
  const say = (x, y, t, a, c) => SK.txt(x, y, t, a, c);
  const thermo = (x, y, h, k, label) => `<rect x="${x - 5}" y="${y}" width="10" height="${h}" rx="5" fill="var(--surface)" stroke="var(--text-2)"/><circle cx="${x}" cy="${y + h + 5}" r="9" fill="${k > .5 ? 'var(--s2)' : 'var(--s1)'}"/><rect x="${x - 2.5}" y="${(y + (1 - k) * (h - 8) + 4).toFixed(1)}" width="5" height="${(k * (h - 8) + 6).toFixed(1)}" fill="${k > .5 ? 'var(--s2)' : 'var(--s1)'}"/>` + say(x + 14, y + h + 10, label);

  /* absolute-acceleration response of a one-degree-of-freedom mount to a dense set of sines (flat PSD), normalised to unit rms */
  const mix = {};
  function noise(zeta) {
    const key = zeta.toFixed(4); if (mix.key === key) return mix.m;
    const m = []; let ss = 0;
    for (let i = 0; i < 44; i++) {
      const q = 0.12 + i * 0.045 + 0.02 * sin(i * 12.9898), h = abs(sin(i * 78.233 + 4.1) * 43758.5453), ph = (h - Math.floor(h)) * 2 * PI;
      const den = (1 - q * q) ** 2 + (2 * zeta * q) ** 2, T = sqrt((1 + (2 * zeta * q) ** 2) / den);
      const lag = atan2(2 * zeta * q ** 3, 1 - q * q + (2 * zeta * q) ** 2);
      m.push([q, ph, T, lag]); ss += T * T / 2;
    }
    mix.key = key; mix.m = { m, a: 1 / sqrt(ss) }; return mix.m;
  }
  const resp = (N, t) => N.a * N.m.reduce((s, [q, ph, T, lag]) => s + T * sin(2 * PI * q * t + ph - lag), 0);
  const base = (N, t) => N.a * N.m.reduce((s, [q, ph]) => s + sin(2 * PI * q * t + ph), 0);

  const massOn = (cx, by, my, mw, mh, lab) => SK.spring(cx - mw / 4, my + mh, by) + SK.damper(cx + mw / 4, my + mh, by) + `<rect x="${cx - mw / 2}" y="${my.toFixed(1)}" width="${mw}" height="${mh}" rx="6" ${GLS}/>` + say(cx, my + mh / 2 + 4, lab, 'middle') + SK.ground(cx - mw * .8, cx + mw * .8, by, 12);

  /* tube from (x, y) at elevation e with a droop profile w(s) in px, perpendicular to the tube, positive with gravity */
  function tube(x, y, L, th, e, w) {
    const u = [cos(e), -sin(e)], p = [sin(e), cos(e)], top = [], bot = [], mid = [];
    for (let i = 0; i <= 24; i++) { const s = i / 24, d = w(s), q = [x + u[0] * s * L + p[0] * d, y + u[1] * s * L + p[1] * d]; mid.push(q); top.push([q[0] - p[0] * th / 2, q[1] - p[1] * th / 2]); bot.push([q[0] + p[0] * th / 2, q[1] + p[1] * th / 2]); }
    return { top, bot, mid, u, p };
  }

  return {
    _resp: (zeta, t) => resp(noise(zeta), t),
    vibration: {
      cap: (v, r) => `The base shakes at random and the mount answers near its own frequency. Slowed down: ${fq(r.fn, 'hz', 3)} is shown as 1 Hz.`,
      f(W, H, v, r, t) {
        const N = noise(max(0.005, v.zeta)), x0 = 46, x1 = W - 14, yc = H * .75, hs = H * .19, sp = hs / 3.4, T = 8;
        const cx = W / 2, by = H * .46 + 5 * base(N, t), my = 34 - 7 * resp(N, t);
        let s = SKDEFS + massOn(cx, by, my, min(130, W * .36), 40, fq(v.m, 'mass', 3));
        for (const k of [-3, 3]) s += `<line x1="${x0}" x2="${x1}" y1="${yc - k * sp}" y2="${yc - k * sp}" stroke="var(--err)" stroke-dasharray="6 4"/>`;
        s += `<rect x="${x0}" y="${yc - sp}" width="${x1 - x0}" height="${2 * sp}" fill="var(--accent)" opacity=".12"/>` + say(x0 - 4, yc - 3 * sp + 4, '3σ', 'end') + say(x0 - 4, yc - sp + 4, '1σ', 'end');
        const pts = []; for (let i = 0; i <= 150; i++) { const tt = t - T * (1 - i / 150); pts.push([x0 + (x1 - x0) * i / 150, yc - sp * resp(N, tt)]); }
        s += P(pts, 'stroke="var(--accent)" stroke-width="2"') + `<circle cx="${x1}" cy="${pts[150][1].toFixed(1)}" r="4" fill="var(--accent)"/>`;
        return s + say(x0, H - 8, `1σ = ${fq(r.sig, 'g', 3)}, 3σ = ${fq(r.s3, 'g', 3)}`);
      }
    },
    shock: {
      cap: (v, r) => `Ring-down after a step, slowed so that the whole decay fits the chart. In reality it takes ${fq(r.tSettle, 'sec', 3)}.`,
      f(W, H, v, r, t) {
        const cyc = v.fn * r.tSettle * 1.25, D = max(5, min(16, cyc / 2.2)), u = min(1, (t % (D + 1.2)) / D), Tm = r.tSettle * 1.25;
        const x0 = 20, x1 = W - 16, yc = H * .74, a = H * .17, X = r.x(u * Tm) / (v.x1 || 1), n = min(900, max(200, Math.round(cyc * 14)));
        let s = SKDEFS + massOn(W / 2, H * .47, 40 - 16 * X, min(130, W * .36), 40, 'optic') + SK.line(x0, yc, x1, yc, THIN);
        const env = k => P(Array.from({ length: 41 }, (_, i) => [x0 + (x1 - x0) * i / 40, yc - k * a * Math.exp(-PI * v.fn * Tm * i / 40 / v.Q)]), 'stroke="var(--text-3)" stroke-dasharray="4 4"');
        const pts = []; for (let i = 0; i <= n * u; i++) pts.push([x0 + (x1 - x0) * i / n, yc - a * r.x(i / n * Tm) / (v.x1 || 1)]);
        const xs = x0 + (x1 - x0) * .8;
        s += env(1) + env(-1) + (pts.length > 1 ? P(pts, 'stroke="var(--accent)" stroke-width="1.8"') : '') + SK.line(xs, yc - a, xs, yc + a, 'stroke="var(--ok)" stroke-width="2" stroke-dasharray="5 4"') + say(xs - 5, yc - a + 4, 'settled', 'end', 'var(--ok)');
        return s + say(x0, H - 8, `time ${fq(u * Tm, 'sec', 3)}`);
      }
    },
    mfreq: {
      cap: () => 'Each mode in turn, lowest first. Motion is greatly exaggerated, and higher modes are shown faster but not in true proportion.',
      f(W, H, v, r, t) {
        const M = [['lateral', r.fX], ['axial', r.fZ], ['rocking', r.fRock], ['twist', r.fTwist], ['drumhead', r.fDrum]].filter(m => isFinite(m[1]) && m[1] > 0).sort((a, b) => a[1] - b[1]);
        if (!M.length) return '';
        const i = Math.floor(t / 4) % M.length, [name, f] = M[i], q = sin(2 * PI * t * min(2.4, .8 * sqrt(f / M[0][1])));
        const cx = W / 2, cy = H * .42, R = min(W * .3, 120), h = 26, gy = H * .74;
        let s = SKDEFS;
        if (name === 'twist') {
          const n = max(1, Math.round(v.N)), a0 = q * .16, RR = min(R, H * .28);
          s += `<circle cx="${cx}" cy="${cy}" r="${RR}" ${GLS}/>` + SK.line(cx, cy, cx + RR * cos(a0), cy + RR * sin(a0), 'stroke="var(--accent)" stroke-width="2"');
          for (let k = 0; k < n; k++) { const a = -PI / 2 + k * 2 * PI / n, b = a + a0; s += SK.line(cx + RR * cos(b), cy + RR * sin(b), cx + (RR + 24) * cos(a), cy + (RR + 24) * sin(a), 'stroke="var(--text)" stroke-width="5"'); }
          s += say(W - 12, 22, 'seen from above', 'end');
        } else {
          const dx = name === 'lateral' ? 14 * q : 0, dy = name === 'axial' ? 12 * q : 0, rot = name === 'rocking' ? .11 * q : 0, bow = name === 'drumhead' ? 16 * q : 0;
          const w = x => [cx + dx + x * cos(rot), cy + dy + x * sin(rot) + bow * (1 - 1.55 * (x / R) ** 2)], up = [], dn = [];
          for (let k = 0; k <= 30; k++) { const p = w(-R + 2 * R * k / 30); up.push([p[0], p[1] - h / 2]); dn.push([p[0], p[1] + h / 2]); }
          s += SK.ground(cx - R - 24, cx + R + 24, gy) + SK.poly(up.concat(dn.reverse()), GLS);
          for (const x of [-R * .82, 0, R * .82]) { const p = w(x), y = p[1] + h / 2, bx = cx + x; s += `<path d="M${p[0].toFixed(1)},${y.toFixed(1)}C${p[0].toFixed(1)},${(y + 30).toFixed(1)} ${bx.toFixed(1)},${gy - 30} ${bx.toFixed(1)},${gy}" fill="none" stroke="var(--text)" stroke-width="5"/>`; }
          s += say(W - 12, 22, 'side view', 'end');
        }
        return s + say(14, 22, `${i + 1}. ${name}`) + say(14, H - 12, `${fq(f, 'hz', 4)}${i ? '' : ', the lowest'}`);
      }
    },
    window: {
      cap: (v, r) => 'Pressure rises and falls. The bow is greatly exaggerated; its shape is the plate-theory shape for this edge condition.',
      f(W, H, v, r, t) {
        const k = swing(t, 5), cx = W / 2, cy = H * .5, R = min(W * .34, 170), h = 24, B = 34 * k, c = v.edge === 'c', nu = v.nu;
        const sh = q => c ? (1 - q * q) ** 2 : (1 - q * q) * ((5 + nu) / (1 + nu) - q * q) / ((5 + nu) / (1 + nu)), up = [], dn = [];
        for (let i = 0; i <= 40; i++) { const q = -1 + i / 20, y = cy + B * sh(q); up.push([cx + q * R, y - h / 2]); dn.push([cx + q * R, y + h / 2]); }
        let s = SKDEFS;
        for (const g of [-1, 1]) { const x = g < 0 ? cx - R - 34 : cx + R - 10; s += `<rect x="${x}" y="${cy + h / 2}" width="44" height="46" ${MET}/>` + (c ? `<rect x="${x}" y="${cy - h / 2 - 20}" width="44" height="20" ${MET}/>` : ''); }
        s += SK.poly([[cx - R - 8, cy - h / 2]].concat(up, [[cx + R + 8, cy - h / 2], [cx + R + 8, cy + h / 2]], dn.reverse(), [[cx - R - 8, cy + h / 2]]), GLS);
        for (let i = -2; i <= 2; i++) { const x = cx + i * R * .36, y = cy - h / 2 + B * sh(i * .36) - 4; if (k > .08) s += SK.force(x, y - 12 - 40 * k, x, y, ''); }
        const lim = v.SF / v.fs, sg = r.stress * k, w = W - 40;
        s += `<rect x="20" y="${H - 34}" width="${w}" height="8" rx="4" fill="var(--border)"/><rect x="20" y="${H - 34}" width="${(w * min(1, sg / max(lim, r.stress))).toFixed(1)}" height="8" rx="4" fill="${sg > lim ? 'var(--err)' : 'var(--accent)'}"/>` + `<line x1="${(20 + w * lim / max(lim, r.stress)).toFixed(1)}" x2="${(20 + w * lim / max(lim, r.stress)).toFixed(1)}" y1="${H - 40}" y2="${H - 20}" stroke="var(--ok)" stroke-width="3"/>`;
        return s + say(20, H - 44, `stress ${fq(sg, 'stress', 3)}`) + say(W - 20, H - 6, `allowable ${fq(lim, 'stress', 3)}`, 'end') + say(20, 22, `pressure ${fq(r.dP * k, 'stress', 3)}`);
      }
    },
    plate: {
      cap: v => `The plate tilts both ways up to ${fq(v.I || 30 * D2R, 'ang', 3)}. The refracted path is traced for this index; the plate thickness is not to scale.`,
      f(W, H, v, r, t) {
        const Im = v.I || 30 * D2R, I = Im * sin(2 * PI * t / 6), n = v.n, Ip = asin(sin(I) / n), th = min(90, W * .2), L = min(H * .36, 130), cx = W / 2, cy = H * .5;
        const N = [cos(I), sin(I)], T = [-sin(I), cos(I)], q = (a, b) => [cx + N[0] * a + T[0] * b, cy + N[1] * a + T[1] * b];
        const x1 = cx - th / 2 / cos(I), y0 = cy, dir = I - Ip, len = th / cos(Ip), x2 = x1 + len * cos(dir), y2 = y0 + len * sin(dir);
        let s = SKDEFS + SK.poly([q(-th / 2, -L), q(th / 2, -L), q(th / 2, L), q(-th / 2, L)], GLS);
        s += SK.line(x2, y0, W - 12, y0, THIN) + SK.line(12, y0, x1, y0, RAY) + SK.line(x1, y0, x2, y2, RAY) + SK.line(x2, y2, W - 12, y2, RAY);
        const lat = v.t * sin(I) * (1 - cos(I) / sqrt(n * n - sin(I) ** 2));
        return s + say(14, 22, `tilt ${fq(I, 'ang', 3)}`) + say(14, H - 12, `beam shift ${fq(lat, 'len', 3)}`);
      }
    },
    wedge: {
      cap: () => 'Two equal wedges turn in opposite directions. Each bends the beam by δ (thin arrows); their sum moves the spot along a straight line.',
      f(W, H, v, r, t) {
        const d = r.dev, b = 2 * PI * t / 9, R = min(W * .3, H * .34), cx = W / 2, cy = H * .5, a = R / 2, p1 = [cx + a * cos(b), cy - a * sin(b)], p2 = [cx + 2 * a * cos(b), cy];
        let s = SKDEFS + `<circle cx="${cx}" cy="${cy}" r="${R}" fill="var(--surface)" stroke="var(--border-strong)"/>` + SK.line(cx - R - 12, cy, cx + R + 12, cy, THIN) + SK.line(cx, cy - R - 12, cx, cy + R + 12, THIN);
        s += SK.line(cx - R, cy, cx + R, cy, 'stroke="var(--accent)" stroke-width="5" opacity=".25"');
        s += SK.line(cx, cy, p1[0], p1[1], 'stroke="var(--s3)" stroke-width="2.5"') + SK.line(p1[0], p1[1], p2[0], p2[1], 'stroke="var(--s5)" stroke-width="2.5"');
        s += `<circle cx="${p2[0].toFixed(1)}" cy="${p2[1]}" r="7" fill="var(--s2)" stroke="var(--surface)" stroke-width="2"/>`;
        return s + say(14, 22, `each wedge turned ±${Math.round(b / D2R % 360)}°`) + say(14, H - 12, `deviation ${fq(2 * d * cos(b), 'ang', 3)} of ±${fq(2 * d, 'ang', 3)}`);
      }
    },
    footprint: {
      cap: v => `The mirror tilts from square-on to your angle, ${fq(v.theta, 'ang', 3)} between beam and mirror, and the print stretches.`,
      f(W, H, v, r, t, calc) {
        const th = PI / 2 - (PI / 2 - v.theta) * swing(t, 6), q = calc({ ...v, theta: th }), cx = W * .3, cy = H * .44, k = min(2 * min(38, H * .12) / q.W, 2 * min(W * .23, H * .34) / calc(v).A), b = q.W * k / 2, ha = q.A / 2 * k, hb = q.B / 2 * k;
        const u = [cos(th), -sin(th)], L = ha + 10, bk = [sin(th) * 12, cos(th) * 12];
        const hit = y => cx + (cy - y) / Math.tan(th), clip = y => max(cx - L * abs(u[0]), min(cx + L * abs(u[0]), hit(y)));
        let s = SKDEFS + `<path d="M12,${cy - b}L${(th > 1.56 ? cx : clip(cy - b)).toFixed(1)},${cy - b}L${(th > 1.56 ? cx : clip(cy + b)).toFixed(1)},${cy + b}L12,${cy + b}Z" fill="var(--s2)" opacity=".28"/>`;
        const A = [cx - u[0] * L, cy - u[1] * L], B = [cx + u[0] * L, cy + u[1] * L];
        s += SK.poly([A, B, [B[0] + bk[0], B[1] + bk[1]], [A[0] + bk[0], A[1] + bk[1]]], GLS);
        const ex = W * .76;
        s += `<ellipse cx="${ex}" cy="${cy}" rx="${hb.toFixed(1)}" ry="${ha.toFixed(1)}" fill="var(--s2)" fill-opacity=".28" stroke="var(--s2)" stroke-width="2"/>`;
        return s + say(ex, cy + ha + 20, 'print on the mirror', 'middle') + say(14, 22, `beam to mirror ${fq(th, 'ang', 3)}`) + say(14, H - 12, `${fq(q.A, 'len', 3)} long, ${fq(q.B, 'len', 3)} wide`);
      }
    },
    porro: {
      cap: () => 'The field angle grows until the ray meets the first face too steeply. Past the critical angle light leaks out instead of reflecting.',
      f(W, H, v, r, t) {
        const I = 1.7 * r.I * swing(t, 7), Ip = asin(min(.99, sin(I) / v.n)), inc = PI / 4 - Ip, ok = inc >= r.Ic, x0 = W * .34, S = min(H * .33, W * .3), cy = H * .5;
        // hypotenuse on x = x0, apex to the right; both short faces at 45°
        const A = [x0, cy - S], B = [x0, cy + S], C = [x0 + S, cy], y0 = cy - S * .52, d = [cos(Ip), -sin(Ip)];
        const h1 = (y0 - A[1]) / (d[0] - d[1]), p1 = [x0 + d[0] * h1, y0 + d[1] * h1], d2 = [d[1], d[0]];       // reflect in the face y − x = const
        const h2 = (x0 + S + cy - p1[0] - p1[1]) / (d2[0] + d2[1]), p2 = [p1[0] + d2[0] * h2, p1[1] + d2[1] * h2], d3 = [-d2[1], -d2[0]];
        const h3 = (x0 - p2[0]) / d3[0], p3 = [x0, p2[1] + d3[1] * h3], out = [-cos(I), sin(I) * Math.sign(d3[1] || 1)];
        const weak = ok ? RAY : 'stroke="var(--s2)" stroke-width="2" opacity=".3"';
        let s = SKDEFS + SK.poly([A, C, B], GLS) + SK.line(14, y0 + Math.tan(I) * (x0 - 14), x0, y0, RAY) + SK.line(x0, y0, p1[0], p1[1], RAY) + SK.line(p1[0], p1[1], p2[0], p2[1], weak) + SK.line(p2[0], p2[1], p3[0], p3[1], weak) + SK.line(p3[0], p3[1], p3[0] + out[0] * (x0 - 14), p3[1] + out[1] * (x0 - 14), weak);
        if (!ok) { const e = asin(min(1, v.n * sin(inc))), a = -PI / 4 + e, L = min(W - p1[0] - 14, 90); s += SK.line(p1[0], p1[1], p1[0] + L * cos(a), p1[1] + L * sin(a), 'stroke="var(--err)" stroke-width="2.5"'); }
        return s + say(14, 22, `field angle in air ${fq(I, 'ang', 3)}`) + say(14, H - 30, `on the face ${fq(inc, 'ang', 3)}, critical ${fq(r.Ic, 'ang', 3)}`) + say(14, H - 12, ok ? 'total reflection' : 'light leaks out', 'start', ok ? 'var(--ok)' : 'var(--err)');
      }
    },
    radial: {
      cap: () => 'The temperature swings between your two limits. The gap is greatly exaggerated; arrows appear when the cell squeezes the glass.',
      f(W, H, v, r, t) {
        const k = swing(t + 3.5, 7), T = v.Tmin + (v.Tmax - v.Tmin) * k, da = v.aM - v.aG, dT = T - v.TA, gap = v.dr + da * v.DG / 2 * dT, sR = max(0, -r.K4 * (dT + 2 * v.dr / (v.DG * da || 1e-30)));
        const cx = W * .56, cy = H * .47, R = min(W * .25, H * .3), top = max(abs(r.gapTot), 1e-12), g = max(0, min(1, gap / top)) * 20, rc = R + g;
        let s = SKDEFS + `<path fill-rule="evenodd" d="M${cx - rc - 16},${cy}a${rc + 16},${rc + 16} 0 1 0 ${2 * rc + 32},0a${rc + 16},${rc + 16} 0 1 0 ${-2 * rc - 32},0ZM${cx - rc},${cy}a${rc},${rc} 0 1 0 ${2 * rc},0a${rc},${rc} 0 1 0 ${-2 * rc},0Z" ${MET}/><circle cx="${cx}" cy="${cy}" r="${R}" ${GLS}/>`;
        const q = r.sR > 0 ? min(1, sR / r.sR) : 0;
        if (q > .04) for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; s += SK.force(cx + R * cos(a), cy + R * sin(a), cx + (R - 12 - 34 * q) * cos(a), cy + (R - 12 - 34 * q) * sin(a), ''); }
        s += thermo(26, 40, H * .5, k, '') + say(14, 24, fq(T, 'temp', 3));
        return s + say(14, H - 12, gap > 0 ? `radial gap ${fq(gap, 'slen', 3)}` : `glass squeezed at ${fq(sR, 'stress', 3)}`, 'start', gap > 0 ? '' : 'var(--accent)');
      }
    },
    k3: {
      cap: () => 'The cell (hatched) outgrows the glass as it warms. Growth is greatly exaggerated; the bar shows the preload that is left.',
      f(W, H, v, r, t) {
        const k = swing(t, 7), T = v.Tmin + (v.Tmax - v.Tmin) * k, Pt = v.PA + r.K3 * (T - v.TA), Pl = max(0, Pt), Pm = max(v.PA + r.K3 * (v.Tmin - v.TA), v.PA + r.K3 * (v.Tmax - v.TA), v.PA);
        const loss = Pt < 0 ? min(1, Pt / min(v.PA + r.K3 * (v.Tmax - v.TA), -1e-9)) : 0, gp = 12 * loss, x0 = 64, wL = min(120, W * .32), y0 = 60, hh = H * .5, cy = y0 + hh / 2, xl = x0 + 24, xr = xl + wL;
        let s = SKDEFS + `<rect x="${x0}" y="${y0 - 18}" width="${wL + 48 + gp}" height="18" ${MET}/><rect x="${x0}" y="${y0 + hh}" width="${wL + 48 + gp}" height="18" ${MET}/>`;
        for (const y of [y0, y0 + hh - 26]) s += `<rect x="${x0}" y="${y}" width="24" height="26" ${MET}/><rect x="${(xr + gp).toFixed(1)}" y="${y}" width="24" height="26" ${MET}/>`;
        const jig = loss > 0 ? 3 * loss * sin(t * 21) : 0, a = xl + gp / 2 + jig, b = xr + gp / 2 + jig;
        s += `<path d="M${(a).toFixed(1)},${y0 + 5}Q${(a - 20).toFixed(1)},${cy} ${a.toFixed(1)},${y0 + hh - 5}L${b.toFixed(1)},${y0 + hh - 5}Q${(b + 20).toFixed(1)},${cy} ${b.toFixed(1)},${y0 + 5}Z" ${GLS}/>`;
        const bx = W - 44, bh = hh, f = Pm > 0 ? Pl / Pm : 0;
        s += `<rect x="${bx}" y="${y0}" width="18" height="${bh}" rx="4" fill="var(--border)"/><rect x="${bx}" y="${(y0 + bh * (1 - f)).toFixed(1)}" width="18" height="${(bh * f).toFixed(1)}" rx="4" fill="var(--accent)"/>` + say(bx + 9, y0 - 8, 'preload', 'middle') + thermo(26, y0, hh - 20, k, '');
        return s + say(14, 22, fq(T, 'temp', 3)) + say(14, H - 12, Pt > 0 ? `preload ${fq(Pl, 'force', 3)}` : 'preload lost: the lens can rattle', 'start', Pt > 0 ? '' : 'var(--err)');
      }
    },
    athermal: {
      cap: (v) => `Temperature swings by ±${fq(v.dT, 'dtemp', 3)}. Barrel growth and focus shift are exaggerated by the same factor, so their difference is true to scale.`,
      f(W, H, v, r, t) {
        const s1 = sin(2 * PI * t / 7), big = max(abs(r.dL), abs(r.df), 1e-15), k = 24 / big, x0 = 58, x1 = W - 74, cy = H * .48, h = min(62, H * .2), xb = x1 + r.dL * k * s1, xf = x1 + r.df * k * s1;
        let s = SKDEFS + SK.axis(12, W - 12, cy) + `<rect x="${x0 - 10}" y="${cy - h - 22}" width="${(xb - x0 + 16).toFixed(1)}" height="12" ${MET}/><rect x="${x0 - 10}" y="${cy + h + 10}" width="${(xb - x0 + 16).toFixed(1)}" height="12" ${MET}/>`;
        const pos = xf > x0 + 10;
        for (const g of [-1, -.5, .5, 1]) { const y = cy + g * h * .86, ye = cy + g * h * .86 * (1 - (xb - x0) / (xf - x0)); s += SK.line(10, y, x0, y, RAY) + (pos ? SK.line(x0, y, xb, ye, RAY) : ''); }
        s += `<path d="M${x0},${cy - h}Q${x0 + 15},${cy} ${x0},${cy + h}Q${x0 - 15},${cy} ${x0},${cy - h}Z" ${GLS}/><rect x="${xb.toFixed(1)}" y="${cy - h - 8}" width="6" height="${2 * h + 16}" fill="var(--text)"/>`;
        s += `<circle cx="${xf.toFixed(1)}" cy="${cy}" r="5" fill="var(--s2)" stroke="var(--surface)" stroke-width="1.5"/>` + say(x1, cy - h - 30, 'detector', 'middle');
        return s + say(14, 22, `${s1 >= 0 ? '+' : '−'}${fq(abs(v.dT * s1), 'dtemp', 2)}`, 'start', s1 >= 0 ? 'var(--s2)' : 'var(--s1)') + say(14, H - 12, `defocus ${fq(r.defocus * s1, 'slen', 3)}`);
      }
    },
    barrel: {
      cap: (v, r) => `Gravity is switched on at once. The load swings to nearly twice its resting droop, then rings at ${fq(r.fnTot, 'hz', 3)} (slowed down, exaggerated, with assumed damping).`,
      f(W, H, v, r, t) {
        const u = t % 8, q = u < .8 ? 0 : 1 - Math.exp(-(u - .8) * .75) * cos(2 * PI * 1.15 * (u - .8)), D = 26, x = 58, L = W - 130, y = H * .4, T = tube(x, y, L, 34, 0, z => D * q * z * z * (3 - z) / 2);
        let s = SKDEFS + `<rect x="${x - 26}" y="${y - 60}" width="26" height="120" ${MET}/>` + SK.line(x, y, x + L, y, THIN) + SK.poly(T.top.concat(T.bot.slice().reverse()), 'fill="var(--surface)" stroke="var(--text)" stroke-width="2"') + P(T.mid, THIN);
        const e = T.mid[24], a = 1.5 * D * q / L; s += `<g transform="translate(${e[0].toFixed(1)} ${e[1].toFixed(1)}) rotate(${(a / D2R).toFixed(2)})"><rect x="-3" y="-24" width="24" height="48" rx="5" ${GLS}/></g>`;
        if (u >= .8) s += SK.gravity(e[0] + 44, y - 10, 34);
        s += SK.line(x + L + 24, y + D, x + L + 36, y + D, 'stroke="var(--ok)" stroke-width="2"');
        return s + say(14, 22, u < .8 ? 'no gravity' : 'gravity on') + say(14, H - 30, `droop now ${fq(r.dTot * q, 'slen', 3)}`) + say(14, H - 12, `at rest ${fq(r.dTot, 'slen', 3)}`, 'start', 'var(--ok)');
      }
    },
    serrurier: {
      cap: (v, r) => 'The telescope moves from zenith to horizon and both ends sag. Equal drops keep the rings facing each other on a common axis; the strut areas you enter decide it.',
      f(W, H, v, r, t) {
        const e = PI / 2 * (1 - swing(t, 8)), c = cos(e), big = max(abs(r.dA), abs(r.dB), 1e-15) / max(cos(v.el), .02), dA = r.dA / max(cos(v.el), .02), dB = r.dB / max(cos(v.el), .02), k = 24 / big * c;
        const S = min(W * .42, H * .4), tot = max(v.LA, v.LB), lA = S * v.LA / tot, lB = S * v.LB / tot, cx = W / 2, cy = H * .5, b = 22, u = [c, -sin(e)], p = [sin(e), c];
        const Q = (a, d) => [cx + u[0] * a + p[0] * d, cy + u[1] * a + p[1] * d], ends = [[-lA, dA * k], [lB, dB * k]];
        let s = SKDEFS + SK.line(...Q(-S * 1.08, 0), ...Q(S * 1.08, 0), THIN);
        for (const [a, d] of ends) { const g = Math.sign(a) * 16; for (const z of [-1, 1]) s += SK.line(...Q(g, z * b), ...Q(a, d), 'stroke="var(--accent)" stroke-width="3"'); s += SK.line(...Q(a, d - 20), ...Q(a, d + 20), 'stroke="var(--text)" stroke-width="5"'); }
        s += SK.poly([Q(-16, -b), Q(16, -b), Q(16, b), Q(-16, b)], MET) + SK.line(...Q(...ends[0]), ...Q(...ends[1]), 'stroke="var(--s2)" stroke-width="2"');
        const eq = abs(r.dA - r.dB) < .03 * max(r.dA, r.dB);
        return s + SK.gravity(W - 28, 16, 28) + say(14, 22, `elevation ${Math.round(e / D2R)}°`) + say(14, H - 30, `A drops ${fq(dA * c, 'slen', 3)}, B drops ${fq(dB * c, 'slen', 3)}`) + say(14, H - 12, eq ? 'equal: the optics stay on axis' : 'unequal: the optical axis tilts', 'start', eq ? 'var(--ok)' : 'var(--err)');
      }
    },
    cweight: {
      cap: () => 'The tube moves from zenith to horizon. Solid: with the counterweight. Dashed: the droop without it. Both are exaggerated by the same factor.',
      f(W, H, v, r, t) {
        const e = PI / 2 * (1 - swing(t, 8)), g0 = max(cos(v.el), .02), c = cos(e), L = min(W - 130, H * .66), x = 84, y = H * .8, k = 34 / max(r.tip / g0, 1e-15);
        const at = j => z => { const q = r.prof[Math.round(z * (r.prof.length - 1))]; return q[j] / g0 * c * k; }, A = tube(x, y, L, 22, e, at(2)), B = tube(x, y, L, 22, e, at(1));
        const u = A.u, p = A.p, cwl = 40, m = [x - u[0] * cwl, y - u[1] * cwl];
        let s = SKDEFS + P(B.top, 'stroke="var(--text-3)" stroke-width="1.5" stroke-dasharray="6 4"') + P(B.bot, 'stroke="var(--text-3)" stroke-width="1.5" stroke-dasharray="6 4"') + SK.poly(A.top.concat(A.bot.slice().reverse()), 'fill="var(--surface)" stroke="var(--text)" stroke-width="2"');
        s += SK.line(x, y, m[0], m[1], 'stroke="var(--text)" stroke-width="4"') + `<rect x="${(m[0] - 13).toFixed(1)}" y="${(m[1] - 13).toFixed(1)}" width="26" height="26" ${MET}/><circle cx="${x}" cy="${y}" r="6" fill="var(--surface)" stroke="var(--text)" stroke-width="2"/>`;
        const o = A.mid[24]; s += SK.line(o[0] - p[0] * 15, o[1] - p[1] * 15, o[0] + p[0] * 15, o[1] + p[1] * 15, 'stroke="var(--accent)" stroke-width="5"');
        return s + say(14, 22, `elevation ${Math.round(e / D2R)}°`) + say(14, 42, `without: ${fq(r.tip / g0 * c, 'slen', 3)}`, 'start', 'var(--text-3)') + say(14, 62, 'with: tip droop cancelled', 'start', 'var(--ok)');
      }
    },
    hinge: {
      cap: (v) => `The hinge turns by ±${fq(v.psi, 'ang', 3)}, drawn larger than life. The thin bridge between the holes does all the bending.`,
      f(W, H, v, r, t) {
        const q = sin(2 * PI * t / 4), a = .2 * q, cx = W / 2, cy = H * .48, R = min(W * .11, H * .15), g = 5, L = W * .32, hh = 2 * R + g;
        const half = sg => { const pts = [[0, -g], ...Array.from({ length: 13 }, (_, i) => { const b = PI / 2 * (1 - i / 12); return [sg * R * cos(b), -g - R + R * sin(b)]; }), [sg * R, -hh], [sg * L, -hh], [sg * L, hh], [sg * R, hh], ...Array.from({ length: 13 }, (_, i) => { const b = PI / 2 * i / 12; return [sg * R * cos(b), g + R - R * sin(b)]; }), [0, g]]; return pts; };
        let s = SKDEFS + SK.poly(half(-1).map(p => [cx + p[0], cy + p[1]]), MET) + SK.poly(half(1).map(([x, y]) => [cx + x * cos(a) - y * sin(a), cy + x * sin(a) + y * cos(a)]), MET);
        s += `<circle cx="${cx}" cy="${cy}" r="${(5 + 5 * abs(q)).toFixed(1)}" fill="var(--s2)" opacity="${(.25 + .65 * abs(q)).toFixed(2)}"/>`;
        return s + say(14, 22, `rotation ${fq(v.psi * q, 'ang', 2)}`) + say(14, H - 30, `torque ${fq(r.T * abs(q), 'torque', 3)}`) + say(14, H - 12, `stress in the bridge ${fq(r.s * abs(q), 'stress', 3)}`, 'start', r.s > v.Sy ? 'var(--err)' : '');
      }
    },
    leaf: {
      cap: (v, r) => `The same force pushes one strip two ways. Across the leaf it bends easily; in its own plane it is ${fq(r.Cs / r.Cout, 'none', 3)} times stiffer.`,
      f(W, H, v, r, t) {
        const q = sin(2 * PI * t / 4), top = 46, gy = H * .74, L = gy - top - 14, D = 34 * q, x1 = W * .22, x2 = W * .68, m = 34 * q * r.Cout / r.Cs, w = min(74, W * .2);
        const bend = d => Array.from({ length: 21 }, (_, i) => { const z = i / 20; return [d * z * z * (3 - z) / 2, gy - L * z]; });
        let s = SKDEFS + SK.ground(x1 - 46, x1 + 46, gy) + SK.ground(x2 - w / 2 - 14, x2 + w / 2 + 14, gy);
        s += P(bend(D).map(p => [x1 + p[0], p[1]]), 'stroke="var(--accent)" stroke-width="5"');
        const b = bend(m); s += SK.poly(b.map(p => [x2 - w / 2 + p[0], p[1]]).concat(b.slice().reverse().map(p => [x2 + w / 2 + p[0], p[1]])), 'fill="var(--accent)" fill-opacity=".35" stroke="var(--accent)" stroke-width="2"');
        const y = gy - L + 6, sg = q >= 0 ? 1 : -1, A = 8 + 22 * abs(q);
        if (abs(q) > .1) s += SK.force(x1 + D + sg * 8, y, x1 + D + sg * (8 + A), y, '') + SK.force(x2 + sg * (w / 2 + 6), y, x2 + sg * (w / 2 + 6 + A), y, '');
        return s + say(x1, 22, 'edge view', 'middle') + say(x2, 22, 'face view', 'middle') + say(x1, H - 14, fq(r.Cout, 'stiff', 3), 'middle') + say(x2, H - 14, fq(r.Cs, 'stiff', 3), 'middle');
      }
    }
  };
}
if (typeof module !== 'undefined') module.exports = { makeMotion };
