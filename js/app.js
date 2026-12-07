{
/* ---------- units ---------- */
const IN = 0.0254, LBF = 4.4482216, PSI = 6894.757, LB = 0.45359237;
const UNITS = {
  len: { SI: ['mm', 1e-3], US: ['in', IN] },
  slen: { SI: ['µm', 1e-6], US: ['µin', 2.54e-8] },
  force: { SI: ['N', 1], US: ['lbf', LBF] },
  stress: { SI: ['MPa', 1e6], US: ['psi', PSI] },
  mod: { SI: ['GPa', 1e9], US: ['Mpsi', PSI * 1e6] },
  mass: { SI: ['kg', 1], US: ['lb', LB] },
  dens: { SI: ['g/cm³', 1000], US: ['lb/in³', 27679.9] },
  cte: { SI: ['ppm/K', 1e-6], US: ['ppm/°F', 1.8e-6] },
  temp: { SI: ['°C', 1, 0], US: ['°F', 5 / 9, -160 / 9] },
  dtemp: { SI: ['K', 1], US: ['°F', 5 / 9] },
  torque: { SI: ['N·m', 1], US: ['lbf·in', LBF * IN] },
  stiff: { SI: ['N/m', 1], US: ['lbf/in', LBF / IN] },
  k3: { SI: ['N/K', 1], US: ['lbf/°F', LBF * 1.8] },
  area: { SI: ['mm²', 1e-6], US: ['in²', IN * IN] },
  vol: { SI: ['cm³', 1e-6], US: ['in³', IN ** 3] },
  lin: { SI: ['N/mm', 1000], US: ['lbf/in', LBF / IN] },
  compl: { SI: ['1/MPa', 1e-6], US: ['in²/lbf', 1 / PSI] },
  pitch: { SI: ['threads/mm', 1000], US: ['TPI', 1 / IN] },
  ang: { SI: ['°', Math.PI / 180] }, hz: { SI: ['Hz', 1] }, g: { SI: ['g', 1] }, psd: { SI: ['g²/Hz', 1] },
  none: { SI: ['', 1] }, pct: { SI: ['%', 0.01] }, waves: { SI: ['waves', 1] }
};
let SYS = 'SI';
const U = q => (UNITS[q][SYS] || UNITS[q].SI);
const toDisp = (x, q) => { const u = U(q); return (x - (u[2] || 0)) / u[1]; };
const toSI = (x, q) => { const u = U(q); return x * u[1] + (u[2] || 0); };
const sup = e => String(e).split('').map(c => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]).join('');
function nf(x, p = 4) {
  if (x == null || !isFinite(x)) return x === Infinity ? '∞' : '—';
  const a = Math.abs(x);
  if (a === 0) return '0';
  if (a >= 1e6 || a < 1e-3) { const e = Math.floor(Math.log10(a)); return (x / 10 ** e).toFixed(p - 1).replace(/\.?0+$/, '') + '×10' + sup(e); }
  if (a >= 10 ** p) return Math.round(x).toLocaleString('en-US');
  return String(+x.toPrecision(p));
}
const fq = (x, q, p) => nf(toDisp(x, q), p) + (U(q)[0] ? ' ' + U(q)[0] : '');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const G0 = OMC.G0, D2R = OMC.D2R;

/* ---------- materials ---------- */
const FC = { E: 1e9, a: 1e-6, rho: 1000, S: 1e6, J: 1e6, s0: 1e6, A0: 1e-6, nd: 1, nu: 1, m: 1, k: 1 };
const SRC = { mat: () => MATERIALS, adh: () => ADHESIVES, ela: () => ELASTOMERS, wb: () => WEIBULL };
const GLASS = ['Optical glass (Schott)', 'IR & crystal optics', 'Mirror substrate'];
const METAL = ['Metal'];

/* ---------- chart helpers ---------- */
function niceTicks(a, b, n = 5) {
  const span = b - a, st0 = 10 ** Math.floor(Math.log10(span / n)), m = span / n / st0;
  const st = st0 * (m >= 5 ? 10 : m >= 2 ? 5 : m >= 1.5 ? 2 : 1), out = [];
  for (let t = Math.ceil(a / st) * st; t <= b + st * 1e-9; t += st) out.push(+t.toPrecision(10));
  return out;
}
function frame(W, H, o) {
  const M = { l: 62, r: 18, t: 16, b: 42 };
  const lx = v => o.logx ? Math.log10(v) : v, ly = v => o.logy ? Math.log10(v) : v;
  const [x0, x1, y0, y1] = [lx(o.x[0]), lx(o.x[1]), ly(o.y[0]), ly(o.y[1])];
  const X = v => M.l + (lx(v) - x0) / (x1 - x0) * (W - M.l - M.r);
  const Y = v => H - M.b - (ly(v) - y0) / (y1 - y0) * (H - M.t - M.b);
  const narrow = W < 520;
  let xt = o.logx ? [] : niceTicks(o.x[0], o.x[1], narrow ? 3 : 6), yt = o.logy ? [] : niceTicks(o.y[0], o.y[1], 5);
  if (o.logx) for (let e = Math.ceil(x0); e <= x1; e++) xt.push(10 ** e);
  if (o.logy) for (let e = Math.ceil(y0); e <= y1; e++) yt.push(10 ** e);
  let s = '';
  for (const t of yt) s += `<line x1="${M.l}" x2="${W - M.r}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--border)"/><text x="${M.l - 8}" y="${Y(t) + 4}" text-anchor="end">${nf(t, 3)}</text>`;
  for (const t of xt) s += `<line y1="${M.t}" y2="${H - M.b}" x1="${X(t)}" x2="${X(t)}" stroke="var(--border)"/><text x="${X(t)}" y="${H - M.b + 18}" text-anchor="middle">${nf(t, 3)}</text>`;
  s += `<line x1="${M.l}" x2="${W - M.r}" y1="${H - M.b}" y2="${H - M.b}" stroke="var(--text)"/><line x1="${M.l}" x2="${M.l}" y1="${M.t}" y2="${H - M.b}" stroke="var(--text)"/>`;
  s += `<text x="${(M.l + W - M.r) / 2}" y="${H - 6}" text-anchor="middle">${esc(o.xl)}</text>`;
  s += `<text transform="translate(14 ${(M.t + H - M.b) / 2}) rotate(-90)" text-anchor="middle">${esc(o.yl)}</text>`;
  return { X, Y, s, M };
}
const path = (pts, X, Y) => 'M' + pts.map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('L');
function hbars(W, H, items, unitq, limit) {
  // Narrow figures (phones): label above each bar instead of to its left.
  const narrow = W < 460;
  const M = { l: narrow ? 14 : Math.min(190, W * 0.38), r: 90 }, rowH = Math.min(narrow ? 58 : 46, (H - 30) / items.length);
  const max = Math.max(...items.map(i => i[1]), limit ? limit[1] : 0) * 1.05 || 1;
  let s = '';
  items.forEach(([lab, v, hot], i) => {
    const y = 18 + i * rowH, w = Math.max(1, v / max * (W - M.l - M.r));
    const by = narrow ? y + rowH * 0.36 : y + rowH * 0.18, bh = narrow ? rowH * 0.5 : rowH * 0.64;
    s += narrow ? `<text x="${M.l}" y="${y + rowH * 0.28}">${esc(lab)}</text>` : `<text x="${M.l - 10}" y="${y + rowH / 2 + 4}" text-anchor="end">${esc(lab)}</text>`;
    s += `<rect x="${M.l}" y="${by}" width="${w}" height="${bh}" fill="${hot ? 'var(--accent)' : 'var(--text)'}" opacity="${hot ? 1 : 0.75}"/>`;
    s += `<text x="${M.l + w + 8}" y="${by + bh / 2 + 4}">${esc(fq(v, unitq, 3))}</text>`;
  });
  if (limit) {
    const x = M.l + limit[1] / max * (W - M.l - M.r);
    s += `<line x1="${x}" x2="${x}" y1="10" y2="${18 + items.length * rowH}" stroke="var(--ok)" stroke-width="2" stroke-dasharray="6 4"/><text x="${x + 6}" y="${H - 8}" fill="var(--ok)">${esc(limit[0])}</text>`;
  }
  return s;
}
/* lens cross-section, optical axis horizontal */
function lensSVG(W, H, L, marks = {}) {
  const a = L.D / 2, N = 60, P1 = [], P2 = [];
  for (let i = 0; i <= N; i++) { const r = -a + 2 * a * i / N; P1.push([OMC.sag(L.R1, Math.abs(r)), r]); P2.push([L.tc + OMC.sag(L.R2, Math.abs(r)), r]); }
  const zs = P1.concat(P2).map(p => p[0]), zmin = Math.min(...zs), zmax = Math.max(...zs);
  const k = Math.min((W - 120) / (zmax - zmin || 1), (H - 70) / (2 * a));
  const cx = W / 2 - (zmin + zmax) / 2 * k, cy = H / 2;
  const X = z => cx + z * k, Y = r => cy - r * k;
  let s = `<line x1="16" x2="${W - 16}" y1="${cy}" y2="${cy}" stroke="var(--text-3)" stroke-dasharray="10 4 2 4"/>`;
  s += `<path d="${path(P1, X, Y)}L${P2.reverse().map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('L')}Z" fill="var(--glass)" stroke="var(--text)" stroke-width="2"/>`;
  if (marks.cg != null) s += `<circle cx="${X(marks.cg)}" cy="${cy}" r="7" fill="var(--surface)" stroke="var(--accent)" stroke-width="2.5"/><path d="M${X(marks.cg)},${cy - 7}A7,7 0 0 1 ${X(marks.cg) + 7},${cy}L${X(marks.cg)},${cy}Z M${X(marks.cg)},${cy + 7}A7,7 0 0 1 ${X(marks.cg) - 7},${cy}L${X(marks.cg)},${cy}Z" fill="var(--accent)"/><text x="${X(marks.cg) + 12}" y="${cy - 12}">CG</text>`;
  for (const c of marks.contacts || []) {
    const z = c.side === 1 ? OMC.sag(L.R1, Math.abs(c.y)) : L.tc + OMC.sag(L.R2, Math.abs(c.y));
    const dir = c.side === 1 ? -1 : 1;
    s += `<path d="M${X(z) + dir * 34},${Y(c.y)}L${X(z) + dir * 6},${Y(c.y)}" stroke="var(--accent)" stroke-width="3" marker-end="url(#ah)"/>`;
  }
  s += `<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10Z" fill="var(--accent)"/></marker></defs>`;
  s += `<text x="${Math.min(X(0), X(OMC.sag(L.R1, a))) - 10}" y="${H - 12}" text-anchor="end">surface 1</text><text x="${Math.max(X(L.tc), X(L.tc + OMC.sag(L.R2, a))) + 10}" y="${H - 12}">surface 2</text>`;
  return s;
}

/* ---------- calculator definitions (all values SI) ---------- */
const mm = 1e-3, MPa = 1e6, GPa = 1e9, ppm = 1e-6;
const CALCS = [
{ id: 'materials', group: 'Materials', title: 'Materials library', lib: true,
  ref: 'Vol. 1 Tables 3.2, 3.12, 3.17, 6.1 · figures of merit Sec. 3.3' },

{ id: 'vibration', group: 'Environment', title: 'Random vibration response', ref: 'Vol. 1 Sec. 2.2.4, Eqs. 2.1–2.2 (Miles equation)',
  intro: 'Single-degree-of-freedom estimate of how hard a mounted optic is shaken by a flat random-vibration input. Design to the 3σ level.',
  inputs: [{ h: 'Mounted optic' }, { id: 'm', label: 'Moving mass', q: 'mass', def: 2 }, { id: 'k', label: 'Mount stiffness', q: 'stiff', def: 1.5e5 },
    { id: 'zeta', label: 'Damping ratio ζ', q: 'none', def: 0.05, note: 'Q = 1/(2ζ)' }, { h: 'Input spectrum' }, { id: 'psd', label: 'Input PSD (flat)', q: 'psd', def: 0.1 }],
  example: { label: 'Design Example 2.1', vals: { m: 2, k: 1.5e5, zeta: 0.05, psd: 0.1 }, book: [['rms response', 8.3, 'g'], ['natural frequency', 43.6, 'hz']] },
  compute: v => OMC.miles(v),
  hero: r => ['3σ design acceleration', r.s3, 'g'],
  results: r => [['Natural frequency fN', r.fn, 'hz'], ['Amplification Q', r.Q, 'none'], ['rms acceleration (1σ)', r.sig, 'g'], ['3σ acceleration', r.s3, 'g'], ['rms displacement', r.xrms, 'slen'], ['3σ displacement', r.x3, 'slen']],
  flags: r => r.fn < 20 ? [['Natural frequency under 20 Hz: check that the input spectrum actually covers fN.', false]] : [],
  draw(W, H, v, r) {
    const f = [], z = v.zeta; let ymax = 0;
    for (let i = 0; i <= 200; i++) { const fr = 10 ** (0.7 + i / 200 * 2.6), q = fr / r.fn, T = Math.sqrt((1 + (2 * z * q) ** 2) / ((1 - q * q) ** 2 + (2 * z * q) ** 2)); f.push([fr, T]); ymax = Math.max(ymax, T); }
    const F = frame(W, H, { x: [5, 2000], y: [0.01, 10 ** Math.ceil(Math.log10(ymax))], logx: true, logy: true, xl: 'Frequency (Hz)', yl: 'Transmissibility' });
    return F.s + `<path d="${path(f, F.X, F.Y)}" fill="none" stroke="var(--accent)" stroke-width="2.5"/><line x1="${F.X(r.fn)}" x2="${F.X(r.fn)}" y1="${F.M.t}" y2="${H - F.M.b}" stroke="var(--text)" stroke-dasharray="4 4"/><text x="${F.X(r.fn) + 8}" y="${F.M.t + 16}">fN = ${nf(r.fn, 3)} Hz, Q = ${nf(r.Q, 3)}</text>`;
  },
  method: ['fN = (1/2π)·√(k/m)  (Eq. 2.1)', 'σ = √(π·fN·PSD / (4ζ)) = √((π/2)·fN·Q·PSD)  (Eq. 2.2)', 'Design to 3σ; displacement = σ·g/(2πfN)²'],
  notes: ['Assumes a flat PSD across fN and a single dominant mode.'] },

{ id: 'lens-weight', group: 'Lens mounting', title: 'Lens weight and centre of gravity', ref: 'Vol. 1 Sec. 4.3, Eqs. 4.1–4.9',
  intro: 'Volume, mass and axial CG of a singlet with spherical or flat surfaces, integrated exactly over the aperture.',
  inputs: [{ mat: 'mat', label: 'Lens material', cats: GLASS, map: { rho: 'rho' } }, { h: 'Geometry' },
    { id: 'D', label: 'Diameter', q: 'len', def: 50.8 * mm }, { id: 'tc', label: 'Centre thickness', q: 'len', def: 12.7 * mm },
    { id: 'R1', label: 'Radius R1', q: 'len', def: 76.2 * mm, note: '0 = flat; + when centre is to the right' }, { id: 'R2', label: 'Radius R2', q: 'len', def: -114.3 * mm },
    { id: 'rho', label: 'Density', q: 'dens', def: 2519 }],
  example: { label: 'Design Example 4.1', vals: { D: 50.8 * mm, tc: 12.7 * mm, R1: 76.2 * mm, R2: -114.3 * mm, rho: 2519 }, book: [['weight', 0.102 * LB, 'mass']] },
  compute: v => OMC.lensMass(v),
  hero: r => ['Lens mass', r.m, 'mass'],
  results: r => [['Weight', r.W, 'force'], ['Volume', r.V, 'vol'], ['CG from vertex of surface 1', r.xcg, 'len'], ['Edge thickness', r.te, 'len'], ['Sag of surface 1 at rim', r.s1, 'len'], ['Sag of surface 2 at rim', r.s2, 'len']],
  flags: r => r.warn ? [[r.warn, false]] : r.te < 0.0005 ? [['Edge thickness under 0.5 mm is hard to make and to mount.', false]] : [],
  draw: (W, H, v, r) => lensSVG(W, H, v, { cg: r.xcg }),
  method: ['Sag S = R − √(R² − (D/2)²) per surface (Eq. 4.2)', 'Volume and moment integrated ring by ring over the aperture: equivalent to the cap + disk sums of Eqs. 4.3–4.8', 'CG = Σ(xᵢWᵢ)/W, measured from the vertex of surface 1 (Eq. 4.9)'],
  notes: ['Bevels and flats on the rim are not modelled; they usually change the mass by a few percent.'] },

{ id: 'preload', group: 'Lens mounting', title: 'Axial preload to hold a lens', ref: 'Vol. 1 Sec. 4.6.1, Eqs. 4.10b, 4.11, 4.12',
  intro: 'Preload needed so the lens does not move axially, or slide sideways on its curved seats, under the worst acceleration.',
  inputs: [{ h: 'Lens and loads' }, { id: 'm', label: 'Lens mass', q: 'mass', def: 0.102 * LB }, { id: 'aAx', label: 'Axial acceleration', q: 'g', def: 20 },
    { id: 'aRad', label: 'Radial acceleration', q: 'g', def: 20 }, { id: 'fs', label: 'Safety factor (axial)', q: 'none', def: 2 }, { id: 'mu', label: 'Friction coefficient μ', q: 'none', def: 0.2 },
    { h: 'Seats (sign convention of Fig. 4.27)' }, { id: 'R1', label: 'Radius R1', q: 'len', def: 76.2 * mm }, { id: 'R2', label: 'Radius R2', q: 'len', def: -114.3 * mm },
    { id: 'y1', label: 'Contact height y1', q: 'len', def: -22.86 * mm }, { id: 'y2', label: 'Contact height y2', q: 'len', def: -22.86 * mm }],
  example: { label: 'Design Example 4.7', vals: { m: 0.102 * LB, aAx: 20, aRad: 20, fs: 2, mu: 0.2, R1: 76.2 * mm, R2: -114.3 * mm, y1: -22.86 * mm, y2: -22.86 * mm }, book: [['P_R', 7.803 * LBF, 'force']] },
  compute: v => OMC.lensPreload({ ...v, W: v.m * G0 }),
  hero: r => ['Required preload', r.P, 'force'],
  results: r => [['Axial case: W·a·fS', r.Pax, 'force'], ['Radial case: (W·a/μ)·cos²θ', r.Prad, 'force'], ['θ1', r.th1, 'ang'], ['θ2', r.th2, 'ang'], ['θ = −θ1 + θ2', r.th, 'ang']],
  flags: r => [[`The ${r.governs} acceleration governs.`, true]],
  draw(W, H, v) {
    const ya = Math.max(Math.abs(v.y1), Math.abs(v.y2)) * 1.25;
    let D = Math.max(2 * ya, 1e-3); for (const R of [v.R1, v.R2]) if (R) D = Math.min(D, 1.98 * Math.abs(R));
    const s1 = OMC.sag(v.R1, D / 2), s2 = OMC.sag(v.R2, D / 2);
    const tc = Math.max(0, s1 - s2) + 0.12 * D;
    return lensSVG(W, H, { D, tc, R1: v.R1, R2: v.R2 }, { contacts: [{ side: 1, y: v.y1 }, { side: 2, y: v.y2 }] });
  },
  method: ['Axial: P = W·aG·fS (Eq. 4.10b)', 'Radial: P_R = (W·aG/μ)·cos²θ (Eq. 4.11)', 'θ1 = asin(y1/R1), θ2 = asin(y2/R2), θ = −θ1 + θ2 (Eq. 4.12a–c)'],
  notes: ['Heights are signed: negative below the axis. Seats that resist the same downward motion sit on opposite sides for a meniscus (see Design Example 4.6).', 'Add the preload lost at high temperature (Preload vs temperature calculator).'] },

{ id: 'retainer', group: 'Lens mounting', title: 'Threaded retaining ring', ref: 'Vol. 1 Sec. 4.6.2, Eqs. 4.13–4.18',
  intro: 'Torque to reach a preload, and the finest thread that will carry the highest preload without yielding.',
  inputs: [{ h: 'Preload and thread' }, { id: 'P', label: 'Preload at assembly', q: 'force', def: 12.5 * LBF }, { id: 'DT', label: 'Thread pitch diameter', q: 'len', def: 55.88 * mm },
    { id: 'muM', label: 'μ metal to metal', q: 'none', def: 0.15 }, { id: 'muG', label: 'μ glass to metal', q: 'none', def: 0.15 },
    { h: 'Thread strength' }, { mat: 'mat', label: 'Cell and retainer metal', cats: METAL, map: { Sy: 'S' } },
    { id: 'Pmax', label: 'Highest preload', q: 'force', def: 262.5 * LBF, note: 'e.g. at minimum temperature' }, { id: 'Sy', label: 'Yield stress', q: 'stress', def: 8000 * PSI },
    { id: 'f', label: 'Safety factor', q: 'none', def: 4 }, { id: 'p', label: 'Chosen thread pitch', q: 'len', def: 0.635 * mm }],
  example: { label: 'Design Examples 4.8 and 4.9', vals: { P: 12.5 * LBF, DT: 2.2 * IN, muM: 0.15, muG: 0.15, Pmax: 262.5 * LBF, Sy: 8000 * PSI, f: 4, p: IN / 40 }, book: [['torque (rule)', 5.5 * LBF * IN, 'torque'], ['finest pitch', 0.297 * mm, 'len']] },
  compute: v => OMC.retainer(v),
  hero: r => ['Tightening torque', r.Q, 'torque'],
  results: (r, v) => [['Torque, rule of thumb Q = P·DT/5', r.Qrule, 'torque'], ['Finest allowed pitch', r.pmin, 'len'], ['= coarsest count', 1 / r.pmin, 'pitch'], ['Thread stress at chosen pitch', r.St, 'stress'], ['Thread safety factor', r.sf, 'none', '', r.sf < v.f ? 'bad' : 'good']],
  flags: (r, v) => v.p < r.pmin ? [['Chosen pitch is finer than allowed: threads may yield.', false]] : [['Chosen pitch is coarse enough.', true]],
  draw(W, H, v, r) {
    const Pm = Math.max(v.P, v.Pmax) * 1.1, k = v.DT * (0.577 * v.muM + 0.5 * v.muG);
    const F = frame(W, H, { x: [0, toDisp(Pm, 'force')], y: [0, toDisp(Pm * Math.max(k, v.DT / 5), 'torque') * 1.05], xl: `Preload (${U('force')[0]})`, yl: `Torque (${U('torque')[0]})` });
    const ln = kk => path([[0, 0], [toDisp(Pm, 'force'), toDisp(Pm * kk, 'torque')]], F.X, F.Y);
    const px = F.X(toDisp(v.P, 'force')), py = F.Y(toDisp(r.Q, 'torque'));
    return F.s + `<path d="${ln(v.DT / 5)}" stroke="var(--text-3)" stroke-dasharray="6 4" stroke-width="2"/><path d="${ln(k)}" stroke="var(--accent)" stroke-width="2.5"/><circle cx="${px}" cy="${py}" r="6" fill="var(--accent)"/><text x="${px + 10}" y="${py - 10}">assembly</text><text x="${F.M.l + 10}" y="${F.M.t + 16}">solid: Eq. 4.13 with your μ · dashed: P·DT/5</text>`;
  },
  method: ['P = Q / [DT·(0.577·μM + 0.5·μG)] (Eq. 4.13), Q ≈ P·DT/5 (Eq. 4.14)', 'Thread area per turn A = 1.700·p·DT; three turns carry the load (Eqs. 4.15–4.16)', 'σ = 0.196·P/(p·DT); p ≥ 0.196·f·P/(DT·Sy) (Eqs. 4.17–4.18)'],
  notes: ['Lubricants and platings change μ a lot; measure torque-to-preload when it matters.'] },

{ id: 'elastomer', group: 'Lens mounting', title: 'Elastomeric ring mount', ref: 'Vol. 1 Sec. 4.8, Eqs. 4.27–4.32',
  intro: 'Radially athermal thickness of an elastomer ring between a lens and its cell, and how far the lens moves under side load.',
  inputs: [{ mat: 'gl', label: 'Lens material', cats: GLASS, map: { aG: 'a' } }, { mat: 'mt', label: 'Cell material', cats: METAL, map: { aM: 'a' } },
    { mat: 'el', src: 'ela', label: 'Elastomer', map: { ae: 'a', Ee: 'E', nu: 'nu' }, fc: { E: 1e6 } },
    { h: 'Athermal thickness' }, { id: 'DG', label: 'Lens diameter', q: 'len', def: 52.095 * mm }, { id: 'aG', label: 'CTE lens', q: 'cte', def: 5.8 * ppm },
    { id: 'aM', label: 'CTE cell', q: 'cte', def: 23 * ppm }, { id: 'ae', label: 'CTE elastomer', q: 'cte', def: 248 * ppm }, { id: 'nu', label: 'Poisson ratio elastomer', q: 'none', def: 0.49 },
    { h: 'Decentration under side load' }, { id: 'm', label: 'Lens mass', q: 'mass', def: 0.05 }, { id: 'tE', label: 'Lens edge thickness', q: 'len', def: 6 * mm },
    { id: 'te', label: 'Ring thickness used', q: 'len', def: 0.665 * mm }, { id: 'Ee', label: 'Elastomer modulus', q: 'stress', def: 3.447 * MPa }, { id: 'aDec', label: 'Side acceleration', q: 'g', def: 1 }],
  example: { label: 'Design Example 4.12', vals: { DG: 2.051 * IN, aG: 3.22 * 1.8 * ppm, aM: 12.78 * 1.8 * ppm, ae: 137.8 * 1.8 * ppm, nu: 0.49 }, book: [['Bayar', 1.976 * mm, 'len'], ['Muench', 0.665 * mm, 'len']] },
  compute: v => ({ ...OMC.elastomer(v), ...OMC.elastomerDecenter({ W: v.m * G0, aG: v.aDec, te: v.te, DG: v.DG, tE: v.tE, Ee: v.Ee, nu: v.nu }) }),
  hero: r => ['Athermal ring thickness (Muench)', r.muench, 'len'],
  results: r => [['Bayar, bulk CTE', r.bayar, 'len'], ['Bayar with effective CTE α*', r.bayarMod, 'len'], ['Muench / van Bezooijen', r.muench, 'len'], ['DeLuzio', r.deluzio, 'len'], ['Effective CTE α*', r.aeStar, 'cte'], ['Decentration at side load', r.delta, 'slen'], ['Shear modulus Se', r.Se, 'stress']],
  flags: r => r.muench <= 0 ? [['Cell CTE must exceed lens CTE for a positive athermal thickness.', false]] : [],
  draw: (W, H, v, r) => hbars(W, H, [['Bayar (bulk)', r.bayar], ['Bayar (α*)', r.bayarMod], ['Muench', r.muench, 1], ['DeLuzio', r.deluzio]].filter(x => x[1] > 0), 'len', ['ring used', v.te]),
  method: ['Bayar: te = (DG/2)(αM − αG)/(αe − αM) (Eq. 4.27); α* = αe(1+ν)/(1−ν) (Eq. 4.28)', 'Muench: te = (DG/2)(1−ν)(αM−αG)/[αe − αM + ν(αe − αG)] (Eq. 4.29)', 'DeLuzio: Eq. 4.30', 'δ = 2·aG·W·te / {π·DG·tE·[Ee/(1−ν²) + Se]}, Se = Ee/[2(1+ν)] (Eqs. 4.31–4.32)'],
  notes: ['Bulk-CTE Bayar runs about 3× thicker than the others; the book treats Muench or Bayar-with-α* as adequate for design.', 'The example button loads the thickness inputs only; decentration was checked against Design Example 4.13 separately.'] },

{ id: 'contact', group: 'Interface stress', title: 'Contact stress at a lens seat', ref: 'Vol. 1 Sec. 11.4.6, Eqs. 11.32–11.53',
  intro: 'Peak and average stress where a preloaded lens touches a sharp-corner, tangent (conical) or toroidal seat.',
  inputs: [{ h: 'Interface' }, { id: 'type', label: 'Seat shape', type: 'select', def: 'sharp', opts: [['sharp', 'Sharp corner'], ['tangent', 'Tangent (cone)'], ['toroid', 'Toroid']] },
    { id: 'convex', label: 'Lens surface', type: 'select', def: 1, opts: [[1, 'Convex'], [0, 'Concave']] },
    { id: 'R', label: 'Lens surface radius', q: 'len', def: 457.2 * mm }, { id: 'RT', label: 'Toroid section radius', q: 'len', def: 20 * mm, show: v => v.type === 'toroid' },
    { id: 'yC', label: 'Contact height', q: 'len', def: 38.1 * mm }, { id: 'P', label: 'Total preload', q: 'force', def: 20 * LBF },
    { mat: 'gl', label: 'Lens material', cats: GLASS, map: { EG: 'E', nuG: 'nu' } }, { mat: 'mt', label: 'Mount material', cats: METAL, map: { EM: 'E', nuM: 'nu' } },
    { h: 'Materials' }, { id: 'EG', label: 'Lens modulus', q: 'mod', def: 103.7 * GPa }, { id: 'nuG', label: 'Lens Poisson ratio', q: 'none', def: 0.278 },
    { id: 'EM', label: 'Mount modulus', q: 'mod', def: 68.26 * GPa }, { id: 'nuM', label: 'Mount Poisson ratio', q: 'none', def: 0.332 },
    { id: 'allow', label: 'Allowable tensile stress', q: 'stress', def: 6.9 * MPa, note: '1000 psi rule of thumb' }],
  example: { label: 'Design Example 11.5', vals: { type: 'sharp', convex: 1, R: 18 * IN, yC: 1.5 * IN, P: 20 * LBF, EG: 1.504e7 * PSI, nuG: 0.278, EM: 9.9e6 * PSI, nuM: 0.332 }, book: [['peak compressive', 47268 * PSI, 'stress'], ['peak tensile', 6996 * PSI, 'stress']] },
  compute: v => OMC.contactStress({ ...v, convex: +v.convex === 1 }),
  hero: r => ['Peak tensile stress', r.st, 'stress'],
  results: (r, v) => [['Peak compressive stress', r.sc, 'stress'], ['Peak tensile stress', r.st, 'stress', '', r.st > v.allow ? 'bad' : 'good'], ['Average compressive stress', r.sAvg, 'stress'], ['Average tensile stress', r.stAvg, 'stress'], ['Contact width Δy', r.dy, 'slen'], ['Line load p', r.p, 'lin'], ['K1', r.K1 * 1e-3, 'none', '1/mm'], ['K2', r.K2, 'compl']],
  flags: (r, v) => r.error ? [[r.error, false]] : r.st > v.allow ? [['Peak tensile stress exceeds the allowable: try a tangent or toroidal seat, a larger contact height, or less preload.', false]] : [['Peak tensile stress is within the allowable.', true]],
  draw: (W, H, v, r) => r.error ? '' : hbars(W, H, [['Peak compressive', r.sc], ['Peak tensile', r.st, 1], ['Average compressive', r.sAvg], ['Average tensile', r.stAvg]], 'stress', ['allowable tensile', v.allow]),
  method: ['p = P/(2π·yC); K2 = (1−νG²)/EG + (1−νM²)/EM (Eq. 11.37)', 'K1 = (D1 ± D2)/(D1·D2), D1 = 2R; sharp corner D2 = 0.102 mm (Eq. 11.53); toroid D2 = 2RT; tangent K1 = 1/D1', 'σC = 0.798·√(K1·p/K2) (Eq. 11.51); σT = (1 − 2νG)·σC/3 (Eq. 11.32)', 'Δy = 1.6·√(p·K2/K1) (Eq. 11.40); σavg = P/(2π·yC·Δy) (Eq. 11.42)'],
  notes: ['The tensile-to-compressive ratio is Eq. 11.32; the 6.9 MPa (1000 psi) tensile tolerance is the book\'s rule of thumb (Sec. 11.4.2).'] },

{ id: 'radial', group: 'Interface stress', title: 'Radial thermal stress', ref: 'Vol. 1 Sec. 11.7.1–11.7.2, Eqs. 11.59–11.65',
  intro: 'When the cell shrinks onto the lens rim in the cold: radial stress in the optic and hoop stress in the cell. When hot: how far the gap opens.',
  inputs: [{ mat: 'gl', label: 'Optic material', cats: GLASS, map: { EG: 'E', aG: 'a' } }, { mat: 'mt', label: 'Cell material', cats: METAL, map: { EM: 'E', aM: 'a', Sy: 'S' } },
    { h: 'Geometry' }, { id: 'DG', label: 'Optic diameter', q: 'len', def: 508 * mm }, { id: 'tC', label: 'Cell wall thickness at rim', q: 'len', def: 6.35 * mm },
    { id: 'dr', label: 'Radial clearance at assembly', q: 'slen', def: 5.08e-6 }, { id: 'tA', label: 'Optic edge thickness', q: 'len', def: 50 * mm, note: 'for tilt in the gap' },
    { h: 'Materials' }, { id: 'EG', label: 'Optic modulus', q: 'mod', def: 58.6 * GPa }, { id: 'aG', label: 'Optic CTE', q: 'cte', def: 2.7 * ppm },
    { id: 'EM', label: 'Cell modulus', q: 'mod', def: 68.26 * GPa }, { id: 'aM', label: 'Cell CTE', q: 'cte', def: 23.58 * ppm }, { id: 'Sy', label: 'Cell yield stress', q: 'stress', def: 262 * MPa },
    { h: 'Temperatures' }, { id: 'TA', label: 'Assembly', q: 'temp', def: 20 }, { id: 'Tmin', label: 'Minimum', q: 'temp', def: -62.2 }, { id: 'Tmax', label: 'Maximum', q: 'temp', def: 71 }],
  example: { label: 'Design Example 11.11', vals: { DG: 20 * IN, tC: 0.25 * IN, dr: 0.0002 * IN, EG: 8.5e6 * PSI, aG: 1.5 * 1.8 * ppm, EM: 9.9e6 * PSI, aM: 13.1 * 1.8 * ppm, Sy: 38000 * PSI, TA: 20, Tmin: -62.22, Tmax: 20 }, book: [['radial stress', 408 * PSI, 'stress'], ['hoop stress', 16320 * PSI, 'stress']] },
  compute: v => OMC.radialThermal({ ...v, dTlow: v.Tmin - v.TA, dThigh: v.Tmax - v.TA }),
  hero: r => ['Radial stress in optic at T min', r.sR, 'stress'],
  results: (r, v) => [['Hoop stress in cell', r.sM, 'stress'], ['Cell safety factor on yield', r.sfCell, 'none', '', r.sfCell < 2 ? 'bad' : 'good'], ['K4', r.K4, 'none', 'Pa/K'], ['K5', r.K5, 'none'], ['Gap growth at T max', r.gapHigh, 'slen'], ['Total radial gap at T max', r.gapTot, 'slen'], ['Possible tilt in the gap', r.tilt, 'ang']],
  flags: r => r.sR === 0 ? [['The clearance absorbs the cold contraction: no radial stress develops.', true]] : [[`The cell closes on the rim below the assembly temperature by ${fq(r.interference, 'slen', 3)}.`, false]],
  draw(W, H, v) {
    const dA = v.aM - v.aG, c = T => toDisp(v.dr + dA * v.DG / 2 * (T - v.TA), 'slen');
    const T0 = Math.min(v.Tmin, v.TA) - 5, T1 = Math.max(v.Tmax, v.TA) + 5, ys = [c(T0), c(T1), 0];
    const F = frame(W, H, { x: [toDisp(T0, 'temp'), toDisp(T1, 'temp')], y: [Math.min(...ys) * 1.1 - 1e-9, Math.max(...ys) * 1.1 + 1e-9], xl: `Temperature (${U('temp')[0]})`, yl: `Radial clearance (${U('slen')[0]})` });
    const pts = [[toDisp(T0, 'temp'), c(T0)], [toDisp(T1, 'temp'), c(T1)]];
    let s = F.s + `<line x1="${F.M.l}" x2="${W - F.M.r}" y1="${F.Y(0)}" y2="${F.Y(0)}" stroke="var(--text)" stroke-width="1.5"/><path d="${path(pts, F.X, F.Y)}" stroke="var(--accent)" stroke-width="2.5"/>`;
    for (const [T, l] of [[v.Tmin, 'T min'], [v.TA, 'assembly'], [v.Tmax, 'T max']]) s += `<circle cx="${F.X(toDisp(T, 'temp'))}" cy="${F.Y(c(T))}" r="5" fill="var(--accent)"/><text x="${F.X(toDisp(T, 'temp')) + 8}" y="${F.Y(c(T)) - 8}">${l}</text>`;
    return s + `<text x="${W - F.M.r - 6}" y="${F.Y(0) + 18}" text-anchor="end">below the line: cell squeezes the rim</text>`;
  },
  method: ['K4 = (αM − αG)/[1/EG + DG/(2·EM·tC)] (Eq. 11.61)', 'K5 = 1 + 2Δr/[DG·ΔT·(αM − αG)] (Eq. 11.62)', 'σR = −K4·K5·ΔT (Eq. 11.59); σM = σR·DG/(2tC) (Eq. 11.63)', 'ΔGAP = (αM − αG)(DG/2)ΔT (Eq. 11.64); tilt = atan(gap/edge thickness) (Eq. 11.65)'],
  notes: ['Design Example 11.11 prints E_M as 9.9×10⁷ psi but computes with 9.9×10⁶ psi and Δr = 0.0002 in; the example button uses the values it computes with.'] },

{ id: 'k3', group: 'Interface stress', title: 'Preload vs temperature', ref: 'Vol. 1 Sec. 11.7.3, Eqs. 11.66, 11.72–11.74',
  intro: 'How axial preload changes as the cell grows faster than the lens (K3), and whether enough preload is left at the hot extreme.',
  inputs: [{ mat: 'gl', label: 'Lens material', cats: GLASS, map: { EG: 'E', aG: 'a' } }, { mat: 'mt', label: 'Cell material', cats: METAL, map: { EM: 'E', aM: 'a' } },
    { h: 'Geometry' }, { id: 'DG', label: 'Lens diameter', q: 'len', def: 63.5 * mm }, { id: 'tE', label: 'Lens thickness at contact', q: 'len', def: 6.35 * mm },
    { id: 'yC', label: 'Contact height', q: 'len', def: 29.21 * mm }, { id: 'DM', label: 'Cell bore', q: 'len', def: 63.5508 * mm }, { id: 'tC', label: 'Cell wall thickness', q: 'len', def: 1.524 * mm },
    { h: 'Materials' }, { id: 'EG', label: 'Lens modulus', q: 'mod', def: 80.67 * GPa }, { id: 'aG', label: 'Lens CTE', q: 'cte', def: 7.02 * ppm },
    { id: 'EM', label: 'Cell modulus', q: 'mod', def: 68.26 * GPa }, { id: 'aM', label: 'Cell CTE', q: 'cte', def: 23.58 * ppm },
    { h: 'Preload and temperatures' }, { id: 'PA', label: 'Preload at assembly', q: 'force', def: 100 }, { id: 'm', label: 'Lens mass', q: 'mass', def: 0.0916 },
    { id: 'aReq', label: 'Acceleration to resist', q: 'g', def: 15 }, { id: 'TA', label: 'Assembly temperature', q: 'temp', def: 20 }, { id: 'Tmin', label: 'Minimum', q: 'temp', def: -62 }, { id: 'Tmax', label: 'Maximum', q: 'temp', def: 71 }],
  example: { label: 'Table 11.10 / 11.11 (bulk K3)', vals: { DG: 2.5 * IN, tE: 0.25 * IN, yC: 1.15 * IN, DM: 2.502 * IN, tC: 0.06 * IN, EG: 1.17e7 * PSI, aG: 3.9 * 1.8 * ppm, EM: 9.9e6 * PSI, aM: 13.1 * 1.8 * ppm, m: 0.2019 * LB, aReq: 15, TA: 20, Tmin: -62.2, Tmax: 71.1 }, book: [['K3 (bulk)', -29.1636 * LBF * 1.8, 'k3']] },
  compute: v => OMC.preloadK3({ ...v, W: v.m * G0 }),
  hero: r => ['Preload left at T max', Math.max(0, r.PmaxT), 'force'],
  results: r => [['K3 = dP/dT', r.K3, 'k3'], ['Preload at T min', r.Pmin, 'force'], ['Preload at T max', r.PmaxT, 'force', '', r.PmaxT < r.Preq ? 'bad' : 'good'], ['Preload needed to resist acceleration', r.Preq, 'force'], ['Assembly preload needed for that at T max', r.PAneeded, 'force'], ['Temperature where preload reaches zero', r.Tc, 'temp'], ['Axial gap at T max', r.gap, 'slen'], ['Stressed lens area A_G', r.AG, 'area'], ['Stressed cell area A_M', r.AM, 'area']],
  flags: r => r.PmaxT < r.Preq ? [['Not enough preload at the hot extreme to hold the lens.', false]] : [['Preload holds the lens across the range.', true]],
  draw(W, H, v, r) {
    const T0 = v.Tmin - 5, T1 = v.Tmax + 5, P = T => toDisp(v.PA + r.K3 * (T - v.TA), 'force');
    const ys = [P(T0), P(T1), toDisp(r.Preq, 'force'), 0];
    const F = frame(W, H, { x: [toDisp(T0, 'temp'), toDisp(T1, 'temp')], y: [Math.min(...ys) * 1.1, Math.max(...ys) * 1.1 + 1e-9], xl: `Temperature (${U('temp')[0]})`, yl: `Preload (${U('force')[0]})` });
    const yq = F.Y(toDisp(r.Preq, 'force'));
    let s = F.s + `<rect x="${F.M.l}" y="${yq}" width="${W - F.M.l - F.M.r}" height="${Math.max(0, F.Y(Math.min(...ys) * 1.1) - yq)}" fill="var(--accent)" opacity=".1"/><line x1="${F.M.l}" x2="${W - F.M.r}" y1="${yq}" y2="${yq}" stroke="var(--ok)" stroke-dasharray="6 4" stroke-width="2"/><text x="${W - F.M.r - 6}" y="${yq - 8}" text-anchor="end" fill="var(--ok)">needed: W·a</text>`;
    s += `<path d="${path([[toDisp(T0, 'temp'), P(T0)], [toDisp(T1, 'temp'), P(T1)]], F.X, F.Y)}" stroke="var(--accent)" stroke-width="2.5"/>`;
    for (const [T, l] of [[v.Tmin, 'T min'], [v.TA, 'assembly'], [v.Tmax, 'T max']]) s += `<circle cx="${F.X(toDisp(T, 'temp'))}" cy="${F.Y(P(T))}" r="5" fill="var(--accent)"/><text x="${F.X(toDisp(T, 'temp')) + 8}" y="${F.Y(P(T)) - 8}">${l}</text>`;
    return s;
  },
  method: ['ΔP = K3·ΔT (Eq. 11.66)', 'K3 = −(αM − αG)·tE / (CG + CM), CG = 2tE/(EG·AG), CM = tE/(EM·AM) (Eq. 11.72)', 'AG = 2π·yC·tE, or π/4·(DG − tE + 2yC)(DG + tE − 2yC) when 2yC + tE > DG (Eq. 11.73a, b)', 'AM = π·tC·(DM + tC) (Eq. 11.74)'],
  notes: ['Bulk compression only. Surface deformation and retainer bending (Table 11.11, steps 2–5) make the real K3 smaller in magnitude, so this is conservative for preload loss.', 'The book example implies a 0.06 in cell wall from A_M = 0.4829 in².', 'In Table 11.11 a stiff retainer keeps K3 near the bulk value (−27.9 lbf/°F), while a compliant one cuts it to −3.6 lbf/°F: add axial compliance when preload is lost when hot.'] },

{ id: 'weibull', group: 'Interface stress', title: 'Glass strength (Weibull)', ref: 'Vol. 1 Sec. 11.3.3, Eq. 11.14, Table 11.4',
  intro: 'Probability that an optic fails at a given tensile stress, from two-parameter Weibull statistics.',
  inputs: [{ mat: 'wb', src: 'wb', label: 'Material and finish (Table 11.4)', map: { m: 'm', s0: 's0', A0: 'A0' } },
    { id: 's0', label: 'Characteristic strength σ0', q: 'stress', def: 108 * MPa }, { id: 'm', label: 'Weibull modulus m', q: 'none', def: 16 },
    { id: 'A0', label: 'Test area A0', q: 'area', def: 113e-6, note: 'leave A = A0 for the book form' }, { id: 'A', label: 'Stressed area A', q: 'area', def: 113e-6 },
    { h: 'Design' }, { id: 's', label: 'Applied tensile stress', q: 'stress', def: 100 * MPa }, { id: 'Pt', label: 'Target failure probability', q: 'pct', def: 1e-4 }],
  example: { label: 'Design Example 11.2 (a)', vals: { s0: 108 * MPa, m: 16, A0: 113e-6, A: 113e-6, s: 100 * MPa }, book: [['Pf at 100 MPa', 0.253, 'none']] },
  compute: v => ({ ...OMC.weibull(v), sT: OMC.weibullStress({ ...v, Pf: v.Pt }) }),
  hero: r => ['Probability of failure', r.Pf, 'pct'],
  results: (r, v) => [['Stress for target probability', r.sT, 'stress'], ['Area ratio A/A0', r.ar, 'none'], ['Rule-of-thumb tensile limit', 6.9 * MPa, 'stress', '1000 psi'], ['Applied ÷ rule-of-thumb limit', v.s / (6.9 * MPa), 'none']],
  flags: (r, v) => r.Pf > v.Pt ? [['Failure probability is above the target.', false]] : [['Failure probability is within the target.', true]],
  draw(W, H, v, r) {
    const smax = Math.max(v.s, v.s0) * 1.5, pts = [];
    for (let i = 0; i <= 200; i++) { const s = smax * i / 200; pts.push([toDisp(s, 'stress'), OMC.weibull({ ...v, s }).Pf * 100]); }
    const F = frame(W, H, { x: [0, toDisp(smax, 'stress')], y: [0, 100], xl: `Tensile stress (${U('stress')[0]})`, yl: 'Failure probability (%)' });
    const px = F.X(toDisp(v.s, 'stress')), py = F.Y(r.Pf * 100);
    return F.s + `<path d="${path(pts, F.X, F.Y)}" fill="none" stroke="var(--accent)" stroke-width="2.5"/><circle cx="${px}" cy="${py}" r="6" fill="var(--accent)"/><text x="${px + 10}" y="${py + 16}">${nf(r.Pf * 100, 3)}% at ${esc(fq(v.s, 'stress', 3))}</text><line x1="${F.X(toDisp(r.sT, 'stress'))}" x2="${F.X(toDisp(r.sT, 'stress'))}" y1="${F.M.t}" y2="${H - F.M.b}" stroke="var(--ok)" stroke-dasharray="6 4" stroke-width="2"/><text x="${F.X(toDisp(r.sT, 'stress')) + 6}" y="${F.M.t + 14}" fill="var(--ok)">target</text>`;
  },
  method: ['Pf = 1 − exp[−(A/A0)·(σ/σ0)^m] (Eq. 11.14 with the usual area scaling)', 'σ at target Pf = σ0·[−ln(1 − Pf)/(A/A0)]^(1/m)'],
  notes: ['Surface finish dominates strength: ground and polished Zerodur differ by almost 3× in σ0.', 'Static fatigue (Sec. 11.3.5) lowers long-term strength further; it is not included here.'] },

{ id: 'window', group: 'Windows and prisms', title: 'Window under pressure', ref: 'Vol. 1 Sec. 6.5, Eqs. 6.2, 6.7, 6.9–6.11',
  intro: 'Survival thickness of a circular plane-parallel window, and the stress, bowing and wavefront error at the thickness you choose.',
  inputs: [{ mat: 'mat', label: 'Window material', cats: ['IR & crystal optics', 'Optical glass (Schott)', 'Mirror substrate'], map: { E: 'E', nu: 'nu', n: 'nd', SF: 'S', rho: 'rho' } },
    { h: 'Load' }, { id: 'src', label: 'Pressure from', type: 'select', def: 'p', opts: [['p', 'Pressure difference'], ['a', 'Acceleration (Eq. 6.9)'], ['mach', 'Air flow (Eq. 6.10)']] },
    { id: 'dP', label: 'Pressure difference', q: 'stress', def: 1.013 * MPa, show: v => v.src === 'p' }, { id: 'aG', label: 'Acceleration', q: 'g', def: 100, show: v => v.src === 'a' },
    { id: 'Pinf', label: 'Ambient pressure', q: 'stress', def: 0.101325 * MPa, show: v => v.src === 'mach' }, { id: 'M', label: 'Mach number', q: 'none', def: 2, show: v => v.src === 'mach' },
    { h: 'Window' }, { id: 'edge', label: 'Edge', type: 'select', def: 'c', opts: [['c', 'Clamped (K = 0.75)'], ['s', 'Unclamped (K = 1.25)']] },
    { id: 'AW', label: 'Unsupported diameter', q: 'len', def: 140 * mm }, { id: 't', label: 'Chosen thickness', q: 'len', def: 8 * mm }, { id: 'fs', label: 'Safety factor', q: 'none', def: 4 },
    { h: 'Material' }, { id: 'SF', label: 'Fracture strength', q: 'stress', def: 300 * MPa }, { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 400 * GPa },
    { id: 'nu', label: 'Poisson ratio', q: 'none', def: 0.27 }, { id: 'n', label: 'Refractive index', q: 'none', def: 1.68 }, { id: 'rho', label: 'Density', q: 'dens', def: 3980 },
    { id: 'lam', label: 'Wavelength', q: 'slen', def: 3.8e-6 }],
  example: { label: 'Design Example 6.1 (a)', vals: { src: 'p', dP: 1.013 * MPa, edge: 'c', AW: 140 * mm, fs: 4, SF: 300 * MPa, E: 400 * GPa, nu: 0.27, n: 1.68 }, book: [['survival thickness', 7.04 * mm, 'len']] },
  compute(v) {
    const dP = v.src === 'a' ? OMC.pressureFromAccel(v.rho, v.aG, v.t) : v.src === 'mach' ? OMC.pressureFromMach(v.Pinf, v.M) : v.dP;
    const r = OMC.windowCalc({ ...v, dP, clamped: v.edge === 'c' });
    r.dP = dP; r.waves = r.opd / v.lam;
    r.tq = (0.00889 * (v.n - 1) * dP * dP * v.AW ** 6 / (v.E * v.E * v.lam / 4)) ** 0.2;
    return r;
  },
  hero: r => ['Minimum thickness to survive', r.tmin, 'len'],
  results: (r, v) => [['Pressure difference', r.dP, 'stress'], ['Peak stress at chosen thickness', r.stress, 'stress'], ['Safety factor at chosen thickness', r.sf, 'none', '', r.sf < v.fs ? 'bad' : 'good'], ['Centre deflection', r.defl, 'slen'], ['Transmitted OPD (Eq. 6.7)', r.opd, 'slen'], ['OPD in waves', r.waves, 'waves'], ['Thickness for λ/4 OPD', r.tq, 'len']],
  flags: (r, v) => [v.t < r.tmin ? ['Chosen thickness is below the survival thickness.', false] : ['Chosen thickness survives with the safety factor.', true], ...(r.defl > v.t / 2 ? [['Deflection exceeds half the thickness: small-deflection plate theory no longer holds.', false]] : [])],
  draw(W, H, v, r) {
    const cx = W / 2, cy = H / 2 + 6, span = Math.min(W - 140, 520), tt = Math.max(6, Math.min(60, span * v.t / v.AW));
    const bow = Math.min(40, Math.max(6, r.defl / v.t * 60));
    const x0 = cx - span / 2, x1 = cx + span / 2, clamp = v.edge === 'c';
    let s = '';
    for (let i = 0; i < 7; i++) { const x = x0 + span * (i + 0.5) / 7; s += `<path d="M${x},${cy - tt / 2 - 58}L${x},${cy - tt / 2 - 16}" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#ah2)"/>`; }
    s += `<defs><marker id="ah2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10Z" fill="var(--accent)"/></marker></defs>`;
    s += `<path d="M${x0},${cy - tt / 2}Q${cx},${cy - tt / 2 + 2 * bow} ${x1},${cy - tt / 2}L${x1},${cy + tt / 2}Q${cx},${cy + tt / 2 + 2 * bow} ${x0},${cy + tt / 2}Z" fill="var(--glass)" stroke="var(--text)" stroke-width="2"/>`;
    s += `<rect x="${x0 - 50}" y="${cy + tt / 2}" width="62" height="30" fill="var(--text-3)"/><rect x="${x1 - 12}" y="${cy + tt / 2}" width="62" height="30" fill="var(--text-3)"/>`;
    if (clamp) s += `<rect x="${x0 - 50}" y="${cy - tt / 2 - 14}" width="62" height="14" fill="var(--text-3)"/><rect x="${x1 - 12}" y="${cy - tt / 2 - 14}" width="62" height="14" fill="var(--text-3)"/>`;
    s += `<text x="${cx}" y="${cy - tt / 2 - 66}" text-anchor="middle">ΔP = ${esc(fq(r.dP, 'stress', 3))}</text><text x="${cx}" y="${cy + tt / 2 + 2 * bow + 22}" text-anchor="middle">bow ${esc(fq(r.defl, 'slen', 3))} (exaggerated)</text><text x="${x1 + 20}" y="${cy - tt / 2 - 22}" text-anchor="end">${clamp ? 'clamped' : 'unclamped'}</text>`;
    return s;
  },
  method: ['t = 0.5·AW·√(K·fS·ΔP/SF), K = 0.75 clamped, 1.25 unclamped (Eq. 6.2)', 'Deflection: 3W(m² − 1)a²/(16πEm²t³) clamped (Eq. 6.11), 3W(m − 1)(5m + 1)a²/(16πEm²t³) simply supported; m = 1/ν, W = ΔP·πa²', 'OPD = 0.00889(n − 1)ΔP²AW⁶/(E²t⁵) (Eq. 6.7)', 'ΔP = ρ·aG·t (Eq. 6.9); ΔP = 0.7·P∞·M² (Eq. 6.10)'],
  notes: ['Design Example 6.4 does not reproduce from Eq. 6.7 as printed (the book shows 0.0399 mm; the equation gives about 100× less). Treat the OPD as an estimate until checked against the original Sparks & Cottis paper.', 'Fracture strengths of IR materials vary widely with finish and test method (Table 6.1 footnote).'] },

{ id: 'prism', group: 'Windows and prisms', title: 'Prism sizer', ref: 'Vol. 1 Sec. 7.3, 7.5; Eqs. 7.14–7.29, 7.48–7.52, 7.87–7.94',
  intro: 'Dimensions, glass path, volume and mass of common prisms for a given aperture.',
  inputs: [{ id: 'type', label: 'Prism type', type: 'select', def: 'right', opts: [['right', 'Right-angle'], ['cube', 'Beamsplitter cube'], ['rhomboid', 'Rhomboid'], ['porro', 'Porro'], ['penta', 'Penta'], ['dove', 'Dove']] },
    { mat: 'gl', label: 'Glass', cats: ['Optical glass (Schott)', 'IR & crystal optics'], map: { n: 'nd', rho: 'rho' } },
    { h: 'Size' }, { id: 'A', label: 'Aperture A', q: 'len', def: 38.1 * mm }, { id: 'B', label: 'Axis displacement B', q: 'len', def: 135 * mm, show: v => v.type === 'rhomboid' },
    { id: 'D', label: 'Apex chamfer allowance D', q: 'len', def: 9.144 * mm, show: v => v.type === 'porro', note: 'book uses 0.24A' },
    { h: 'Glass' }, { id: 'n', label: 'Refractive index nd', q: 'none', def: 1.517 }, { id: 'rho', label: 'Density', q: 'dens', def: 2510 }],
  example: { label: 'Design Example 7.4', vals: { type: 'right', A: 38.1 * mm, n: 1.517, rho: 2510 }, book: [['volume', 27.653e-6, 'vol'], ['mass', 0.069, 'mass']] },
  compute: v => OMC.prism(v.type, v),
  hero: r => ['Prism mass', r.m, 'mass'],
  results: r => [['Glass path length tA', r.tA, 'len'], ['Volume', r.V, 'vol'], ['Equivalent air thickness tA/n', r.airEq, 'len'], ['Focus shift in a converging beam', r.shift, 'len'],
    ...r.dims.map(d => [`${d[0]}${d[2] ? ' (' + d[2] + ')' : ''}`, d[1], 'len']),
    ...(r.fovTIR != null ? [['Critical angle', r.Ic, 'ang'], ['Max. field for TIR, in air (±)', r.fovTIR, 'ang']] : []), ...(r.delta != null ? [['Ray deviation inside δ', r.delta, 'ang']] : [])],
  flags: (r, v) => v.type === 'right' && r.fovTIR < 3 * D2R ? [['Small TIR margin: coat the hypotenuse or use a higher-index glass.', false]] : [],
  draw(W, H, v, r) {
    const A = 1, t = v.type; let P, ray;
    if (t === 'right') { P = [[0, 0], [1, 0], [1, 1]]; ray = [[0.62, -0.45], [0.62, 0.62], [1.45, 0.62]]; }
    else if (t === 'cube') { P = [[0, 0], [1, 0], [1, 1], [0, 1]]; ray = [[-0.4, 0.5], [0.5, 0.5], [0.5, 1.4]]; }
    else if (t === 'rhomboid') { const b = v.B / v.A; P = [[0, 0], [b, 0], [b + 1, 1], [1, 1]]; ray = [[0.5, -0.4], [0.5, 0.5], [b + 0.5, 0.5], [b + 0.5, 1.4]]; }
    else if (t === 'porro') { const d = Math.min(0.9, v.D / v.A / 2); P = [[0, 0], [2, 0], [1 + d, 1 - d], [1 - d, 1 - d]]; ray = [[0.5, -0.4], [0.5, 0.5], [1.5, 0.5], [1.5, -0.4]]; }
    else if (t === 'penta') { P = [[0, 0], [1, 0], [1.5, 1.207], [1.207, 1.5], [0, 1]]; ray = [[-0.4, 0.5], [1.207, 0.5], [0.5, 1.207], [0.5, -0.4]]; }
    else { const a = 0.05, Bd = r.dims[1][1] / v.A, h = 1 + 2 * a, del = r.delta, yb = h * 0.55, xe = yb, xb = xe + yb / Math.tan(del); P = [[0, 0], [Bd, 0], [Bd - h, h], [h, h]]; ray = [[-0.4, yb], [xe, yb], [xb, 0], [Bd - yb, yb], [Bd + 0.4, yb]]; }
    const all = P.concat(ray), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
    const [xa, xb2, ya, yb2] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const k = Math.min((W - 60) / (xb2 - xa), (H - 60) / (yb2 - ya)), ox = (W - (xb2 - xa) * k) / 2 - xa * k, oy = (H + (yb2 - ya) * k) / 2 + ya * k;
    const X = x => ox + x * k, Y = y => oy - y * k;
    return `<path d="${path(P, X, Y)}Z" fill="var(--glass)" stroke="var(--text)" stroke-width="2"/>${t === 'cube' ? `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}" stroke="var(--text)" stroke-dasharray="5 4"/>` : ''}<path d="${path(ray, X, Y)}" fill="none" stroke="var(--accent)" stroke-width="2.5"/><text x="${X(xa) + 4}" y="${H - 10}">A = ${esc(fq(v.A, 'len', 4))}</text>`;
  },
  method: ['Right-angle: V = 0.5A³; TIR edge ray I1 = asin[n·sin(45° − asin(1/n))] (Eqs. 7.14–7.19)', 'Cube V = A³ (7.20); rhomboid V = A³ + A²(B − A) (7.25); Porro V = A³ + A²D (7.29); penta V = 1.5A³ (7.52)', 'Dove (θ = I = 45°, a = 0.05A): δ = 45° − asin(sin45°/n), tA = (A + 2a)/sin δ (Eqs. 7.87–7.94)', 'Mass = V·ρ (7.19); air-equivalent thickness tA/n; focus shift tA(n − 1)/n'],
  notes: ['Dimensions are to sharp corners. The Dove path length differs from Design Example 7.20 by 0.2% (book rounding).', 'Roof prisms, erecting systems and the rest of the 25 book types are planned for Phase 2.'] },

{ id: 'plate', group: 'Windows and prisms', title: 'Plate image shift', ref: 'Vol. 1 Sec. 7.2.2, Eqs. 7.3–7.4',
  intro: 'Axial focus shift from a plane-parallel plate in a converging beam, and the sideways shift of a ray when the plate is tilted.',
  inputs: [{ mat: 'gl', label: 'Plate material', cats: ['Optical glass (Schott)', 'IR & crystal optics'], map: { n: 'nd' } },
    { id: 't', label: 'Plate thickness', q: 'len', def: 25 * mm }, { id: 'n', label: 'Refractive index', q: 'none', def: 1.517 }, { id: 'I', label: 'Tilt angle', q: 'ang', def: 20 * D2R }],
  example: { label: 'Design Example 7.1', vals: { t: 25 * mm, n: 1.517, I: 20 * D2R }, book: [['axial shift', 8.52 * mm, 'len'], ['lateral shift', 3.114 * mm, 'len']] },
  compute: v => OMC.plateShift(v),
  hero: r => ['Axial image shift', r.axial, 'len'],
  results: r => [['Lateral ray displacement at tilt', r.lateral, 'len']],
  flags: () => [],
  draw(W, H, v, r) {
    const k = Math.min((H - 80) / (v.t * 2.4), (W - 80) / (v.t * 4)), cx = W / 2, cy = H / 2, I = v.I, hw = v.t / 2 * k, hl = v.t * 1.1 * k;
    const rot = (x, y) => [cx + x * Math.cos(I) - y * Math.sin(I), cy + x * Math.sin(I) + y * Math.cos(I)];
    const P = [rot(-hw, -hl), rot(hw, -hl), rot(hw, hl), rot(-hw, hl)];
    const Ip = Math.asin(Math.sin(I) / v.n), x0 = cx - hw / Math.cos(I);
    const inY = cy, d = 2 * hw / Math.cos(Ip), ex = x0 + d * Math.cos(I - Ip), ey = inY + d * Math.sin(I - Ip);
    return `<path d="M${P.map(p => p.join(',')).join('L')}Z" fill="var(--glass)" stroke="var(--text)" stroke-width="2"/><line x1="20" x2="${W - 20}" y1="${cy}" y2="${cy}" stroke="var(--text-3)" stroke-dasharray="6 5"/><path d="M20,${inY}L${x0},${inY}L${ex},${ey}L${W - 20},${ey}" fill="none" stroke="var(--accent)" stroke-width="2.5"/><text x="${W - 24}" y="${ey + 20}" text-anchor="end">shifted ${esc(fq(r.lateral, 'len', 3))}</text>`;
  },
  method: ['Axial: ΔA = t(n − 1)/n (Eq. 7.3)', 'Lateral: ΔL = t·sin I·[1 − cos I/√(n² − sin² I)] (Eq. 7.4)'], notes: [] },

{ id: 'bond', group: 'Windows and prisms', title: 'Adhesive bond size', ref: 'Vol. 1 Sec. 8.4.1, Eq. 8.8',
  intro: 'Minimum bond area to hold a bonded prism or mirror under acceleration, split into spots, plus the acceleration a given bond can take.',
  inputs: [{ mat: 'ad', src: 'adh', label: 'Adhesive (Table 3.25)', map: { J: 'J' } },
    { h: 'Load' }, { id: 'm', label: 'Optic mass', q: 'mass', def: 0.2504 }, { id: 'aG', label: 'Worst acceleration', q: 'g', def: 250 }, { id: 'fs', label: 'Safety factor', q: 'none', def: 4 },
    { id: 'J', label: 'Joint strength J', q: 'stress', def: 13.79 * MPa }, { h: 'Layout' }, { id: 'n', label: 'Number of spots', q: 'none', def: 3 }, { id: 'face', label: 'Mounting face width', q: 'len', def: 38.1 * mm },
    { id: 'Qact', label: 'Bond area you have', q: 'area', def: 300e-6, note: 'for the reverse check' }],
  example: { label: 'Design Example 8.4', vals: { m: 0.552 * LB, aG: 250, fs: 4, J: 2000 * PSI, n: 1 }, book: [['bond area', 0.276 * IN * IN, 'area'], ['bond diameter', 0.593 * IN, 'len']] },
  compute: v => ({ ...OMC.bond({ ...v, W: v.m * G0, n: Math.max(1, Math.round(v.n)) }), aMax: OMC.bondAccel({ W: v.m * G0, fs: v.fs, J: v.J, Q: v.Qact }) }),
  hero: r => ['Minimum bond area', r.Q, 'area'],
  results: (r, v) => [['Single bond diameter', r.d1, 'len'], [`Diameter of each of ${Math.max(1, Math.round(v.n))} spots`, r.dn, 'len'], ['Acceleration your bond area holds', r.aMax, 'g', '', r.aMax < v.aG ? 'bad' : 'good']],
  flags: (r, v) => [r.d1 > v.face ? ['A single bond does not fit on the face: use more spots or a larger face.', false] : ['Keep bonds small: large bonds crack optics through differential contraction in the cold (Design Example 11.16).', true]],
  draw(W, H, v, r) {
    const n = Math.max(1, Math.round(v.n)), s = Math.min(W, H) - 70, k = s / v.face, cx = W / 2, cy = H / 2;
    let o = `<rect x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" fill="var(--glass)" stroke="var(--text)" stroke-width="2"/>`;
    o += `<circle cx="${cx}" cy="${cy}" r="${r.d1 / 2 * k}" fill="none" stroke="var(--text-3)" stroke-dasharray="6 4" stroke-width="1.5"/>`;
    const R = n === 1 ? 0 : Math.min(s / 2 - r.dn / 2 * k - 4, s * 0.3);
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n; o += `<circle cx="${cx + R * Math.cos(a)}" cy="${cy + R * Math.sin(a)}" r="${Math.max(2, r.dn / 2 * k)}" fill="var(--accent)" opacity=".85"/>`; }
    return o + `<text x="${cx}" y="${cy + s / 2 + 22}" text-anchor="middle">face ${esc(fq(v.face, 'len', 3))} square · dashed: single bond</text>`;
  },
  method: ['Q_min = W·aG·fS / J (Eq. 8.8)', 'd = √(4Q/π); n spots of total area Q: d = √(4Q/(nπ))', 'Reverse: aG = J·Q/(W·fS)'],
  notes: ['J falls steeply with temperature: use the joint strength at the hottest operating temperature (Table 3.25).', 'Bond to one element only; do not bridge a cemented joint (Sec. 7.3.2).'] }
];

/* ---------- state ---------- */
let store = {};
try { store = JSON.parse(localStorage.getItem('omc-v1') || '{}'); SYS = localStorage.getItem('omc-units') || 'SI'; } catch (e) { store = {}; }
const save = () => { try { localStorage.setItem('omc-v1', JSON.stringify(store)); localStorage.setItem('omc-units', SYS); } catch (e) { } };
const defaults = c => Object.fromEntries(c.inputs.filter(i => i.id).map(i => [i.id, i.def]));
const vals = c => (store[c.id] = Object.assign(defaults(c), store[c.id] || {}));
let exampleOn = null;

/* ---------- render ---------- */
const nav = document.getElementById('nav'), main = document.getElementById('main');
function renderNav(cur) {
  let h = '', g = '';
  for (const c of CALCS) { if (c.group !== g) { g = c.group; h += `<h3>${esc(g)}</h3>`; } h += `<a href="#${c.id}"${c.id === cur ? ' aria-current="page"' : ''}>${esc(c.title)}</a>`; }
  nav.innerHTML = h;
  const a = nav.querySelector('[aria-current]'); if (a && innerWidth <= 900) a.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function matOptions(spec) {
  const list = SRC[spec.src || 'mat']();
  const pick = spec.cats ? list.filter(m => spec.cats.includes(m.cat)) : list;
  const groups = {};
  pick.forEach((m, i) => { (groups[m.cat || ''] = groups[m.cat || ''] || []).push(`<option value="${esc(m.name)}">${esc(m.name)}</option>`); });
  return '<option value="">Custom values</option>' + Object.entries(groups).map(([k, o]) => k ? `<optgroup label="${esc(k)}">${o.join('')}</optgroup>` : o.join('')).join('');
}
function inputsHTML(c, v) {
  return c.inputs.map(i => {
    if (i.h) return `<h4>${esc(i.h)}</h4>`;
    if (i.mat) return `<div class="mat"><label for="${c.id}-m-${i.mat}">${esc(i.label)}</label><select id="${c.id}-m-${i.mat}" data-mat="${i.mat}">${matOptions(i)}</select></div>`;
    const id = `${c.id}-${i.id}`, lab = `<label for="${id}">${esc(i.label)}${i.note ? `<small>${esc(i.note)}</small>` : ''}</label>`;
    if (i.type === 'select') return `<div class="row" data-row="${i.id}">${lab}<select id="${id}" data-k="${i.id}">${i.opts.map(o => `<option value="${o[0]}"${String(o[0]) === String(v[i.id]) ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select></div>`;
    return `<div class="row" data-row="${i.id}">${lab}<div class="fld"><input id="${id}" data-k="${i.id}" inputmode="decimal" autocomplete="off" value="${esc(+toDisp(v[i.id], i.q).toPrecision(6))}"><span>${esc(U(i.q)[0])}</span></div></div>`;
  }).join('');
}
function renderCalc(c) {
  const v = vals(c);
  main.innerHTML = `<div class="sheet"><div class="head"><div style="flex:1 1 320px"><h2>${esc(c.title)}</h2><div class="ref">${esc(c.ref)}</div></div>
    <div class="acts"><button class="btn btn-primary" id="ex">Load ${esc(c.example.label)}</button><button class="btn" id="rs">Reset</button><button class="btn" id="cp">Copy results</button></div></div>
    <p class="intro">${esc(c.intro)}</p>
    <div class="grid"><form class="inputs" id="inp" autocomplete="off">${inputsHTML(c, v)}</form>
    <div class="out"><div class="hero" id="hero"></div><div class="fig"><svg id="fig" role="img" aria-label="${esc(c.title)} figure"></svg></div><div class="flags" id="flags"></div><table class="res" id="res"></table></div></div>
    <div class="method"><div><h4>Method</h4><ul>${c.method.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>${c.notes.length ? `<div><h4>Notes</h4><ul>${c.notes.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>` : ''}</div></div>`;
  const form = document.getElementById('inp');
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('input', e => {
    const k = e.target.dataset.k, inp = c.inputs.find(i => i.id === k);
    if (!inp) return;
    if (inp.type === 'select') v[k] = e.target.value;
    else { const x = parseFloat(e.target.value); if (!isFinite(x)) return; v[k] = toSI(x, inp.q); }
    exampleOn = null; save(); update(c);
  });
  form.addEventListener('change', e => {
    const key = e.target.dataset.mat; if (!key) return;
    const spec = c.inputs.find(i => i.mat === key), m = SRC[spec.src || 'mat']().find(x => x.name === e.target.value);
    if (!m) return;
    for (const [k, f] of Object.entries(spec.map)) if (m[f] != null) v[k] = m[f] * ((spec.fc && spec.fc[f]) || FC[f] || 1);
    exampleOn = null; save(); refreshFields(c);
  });
  document.getElementById('ex').onclick = () => { Object.assign(v, c.example.vals); exampleOn = c.id; save(); refreshFields(c); };
  document.getElementById('rs').onclick = () => { store[c.id] = defaults(c); exampleOn = null; save(); renderCalc(c); };
  document.getElementById('cp').onclick = async e => {
    const t = [c.title, ...[...document.querySelectorAll('#res tr')].map(tr => [...tr.cells].map(td => td.textContent).join('\t'))].join('\n');
    try { await navigator.clipboard.writeText(t); toast('Results copied'); } catch (err) { toast('Copy blocked by the browser'); }
  };
  update(c);
}
function refreshFields(c) {
  const v = vals(c);
  for (const i of c.inputs) if (i.id) { const el = document.getElementById(`${c.id}-${i.id}`); if (el) el.value = i.type === 'select' ? v[i.id] : +toDisp(v[i.id], i.q).toPrecision(6); }
  update(c);
}
let cur = null, figObs = null;
function update(c) {
  const v = vals(c);
  for (const i of c.inputs) if (i.show) document.querySelector(`[data-row="${i.id}"]`).hidden = !i.show(v);
  let r;
  try { r = c.compute(v); } catch (e) { r = { error: 'Check the inputs: ' + e.message }; }
  const hero = document.getElementById('hero'), res = document.getElementById('res'), fl = document.getElementById('flags');
  if (r.error) { hero.innerHTML = `<div class="lab">${esc(r.error)}</div>`; res.innerHTML = ''; fl.innerHTML = ''; document.getElementById('fig').innerHTML = ''; return; }
  const [hl, hv, hq] = c.hero(r, v);
  const alt = UNITS[hq].US ? `<span class="alt">${esc(nf(hv / UNITS[hq][SYS === 'SI' ? 'US' : 'SI'][1] - 0, 4))} ${esc(UNITS[hq][SYS === 'SI' ? 'US' : 'SI'][0])}</span>` : '';
  hero.innerHTML = `<div class="lab">${esc(hl)}</div><span class="val">${esc(nf(toDisp(hv, hq)))}</span><span class="u">${esc(U(hq)[0])}</span>${alt}`;
  res.innerHTML = c.results(r, v).map(([l, x, q, note, cls]) => `<tr class="${cls || ''}"><td>${esc(l)}</td><td class="v">${esc(nf(toDisp(x, q)))} ${esc(note && q === 'none' ? note : U(q)[0])}</td></tr>`).join('');
  let flags = (c.flags ? c.flags(r, v) : []).map(([t, ok]) => `<div class="flag${ok ? ' ok' : ''}">${esc(t)}</div>`).join('');
  if (exampleOn === c.id) flags = `<div class="flag ok"><b>${esc(c.example.label)} loaded.</b> Book: ${c.example.book.map(b => `${esc(b[0])} ${esc(fq(b[1], b[2]))}`).join('; ')}. Compare with the results here.</div>` + flags;
  fl.innerHTML = flags;
  const svg = document.getElementById('fig');
  const draw = () => { const W = svg.clientWidth, H = svg.clientHeight; if (W && H) { try { svg.innerHTML = c.draw(W, H, v, r); } catch (e) { svg.innerHTML = ''; console.error('draw', c.id, e); } } };
  if (figObs) figObs.disconnect();
  figObs = new ResizeObserver(draw); figObs.observe(svg);
}

/* ---------- materials library ---------- */
function renderLib(c) {
  const cats = [...new Set(MATERIALS.map(m => m.cat))];
  main.innerHTML = `<div class="sheet"><div class="head"><div style="flex:1 1 320px"><h2>${esc(c.title)}</h2><div class="ref">${esc(c.ref)}</div></div></div>
  <p class="intro">${MATERIALS.length} materials used by every calculator. Click a column to sort. Specific stiffness E/ρ: higher is stiffer for its weight. Thermal distortion α/k: lower holds figure better under heat load.</p>
  <div class="lib-tools"><input id="q" placeholder="Search materials" aria-label="Search materials"><select id="cat" aria-label="Category"><option value="">All categories</option>${cats.map(k => `<option>${esc(k)}</option>`).join('')}</select></div>
  <div class="scroll"><table class="lib" id="lib"></table></div>
  <p class="foot">Glass data: Schott via Vol. 1 Table 3.2 (nd and νd read from the glass code). Metals: Table 3.17, yield taken at a typical high-strength temper. Mirror substrates: Table 3.12. IR materials: typical literature values; fracture strength from Table 6.1. Check vendor datasheets before release.</p></div>`;
  const cols = [['name', 'Material', null], ['E', 'E', 'mod'], ['nu', 'ν', 'none'], ['a', 'α', 'cte'], ['rho', 'ρ', 'dens'], ['k', 'k W/m·K', 'none'], ['S', 'Strength', 'stress'], ['nd', 'nd', 'none'], ['spec', 'E/ρ', 'none'], ['dist', 'α/k', 'none']];
  let sortK = 'name', dir = 1;
  const draw = () => {
    const q = document.getElementById('q').value.toLowerCase(), cat = document.getElementById('cat').value;
    const rows = MATERIALS.filter(m => (!cat || m.cat === cat) && m.name.toLowerCase().includes(q)).map(m => ({ ...m, ...OMC.merit(m) }));
    rows.sort((a, b) => { const x = a[sortK], y = b[sortK]; if (x == null) return 1; if (y == null) return -1; return (typeof x === 'string' ? x.localeCompare(y) : x - y) * dir; });
    const cell = (m, [k, , q]) => { const x = m[k]; if (k === 'name') return `<td>${esc(x)}<br><small style="color:var(--text-3)">${esc(m.cat)}</small></td>`; if (x == null) return '<td>—</td>'; const f = { E: 1e9, a: 1e-6, rho: 1000, S: 1e6 }[k] || 1; return `<td>${esc(nf(q === 'none' ? x : toDisp(x * f, q), 4))}</td>`; };
    document.getElementById('lib').innerHTML = `<thead><tr>${cols.map(([k, l, q]) => `<th data-k="${k}">${esc(l)}${q && q !== 'none' ? ' ' + esc(U(q)[0]) : ''}${k === sortK ? (dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead><tbody>${rows.map(m => `<tr>${cols.map(c2 => cell(m, c2)).join('')}</tr>`).join('')}</tbody>`;
  };
  document.getElementById('q').addEventListener('input', draw);
  document.getElementById('cat').addEventListener('change', draw);
  document.getElementById('lib').addEventListener('click', e => { const k = e.target.closest('th')?.dataset.k; if (!k) return; dir = k === sortK ? -dir : 1; sortK = k; draw(); });
  draw();
}

/* ---------- routing and units ---------- */
function route() {
  const [id, qs] = location.hash.slice(1).split('?'), c = CALCS.find(x => x.id === id) || CALCS[2];
  if (qs && !c.lib) {
    // Shared link: #calc?u=US&key=value… (values in SI). Apply once, then drop them from the address.
    const p = new URLSearchParams(qs), v = vals(c);
    for (const i of c.inputs) if (i.id && p.has(i.id)) { const x = p.get(i.id); v[i.id] = i.type === 'select' ? x : (isFinite(parseFloat(x)) ? parseFloat(x) : v[i.id]); }
    if (p.get('u') === 'US' || p.get('u') === 'SI') { SYS = p.get('u'); syncSys(); }
    exampleOn = null; save();
    history.replaceState(null, '', '#' + c.id);
  }
  cur = c; renderNav(c.id);
  if (figObs) { figObs.disconnect(); figObs = null; }
  c.lib ? renderLib(c) : renderCalc(c);
}
function syncSys() { for (const b of ['SI', 'US']) document.getElementById('u-' + b).setAttribute('aria-pressed', String(b === SYS)); }
function setSys(s) { SYS = s; save(); syncSys(); route(); }
function shareUrl() {
  const base = location.href.split('#')[0];
  if (!cur || cur.lib) return base + '#' + (cur ? cur.id : '');
  const v = vals(cur), p = new URLSearchParams({ u: SYS });
  for (const i of cur.inputs) if (i.id) p.set(i.id, i.type === 'select' ? v[i.id] : +(+v[i.id]).toPrecision(8));
  return base + '#' + cur.id + '?' + p.toString();
}
let toastT;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2200);
}
document.getElementById('u-SI').onclick = () => setSys('SI');
document.getElementById('u-US').onclick = () => setSys('US');
window.addEventListener('hashchange', route);

/* ---------- toolbar: copy link, print, theme, dialogs ---------- */
document.getElementById('share').addEventListener('click', async () => {
  const url = shareUrl();
  try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch (e) { prompt('Copy this link:', url); }
});
document.getElementById('print').addEventListener('click', () => window.print());
document.getElementById('theme').addEventListener('click', () => {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark' ||
    (!document.documentElement.getAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches);
  const t = dark ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem('ehcrea.theme', t); } catch (e) { /* ignore */ }
});
document.getElementById('about-open').addEventListener('click', () => document.getElementById('about').showModal());
document.getElementById('help-open').addEventListener('click', () => document.getElementById('help').showModal());
document.getElementById('about-link').addEventListener('click', e => { e.preventDefault(); document.getElementById('about').showModal(); });
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
setSys(SYS);
}

// Offline support: register the service worker (sw.js, next to the web manifest) so the
// calculator keeps working without a connection and can be installed as an app.
(function () {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  var local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (location.protocol !== 'https:' && !local) return;
  var link = document.querySelector('link[rel="manifest"]');
  var sw = new URL('sw.js', link ? link.href : location.href).href;
  function register() { navigator.serviceWorker.register(sw).catch(function () {}); }
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register);
})();

// "Install app": a toolbar button (where the browser can install directly, e.g. Chrome/Edge)
// and an "Install as an app" section on the About page with an install button or, where the
// browser has no install prompt (Safari, Firefox), short instructions. Texts in EN/DE/NL/TR/ES.
(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  var TEXT = {
    en: { title: 'Install as an app', body: 'This calculator also works offline. Install it as an app to open it in its own window from the Dock, Start menu or home screen, with or without an internet connection. Updates arrive automatically when you are online.', button: 'Install app', installed: 'You are using the installed app.', done: 'Installed. You can now open it from your apps.', mac: 'In Safari on a Mac: choose File › Add to Dock.', ios: 'On iPhone or iPad: tap Share, then Add to Home Screen.', other: 'In Chrome or Edge: click the install icon in the address bar, or open the browser menu and choose Install. In Safari on a Mac: File › Add to Dock. On iPhone or iPad: Share › Add to Home Screen.' },
    de: { title: 'Als App installieren', body: 'Dieser Rechner funktioniert auch offline. Installieren Sie ihn als App, um ihn in einem eigenen Fenster aus dem Dock, dem Startmenü oder vom Startbildschirm zu öffnen, mit oder ohne Internetverbindung. Updates kommen automatisch, sobald Sie online sind.', button: 'App installieren', installed: 'Sie verwenden die installierte App.', done: 'Installiert. Sie können sie jetzt aus Ihren Apps öffnen.', mac: 'In Safari auf dem Mac: Ablage › Zum Dock hinzufügen.', ios: 'Auf iPhone oder iPad: Teilen tippen, dann Zum Home-Bildschirm.', other: 'In Chrome oder Edge: auf das Installationssymbol in der Adressleiste klicken oder im Browsermenü Installieren wählen. In Safari auf dem Mac: Ablage › Zum Dock hinzufügen. Auf iPhone oder iPad: Teilen › Zum Home-Bildschirm.' },
    nl: { title: 'Installeren als app', body: 'Deze calculator werkt ook offline. Installeer hem als app om hem in een eigen venster te openen vanuit het Dock, het Startmenu of het beginscherm, met of zonder internetverbinding. Updates komen automatisch binnen zodra je online bent.', button: 'App installeren', installed: 'Je gebruikt de geïnstalleerde app.', done: 'Geïnstalleerd. Je kunt hem nu openen vanuit je apps.', mac: 'In Safari op een Mac: kies Archief › Voeg toe aan Dock.', ios: 'Op iPhone of iPad: tik op Deel en daarna op Zet op beginscherm.', other: 'In Chrome of Edge: klik op het installatiepictogram in de adresbalk of kies Installeren in het browsermenu. In Safari op een Mac: Archief › Voeg toe aan Dock. Op iPhone of iPad: Deel › Zet op beginscherm.' },
    tr: { title: 'Uygulama olarak yükle', body: 'Bu hesaplayıcı çevrimdışı da çalışır. Dock, Başlat menüsü veya ana ekrandan kendi penceresinde, internet bağlantısı olsun ya da olmasın açmak için uygulama olarak yükleyin. Çevrimiçi olduğunuzda güncellemeler otomatik olarak gelir.', button: 'Uygulamayı yükle', installed: 'Yüklü uygulamayı kullanıyorsunuz.', done: 'Yüklendi. Artık uygulamalarınızdan açabilirsiniz.', mac: 'Mac’te Safari’de: Dosya › Dock’a Ekle.', ios: 'iPhone veya iPad’de: Paylaş’a, ardından Ana Ekrana Ekle’ye dokunun.', other: 'Chrome veya Edge’de: adres çubuğundaki yükleme simgesine tıklayın ya da tarayıcı menüsünden Yükle’yi seçin. Mac’te Safari’de: Dosya › Dock’a Ekle. iPhone veya iPad’de: Paylaş › Ana Ekrana Ekle.' },
    es: { title: 'Instalar como aplicación', body: 'Esta calculadora también funciona sin conexión. Instálala como aplicación para abrirla en su propia ventana desde el Dock, el menú Inicio o la pantalla de inicio, con o sin conexión a internet. Las actualizaciones llegan solas cuando estás en línea.', button: 'Instalar aplicación', installed: 'Estás usando la aplicación instalada.', done: 'Instalada. Ya puedes abrirla desde tus aplicaciones.', mac: 'En Safari en un Mac: Archivo › Añadir al Dock.', ios: 'En iPhone o iPad: toca Compartir y luego Añadir a pantalla de inicio.', other: 'En Chrome o Edge: haz clic en el icono de instalación de la barra de direcciones o elige Instalar en el menú del navegador. En Safari en un Mac: Archivo › Añadir al Dock. En iPhone o iPad: Compartir › Añadir a pantalla de inicio.' }
  };
  // Toolbar order in every ehcrea calculator: … Install app, Help, About, theme.
  var ABOUT_BUTTONS = '#btnAbout, #about-open, #aboutOpen, [data-dialog="about"]';
  var HELP_BUTTONS = '#btnHelp, #help-open, #helpOpen, [data-dialog="help"]';
  var ICON = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2v8M4.5 6.8 8 10.3l3.5-3.5M3 13.5h10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var prompt = null, justInstalled = false;

  function lang() { var l = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase(); return TEXT[l] ? l : 'en'; }
  function tx(k) { return TEXT[lang()][k]; }
  function installed() {
    return justInstalled || window.navigator.standalone === true ||
      (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: window-controls-overlay)').matches));
  }
  function platform() {
    var ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|CriOS|Edg|Firefox|OPR/.test(ua)) return 'mac';
    return 'other';
  }
  function install() {
    if (!prompt) return;
    var p = prompt; prompt = null;
    p.prompt();
    (p.userChoice || Promise.resolve({})).then(function (c) { if (c && c.outcome !== 'accepted') prompt = p; render(); });
    render();
  }

  function addStyle() {
    if (document.getElementById('pwa-install-style')) return;
    var s = document.createElement('style');
    s.id = 'pwa-install-style';
    s.textContent =
      '.pwa-install{margin:1rem 0;padding:.85rem 1rem;border:1px solid var(--border, var(--line, #c9ced6));border-radius:var(--radius, 10px)}' +
      '.pwa-install h3{margin:0 0 .4rem;font-size:1rem}.pwa-install p{margin:.35rem 0}' +
      '.pwa-install .pwa-install-cta{display:inline-flex;align-items:center;gap:.45rem;margin-top:.35rem;padding:.5rem .95rem;border:0;border-radius:999px;font:inherit;font-weight:600;cursor:pointer;background:var(--accent);color:var(--accent-ink, var(--bg, #fff))}' +
      '.pwa-install .pwa-install-cta:hover{filter:brightness(1.08)}.pwa-install .pwa-install-cta:focus-visible{outline:2px solid var(--accent);outline-offset:2px}' +
      '.pwa-install-btn{display:inline-flex;align-items:center;gap:.35rem}.pwa-install-btn svg{flex:none}' +
      '@media (max-width:760px){.pwa-install-btn .pwa-label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}}';
    document.head.appendChild(s);
  }

  function renderToolbar() {
    var btn = document.querySelector('.pwa-install-btn');
    if (!prompt || installed()) { if (btn) btn.remove(); return; }
    var about = document.querySelector(HELP_BUTTONS) || document.querySelector(ABOUT_BUTTONS);
    if (!about) return;
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = (about.className + ' pwa-install-btn').trim();
      btn.addEventListener('click', install);
      about.parentNode.insertBefore(btn, about);
    }
    if (btn.dataset.lang !== lang()) {
      btn.dataset.lang = lang();
      btn.innerHTML = ICON + '<span class="pwa-label">' + tx('button') + '</span>';
      btn.title = tx('button');
      btn.setAttribute('aria-label', tx('button'));
    }
  }

  function renderAbout() {
    var anchor = document.querySelector('.about-support');
    if (!anchor) return;
    var state = lang() + '|' + (installed() ? 'installed' : prompt ? 'prompt' : platform());
    var box = anchor.parentNode.querySelector(':scope > .pwa-install');
    if (box && box.dataset.state === state) return;
    if (!box) { box = document.createElement('section'); box.className = 'pwa-install'; anchor.parentNode.insertBefore(box, anchor); }
    box.dataset.state = state;
    var html = '<h3>' + tx('title') + '</h3><p>' + tx('body') + '</p>';
    if (installed()) html += '<p><strong>' + tx(justInstalled ? 'done' : 'installed') + '</strong></p>';
    else if (prompt) html += '<button type="button" class="pwa-install-cta">' + ICON + '<span>' + tx('button') + '</span></button>';
    else html += '<p>' + tx(platform()) + '</p>';
    box.innerHTML = html;
    var cta = box.querySelector('.pwa-install-cta');
    if (cta) cta.addEventListener('click', install);
  }

  var busy = false;
  function render() {
    if (busy) return;
    busy = true;
    try { addStyle(); renderToolbar(); renderAbout(); } finally { busy = false; }
  }

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); prompt = e; render(); });
  window.addEventListener('appinstalled', function () { prompt = null; justInstalled = true; render(); });
  function start() {
    render();
    // The About content and the page language are re-rendered by the app: keep up with it.
    new MutationObserver(function () { if (!busy) render(); })
      .observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['lang'] });
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

// Google Analytics 4 (one property and stream for all ehcrea calculators on ehcrea.github.io)
// plus a short "Privacy" section on the About page with an off switch. Texts in EN/DE/NL/TR/ES.
// - Loads only on ehcrea.github.io, and never when the browser sends Do Not Track / Global
//   Privacy Control or the visitor turned analytics off (localStorage "ehcrea.analytics" = "off").
// - Only origin + path is reported: ?query and #hash can hold saved inputs and share links.
// - Offline the gtag request simply fails; the service worker does not handle it.
(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  var ID = 'G-0SRRQJ1BBN', KEY = 'ehcrea.analytics';
  var TEXT = {
    en: { title: 'Privacy', body: 'This site uses Google Analytics to count visits and see which calculators are used. Only the page address is sent, without your inputs or results, which stay on your device. Advertising features are off, and Google Analytics does not store IP addresses. Analytics is skipped when your browser sends Do Not Track or Global Privacy Control.', off: 'Turn off analytics on this device', on: 'Turn analytics back on', isOff: 'Analytics is off on this device.', browser: 'Your browser asks not to be tracked, so analytics is off.' },
    de: { title: 'Datenschutz', body: 'Diese Seite verwendet Google Analytics, um Besuche zu zählen und zu sehen, welche Rechner genutzt werden. Gesendet wird nur die Seitenadresse, ohne Ihre Eingaben oder Ergebnisse; diese bleiben auf Ihrem Gerät. Werbefunktionen sind ausgeschaltet, und Google Analytics speichert keine IP-Adressen. Sendet Ihr Browser „Do Not Track“ oder „Global Privacy Control“, wird Analytics nicht geladen.', off: 'Analytics auf diesem Gerät ausschalten', on: 'Analytics wieder einschalten', isOff: 'Analytics ist auf diesem Gerät ausgeschaltet.', browser: 'Ihr Browser bittet darum, nicht verfolgt zu werden, daher ist Analytics ausgeschaltet.' },
    nl: { title: 'Privacy', body: 'Deze site gebruikt Google Analytics om bezoeken te tellen en te zien welke calculators worden gebruikt. Alleen het paginaadres wordt verstuurd, zonder je invoer of resultaten; die blijven op je apparaat. Advertentiefuncties staan uit en Google Analytics slaat geen IP-adressen op. Als je browser Do Not Track of Global Privacy Control meestuurt, wordt Analytics niet geladen.', off: 'Analytics uitzetten op dit apparaat', on: 'Analytics weer aanzetten', isOff: 'Analytics staat uit op dit apparaat.', browser: 'Je browser vraagt om niet gevolgd te worden, dus Analytics staat uit.' },
    tr: { title: 'Gizlilik', body: 'Bu site, ziyaretleri saymak ve hangi hesaplayıcıların kullanıldığını görmek için Google Analytics kullanır. Yalnızca sayfa adresi gönderilir; girdileriniz ve sonuçlarınız gönderilmez, cihazınızda kalır. Reklam özellikleri kapalıdır ve Google Analytics IP adreslerini saklamaz. Tarayıcınız Do Not Track veya Global Privacy Control gönderirse Analytics yüklenmez.', off: 'Bu cihazda analitiği kapat', on: 'Analitiği yeniden aç', isOff: 'Bu cihazda analitik kapalı.', browser: 'Tarayıcınız izlenmemeyi istediği için analitik kapalı.' },
    es: { title: 'Privacidad', body: 'Este sitio usa Google Analytics para contar visitas y ver qué calculadoras se usan. Solo se envía la dirección de la página, sin tus datos ni resultados, que se quedan en tu dispositivo. Las funciones publicitarias están desactivadas y Google Analytics no almacena direcciones IP. Si tu navegador envía Do Not Track o Global Privacy Control, Analytics no se carga.', off: 'Desactivar la analítica en este dispositivo', on: 'Volver a activar la analítica', isOff: 'La analítica está desactivada en este dispositivo.', browser: 'Tu navegador pide no ser rastreado, así que la analítica está desactivada.' }
  };
  function lang() { var l = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase(); return TEXT[l] ? l : 'en'; }
  function tx(k) { return TEXT[lang()][k]; }
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function store(v) { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch (e) { /* private mode */ } }
  function browserOptOut() { return navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1'; }
  function url() { return location.origin + location.pathname; }

  var loaded = false, lastPath = null;
  function pageView() {
    if (!loaded || window['ga-disable-' + ID] || location.pathname === lastPath) return;
    lastPath = location.pathname;
    window.gtag('set', { page_location: url() });
    window.gtag('event', 'page_view', { page_location: url(), page_title: document.title });
  }
  function load() {
    if (loaded || location.hostname !== 'ehcrea.github.io' || stored() === 'off' || browserOptOut()) return;
    loaded = true;
    window['ga-disable-' + ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', ID, { send_page_view: false, page_location: url(), allow_google_signals: false, allow_ad_personalization_signals: false });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
    // The apps move between calculator pages with history.pushState/replaceState.
    ['pushState', 'replaceState'].forEach(function (m) {
      var orig = history[m];
      if (typeof orig !== 'function') return;
      history[m] = function () { var r = orig.apply(this, arguments); setTimeout(pageView, 0); return r; };
    });
    window.addEventListener('popstate', pageView);
    pageView();
  }
  function setOff(off) {
    store(off ? 'off' : null);
    window['ga-disable-' + ID] = off;
    if (!off) { if (loaded) { lastPath = null; pageView(); } else load(); }
    render();
  }

  function addStyle() {
    if (document.getElementById('privacy-note-style')) return;
    var s = document.createElement('style');
    s.id = 'privacy-note-style';
    s.textContent =
      '.privacy-note{margin:1rem 0;padding:.85rem 1rem;border:1px solid var(--border, var(--line, #c9ced6));border-radius:var(--radius, 10px)}' +
      '.privacy-note h3{margin:0 0 .4rem;font-size:1rem}.privacy-note p{margin:.35rem 0}' +
      '.privacy-note .privacy-toggle{margin-top:.25rem;padding:.4rem .85rem;border:1px solid var(--border-strong, var(--border, var(--line, #8a929e)));border-radius:999px;font:inherit;cursor:pointer;background:transparent;color:inherit}' +
      '.privacy-note .privacy-toggle:focus-visible{outline:2px solid var(--accent);outline-offset:2px}';
    document.head.appendChild(s);
  }
  function render() {
    var anchor = document.querySelector('.about-support');
    if (!anchor) return;
    var off = stored() === 'off', browser = browserOptOut();
    var state = lang() + '|' + (browser ? 'browser' : off ? 'off' : 'on');
    var box = anchor.parentNode.querySelector(':scope > .privacy-note');
    if (box && box.dataset.state === state) return;
    addStyle();
    if (!box) { box = document.createElement('section'); box.className = 'privacy-note'; anchor.parentNode.insertBefore(box, anchor.nextSibling); }
    box.dataset.state = state;
    var html = '<h3>' + tx('title') + '</h3><p>' + tx('body') + '</p>';
    if (browser) html += '<p>' + tx('browser') + '</p>';
    else html += (off ? '<p>' + tx('isOff') + '</p>' : '') + '<button type="button" class="privacy-toggle">' + tx(off ? 'on' : 'off') + '</button>';
    box.innerHTML = html;
    var btn = box.querySelector('.privacy-toggle');
    if (btn) btn.addEventListener('click', function () { setOff(!off); var b = box.querySelector('.privacy-toggle'); if (b) b.focus(); });
  }
  function start() {
    load();
    render();
    new MutationObserver(render).observe(document.body, { childList: true, subtree: true });
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
