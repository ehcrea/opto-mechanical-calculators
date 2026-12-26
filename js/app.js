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
  rstiff: { SI: ['N·m/rad', 1], US: ['lbf·in/rad', LBF * IN] },
  kic: { SI: ['MPa·√m', 1e6], US: ['ksi·√in', 1e3 * PSI * Math.sqrt(IN)] },
  se: { SI: ['1/m²', 1], US: ['1/in²', 1 / (IN * IN)] }, adens: { SI: ['kg/m²', 1], US: ['lb/ft²', LB / 0.09290304] },
  time: { SI: ['h', 3600] }, cond: { SI: ['W/(m·K)', 1], US: ['BTU/(h·ft·°F)', 1.730735] }, cp: { SI: ['J/(kg·K)', 1], US: ['BTU/(lb·°F)', 4186.8] },
  sec: { SI: ['s', 1] }, life: { SI: ['years', 3.15576e7] }, vel: { SI: ['m/s', 1], US: ['in/s', IN] },
  rcompl: { SI: ['µrad/(N·m)', 1e-6], US: ['µrad/(lbf·in)', 1e-6 / (LBF * IN)] },
  uvel: { SI: ['µm/s', 1e-6], US: ['µin/s', 2.54e-8] },
  nm: { SI: ['nm', 1e-9] }, nmcm: { SI: ['nm/cm', 1e-7] }, ks: { SI: ['×10⁻⁶ mm²/N', 1e-12] }, irr: { SI: ['W/m²', 1], US: ['W/in²', 1 / (IN * IN)] },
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
let LF = null;                                     // last chart drawn: scales and curves, for the readout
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
  LF = { X, Y, M, W, H, xl: o.xl, yl: o.yl, inv: px => { const q = x0 + (px - M.l) / (W - M.l - M.r) * (x1 - x0); return o.logx ? 10 ** q : q; }, ser: [] };
  return { X, Y, s, M };
}
const path = (pts, X, Y) => { if (LF && LF.X === X && pts.length > 2) LF.ser.push(pts); return 'M' + pts.map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('L'); };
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

/* line chart in display units: pts [[x, y]], optional horizontal limit [label, y] and marker [x, y, label] */
function curve(W, H, pts, o) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]).concat(o.limit ? [o.limit[1]] : [], o.mark ? [o.mark[1]] : []).filter(y => isFinite(y) && (!o.logy || y > 0));
  const ylo = o.ylo != null ? Math.min(o.ylo, ...ys) : o.logy ? Math.min(...ys) / 1.5 : 0, yhi = o.ylo != null ? Math.max(...ys) + (Math.max(...ys) - ylo) * 0.08 : Math.max(...ys) * (o.logy ? 1.5 : 1.08) || 1;
  const F = frame(W, H, { x: [Math.min(...xs), Math.max(...xs)], y: [ylo, yhi], logx: o.logx, logy: o.logy, xl: o.xl, yl: o.yl });
  let s = F.s;
  if (o.limit) { const y = F.Y(o.limit[1]); s += `<line x1="${F.M.l}" x2="${W - F.M.r}" y1="${y}" y2="${y}" stroke="var(--ok)" stroke-width="2" stroke-dasharray="6 4"/><text x="${W - F.M.r - 6}" y="${y - 7}" text-anchor="end" fill="var(--ok)">${esc(o.limit[0])}</text>`; }
  s += `<path d="${path(pts.filter(p => isFinite(p[1]) && (!o.logy || p[1] > 0)), F.X, F.Y)}" fill="none" stroke="var(--accent)" stroke-width="2.5"/>`;
  if (o.mark && isFinite(o.mark[1])) { const x = F.X(o.mark[0]), y = F.Y(o.mark[1]); s += `<circle cx="${x}" cy="${y}" r="6" fill="var(--accent)"/><text x="${x + 10}" y="${y - 10}">${esc(o.mark[2] || '')}</text>`; }
  return s;
}
/* several series in display units: ser [{pts, label, color, w, dash}], optional marker [x, y, label] */
function lines(W, H, ser, o) {
  const P = ser.flatMap(c => c.pts).filter(p => isFinite(p[1]) && (!o.logy || p[1] > 0)), xs = P.map(p => p[0]), ys = P.map(p => p[1]).concat(o.mark ? [o.mark[1]] : []);
  const ylo = o.logy ? Math.min(...ys) / 1.5 : Math.min(0, ...ys) * 1.08, yhi = Math.max(...ys) * (o.logy ? 1.5 : 1.08) || 1;
  const F = frame(W, H, { x: o.x || [Math.min(...xs), Math.max(...xs)], y: [ylo, yhi], logx: o.logx, logy: o.logy, xl: o.xl, yl: o.yl });
  let s = F.s;
  ser.forEach(c => {
    const q = c.pts.filter(p => isFinite(p[1]) && (!o.logy || p[1] > 0)); if (!q.length) return;
    s += `<path d="${path(q, F.X, F.Y)}" fill="none" stroke="${c.color || 'var(--accent)'}" stroke-width="${c.w || 2.5}"${c.dash ? ` stroke-dasharray="${c.dash}"` : ''}/>`;
    if (c.label) { const e = q[q.length - 1]; s += `<text x="${(F.X(e[0]) - 4).toFixed(1)}" y="${(F.Y(e[1]) - 5).toFixed(1)}" text-anchor="end" font-size="9" fill="${c.color || 'var(--accent)'}">${esc(c.label)}</text>`; }
  });
  if (o.mark && isFinite(o.mark[1])) { const x = F.X(o.mark[0]), y = F.Y(o.mark[1]); s += `<circle cx="${x}" cy="${y}" r="6" fill="var(--accent)"/><text x="${x + 10}" y="${y - 10}">${esc(o.mark[2] || '')}</text>`; }
  return s;
}
const range = (a, b, n, log) => Array.from({ length: n + 1 }, (_, i) => log ? a * (b / a) ** (i / n) : a + (b - a) * i / n);
const ARROW = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10Z" fill="var(--accent)"/></marker></defs>`;
/* fracture toughness, Vol. 1 Table 11.2 (MPa·√m) */
const KICS = [['Corning 7940 fused silica', 0.74], ['Corning 7971 ULE', 0.75], ['Corning 7740 Pyrex', 0.76], ['Schott BK7', 0.85], ['Schott BK1', 0.82], ['Schott K3', 0.79],
  ['Schott K7', 0.95], ['Schott SK7', 0.87], ['Schott SK11', 0.78], ['Schott SK16', 0.78], ['Schott BaK2', 0.72], ['Schott BaF3', 0.67], ['Schott F2', 0.55], ['Schott F5', 0.63],
  ['Schott SF1', 0.64], ['Schott SF7', 0.67], ['SF58', 0.38], ['LaK10', 0.95], ['KzF6', 1.03], ['ZnSe', 0.5], ['ZnS', 1.0], ['Germanium (single crystal)', 0.7], ['Silicon', 0.9],
  ['ALON', 1.4], ['Sapphire', 2.0], ['Y₂O₃', 0.7], ['SiC', 4.0], ['Diamond (single crystal)', 3.4]].map(([name, K]) => ({ name, K, cat: '' }));
SRC.kic = () => KICS;
/* coefficient of thermal defocus δG and thermo-optic coefficient γG (ppm/K), Vol. 1 Table 3.11 (after Jamieson 1992) */
const DGTABLE = [["BAF3",-4.09,11.51],["BAF4",-4.04,11.76],["BAF5",-2.74,11.26],["BAF50",-7.17,9.43],["BAF52",-8.0,8.8],["BAF53",-1.92,11.08],["BAF54",-1.96,10.44],["BAF8",-1.69,12.31],["BAF9",-0.6,12.4],["BAK1",-5.72,9.48],["BAK2",-6.96,9.04],["BAK4",-3.0,11.0],["BAK5",-6.73,8.87],["BAK50",8.99,16.39],["BAK6",-4.91,9.69],["BALF4",0.26,13.06],["BALF5",-7.27,8.93],["BALF50",-8.19,8.41],["BALF51",-6.75,9.45],["BALF6",-2.03,11.37],["BALF8",-6.5,10.1],["BALK1",-10.94,7.26],["BALKN3",-5.82,9.98],["BASF1",-5.11,11.89],["BASF10",-5.38,11.82],["BASF13",-2.17,12.03],["BASF5",6.36,22.16],["BASF51",6.32,17.12],["BASF52",4.51,14.91],["BASF54",-0.06,14.54],["BASF55",5.63,15.83],["BASF56",-2.36,13.84],["BASF57",-2.21,11.99],["BASF6",-3.69,11.11],["BASF64",-3.68,10.92],["BK1",-6.54,8.86],["BK10",-1.49,10.11],["BK3",1.81,12.41],["BK6",-5.88,9.72],["BK7",-4.33,9.87],["F1",-5.32,12.08],["F14",-2.36,13.44],["F15",-3.26,12.94],["F2",-3.82,12.58],["F3",-2.58,13.42],["F4",-4.37,12.23],["F5",-2.48,13.52],["F6",-3.79,13.21],["F9",-2.2,13.2],["FK3",-11.66,4.74],["FK5",-14.89,3.51],["FK51",-29.35,-2.15],["FK52",-30.68,-1.88],["FK54",-30.66,-1.46],["FN11",-3.93,11.07],["K10",-1.04,11.96],["K11",-2.31,10.49],["K3",-7.08,9.52],["K3 (second entry)",-1.84,11.36],["K4",-3.01,11.59],["K5",-7.76,8.64],["K50",-2.18,11.82],["K51",5.75,14.35],["K7",-8.03,9.52],["KF3",-3.96,12.24],["KF50",-1.63,12.97],["KF9",-1.42,12.18],["KZFN1",-3.39,10.81],["KZFS1",-2.01,7.99],["KZFS6",-0.96,9.24],["KZFS8",3.3,13.9],["KZFSN2",-1.54,10.66],["KZFSN2 (second entry)",1.82,10.82],["KZFSN4",1.89,10.89],["KZFSN5",2.04,11.04],["KZFSN7",2.61,12.21],["LAF2",-9.02,7.18],["LAF21",-1.9,9.9],["LAF22",-4.24,9.76],["LAF25",2.79,14.39],["LAF26",3.35,14.55],["LAF3",-7.33,7.87],["LAF9",3.11,17.51],["LAFN10",-0.15,11.25],["LAFN23",-9.08,7.12],["LAFN24",0.85,11.65],["LAFN28",-1.18,10.42],["LAFN7",3.46,14.06],["LAK10",-1.15,10.25],["LAK11",-7.96,6.44],["LAK21",-7.63,5.97],["LAK23",-11.19,4.61],["LAK28",-0.73,10.67],["LAK8",-1.07,10.13],["LAK9",-2.89,9.71],["LAKL21",-3.28,8.92],["LAKN12",-9.69,5.51],["LAKN13",-11.03,5.77],["LAKN14",-2.27,8.73],["LAKN16",1.25,11.85],["LAKN7",-7.86,6.34],["LASF11",-0.14,11.46],["LASF13",3.1,15.5],["LASF3",0.66,11.66],["LASF32",-4.37,11.43],["LASFN15",-2.33,10.67],["LASFN30",-2.04,10.36],["LASFN31",-2.64,10.96],["LASFN9",-3.18,11.62],["LF1",-6.45,10.55],["LF3",-5.07,11.13],["LF5",-6.75,11.45],["LF8",-6.76,10.24],["LGSK2",-20.31,3.89],["LLF1",-5.01,11.19],["LLF4",-5.73,10.67],["LLF6",-3.53,11.47],["LaSF11",-0.14,11.46],["PK2",-3.95,9.85],["PK3",-4.58,9.62],["PK50",-11.42,6.18],["PK51",-31.82,-5.62],["PK51A",-28.12,-2.72],["PSK2",-3.97,8.83],["PSK3",-3.58,8.82],["PSK50",-11.64,5.56],["PSK52",-11.55,5.45],["PSK53",-15.37,3.43],["SF1",0.11,16.31],["SF10",1.05,16.05],["SF11",8.01,20.21],["SF12",-1.89,13.71],["SF13",2.96,17.16],["SF14",5.75,18.95],["SF15",-1.15,14.65],["SF16",-3.01,13.79],["SF18",1.02,17.22],["SF19",-0.27,15.13],["SF2",-3.33,13.47],["SF3",0.33,17.13],["SF4",2.51,18.51],["SF5",-2.18,14.22],["SF50",-8.73,11.47],["SF53",0.42,16.82],["SF54",1.69,17.09],["SF55",0.64,17.04],["SF56",-0.1,15.7],["SF57",4.81,21.41],["SF58",4.09,22.09],["SF6",3.72,19.92],["SF61",1.62,17.42],["SF62",-1.17,15.23],["SF63",0.82,17.22],["SF7",-1.82,13.98],["SF9",0.97,17.32],["SFL56",-8.36,9.04],["SFL6",-9.61,8.39],["SFN64",-7.3,9.7],["SK1",-1.62,10.58],["SK10",-5.03,8.97],["SK11",-3.51,9.49],["SK12",-3.54,9.26],["SK14",-3.6,8.4],["SK15",-5.89,7.91],["SK16",-5.68,6.92],["SK19",-4.14,8.66],["SK2",-0.67,11.33],["SK20",-3.38,9.42],["SK4",-4.22,8.58],["SK5",-1.67,9.33],["SK51",-12.69,5.11],["SK52",0.34,12.34],["SK55",-3.05,8.95],["SK6",-0.94,11.46],["SK9",-0.26,11.74],["SKN18",0.18,12.98],["SSK1",-1.4,11.2],["SSK2",-1.51,10.89],["SSK4",-3.46,8.74],["SSK51",-6.86,8.34],["SSK52",-3.53,9.87],["SSKN8",-4.94,9.26],["TIF2",-9.87,7.33],["TiK1",-17.85,2.75],["ZK5",-6.8,10.6],["ZKN7",6.07,15.07],["AMTIR1",33.47,59.47],["CdTe",52.46,61.46],["CsBr",68.84,164.64],["CsI",-174.05,-74.05],["GaAs",58.56,70.36],["Germanium",124.87,136.27],["KBr",-106.44,-51.24],["KCl",-99.25,-27.25],["KI",-125.76,-40.56],["KRS5",-233.22,-111.22],["NaCl",-97.44,-9.44],["Silicon",61.93,66.93],["ZnS",26.17,41.97],["ZnSe",34.12,49.32],["Acrylic",-278.4,-154.4],["Polycarbonate",-253.4,-117.4],["Polystyrene",-289.7,-189.7],["SAN",-246.5,-146.5],["CG305974",-1076.26,1076.26],["CG505257",-923.66,-923.66],["CG710209",-926.27,-926.27],["CG810184",-1113.27,-1113.27]];
const DGCATS = {"AMTIR1":"IR & crystal","CdTe":"IR & crystal","CsBr":"IR & crystal","CsI":"IR & crystal","GaAs":"IR & crystal","Germanium":"IR & crystal","KBr":"IR & crystal","KCl":"IR & crystal","KI":"IR & crystal","KRS5":"IR & crystal","NaCl":"IR & crystal","Silicon":"IR & crystal","ZnS":"IR & crystal","ZnSe":"IR & crystal","Acrylic":"Plastic","Polycarbonate":"Plastic","Polystyrene":"Plastic","SAN":"Plastic","CG305974":"Index-matching liquid","CG505257":"Index-matching liquid","CG710209":"Index-matching liquid","CG810184":"Index-matching liquid"};
SRC.dg = () => DGTABLE.map(([name, dG, gG]) => ({ name, dG, gG, cat: DGCATS[name] || 'Schott glass (1992 names)' }));

/* ---------- construction sketches (schematic, not to scale; labels show the current inputs) ---------- */
const SKDEFS = '<defs><pattern id="skh" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="var(--surface)"/><line x1="0" y1="0" x2="0" y2="7" stroke="var(--text-3)" stroke-width="1.4"/></pattern>'
  + '<marker id="skd" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1L10,5L0,9Z" fill="var(--text-2)"/></marker>'
  + '<marker id="skf" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10Z" fill="var(--accent)"/></marker>'
  + '<linearGradient id="skg" x1="0" x2="1"><stop offset="0" stop-color="#e5533d" stop-opacity=".55"/><stop offset="1" stop-color="#3d7be5" stop-opacity=".45"/></linearGradient></defs>';
const MET = 'fill="url(#skh)" stroke="var(--text)" stroke-width="1.5"', GLS = 'fill="var(--glass)" stroke="var(--text)" stroke-width="2"';
const SK = {
  txt: (x, y, t, a = 'start', cls = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}"${cls ? ` fill="${cls}"` : ''}>${esc(t)}</text>`,
  poly: (P, at) => `<path d="M${P.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L')}Z" ${at}/>`,
  line: (x1, y1, x2, y2, at = 'stroke="var(--text)" stroke-width="2"') => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" ${at}/>`,
  axis: (x1, x2, y) => `<line x1="${x1}" x2="${x2}" y1="${y}" y2="${y}" stroke="var(--text-3)" stroke-dasharray="12 4 2 4"/>`,
  /* dimension between two points; label placed at the middle, offset perpendicular by off px */
  dim(x1, y1, x2, y2, t, off = 0, a) {
    const L = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / L, ny = (x2 - x1) / L;
    const [p1, p2] = [[x1 + nx * off, y1 + ny * off], [x2 + nx * off, y2 + ny * off]];
    let s = off ? SK.line(x1, y1, p1[0] + nx * 4 * Math.sign(off), p1[1] + ny * 4 * Math.sign(off), 'stroke="var(--text-3)"') + SK.line(x2, y2, p2[0] + nx * 4 * Math.sign(off), p2[1] + ny * 4 * Math.sign(off), 'stroke="var(--text-3)"') : '';
    s += `<line x1="${p1[0].toFixed(1)}" y1="${p1[1].toFixed(1)}" x2="${p2[0].toFixed(1)}" y2="${p2[1].toFixed(1)}" stroke="var(--text-2)" stroke-width="1.2" marker-start="url(#skd)" marker-end="url(#skd)"/>`;
    const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2, horiz = Math.abs(x2 - x1) >= Math.abs(y2 - y1);
    return s + (horiz ? SK.txt(mx, my - 6, t, a || 'middle') : SK.txt(mx + (a === 'end' ? -6 : 6), my + 4, t, a || 'start'));
  },
  force: (x1, y1, x2, y2, t, a = 'middle') => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#skf)"/>` + (t ? SK.txt(x1 + (x1 - x2) * 0.15, y1 + (y1 - y2) * 0.15 + 4, t, a) : ''),
  spring(x, y1, y2, w = 12) { const n = 8, h = (y2 - y1) / (n + 2); let d = `M${x},${y1}L${x},${y1 + h}`; for (let i = 0; i < n; i++) d += `L${x + (i % 2 ? -w : w)},${y1 + h * (i + 1.5)}`; return `<path d="${d}L${x},${y2 - h}L${x},${y2}" fill="none" stroke="var(--text)" stroke-width="2"/>`; },
  damper: (x, y1, y2) => { const m = (y1 + y2) / 2; return SK.line(x, y1, x, m - 4) + `<path d="M${x - 11},${m - 12}L${x - 11},${m + 12}L${x + 11},${m + 12}L${x + 11},${m - 12}" fill="none" stroke="var(--text)" stroke-width="2"/>` + SK.line(x - 8, m - 4, x + 8, m - 4, 'stroke="var(--text)" stroke-width="3"') + SK.line(x, m + 12, x, y2); },
  ground: (x1, x2, y, h = 14) => `<rect x="${x1}" y="${y}" width="${x2 - x1}" height="${h}" ${MET}/>`,
  gravity: (x, y, len = 34) => SK.force(x, y, x, y + len, '') + SK.txt(x + 8, y + len / 2 + 4, 'g'),
  arcArrow(cx, cy, r, a1, a2, t) { const p = a => [cx + r * Math.cos(a), cy + r * Math.sin(a)], [x1, y1] = p(a1), [x2, y2] = p(a2); return `<path d="M${x1.toFixed(1)},${y1.toFixed(1)}A${r},${r} 0 ${Math.abs(a2 - a1) > Math.PI ? 1 : 0} ${a2 > a1 ? 1 : 0} ${x2.toFixed(1)},${y2.toFixed(1)}" fill="none" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#skf)"/>` + (t ? SK.txt(x1 - 6, y1 - 8, t, 'end') : ''); }
};
const SKV = (sym, x, q, p = 3) => `${sym} = ${fq(x, q, p)}`;

/* upper half-section of a biconvex lens in a cell, optical axis along the bottom.
   o.left: 'shoulder' | null; o.right: 'thread' | 'flange' | 'clip' | null; o.gap (px radial gap), o.elast, o.corner ('sharp'|'tangent'|'toroid') */
function cellSketch(W, H, o = {}) {
  const ax = H - 30, top = 40, wallT = 20, gap = o.gap || 2, rimY = top + wallT + gap + (o.elast ? 10 : 0);
  const hL = ax - rimY, cx = W / 2, tc = Math.min(130, W * 0.24), sg = Math.min(34, tc * 0.3);
  const xl0 = cx - tc / 2, xr0 = cx + tc / 2, xl1 = xl0 + sg, xr1 = xr0 - sg, rc = 0.78;
  const S = (x0, sgn) => Array.from({ length: 21 }, (_, i) => { const r = hL * i / 20; return [x0 + sgn * sg * (r / hL) ** 2, ax - r]; });
  const lens = S(xl0, 1).concat(S(xr0, -1).reverse());
  const pl = [xl0 + sg * rc * rc, ax - rc * hL], pr = [xr0 - sg * rc * rc, ax - rc * hL];
  const cellX1 = xl1 - 80, cellX2 = xr1 + 80, wallBot = top + wallT;
  let s = SKDEFS + SK.axis(14, W - 14, ax) + SK.txt(W - 16, ax - 6, 'optical axis', 'end');
  s += `<rect x="${cellX1}" y="${top}" width="${cellX2 - cellX1}" height="${wallT}" ${MET}/>` + SK.txt(cellX1 + 4, top - 6, 'cell');
  if (o.elast) s += `<rect x="${xl1}" y="${wallBot}" width="${xr1 - xl1}" height="${rimY - wallBot}" fill="var(--accent)" fill-opacity=".35" stroke="var(--accent)"/>`;
  s += SK.poly(lens, GLS);
  if (o.left === 'shoulder') s += SK.poly([[cellX1, wallBot], [pl[0], wallBot], [pl[0], pl[1]], [cellX1, pl[1]]], MET) + SK.txt(cellX1 + 4, pl[1] + 16, 'shoulder');
  if (o.right === 'thread' || o.right === 'corner') {
    const m = 2 * sg * rc / hL, up = Math.min(30, pr[1] - wallBot - 4), dn = 14, nn = Math.hypot(1, m), rr = 11;
    const pa = [pr[0] - m * up, pr[1] - up], pb = [pr[0] + m * dn, pr[1] + dn], c = [pr[0] + rr / nn, pr[1] - rr * m / nn];
    if (o.corner === 'tangent') s += SK.poly([[pa[0], wallBot], pa, pr, pb, [cellX2, pb[1]], [cellX2, wallBot]], MET);
    else if (o.corner === 'toroid') s += `<path d="M${(c[0] - rr).toFixed(1)},${wallBot}L${(c[0] - rr).toFixed(1)},${c[1].toFixed(1)}A${rr},${rr} 0 0 0 ${c[0].toFixed(1)},${(c[1] + rr).toFixed(1)}L${cellX2},${(c[1] + rr).toFixed(1)}L${cellX2},${wallBot}Z" ${MET}/>`;
    else s += SK.poly([[pr[0], pr[1]], [cellX2, pr[1]], [cellX2, wallBot], [pr[0], wallBot]], MET);
    if (o.right === 'thread') { let d = ''; for (let x = pr[0] + 4; x < cellX2 - 6; x += 9) d += `M${x},${wallBot}L${x + 4.5},${wallBot + 5}L${x + 9},${wallBot}`; s += `<path d="${d}" fill="none" stroke="var(--text)" stroke-width="1.3"/>` + SK.txt(cellX2 + 6, top + 10, 'retainer'); }
  }
  if (o.right === 'flange') s += SK.poly([[pr[0], wallBot], [pr[0] + 10, wallBot], [pr[0] + 10, pr[1]], [pr[0], pr[1]]], MET) + `<rect x="${pr[0] + 10}" y="${wallBot}" width="${cellX2 - pr[0] - 10}" height="16" ${MET}/>` ;
  if (o.right === 'clip') s += SK.poly([[pr[0], wallBot + 2], [pr[0] + 5, wallBot + 2], [pr[0] + 5, pr[1]], [pr[0], pr[1]]], 'fill="var(--text-2)" stroke="var(--text)"') + `<circle cx="${pr[0] + 14}" cy="${wallBot + 9}" r="5" fill="var(--surface)" stroke="var(--text)" stroke-width="2"/>` + SK.txt(pr[0] + 22, wallBot + 13, 'clip');
  return { s, ax, top, wallBot, rimY, hL, cx, pl, pr, xl0, xr0, xl1, xr1, cellX1, cellX2 };
}
/* single-degree-of-freedom mount on a base */
function sdofSketch(W, H, labels, input) {
  const cx = W / 2, by = H - 46, my = 40, mh = 54, mw = Math.min(170, W * 0.4);
  let s = SKDEFS + SK.ground(cx - mw, cx + mw, by) + `<rect x="${cx - mw / 2}" y="${my}" width="${mw}" height="${mh}" rx="6" ${GLS}/>`;
  s += SK.spring(cx - mw / 4, my + mh, by) + SK.damper(cx + mw / 4, my + mh, by);
  s += SK.txt(cx, my + mh / 2 + 5, labels[0], 'middle') + SK.txt(cx - mw / 4 - 22, (my + mh + by) / 2 + 4, labels[1], 'end') + SK.txt(cx + mw / 4 + 22, (my + mh + by) / 2 + 4, labels[2]);
  s += input(cx, by, mw);
  return s;
}
/* flat plate edge with a surface flaw under tension */
function flawSketch(W, H, c, later) {
  const cx = W / 2, y1 = H / 2 - 40, y2 = H / 2 + 30, x1 = 70, x2 = W - 70, d = 26;
  let s = SKDEFS + `<rect x="${x1}" y="${y1}" width="${x2 - x1}" height="${y2 - y1}" ${GLS}/>`;
  s += `<path d="M${cx - 9},${y1}Q${cx},${y1 + 2 * d} ${cx + 9},${y1}" fill="var(--surface)" stroke="var(--err)" stroke-width="2"/>`;
  if (later) s += `<path d="M${cx - 16},${y1}Q${cx},${y1 + 2 * d * 1.7} ${cx + 16},${y1}" fill="none" stroke="var(--err)" stroke-width="1.5" stroke-dasharray="4 3"/>`;
  s += SK.dim(cx + 30, y1, cx + 30, y1 + d, c) + SK.force(x1 - 4, (y1 + y2) / 2, 18, (y1 + y2) / 2, '') + SK.force(x2 + 4, (y1 + y2) / 2, W - 18, (y1 + y2) / 2, '');
  return { s, cx, y1, y2, x1, x2 };
}
/* mirror seen face-on: circle with optional central hole */
function faceSketch(W, H, D, Dh) {
  const cx = W / 2, cy = H / 2 + 6, R = Math.min(W, H) / 2 - 30, k = R / (D / 2);
  let s = SKDEFS + `<circle cx="${cx}" cy="${cy}" r="${R}" ${GLS}/>`;
  if (Dh > 0) s += `<circle cx="${cx}" cy="${cy}" r="${Dh / 2 * k}" fill="var(--surface-2)" stroke="var(--text)" stroke-width="2"/>`;
  return { s, cx, cy, R, k };
}
const dot = (x, y, r = 5) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="var(--accent)" stroke="var(--surface)" stroke-width="1.5"/>`;
/* construction sketch per calculator (called with this = the calculator) */
// long captions get smaller letters on a narrow drawing, so they stay inside it
const smallText = (W, t) => W < 420 ? t.replace('<text ', '<text style="font-size:11px" ') : t;
const SKETCH = {
  hardness(W, H, v, r) {
    const keys = Object.keys(OMC.HARDSCALES), top = 74, bot = H - 20, Y = y => top + (y - 150) / (850 - 150) * (bot - top), dx = (W - 60) / keys.length;
    let s = SKDEFS;
    keys.forEach((k, i) => {
      const S = OMC.HARDSCALES[k], x = 40 + dx * (i + 0.5), P = S.pts;
      s += SK.line(x, Y(P[0][1]), x, Y(P.at(-1)[1]), 'stroke="var(--text)" stroke-width="1.5"');
      let last = -99;
      P.forEach(([val, y]) => { s += SK.line(x - 4, Y(y), x, Y(y), 'stroke="var(--text)"'); if (Math.abs(Y(y) - last) >= 12 && (last = Y(y))) s += `<text x="${(x - 6).toFixed(1)}" y="${(Y(y) + 4).toFixed(1)}" text-anchor="end" font-size="10">${nf(val, 3)}</text>`; });
      s += `<text x="${x.toFixed(1)}" y="${top - 34}" text-anchor="middle" font-size="11">${esc(S.name.replace(' (kg/mm²)', '').replace('Rockwell ', 'R'))}</text>`;
      s += `<text x="${x.toFixed(1)}" y="${top - 18}" text-anchor="middle" font-size="11" font-weight="600" fill="var(--accent)">${r[k] != null ? nf(r[k], 3) : '–'}</text>`;
      if (r[k] != null) s += dot(x, Y(r.y), 4);
    });
    return s + `<line x1="20" x2="${W - 20}" y1="${Y(r.y).toFixed(1)}" y2="${Y(r.y).toFixed(1)}" stroke="var(--accent)" stroke-dasharray="5 4"/>` + SK.txt(16, 20, 'Fig. 3.22 redrawn: read across at one height');
  },
  vc(W, H, v, r) {
    return sdofSketch(W, H, ['instrument on its table', 'isolators', 'damping'], (cx, by, mw) => {
      let s = ''; for (let i = 0; i < 5; i++) { const x = cx - mw + 20 + i * (2 * mw - 40) / 4; s += `<path d="M${x - 10},${by + 26}q5,-6 10,0t10,0" fill="none" stroke="var(--accent)" stroke-width="2"/>`; }
      return s + SK.txt(cx, by + 44, `floor: ${fq(r.v, 'uvel', 3)} rms at ${fq(v.f, 'hz', 3)}`, 'middle');
    }) + SK.txt(16, 22, r.best ? `meets ${r.best.n}` : 'above every curve', 'start', r.best ? 'var(--ok)' : 'var(--err)');
  },
  anamorphic(W, H, v, r) {
    // trace the beam centre and edges through two prisms; maths y-up, flipped when drawn
    const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
    const s0 = Math.min(H * 0.42, W * 0.2), A = v.A, n = v.n;
    const tri = sz => [[0, sz * 0.6], [-sz * Math.tan(A / 2) * 1.0, sz * 0.6 - sz], [sz * Math.tan(A / 2) * 1.0, sz * 0.6 - sz]];
    const phi = A / 2 - v.I1, T1 = tri(s0).map(p => rot(p, phi));
    const polys = [T1.map(p => [p[0] + W * 0.28, p[1]])];
    const dot2 = (p, q) => p[0] * q[0] + p[1] * q[1];
    const trace = (p, d) => {
      const out = [p]; let inside = -1;
      for (let k = 0; k < 8; k++) {
        let best = null;
        polys.forEach((P, pi) => P.forEach((a, i) => { const b = P[(i + 1) % P.length], e = [b[0] - a[0], b[1] - a[1]], den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-12) return;
          const w = [a[0] - p[0], a[1] - p[1]], t = (w[0] * e[1] - w[1] * e[0]) / den, u = (w[0] * d[1] - w[1] * d[0]) / den;
          if (t > 1e-6 && u >= 0 && u <= 1 && (!best || t < best.t)) { let N = [e[1], -e[0]]; const L = Math.hypot(...N); N = [N[0] / L, N[1] / L]; best = { t, pi, N, q: [p[0] + t * d[0], p[1] + t * d[1]] }; } }));
        if (!best) break;
        let N = best.N; if (dot2(N, d) > 0) N = [-N[0], -N[1]];
        const eta = inside < 0 ? 1 / n : n, ci = -dot2(N, d), kk = 1 - eta * eta * (1 - ci * ci);
        out.push(best.q); p = best.q;
        if (kk < 0) { d = [d[0] + 2 * ci * N[0], d[1] + 2 * ci * N[1]]; continue; }
        d = [eta * d[0] + (eta * ci - Math.sqrt(kk)) * N[0], eta * d[1] + (eta * ci - Math.sqrt(kk)) * N[1]]; inside = inside < 0 ? best.pi : -1;
      }
      return { pts: out, d };
    };
    const yc = 0, w0 = Math.min(s0 * 0.22, 30), x0 = 10;
    const c1 = trace([x0, yc], [1, 0]), psi = Math.atan2(c1.d[1], c1.d[0]), M = r.M;
    // prism 2: mirror of prism 1 (y -> -y), scaled by M, rotated by psi, placed so the centre ray crosses it like prism 1
    // prism 2 = prism 1 mirrored about the beam, scaled by M and turned to the deviated beam, entered at the same local point
    const c1in = c1.pts[1], c1out = c1.pts[2], ex = c1in[0] - W * 0.28;
    const T2l = T1.map(p => rot([p[0] * M, -p[1] * M], psi)), e2 = rot([ex * M, 0], psi), S = Math.max(W * 0.22, s0 * 1.3);
    const at = [c1out[0] + c1.d[0] * S, c1out[1] + c1.d[1] * S], c2 = [at[0] - e2[0], at[1] - e2[1]];
    polys.push(T2l.map(p => [p[0] + c2[0], p[1] + c2[1]]));
    const rays = [-w0 / 2, 0, w0 / 2].map(o => trace([x0, yc + o], [1, 0]));
    const ext = rays.map(t => { const q = t.pts.at(-1); return [...t.pts, [q[0] + t.d[0] * 2000, q[1] + t.d[1] * 2000]]; });
    const all = polys.flat().concat(rays.flatMap(t => t.pts)), ys = all.map(p => p[1]), xs = all.map(p => p[0]);
    const k = Math.min(1, (H - 70) / (Math.max(...ys) - Math.min(...ys) + 1), (W - 30) / (Math.max(...xs) - x0 + 40)), oy = (Math.max(...ys) + Math.min(...ys)) / 2;
    const X = x => 10 + (x - x0) * k, Y = y => H / 2 + 8 - (y - oy) * k;
    let s = SKDEFS + polys.map(P => SK.poly(P.map(p => [X(p[0]), Y(p[1])]), GLS)).join('');
    s += `<clipPath id="ana-c"><rect x="0" y="0" width="${W}" height="${H}"/></clipPath>` + ext.map((P, i) => `<path clip-path="url(#ana-c)" d="M${P.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join('L')}" fill="none" stroke="var(--accent)" stroke-width="${i === 1 ? 2 : 1.2}"${i === 1 ? '' : ' stroke-dasharray="4 3"'}/>`).join('');
    return s + SK.txt(16, 22, `width ×${nf(r.M, 3)} per prism, ×${nf(r.pair, 3)} for the pair`) + SK.txt(16, H - 8, `n = ${nf(n, 4)}, apex ${fq(A, 'ang', 3)}, incidence ${fq(v.I1, 'ang', 3)}`);
  },
  dof(W, H, v, r) {
    const names = ['Tx', 'Ty', 'Tz', 'Rx', 'Ry', 'Rz'], n = Math.max(6, r.C), bw = Math.min(56, (W - 40) / n - 6), y = H / 2 - 30, x0 = (W - n * (bw + 6)) / 2;
    let s = SKDEFS;
    for (let i = 0; i < n; i++) {
      const x = x0 + i * (bw + 6), filled = i < r.C, extra = i >= 6;
      s += `<rect x="${x.toFixed(1)}" y="${y}" width="${bw.toFixed(1)}" height="46" rx="5" fill="${extra ? 'var(--err)' : filled ? 'var(--accent)' : 'var(--surface)'}" fill-opacity="${filled ? 0.75 : 1}" stroke="var(--text)" stroke-width="1.5"/>`;
      s += SK.txt(x + bw / 2, y + 28, i < 6 ? names[i] : '+', 'middle');
    }
    s += SK.txt(W / 2, y - 14, `${r.C} constraints on the six DOFs${r.over ? `: ${r.over} too many for ${r.want}` : r.under ? `: ${r.under} short of ${r.want}` : ''}`, 'middle');
    const used = OMC.DOFELEMENTS.filter(([k]) => v[k] > 0).map(([k, c, name]) => `${Math.round(v[k])} × ${name.toLowerCase()}`).join(', ');
    return s + SK.txt(W / 2, y + 76, used || 'no elements yet', 'middle') + SK.txt(W / 2, y + 96, 'slots are a tally, not the actual directions', 'middle', 'var(--text-3)');
  },
  airn(W, H, v, r) {
    const cx = W / 2, h = Math.max(40, Math.min(110, H - 130)), cy = 58 + h / 2, w = Math.min(220, W * 0.5);
    let s = SKDEFS + SK.line(16, cy, W - 16, cy, 'stroke="var(--accent)" stroke-width="2"') + `<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" ${GLS}/>` + SK.txt(cx, cy + 5, 'glass', 'middle');
    s += SK.txt(16, 22, `dn_air/dT = ${fq(r.dn, 'cte', 4)} at ${fq(v.T, 'temp', 3)}, λ ${fq(v.lam, 'slen', 3)}`) + SK.txt(16, 42, `air: n = ${nf(r.nAir, 9)}`);
    if (v.nRel > 0) s += SK.txt(16, cy + h / 2 + 24, `n_rel = ${nf(v.nRel, 6)} (catalogue, relative to air)`) + SK.txt(16, cy + h / 2 + 44, `n_abs = n_rel·n_air = ${nf(r.nAbs, 7)}`);
    return s;
  },
  cweight(W, H, v, r) {
    const x0 = Math.max(120, W * 0.26), L = Math.min(W - x0 - 40, 420), k = L / v.L, cy = H * 0.42, th = 26, px = x0;
    let s = SKDEFS + `<rect x="${px - 30}" y="${cy - 40}" width="22" height="${H - cy + 20}" ${MET}/>` + SK.txt(px - 34, cy - 46, 'mount', 'start');
    s += `<rect x="${px}" y="${cy - th / 2}" width="${L}" height="${th}" fill="var(--surface-2)" stroke="var(--text)" stroke-width="2"/>`;
    s += `<path d="M${px + L},${cy - th / 2 + 3}q8,${th / 2 - 3} 0,${th - 6}" ${GLS}/>` + SK.txt(px + L - 4, cy - th / 2 - 8, 'objective', 'end');
    s += `<path d="M${px},${cy}Q${px + L * 0.6},${cy} ${px + L},${cy + 26}" fill="none" stroke="var(--text-2)" stroke-width="1.5" stroke-dasharray="6 4"/>`;
    const ly = cy + th / 2 + 26, ax = px + v.a * k, cxw = px - Math.max(v.c * k, 56);
    s += SK.line(Math.max(14, cxw), ly, ax, ly, 'stroke="var(--text)" stroke-width="4"') + `<circle cx="${px}" cy="${ly}" r="5" fill="var(--surface)" stroke="var(--text)" stroke-width="2"/>`;
    s += SK.force(ax, ly - 2, ax, cy + th / 2 + 3, '') + SK.txt(ax - 8, ly + 18, `F = ${fq(r.F, 'force', 3)}`, 'end');
    const cwx = Math.max(24, cxw);
    s += SK.line(cwx, ly, cwx, ly + 26, 'stroke="var(--text)" stroke-width="2"') + `<rect x="${cwx - 14}" y="${ly + 26}" width="28" height="30" ${MET}/>` + SK.txt(cwx - 18, ly + 46, `${fq(r.mc, 'mass', 3)}`, 'end');
    s += SK.dim(px, ly + 92, ax, ly + 92, `a = ${fq(v.a, 'len', 3)}`) + SK.gravity(W - 30, H - 60, 28);
    return s + SK.txt(16, 22, `droop ${fq(r.tip, 'slen', 3)} at the tip cancelled`) + SK.txt(16, 42, 'dashed: without the counterweight', 'start', 'var(--text-3)');
  },
  mfreq(W, H, v, r) {
    const N = Math.max(3, Math.round(v.N)), cx = W * 0.5, cy = H / 2 + 14, R = Math.min(H * 0.28, W * 0.26);
    let s = SKDEFS + `<circle cx="${cx}" cy="${cy}" r="${R}" ${GLS}/>` + SK.txt(cx, cy + 5, `${fq(v.D, 'len', 3)} × ${fq(v.h, 'len', 3)}, ${fq(r.m, 'mass', 3)}`, 'middle');
    for (let i = 0; i < N; i++) {
      const a = -Math.PI / 2 + i * 2 * Math.PI / N, x = cx + (R + 9) * Math.cos(a), y = cy + (R + 9) * Math.sin(a), tx = -Math.sin(a), ty = Math.cos(a), w = 16;
      s += `<line x1="${(x - tx * w).toFixed(1)}" y1="${(y - ty * w).toFixed(1)}" x2="${(x + tx * w).toFixed(1)}" y2="${(y + ty * w).toFixed(1)}" stroke="var(--accent)" stroke-width="5"/>`;
      s += `<line x1="${(cx + R * Math.cos(a)).toFixed(1)}" y1="${(cy + R * Math.sin(a)).toFixed(1)}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--text)" stroke-width="2"/>`;
    }
    const a0 = -Math.PI / 2;
    s += SK.txt(16, 42, v.kmode === 'blade' ? `blade ${fq(v.b, 'len', 3)} wide, ${fq(v.t, 'len', 2)} thick: bends radially` : 'flexure (stiffness given)');
    return s + SK.txt(16, 22, `top view, ${N} flexures at the rim`) + SK.txt(16, H - 8, `lowest mode ${fq(r.lowest, 'hz', 4)}`);
  },
  vibration(W, H, v, r) {
    return sdofSketch(W, H, [SKV('m', v.m, 'mass'), SKV('k', v.k, 'stiff'), `ζ = ${nf(v.zeta, 3)}`], (cx, by, mw) => {
      let s = ''; for (let i = 0; i < 5; i++) { const x = cx - mw + 20 + i * (2 * mw - 40) / 4; s += `<path d="M${x - 10},${by + 26}q5,-6 10,0t10,0" fill="none" stroke="var(--accent)" stroke-width="2"/>`; }
      return s + SK.txt(cx, by + 44, `random base input, PSD = ${fq(v.psd, 'psd', 3)}`, 'middle');
    }) + SK.txt(16, 22, `fn = ${nf(r.fn, 3)} Hz`);
  },
  shock(W, H, v) {
    return sdofSketch(W, H, ['optic', `fn = ${fq(v.fn, 'hz', 3)}`, `Q = ${nf(v.Q, 3)}`], (cx, by, mw) =>
      `<path d="M${cx - mw + 10},${by + 34}L${cx - 20},${by + 34}L${cx - 20},${by + 20}L${cx + mw - 10},${by + 20}" fill="none" stroke="var(--accent)" stroke-width="2.5"/>` + SK.txt(cx + 10, by + 40, `step ${fq(v.x1, 'slen', 3)}`, 'start'));
  },
  retainer(W, H, v) {
    const c = cellSketch(W, H, { left: 'shoulder', right: 'thread' });
    return c.s + SK.force(c.pr[0] + 34, c.pr[1] - 8, c.pr[0] + 4, c.pr[1] - 4, 'P') + SK.arcArrow(c.cellX2 - 22, c.top + 10, 9, -2.6, 1.6, 'torque')
      + SK.dim(c.cellX2 + 14, c.ax, c.cellX2 + 14, c.wallBot, `DT/2 (${fq(v.DT / 2, 'len', 3)})`, 0, 'end') + SK.txt(c.cx, c.top - 24, `preload P = ${fq(v.P, 'force', 3)}, pitch ${fq(v.p, 'len', 3)}`, 'middle');
  },
  elastomer(W, H, v) {
    const c = cellSketch(W, H, { elast: true });
    return c.s + SK.dim(c.cx + 40, c.wallBot, c.cx + 40, c.rimY, `te = ${fq(v.te, 'len', 3)}`) + SK.dim(c.xl1 - 14, c.ax, c.xl1 - 14, c.rimY, `DG/2 = ${fq(v.DG / 2, 'len', 3)}`, 0, 'end')
      + SK.dim(c.xl1, c.rimY + 22, c.xr1, c.rimY + 22, `tE = ${fq(v.tE, 'len', 3)}`) + SK.txt(c.xl1 - 22, c.wallBot + 18, 'elastomer ring', 'end', 'var(--accent)');
  },
  flange(W, H, v) {
    const c = cellSketch(W, H, { left: 'shoulder', right: 'flange' });
    return c.s + SK.force(c.pr[0] + 40, c.pr[1], c.pr[0] + 4, c.pr[1], 'P') + SK.dim(c.cellX2 + 14, c.ax, c.cellX2 + 14, c.wallBot + 8, `a = ${fq(v.a, 'len', 3)}`, 0, 'end')
      + SK.dim(c.pr[0] + 60, c.ax, c.pr[0] + 60, c.pr[1], `b = ${fq(v.b, 'len', 3)}`) + SK.txt(c.cellX2 + 6, c.top + 10, v.t ? `flange, t = ${fq(v.t, 'len', 3)}` : 'flange (t sized here)');
  },
  clips(W, H, v) {
    const c = cellSketch(W, H, { left: 'shoulder', right: 'clip' });
    return c.s + SK.dim(c.pr[0] + 60, c.wallBot + 9, c.pr[0] + 60, c.pr[1], `L = ${fq(v.L, 'len', 3)}`) + SK.force(c.pr[0] + 26, c.pr[1] + 18, c.pr[0] + 4, c.pr[1] + 2, '')
      + SK.txt(c.cx, c.top - 24, `${nf(v.N, 2)} clips, ${fq(v.b, 'len', 3)} wide × ${fq(v.t, 'len', 3)} thick, total P = ${fq(v.P, 'force', 3)}`, 'middle');
  },
  contact(W, H, v) {
    const c = cellSketch(W, H, { left: 'shoulder', right: 'corner', corner: v.type });
    return c.s + SK.force(c.pr[0] + 50, c.pr[1] - 30, c.pr[0] + 8, c.pr[1] - 4, `P = ${fq(v.P, 'force', 3)}`, 'start')
      + SK.dim(c.pr[0] - 70, c.ax, c.pr[0] - 70, c.pr[1], `yC = ${fq(v.yC, 'len', 3)}`, 0, 'end') + dot(c.pr[0], c.pr[1], 4)
      + smallText(W, SK.txt(c.cx, c.top - 24, `${{ sharp: 'sharp corner', tangent: 'tangent (conical) seat', toroid: 'toroidal seat' }[v.type]} on a ${+v.convex ? 'convex' : 'concave'} surface, R = ${fq(v.R, 'len', 3)}`, 'middle'));
  },
  radial(W, H, v) {
    const c = cellSketch(W, H, { gap: 12 });
    return c.s + SK.dim(c.cx + 50, c.wallBot, c.cx + 50, c.rimY, `Δr = ${fq(v.dr, 'slen', 3)}`) + SK.dim(c.cellX1 - 12, c.top, c.cellX1 - 12, c.wallBot, `tC = ${fq(v.tC, 'len', 3)}`, 0, 'end')
      + SK.dim(c.xl1 - 30, c.ax, c.xl1 - 30, c.rimY, `DG/2 = ${fq(v.DG / 2, 'len', 3)}`, 0, 'end') + SK.txt(c.cx, c.top - 24, `cold: the cell shrinks onto the optic`, 'middle')
      + SK.force(c.cx - 40, c.top - 4, c.cx - 40, c.top + 14, '') + SK.force(c.cx + 10, c.top - 4, c.cx + 10, c.top + 14, '');
  },
  k3(W, H, v) {
    const c = cellSketch(W, H, { left: 'shoulder', right: 'thread', gap: 6 });
    return c.s + SK.dim(c.pl[0], c.pl[1] + 22, c.pr[0], c.pr[1] + 22, `tE = ${fq(v.tE, 'len', 3)}`) + SK.dim(c.cellX2 + 44, c.ax, c.cellX2 + 44, c.pr[1], `yC = ${fq(v.yC, 'len', 3)}`, 0, 'end')
      + SK.dim(c.cellX1 - 12, c.top, c.cellX1 - 12, c.wallBot, `tC = ${fq(v.tC, 'len', 3)}`, 0, 'end') + SK.force(c.pr[0] + 34, c.pr[1] + 30, c.pr[0] + 4, c.pr[1] + 4, `PA = ${fq(v.PA, 'force', 3)}`, 'start')
      + SK.txt(c.cx, c.top - 24, `metal α ${fq(v.aM, 'cte', 3)} vs glass α ${fq(v.aG, 'cte', 3)}`, 'middle');
  },
  weibull(W, H, v) {
    const y = H / 2 - 50, h = 100, w1 = Math.min(150, W * 0.28), x1 = W * 0.27 - w1 / 2, x2 = W * 0.73 - w1 / 2, f = Math.min(1, Math.sqrt(v.A0 / v.A));
    let s = SKDEFS + `<rect x="${x1}" y="${y}" width="${w1}" height="${h}" ${GLS}/><rect x="${x1 + w1 * 0.25}" y="${y + h * 0.25}" width="${w1 * 0.5}" height="${h * 0.5}" fill="var(--accent)" fill-opacity=".35"/>`;
    s += `<rect x="${x2}" y="${y}" width="${w1}" height="${h}" ${GLS}/><rect x="${x2 + w1 * (0.5 - 0.45 / f * f)}" y="${y + h * 0.05}" width="${w1 * 0.9}" height="${h * 0.9}" fill="var(--accent)" fill-opacity=".35"/>`;
    s += SK.txt(x1 + w1 / 2, y - 12, 'test specimen', 'middle') + SK.txt(x1 + w1 / 2, y + h + 22, `stressed area A0 = ${fq(v.A0, 'area', 3)}`, 'middle');
    s += SK.txt(x2 + w1 / 2, y - 12, 'your part', 'middle') + SK.txt(x2 + w1 / 2, y + h + 22, `stressed area A = ${fq(v.A, 'area', 3)}`, 'middle');
    return s + SK.txt(W / 2, y + h + 46, `σ0 = ${fq(v.s0, 'stress', 3)}, m = ${nf(v.m, 3)}: more stressed area, more flaws, lower strength`, 'middle');
  },
  pads(W, H, v) {
    const cx = W / 2, sy = H / 2 + 30, Rp = 46, surf = v.surf, cur = surf === 'flat' ? 0 : surf === 'convex' ? 1 : -1;
    const pts = range(-W * 0.4, W * 0.4, 40).map(x => [cx + x, sy + cur * x * x / (W * 0.9)]);
    let s = SKDEFS + `<path d="M${pts.map(p => p.join(',')).join('L')}L${cx + W * 0.4},${H - 10}L${cx - W * 0.4},${H - 10}Z" ${GLS}/>`;
    s += v.pad === 'sph' ? `<path d="M${cx - Rp},${sy - Rp - 40}L${cx - Rp},${sy - Rp}A${Rp},${Rp} 0 0 0 ${cx + Rp},${sy - Rp}L${cx + Rp},${sy - Rp - 40}Z" transform="translate(0 ${Rp})" ${MET}/>` : `<rect x="${cx - 60}" y="${sy - 50}" width="120" height="50" rx="24" ${MET}/>`;
    s += SK.force(cx, 14, cx, sy - 56, '') + SK.txt(cx + 10, 30, `P = ${fq(v.P, 'force', 3)} over ${nf(v.N, 2)} pads`);
    s += SK.txt(cx + Rp + 10, sy - 18, v.pad === 'sph' ? `spherical pad, R = ${fq(v.Rp, 'len', 3)}` : `cylindrical pad, R = ${fq(v.Rp, 'len', 3)}, length ${fq(v.b, 'len', 3)}`);
    return s + SK.txt(cx - W * 0.4 + 6, H - 18, `${surf} optic surface${surf === 'flat' ? '' : ', R = ' + fq(v.R, 'len', 3)}`);
  },
  fracture(W, H, v) {
    const f = flawSketch(W, H, `c = ${fq(v.c, 'slen', 3)}`);
    return f.s + SK.txt(W / 2, f.y2 + 30, `σ = ${fq(v.s, 'stress', 3)} opens the flaw; K_IC = ${fq(v.KIC, 'kic', 3)}`, 'middle') + SK.txt(W / 2, f.y1 - 12, 'surface flaw (crack) in the glass', 'middle');
  },
  fatigue(W, H, v) {
    const f = flawSketch(W, H, 'flaw', true);
    return f.s + SK.txt(W / 2, f.y1 - 12, 'moisture grows the flaw slowly under sustained load (dashed: later)', 'middle')
      + SK.txt(W / 2, f.y2 + 30, `service σA = ${fq(v.sA, 'stress', 3)}; proof test at ${nf(v.rp, 3)} × σA removes larger flaws`, 'middle') + SK.txt(W / 2, f.y2 + 50, `n = ${nf(v.n, 3)}`, 'middle');
  },
  bondstress(W, H, v) {
    const cx = W / 2, w = Math.max(120, Math.min(W - 280, 380)), x1 = cx - w / 2, h1 = 56, h2 = 70, te = 12, y1 = (H - h1 - h2 - te) / 2;
    let s = SKDEFS + `<rect x="${x1}" y="${y1}" width="${w}" height="${h1}" ${GLS}/><rect x="${x1 + 20}" y="${y1 + h1}" width="${w - 40}" height="${te}" fill="var(--accent)" fill-opacity=".5" stroke="var(--accent)"/><rect x="${x1 - 20}" y="${y1 + h1 + te}" width="${w + 40}" height="${h2}" ${MET}/>`;
    s += SK.dim(x1 - 30, y1, x1 - 30, y1 + h1, `t1 = ${fq(v.t1, 'len', 3)}`, 0, 'end') + SK.dim(x1 - 44, y1 + h1 + te, x1 - 44, y1 + h1 + te + h2, `t2 = ${fq(v.t2, 'len', 3)}`, 0, 'end');
    s += SK.dim(x1 + 20, y1 + h1 + te + h2 + 18, x1 + w - 20, y1 + h1 + te + h2 + 18, `2R = ${fq(2 * v.R, 'len', 3)}`) + SK.txt(x1 + w + 6, y1 + h1 + 10, `te = ${fq(v.te, 'len', 3)}`);
    s += SK.force(x1 + 60, y1 + h1 + 6, x1 + 24, y1 + h1 + 6, '') + SK.force(x1 + w - 60, y1 + h1 + 6, x1 + w - 24, y1 + h1 + 6, '');
    return s + SK.txt(cx, y1 - 12, `part 1 (α ${fq(v.a1, 'cte', 3)}) on part 2 (α ${fq(v.a2, 'cte', 3)}), ΔT = ${fq(v.dT, 'dtemp', 3)}`, 'middle');
  },
  dome(W, H, v, r) {
    const th = Math.min(Math.max(v.th, 10 * D2R), 85 * D2R), Rp = Math.min((H - 50) / (2 * Math.sin(th)), W * 0.42), cx = W * 0.62, cy = H / 2, t = Math.max(5, Math.min(24, Rp * v.t / v.R));
    const arc = (R) => `M${cx - R * Math.cos(th)},${cy - R * Math.sin(th)}A${R},${R} 0 0 0 ${cx - R * Math.cos(th)},${cy + R * Math.sin(th)}`;
    let s = SKDEFS + `<path d="${arc(Rp)}L${cx - (Rp - t) * Math.cos(th)},${cy + (Rp - t) * Math.sin(th)}A${Rp - t},${Rp - t} 0 0 1 ${cx - (Rp - t) * Math.cos(th)},${cy - (Rp - t) * Math.sin(th)}Z" ${GLS}/>`;
    const ex = cx - Rp * Math.cos(th);
    s += `<rect x="${ex - 6}" y="${cy - Rp * Math.sin(th) - 22}" width="40" height="20" ${MET}/><rect x="${ex - 6}" y="${cy + Rp * Math.sin(th) + 2}" width="40" height="20" ${MET}/>`;
    s += SK.line(cx, cy, ex, cy - Rp * Math.sin(th), 'stroke="var(--text-3)" stroke-dasharray="5 4"') + SK.line(cx, cy, cx - Rp, cy, 'stroke="var(--text-3)" stroke-dasharray="5 4"') + SK.txt(cx + 6, cy + 16, 'centre');
    s += SK.txt((cx + ex) / 2 + 8, cy - Rp * Math.sin(th) / 2 - 6, `R = ${fq(v.R, 'len', 3)}`) + SK.txt(cx - 44, cy - 10, `θ = ${fq(v.th, 'ang', 3)}`, 'end') + SK.txt(cx - Rp + t + 8, cy + 50, `t = ${fq(v.t, 'len', 3)}`);
    const lbl = v.src === 'mach' ? `air flow, Mach ${nf(v.M, 3)}` : v.src === 'accel' ? `launch ${nf(v.aG, 3)} g` : `ΔP = ${fq(v.dP, 'stress', 3)}`;
    for (let i = -2; i <= 2; i++) s += SK.force(18, cy + i * 30, cx - Rp - 14 - (i * i) * 6, cy + i * 30, '');
    return s + SK.txt(18, cy - 82, lbl);
  },
  porro(W, H, v) {
    const x0 = 110, y = H / 2 - 10, f = W - 190, ep = Math.min(H * 0.5, f * v.EP / v.EFL), px = x0 + f * 0.55, ps = Math.min(90, f * 0.28);
    let s = SKDEFS + `<path d="M${x0},${y - ep / 2}Q${x0 + 14},${y} ${x0},${y + ep / 2}Q${x0 - 14},${y} ${x0},${y - ep / 2}Z" ${GLS}/>`;
    s += SK.poly([[px, y - ps / 2 - 10], [px + ps * 0.8, y - ps / 2 - 10], [px + ps * 0.8, y + ps / 2 + 10]], GLS).replace('/>', ' opacity=".9"/>');
    s += `<path d="M${x0},${y - ep / 2}L${x0 + f},${y}L${x0},${y + ep / 2}" fill="none" stroke="var(--accent)" stroke-width="1.8"/>` + SK.axis(14, W - 14, y);
    s += SK.dim(x0, y + ep / 2 + 26, x0 + f, y + ep / 2 + 26, `EFL = ${fq(v.EFL, 'len', 3)}`) + SK.dim(x0 - 24, y - ep / 2, x0 - 24, y + ep / 2, `EP = ${fq(v.EP, 'len', 3)}`, 0, 'end');
    return s + SK.txt(px + ps * 0.4, y - ps / 2 - 20, `Porro prism, n = ${nf(v.n, 4)} (unfolded, TIR at 45°)`, 'middle') + SK.txt(x0 + f, y - 10, 'image', 'end');
  },
  wedge(W, H, v, r) {
    const cx = W * 0.4, cy = H / 2, h = H * 0.62, th = Math.min(25 * D2R, Math.max(4 * D2R, v.th)), w0 = 26;
    const P = [[cx - w0 / 2, cy - h / 2], [cx + w0 / 2 + h * Math.tan(th), cy - h / 2], [cx + w0 / 2, cy + h / 2], [cx - w0 / 2, cy + h / 2]];
    let s = SKDEFS + SK.poly(P, GLS) + SK.force(20, cy, cx - w0 / 2 - 2, cy, '');
    const ex = cx + w0 / 2 + h / 2 * Math.tan(th), dev = Math.max(r.dev, 3 * D2R) * 1.6;
    s += SK.force(ex, cy, W - 30, cy + (W - 30 - ex) * Math.tan(dev), '') + SK.line(ex, cy, W - 30, cy, 'stroke="var(--text-3)" stroke-dasharray="5 4"');
    s += `<line x1="${ex}" y1="${cy}" x2="${W - 30}" y2="${cy - (W - 30 - ex) * Math.tan(dev * 1.3)}" stroke="var(--accent)" stroke-width="1.2" stroke-dasharray="3 3" opacity=".7"/>`;
    s += SK.txt(W - 34, cy + (W - 30 - ex) * Math.tan(dev) + 18, `δ = ${fq(r.dev, 'ang', 3)}`, 'end') + SK.txt(W - 34, cy - (W - 30 - ex) * Math.tan(dev * 1.3) - 8, 'ghost (2 internal reflections)', 'end');
    s += SK.txt(cx, cy - h / 2 - 10, `θ = ${fq(v.th, 'ang', 3)}, n = ${nf(v.n, 4)}${+v.nf > 1 ? ', coated n_f = ' + nf(v.nf, 4) : ', uncoated'}`, 'middle');
    return s + SK.txt(20, cy - 10, 'beam');
  },
  clamp(W, H, v) {
    const cx = W / 2, by = H - 44, a = Math.min(140, H * 0.5);
    let s = SKDEFS + SK.ground(cx - a - 90, cx + a + 90, by) + SK.poly([[cx - a / 2, by], [cx + a / 2, by], [cx - a / 2, by - a]], GLS) + SK.txt(cx + a / 2 + 6, by - 8, 'prism');
    if (v.type === 'pad') s += `<rect x="${cx - a / 2 - 4}" y="${by - 10}" width="${a + 8}" height="10" fill="var(--accent)" fill-opacity=".45" stroke="var(--accent)"/>` + SK.txt(cx - a / 2 - 10, by - 14, `elastomer pad (${v.shape})`, 'end') + SK.gravity(cx + a, by - a, 30) + SK.txt(cx + a + 10, by - a - 6, `${nf(v.aG, 3)} g`);
    else {
      const ty = by - a / 2;
      s += `<rect x="${cx - a / 2 - 70}" y="${ty - 30}" width="18" height="${by - ty + 30}" ${MET}/>`;
      s += v.type === 'cant' ? `<rect x="${cx - a / 2 - 52}" y="${ty - 30}" width="${a * 0.55 + 52}" height="6" fill="var(--text-2)"/>` + SK.dim(cx - a / 2 - 52, ty - 44, cx - a / 2 + a * 0.55, ty - 44, `L = ${fq(v.L, 'len', 3)}`)
        : `<rect x="${cx + a / 2 + 52}" y="${ty - 30}" width="18" height="${by - ty + 30}" ${MET}/><path d="M${cx - a / 2 - 52},${ty - 28}Q${cx},${ty - 2} ${cx + a / 2 + 52},${ty - 28}" fill="none" stroke="var(--text-2)" stroke-width="5"/>` + SK.dim(cx - a / 2 - 52, ty - 50, cx + a / 2 + 52, ty - 50, `L = ${fq(v.L, 'len', 3)}`);
      s += SK.txt(cx + a / 2 + 8, ty - 30, `spring ${fq(v.b, 'len', 3)} × ${fq(v.t, 'len', 3)}`) + SK.txt(16, 24, `${nf(v.N, 2)} springs`);
    }
    return s + SK.txt(16, H - 8, `prism mass ${fq(v.m, 'mass', 3)}`);
  },
  selfweight(W, H, v, r) {
    const cx = W / 2, y = H / 2 - 20, w = Math.min(W - 200, 420), t = 34, sag = 22;
    let s = SKDEFS + `<rect x="${cx - w / 2}" y="${y}" width="${w}" height="${t}" ${GLS}/>` + `<path d="M${cx - w / 2},${y + t}Q${cx},${y + t + 2 * sag} ${cx + w / 2},${y + t}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 4"/>`;
    const sup = v.shape === 'three' ? [cx - w * 0.33, cx + w * 0.33] : [cx - w / 2 + 4, cx + w / 2 - 4];
    s += sup.map(x => SK.poly([[x, y + t + 2], [x - 10, y + t + 20], [x + 10, y + t + 20]], MET)).join('') + SK.gravity(cx + w / 2 + 30, y - 10);
    s += SK.dim(cx - w / 2, y - 18, cx + w / 2, y - 18, v.shape === 'rect' ? `a = ${fq(v.a, 'len', 3)} (b = ${fq(v.b, 'len', 3)})` : `D = ${fq(v.D, 'len', 3)}`) + SK.dim(cx - w / 2 - 16, y, cx - w / 2 - 16, y + t, `t = ${fq(v.t, 'len', 3)}`, 0, 'end');
    return s + SK.txt(cx, y + t + 2 * sag + 22, `sag ${fq(r.dy, 'slen', 3)} (exaggerated), ${v.shape === 'three' ? 'three points' : 'rim supported'}`, 'middle');
  },
  msag(W, H, v, r) {
    const cx = W < 460 ? W / 2 - 24 : W / 2, cy = H / 2, w = Math.min(W - (W < 460 ? 190 : 200), 360), h = Math.max(16, w * v.h / v.D), a = -(v.theta || 0);
    const lab = this.inputs.find(i => i.id === 'sup').opts.find(o => String(o[0]) === String(v.sup));
    let s = SKDEFS + `<g transform="rotate(${(a / D2R).toFixed(1)} ${cx} ${cy})"><rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" ${GLS}/><path d="M${cx - w / 2},${cy - h / 2}Q${cx},${cy - h / 2 + 22} ${cx + w / 2},${cy - h / 2}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 4"/>`;
    s += SK.dim(cx - w / 2, cy + h / 2 + 18, cx + w / 2, cy + h / 2 + 18, `D = ${fq(v.D, 'len', 3)}`) + SK.dim(cx + w / 2 + 14, cy - h / 2, cx + w / 2 + 14, cy + h / 2, `h = ${fq(v.h, 'len', 3)}`) + '</g>';
    return s + SK.gravity(30, 20) + smallText(W, SK.txt(W / 2, 22, `support: ${lab ? lab[1] : ''}; axis ${fq(v.theta, 'ang', 3)} from vertical`, 'middle')) + smallText(W, SK.txt(W / 2, H - 10, `sag ${fq(r.d, 'slen', 3)} (dashed, exaggerated)`, 'middle'));
  },
  nsup(W, H, v, r) {
    const f = faceSketch(W, H, v.D, 0), N = Math.max(3, Math.min(400, r.Nint || 3)), g = Math.PI * (3 - Math.sqrt(5));
    let s = f.s;
    for (let i = 0; i < N; i++) { const rr = f.R * 0.93 * Math.sqrt((i + 0.5) / N), a = i * g; s += dot(f.cx + rr * Math.cos(a), f.cy + rr * Math.sin(a), Math.max(2.5, Math.min(6, f.R / Math.sqrt(N) / 3))); }
    return s + SK.txt(16, 22, `${N} supports on the back of a ${fq(v.D, 'len', 3)} × ${fq(v.h, 'len', 3)} mirror (layout illustrative)`);
  },
  ring(W, H, v, r) {
    const f = faceSketch(W, H, v.D, v.Dh), rr = r.r2 * f.k;
    let s = f.s;
    if (v.type === 'ring') s += `<circle cx="${f.cx}" cy="${f.cy}" r="${rr}" fill="none" stroke="var(--accent)" stroke-width="5"/>`;
    else { const n = v.type === 'six' ? 6 : 3; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n; s += dot(f.cx + rr * Math.cos(a), f.cy + rr * Math.sin(a), 7); } s += `<circle cx="${f.cx}" cy="${f.cy}" r="${rr}" fill="none" stroke="var(--accent)" stroke-dasharray="4 4"/>`; }
    return s + SK.dim(f.cx, f.cy, f.cx + rr * 0.71, f.cy + rr * 0.71, `optimum r = ${fq(r.r2, 'len', 3)}`) + SK.txt(16, 22, `D = ${fq(v.D, 'len', 3)}, hole ${fq(v.Dh, 'len', 3)}, h = ${fq(v.h, 'len', 3)}`);
  },
  hsupport(W, H, v) {
    const f = faceSketch(W, H - 10, v.D, 0), { cx, cy, R } = f;
    let s = f.s;
    const pads = a => dot(cx + (R + 8) * Math.sin(a), cy + (R + 8) * Math.cos(a), 8);
    if (v.type === 'v45') s += pads(45 * D2R) + pads(-45 * D2R);
    if (v.type === 'v30') s += pads(30 * D2R) + pads(-30 * D2R);
    if (v.type === 'one') s += pads(0);
    if (v.type === 'strap') s += `<path d="M${cx - R - 6},${cy}A${R + 6},${R + 6} 0 0 0 ${cx + R + 6},${cy}" fill="none" stroke="var(--accent)" stroke-width="7"/>` + SK.line(cx - R - 6, cy, cx - R - 6, 14, 'stroke="var(--accent)" stroke-width="3"') + SK.line(cx + R + 6, cy, cx + R + 6, 14, 'stroke="var(--accent)" stroke-width="3"');
    if (v.type === 'push') for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, c = Math.cos(a); s += SK.force(cx + (R + 26) * Math.sin(a), cy + (R + 26) * c, cx + (R + 4) * Math.sin(a), cy + (R + 4) * c, ''); }
    return s + SK.gravity(W - 40, 20) + SK.txt(16, 22, `mirror on edge, D = ${fq(v.D, 'len', 3)}, t = ${fq(v.t, 'len', 3)}`) + SK.txt(16, H - 8, 'axis horizontal (out of the page)');
  },
  mtherm(W, H, v) {
    const cx = W / 2, cy = H / 2, w = Math.min(W - 140, 380), h = Math.max(24, Math.min(90, w * v.h0 / v.D));
    let s;
    s = SKDEFS + `<defs><linearGradient id="skgv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e5533d" stop-opacity=".6"/><stop offset="1" stop-color="#3d7be5" stop-opacity=".5"/></linearGradient></defs><rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" fill="url(#skgv)" stroke="var(--text)" stroke-width="2"/>`;
    s += `<path d="M${cx - w / 2},${cy - h / 2 - 4}Q${cx},${cy - h / 2 - 30} ${cx + w / 2},${cy - h / 2 - 4}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 4"/>`;
    s += SK.txt(cx + w / 2 + 8, cy - h / 2 + 12, 'warm face') + SK.txt(cx + w / 2 + 8, cy + h / 2, 'cool back') + SK.dim(cx - w / 2 - 14, cy - h / 2, cx - w / 2 - 14, cy + h / 2, `h = ${fq(v.h0, 'len', 3)}`, 0, 'end');
    return s + SK.dim(cx - w / 2, cy + h / 2 + 20, cx + w / 2, cy + h / 2 + 20, `D = ${fq(v.D, 'len', 3)}`) + SK.txt(cx, 22, `axial gradient ${fq(v.dTz, 'dtemp', 3)} bends the mirror (dashed)`, 'middle');
  },
  balljoint(W, H, v) {
    const cx = W / 2, cy = H / 2 + 10, R = Math.min(60, H * 0.2), th = Math.max(15 * D2R, Math.min(80 * D2R, v.th)), tilt = (90 * D2R - v.phi);
    let s = SKDEFS + `<g transform="rotate(${(-tilt / D2R).toFixed(1)} ${cx} ${cy})">`;
    const sx = R * Math.sin(th), sy = R * Math.cos(th);
    const ap = cy + R / Math.cos(th);
    s += SK.poly([[cx - sx - 60, cy + sy], [cx - sx, cy + sy], [cx, ap], [cx + sx, cy + sy], [cx + sx + 60, cy + sy], [cx + sx + 60, ap + 40], [cx - sx - 60, ap + 40]], MET);
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="var(--surface)" stroke="var(--text)" stroke-width="2"/>` + SK.line(cx, cy, cx, cy - R - 60, 'stroke="var(--text)" stroke-width="6"') + SK.txt(cx + 8, cy - R - 50, 'to mirror');
    s += SK.line(cx, cy, cx + sx, cy + sy, 'stroke="var(--text-3)" stroke-dasharray="4 3"') + SK.txt(cx + 10, cy + 12, `R = ${fq(v.R, 'len', 3)}`) + SK.txt(cx + sx + 64, cy + sy + 30, `socket half angle ${fq(v.th, 'ang', 3)}`) + '</g>';
    return s + SK.gravity(30, 20) + SK.arcArrow(cx, cy, R + 24, -2.6, -1.9, 'friction moment') + SK.txt(16, H - 10, `load F = ${fq(v.F, 'force', 3)}, μ = ${nf(v.mu, 3)}, socket axis ${fq(v.phi, 'ang', 3)} from vertical`);
  },
  handling(W, H, v) {
    const cx = W / 2, cy = H / 2 + 10, w = Math.min(W - 200, 420), h = Math.max(14, Math.min(80, w * v.h / v.d)), hw = w * v.d0 / v.d;
    let s = SKDEFS + `<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${(w - hw) / 2}" height="${h}" ${GLS}/><rect x="${cx + hw / 2}" y="${cy - h / 2}" width="${(w - hw) / 2}" height="${h}" ${GLS}/>`;
    if (v.type === 'plug') s += `<rect x="${cx - hw / 2 + 3}" y="${cy - h / 2 - 6}" width="${Math.max(6, hw - 6)}" height="${h + 14}" ${MET}/>` + SK.force(cx, cy - h / 2 - 8, cx, 18, '') + SK.txt(cx + 8, 30, 'lift by a plug in the hole');
    else s += `<rect x="${cx - w / 2 - 12}" y="${cy - h / 2 - 4}" width="12" height="${h + 8}" ${MET}/><rect x="${cx + w / 2}" y="${cy - h / 2 - 4}" width="12" height="${h + 8}" ${MET}/>` + SK.force(cx - w / 2 - 6, cy - h / 2 - 6, cx - w / 2 - 6, 18, '') + SK.force(cx + w / 2 + 6, cy - h / 2 - 6, cx + w / 2 + 6, 18, '') + SK.txt(cx, 30, 'lift by a ring at the edge', 'middle');
    return s + SK.dim(cx - w / 2, cy + h / 2 + 32, cx + w / 2, cy + h / 2 + 32, `d = ${fq(v.d, 'len', 3)}`) + SK.dim(cx - hw / 2, cy + h / 2 + 60, cx + hw / 2, cy + h / 2 + 60, `d0 = ${fq(v.d0, 'len', 3)}`)
      + SK.dim(cx - w / 2 - 26, cy - h / 2, cx - w / 2 - 26, cy + h / 2, `h = ${fq(v.h, 'len', 3)}`, 0, 'end');
  },
  leaf(W, H, v) {
    const cx = W / 2, by = H - 40, Lp = Math.min(H - 90, 200), bp = Math.min(140, Lp * 0.8);
    let s = SKDEFS + SK.ground(cx - bp, cx + bp, by) + `<rect x="${cx - bp / 2}" y="${by - Lp}" width="${bp}" height="${Lp}" fill="var(--text-3)" fill-opacity=".35" stroke="var(--text)" stroke-width="2"/>`;
    s += `<rect x="${cx - bp / 2 - 10}" y="${by - Lp - 18}" width="${bp + 20}" height="18" ${MET}/>` + SK.force(cx - bp - 30, by - Lp - 9, cx - bp / 2 - 12, by - Lp - 9, `F = ${fq(v.F, 'force', 3)}`, 'end');
    s += SK.dim(cx + bp / 2 + 18, by, cx + bp / 2 + 18, by - Lp, `L = ${fq(v.L, 'len', 3)}`) + SK.dim(cx - bp / 2, by - Lp / 2, cx + bp / 2, by - Lp / 2, `b = ${fq(v.b, 'len', 3)}`);
    return s + SK.txt(cx, by + 30, `leaf thickness t = ${fq(v.t, 'len', 3)} (into the page); load in the plane of the leaf`, 'middle');
  },
  diopter(W, H, v, r) {
    const cy = H / 2 + 6, x0 = Math.max(36, W * 0.1), L = Math.min(W - x0 - 160, 360), R = Math.min(48, H * 0.2), tw = 12, ix = x0 + L * 0.3, iw = L * 0.7 + 30, rx = ix + iw;
    let s = SKDEFS + SK.axis(14, W - 14, cy);
    s += `<rect x="${x0}" y="${cy - R - tw}" width="${L}" height="${tw}" ${MET}/><rect x="${x0}" y="${cy + R}" width="${L}" height="${tw}" ${MET}/>` + SK.txt(x0, cy - R - tw - 8, 'housing (fixed)');
    s += `<rect x="${ix}" y="${cy - R + 3}" width="${iw}" height="9" fill="var(--text-2)"/><rect x="${ix}" y="${cy + R - 12}" width="${iw}" height="9" fill="var(--text-2)"/>`;
    let d = ''; for (let x = ix + 4; x < x0 + L - 8; x += 9) d += `M${x},${cy - R}L${x + 4.5},${cy - R + 3}L${x + 9},${cy - R}`;
    s += `<path d="${d}" fill="none" stroke="var(--text)" stroke-width="1.3"/>`;
    const lens = (x, w, h) => `<path d="M${x},${cy - h}Q${x + w},${cy} ${x},${cy + h}Q${x - w},${cy} ${x},${cy - h}Z" ${GLS}/>`;
    s += lens(ix + iw * 0.35, 12, R - 14) + lens(ix + iw * 0.72, 14, R - 14);
    s += `<rect x="${rx - 8}" y="${cy - R - 24}" width="16" height="${2 * R + 48}" rx="3" ${MET}/>` + SK.txt(rx + 14, cy - R - 12, 'focus ring');
    s += SK.arcArrow(rx, cy, R + 38, -2.0, -1.15, '') + SK.txt(rx + 14, cy - R - 30, `φ = ±${fq(v.phi, 'ang', 3)}`);
    s += SK.dim(ix, cy + R + tw + 24, ix + Math.min(110, L * 0.35), cy + R + tw + 24, `travel ±${fq(r.half, 'len', 3)}`) + SK.txt(W - 16, cy - 8, 'eye', 'end');
    return s + SK.txt(16, 22, `fE = ${fq(v.fE, 'len', 3)}, ±${nf(v.Dr, 3)} D, lead ${fq(r.lead, 'len', 3)} per turn, ${r.n} start${r.n > 1 ? 's' : ''}`);
  },
  biref(W, H, v, r) {
    const cx = W / 2, cy = H / 2 + 4, w = Math.max(160, Math.min(W - 240, 280)), h = Math.min(H - 120, 120);
    let s = SKDEFS + `<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" ${GLS}/>`;
    for (const f of [-0.32, 0, 0.32]) s += SK.force(cx + f * w, cy - h / 2 - 38, cx + f * w, cy - h / 2 - 3, '') + SK.force(cx + f * w, cy + h / 2 + 38, cx + f * w, cy + h / 2 + 3, '');
    s += SK.line(16, cy, W - 16, cy, 'stroke="var(--accent)" stroke-width="2"');
    s += `<path d="M${cx + w / 2 + 10},${cy}q8,-12 16,0t16,0t16,0" fill="none" stroke="var(--accent)" stroke-width="1.5"/><path d="M${cx + w / 2 + 16},${cy}q8,-12 16,0t16,0t16,0" fill="none" stroke="var(--text-2)" stroke-width="1.5" stroke-dasharray="3 2"/>`;
    s += SK.dim(cx - w / 2, cy + 26, cx + w / 2, cy + 26, `t = ${fq(v.t, 'len', 3)}`) + SK.txt(cx + w * 0.32 + 10, cy - h / 2 - 22, `S = ${fq(v.S, 'stress', 3)}`);
    return s + SK.txt(16, 22, `K_S = ${fq(v.Ks, 'ks', 3)}; polarized light from the left`) + SK.txt(16, H - 8, `∥ and ⊥ leave out of step by ${fq(r.OPD, 'nm', 3)}`);
  },
  delta(W, H, v, r) {
    const th = r.th, n = v.n, b = Math.min((H - 104) * Math.tan(th), W * 0.26), Hh = b / Math.tan(th), cx = W / 2, by = H - 34;
    const X = x => cx + x, Y = y => by - y, len = Math.hypot(b, Hh);
    const F = [{ a: [-b, 0], c: [0, Hh], N: [-Hh / len, b / len] }, { a: [0, Hh], c: [b, 0], N: [Hh / len, b / len] }, { a: [b, 0], c: [-b, 0], N: [0, -1], base: true }];
    const dot2 = (p, q) => p[0] * q[0] + p[1] * q[1];
    const refr = (d, N, eta) => { const ci = -dot2(N, d), k = 1 - eta * eta * (1 - ci * ci); return k < 0 ? null : [eta * d[0] + (eta * ci - Math.sqrt(k)) * N[0], eta * d[1] + (eta * ci - Math.sqrt(k)) * N[1]]; };
    const hit = (p, d, skip) => { let best = null; F.forEach((f, i) => { if (i === skip) return; const e = [f.c[0] - f.a[0], f.c[1] - f.a[1]], den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-12) return;
      const w = [f.a[0] - p[0], f.a[1] - p[1]], t = (w[0] * e[1] - w[1] * e[0]) / den, u = (w[0] * d[1] - w[1] * d[0]) / den; if (t > 1e-9 && u >= -1e-9 && u <= 1 + 1e-9 && (!best || t < best.t)) best = { t, i, p: [p[0] + t * d[0], p[1] + t * d[1]] }; }); return best; };
    const trace = y0 => {
      const p0 = [-b + y0 * b / Hh, y0], pts = [[-b - 60, y0], p0], ev = [];
      let d = refr([1, 0], F[0].N, 1 / n), p = p0, i = 0, baseX = null;
      for (let k = 0; k < 6 && d; k++) {
        const h = hit(p, d, i); if (!h) break; pts.push(h.p); const f = F[h.i], Nout = f.N, ci = dot2(d, Nout), si = Math.sqrt(1 - ci * ci);
        if (f.base || n * si >= 1) { d = [d[0] - 2 * ci * Nout[0], d[1] - 2 * ci * Nout[1]]; ev.push([h.p, f.base ? 'silvered' : 'TIR']); if (f.base) baseX = h.p[0]; }
        else { d = refr(d, [-Nout[0], -Nout[1]], n); if (d) pts.push([h.p[0] + d[0] * 70, h.p[1] + d[1] * 70]); break; }
        p = h.p; i = h.i;
      }
      return { pts, ev, baseX };
    };
    let lo = 0.3 * Hh, hi = 0.9 * Hh, tr = trace(0.6 * Hh);
    if (trace(lo).baseX != null && trace(hi).baseX != null && Math.sign(trace(lo).baseX) !== Math.sign(trace(hi).baseX)) {
      for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; Math.sign(trace(m).baseX) === Math.sign(trace(lo).baseX) ? lo = m : hi = m; }
      tr = trace((lo + hi) / 2);
    }
    let s = SKDEFS + SK.poly([[X(-b), Y(0)], [X(0), Y(Hh)], [X(b), Y(0)]], GLS) + SK.line(X(-b), Y(0) + 3, X(b), Y(0) + 3, 'stroke="var(--text-2)" stroke-width="5"');
    s += `<path d="M${tr.pts.map(q => X(q[0]).toFixed(1) + ',' + Y(q[1]).toFixed(1)).join('L')}" fill="none" stroke="var(--accent)" stroke-width="2"/>`;
    s += tr.ev.map(([q, t]) => dot(X(q[0]), Y(q[1]), 3.5) + (t === 'TIR' ? SK.txt(X(q[0]) + (q[0] < 0 ? -8 : 8), Y(q[1]) - 6, 'TIR', q[0] < 0 ? 'end' : 'start') : '')).join('');
    s += SK.txt(X(0), Y(0) + 22, 'silvered base', 'middle') + SK.txt(X(0), Y(Hh) - 10, `2θ = ${fq(r.apex, 'ang', 4)}`, 'middle');
    return s + SK.txt(16, 22, `n = ${nf(n, 5)}, A = ${fq(v.A, 'len', 3)}, axis exits in line`) + SK.txt(16, 42, r.tir ? 'edge of the field: TIR holds' : 'edge of the field: TIR fails', 'start', r.tir ? 'var(--ok)' : 'var(--err)');
  },
  metal(W, H, v, r) {
    const cx = W / 2, y = H / 2 - 20, w = Math.min(Math.max(W - 220, W * 0.5), 420), t = Math.max(14, Math.min(60, w * v.t / v.D)), sag = 20;
    let s = SKDEFS + `<rect x="${cx - w / 2}" y="${y}" width="${w}" height="${t}" ${MET}/>` + `<path d="M${cx - w / 2},${y + t}Q${cx},${y + t + 2 * sag} ${cx + w / 2},${y + t}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 4"/>`;
    s += [cx - w / 2 + 4, cx + w / 2 - 4].map(x => SK.poly([[x, y + t + 2], [x - 10, y + t + 20], [x + 10, y + t + 20]], MET)).join('') + SK.gravity(cx + w / 2 + 30, y + 4);
    s += SK.poly([[cx + w * 0.18, y - 2], [cx + w * 0.18 - 9, y - 18], [cx + w * 0.18 + 9, y - 18]], 'fill="var(--surface-2)" stroke="var(--text)" stroke-width="1.5"') + `<rect x="${cx + w * 0.18 - 6}" y="${y - 40}" width="12" height="22" ${MET}/>` + SK.txt(cx + w * 0.18, y - 48, 'diamond tool', 'middle');
    s += SK.dim(cx - w / 2, y + t + 36, cx + w / 2, y + t + 36, `D = ${fq(v.D, 'len', 3)}`) + SK.dim(cx - w / 2 - 16, y, cx - w / 2 - 16, y + t, `t ${fq(v.t, 'len', 3)}`, 0, 'end');
    return s + SK.txt(16, 22, 'rim supported, axis vertical') + SK.txt(16, H - 8, `sag ${fq(r.dy, 'slen', 3)} (dashed), ${nf(r.ratio * 100, 3)} % of glass`);
  },
  oblique(W, H, v, r) {
    const cx = W * 0.56, cy = H * 0.62, hw = Math.min(110, W * 0.2), thd = v.th / D2R, L = Math.min(cy - 34, W * 0.4);
    let s = SKDEFS + `<g transform="rotate(${(thd - 90).toFixed(2)} ${cx} ${cy})"><rect x="${cx - hw}" y="${cy}" width="${2 * hw}" height="22" ${GLS}/><path d="M${cx - hw},${cy}Q${cx},${cy - 16} ${cx + hw},${cy}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 4"/></g>`;
    const ex = cx - L * Math.cos(2 * v.th), ey = cy - L * Math.sin(2 * v.th);
    s += SK.force(16, cy, cx - 3, cy, '') + SK.force(cx, cy, ex, ey, '') + SK.line(cx, cy, cx - 60 * Math.cos(v.th), cy - 60 * Math.sin(v.th), 'stroke="var(--text-3)" stroke-dasharray="4 3"');
    s += SK.txt(cx - 70, cy + 18, `θ = ${fq(v.th, 'ang', 3)}`, 'end') + SK.txt(20, cy - 10, `${fq(v.Ir, 'irr', 3)} on Ø${fq(v.Db, 'len', 3)}`);
    s += SK.txt(16, H - 8, `absorbs ${nf(r.Pabs, 3)} W (R = ${nf(v.Rf * 100, 3)} %); the face bows (dashed)`) + SK.txt(16, 22, 'heated fold mirror');
    return s;
  },
  mscale(W, H, v, r) {
    const by = H - 50, x0 = Math.max(70, W * 0.16), ref = v.yRef > 0, Dmax = Math.max(v.D, ref ? v.DRef : 0), k = Math.min(W - x0 - 30, 520) / Dmax;
    const w = v.D * k, t = Math.max(8, Math.min(by - 70, v.h * k)), y = by - t, at = v.cls === 'be' ? MET : GLS;
    let s = SKDEFS + SK.line(20, by, W - 20, by, 'stroke="var(--text-3)"');
    s += v.cls === 'contour' ? SK.poly([[x0, y], [x0 + w, y], [x0 + w * 0.92, y + t * 0.35], [x0 + w * 0.6, by], [x0 + w * 0.4, by], [x0 + w * 0.08, y + t * 0.35]], at) : `<rect x="${x0}" y="${y}" width="${w}" height="${t}" ${at}/>`;
    if (['conv', 'lw', 'struct', 'ultra'].includes(v.cls) && t > 14) {
      const nC = Math.max(3, Math.round(w / 22)), back = v.cls === 'ultra' || v.cls === 'conv';
      s += `<rect x="${x0 + 2}" y="${y + 5}" width="${w - 4}" height="${t - (back ? 5 : 10)}" fill="var(--surface)"/>`;
      for (let i = 1; i < nC; i++) s += SK.line(x0 + i * w / nC, y + 5, x0 + i * w / nC, back ? by : by - 5, 'stroke="var(--text)" stroke-width="1.2"');
    }
    if (ref) { const wr = v.DRef * k, tr = Math.max(6, Math.min(by - 70, v.hRef * k)); s += `<rect x="${x0}" y="${by - tr}" width="${wr}" height="${tr}" fill="none" stroke="var(--accent)" stroke-width="1.8" stroke-dasharray="6 4"/>`; }
    s += SK.dim(x0, by + 20, x0 + w, by + 20, `D = ${fq(v.D, 'len', 3)}`) + SK.dim(x0 - 12, y, x0 - 12, by, `h ${fq(v.h, 'len', 3)}`, 0, 'end');
    s += SK.txt(16, 22, `${fq(r.mUse, 'mass', 3)}${r.y ? `, sag ${fq(r.y, 'slen', 3)}, fn ${fq(r.fn, 'hz', 3)}` : ''}`);
    return s + (ref ? SK.txt(16, 42, `reference (dashed): ${fq(v.DRef, 'len', 3)}, sag ${fq(v.yRef, 'slen', 3)}, fn ${fq(r.fnRef, 'hz', 3)}`, 'start', 'var(--accent)') : '');
  },
  dlsize(W, H, v, r) {
    const cx = W / 2, y = H / 2 - 16, w = Math.min(Math.max(W - 220, W * 0.5), 420), t = Math.max(8, Math.min(70, w / v.zeta)), sag = 18;
    let s = SKDEFS + `<rect x="${cx - w / 2}" y="${y}" width="${w}" height="${t}" ${GLS}/>` + `<path d="M${cx - w / 2},${y}Q${cx},${y + 2 * sag} ${cx + w / 2},${y}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 4"/>`;
    s += [cx - w / 2 + 4, cx + w / 2 - 4].map(x => SK.poly([[x, y + t + 2], [x - 10, y + t + 20], [x + 10, y + t + 20]], MET)).join('') + SK.gravity(cx + w / 2 + 30, y);
    s += SK.dim(cx - w / 2, y + t + 42, cx + w / 2, y + t + 42, `D_max = ${fq(r.Dmax, 'len', 3)}`) + SK.dim(cx - w / 2 - 16, y, cx - w / 2 - 16, y + t, `h = D/${nf(v.zeta, 3)}`, 0, 'end');
    return s + SK.txt(16, 22, `at D_max the face sags λ/${nf(2 / v.wf, 3)} p-v (dashed)`) + SK.txt(16, 42, `${fq(r.dPV, 'slen', 3)} at λ = ${fq(v.lam, 'slen', 3)}`);
  },
  barrel(W, H, v, r) {
    const x0 = 50, cy = H / 2 - 10, L = W - 150, Rp = Math.min(60, H * 0.22), tp = Math.max(4, Math.min(16, Rp * v.t / v.R * 4));
    let s = SKDEFS + `<rect x="${x0 - 24}" y="${cy - Rp - 50}" width="24" height="${2 * Rp + 100}" ${MET}/>`;
    s += `<rect x="${x0}" y="${cy - Rp}" width="${L}" height="${tp}" ${MET}/><rect x="${x0}" y="${cy + Rp - tp}" width="${L}" height="${tp}" ${MET}/>`;
    s += `<path d="M${x0 + L - 8},${cy - Rp + tp}Q${x0 + L + 8},${cy} ${x0 + L - 8},${cy + Rp - tp}Q${x0 + L - 24},${cy} ${x0 + L - 8},${cy - Rp + tp}Z" ${GLS}/>`;
    s += `<path d="M${x0},${cy}Q${x0 + L * 0.6},${cy} ${x0 + L},${cy + 26}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 4"/>` + SK.axis(x0, x0 + L + 30, cy) + SK.gravity(x0 + L + 30, cy - Rp - 40);
    s += SK.dim(x0, cy + Rp + 22, x0 + L, cy + Rp + 22, `L = ${fq(v.L, 'len', 3)}`) + SK.dim(x0 + L * 0.3, cy, x0 + L * 0.3, cy - Rp, `R = ${fq(v.R, 'len', 3)}`) + SK.txt(x0 + L * 0.5, cy - Rp - 8, `wall t = ${fq(v.t, 'len', 3)}`, 'middle');
    return s + SK.txt(x0 + L - 10, cy + Rp + 48, `lens ${fq(v.m, 'mass', 3)} at the end; droop ${fq(r.dTot, 'slen', 3)} (exaggerated)`, 'end');
  }
};

/* ---------- real-world examples (published figures; anything assumed is said so in the text) ---------- */
const SRC_ESO_M1 = ['ESO: VLT primary mirror unit', 'https://www.eso.org/sci/facilities/paranal/telescopes/ut/m1unit.html'];
const SRC_ESO_AO = ['ESO: VLT active optics', 'https://www.eso.org/sci/facilities/paranal/telescopes/ut/actopt.html'];
const SRC_GEM = ['Gemini: primary mirror support fact sheet', 'https://webarchive.gemini.edu/media/factsheets/mirrorsupport.html'];
const REAL = {
  nsup: [
    { label: 'ESO VLT 8.2 m', desc: '8.2 m Zerodur meniscus, 175 mm thick, held by 150 axial actuators. Allowable sag between supports assumed 50 nm p-v. The calculator asks for more points than ESO uses: the active optics re-shape the mirror continuously, which a passive estimate does not credit.',
      vals: { D: 8.2, h: 0.175, SE: 0, cell: 'hex', spec: 'pv', E: 90.6e9, nu: 0.24, rho: 2530, delta: 50e-9 }, src: [SRC_ESO_M1, SRC_ESO_AO] },
    { label: 'Gemini North 8.1 m', desc: '8.1 m ULE meniscus, 200 mm thick, 120 axial actuators. Same assumed 50 nm p-v allowance.',
      vals: { D: 8.1, h: 0.2, SE: 0, cell: 'hex', spec: 'pv', E: 67.6e9, nu: 0.17, rho: 2205, delta: 50e-9 }, src: [SRC_GEM] },
    { label: 'Subaru 8.2 m', desc: '8.2 m thin meniscus of zero-expansion glass, about 200 mm thick, on 261 actuators. ULE properties and a 50 nm p-v allowance are assumed.',
      vals: { D: 8.2, h: 0.2, SE: 0, cell: 'hex', spec: 'pv', E: 67.6e9, nu: 0.17, rho: 2205, delta: 50e-9 }, src: [['Subaru Telescope: active optics with 261 actuators', 'https://subarutelescope.org/en/about/features/4.html']] },
    { label: 'Keck segment', desc: 'One of the 36 hexagonal segments: 1.8 m across, 75 mm Zerodur, on a 36-point whiffletree. Treated here as a 1.8 m disc with a 50 nm p-v allowance.',
      vals: { D: 1.8, h: 0.075, SE: 0, cell: 'hex', spec: 'pv', E: 90.6e9, nu: 0.24, rho: 2530, delta: 50e-9 }, src: [['Berkeley Lab: the Keck telescope', 'https://www2.lbl.gov/Science-Articles/Archive/keck-telescope.html']] }],
  mcg: [
    { label: 'ESO VLT 8.2 m', desc: '8.2 m Zerodur meniscus, 175 mm thick, f/1.8; ESO gives 22 t. The calculator gives about 23 t because it does not model the central hole.',
      vals: { D: 8.2, Dh: 0, R1: 2 * 1.76 * 8.2, R2: 2 * 1.76 * 8.2, tc: 0.175, rho: 2530 }, src: [SRC_ESO_M1] },
    { label: 'Gemini North 8.1 m', desc: '8.1 m ULE meniscus, 200 mm thick; Gemini gives 22.22 t. Radius taken as f/1.8 (the mass hardly depends on it for an equal-radius meniscus); no central hole modelled.',
      vals: { D: 8.1, Dh: 0, R1: 2 * 1.8 * 8.1, R2: 2 * 1.8 * 8.1, tc: 0.2, rho: 2205 }, src: [SRC_GEM, ['Gemini: primary mirror facts', 'https://webarchive.gemini.edu/media/factsheets/primaryfacts.html']] }],
  'lens-weight': [
    { label: 'Thorlabs LA1951', desc: 'N-BK7 plano-convex, Ø25.4 mm, f = 25.4 mm: R = 13.1 mm, centre thickness 11.7 mm, edge 1.8 mm (the calculator should give the same edge).',
      vals: { D: 25.4e-3, tc: 11.7e-3, R1: 13.1e-3, R2: 0, rho: 2510 }, src: [['Thorlabs catalogue, N-BK7 plano-convex lenses', 'https://www.thorlabs.com/catalogpages/700.pdf']] }],
  mscale: [
    { label: 'ESO VLT 8.2 m', desc: '8.2 m Zerodur meniscus, 175 mm thick, 22 t (ESO). A thin meniscus passes Pearson\'s test easily (ratio about 44) and lands between the lightweight fits; the solid 6:1 fit would give about 115 t.',
      vals: { cls: 'ultra', D: 8.2, mKnown: 22000, rho: 2530, E: 90.6e9, nu: 0.24, yRef: 0 }, src: [SRC_ESO_M1] },
    { label: 'Gemini North 8.1 m', desc: '8.1 m ULE meniscus, 200 mm thick, 22.22 t (Gemini). Pearson ratio about 37; again between the lightweight fits.',
      vals: { cls: 'ultra', D: 8.1, mKnown: 22220, rho: 2205, E: 67.6e9, nu: 0.17, yRef: 0 }, src: [SRC_GEM, ['Gemini: primary mirror facts', 'https://webarchive.gemini.edu/media/factsheets/primaryfacts.html']] }],
  vibration: [
    { label: 'NASA GEVS workmanship test', desc: 'GEVS component workmanship random vibration: 0.04 g²/Hz from 80 to 500 Hz (6.8 grms overall). Shown for a 2 kg optic on a mount tuned to 200 Hz, inside the flat part of the spectrum, with ζ = 0.05 assumed.',
      vals: { m: 2, k: 2 * (2 * Math.PI * 200) ** 2, zeta: 0.05, psd: 0.04 }, src: [['NASA GSFC-STD-7000A (GEVS)', 'https://explorers.larc.nasa.gov/2019APSMEX/MO/pdf_files/gsfc-std-7000a_final_3-28-18.pdf']] }],
};

/* ---------- calculator definitions (all values SI) ---------- */
const mm = 1e-3, MPa = 1e6, GPa = 1e9, ppm = 1e-6, PPMF = 1.8e-6, YR = 3.15576e7;
/* stress-corrosion exponent n, Vol. 1 Table 11.6 */
SRC.fat = () => [['N-BK7', 20], ['Zerodur', 31], ['Fused silica', 35], ['ZnSe', 40], ['CaF₂', 50], ['ZnS', 76], ['ULE', 27], ['MgF₂', 10]].map(([name, n]) => ({ name, n, cat: '' }));
const CALCS = [
{ id: 'materials', group: 'Materials', title: 'Materials library', lib: true,
  ref: 'Vol. 1 Tables 3.2, 3.12, 3.17, 6.1 · figures of merit Sec. 3.3' },

{ id: 'hardness', group: 'Materials', title: 'Hardness scale conversion', ref: 'Vol. 1 Sec. 3.9, Fig. 3.22',
  intro: 'Approximate conversion between Knoop, Brinell, Mohs and Rockwell B, C, M and R hardness, read from the book\'s comparison chart.',
  inputs: [{ id: 'sc', label: 'Scale you have', type: 'select', def: 'knoop', opts: Object.entries(OMC.HARDSCALES).map(([k, s]) => [k, s.name]) },
    { id: 'x', label: 'Hardness value', q: 'none', def: 610, note: 'N-BK7 is about 610 Knoop' }],
  example: { label: 'Sapphire, Mohs 9', src: 'Fig. 3.22', vals: { sc: 'mohs', x: 9 }, book: [['corundum (sapphire) on the Mohs scale', 9, 'none']] },
  compute: v => OMC.hardness(v.sc, +v.x),
  hero: r => ['Knoop hardness (kg/mm²)', r.knoop, 'none'],
  results: r => Object.entries(OMC.HARDSCALES).map(([k, s]) => [s.name, r[k], 'none']),
  flags: r => [r.knoop == null ? ['Beyond the Knoop scale of the chart.', false] : r.knoop < 100 ? ['Below 100 Knoop: very soft, hard to polish and easily damaged in handling (Sec. 3.9).', false]
    : r.knoop > 750 ? ['Above 750 Knoop: a hard material (Sec. 3.9).', true] : ['Between 100 and 750 Knoop: moderate hardness, like most optical glasses.', true],
    ['An approximate empirical comparison: the book stresses that hardness scales do not convert exactly.', true]],
  draw(W, H, v, r) {
    const pts = range(1, 10, 90).map(m => [m, OMC.hardness('mohs', m).knoop]).filter(p => p[1] != null);
    return curve(W, H, pts, { logy: true, xl: 'Mohs hardness', yl: 'Knoop hardness (kg/mm²)', mark: r.mohs != null && r.knoop != null ? [r.mohs, r.knoop, ''] : null });
  },
  method: ['Every scale was read off Fig. 3.22 at its labelled ticks. A value is converted through its height on the common chart, interpolating linearly between ticks (in log for Knoop and Brinell)', 'Knoop < 100 kg/mm²: very soft; > 750: hard (Sec. 3.9)'],
  notes: ['Expect 10 to 20 % scatter, more near the ends of a scale; for a real part use the measured value in the material tables of Chapter 3.', 'Crystal hardness depends on the orientation of the surface to the crystal axes.'] },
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

{ id: 'shock', group: 'Environment', title: 'Shock, random response and settling', ref: 'Vol. 2 Sec. 1.8.2–1.8.3, Eqs. 1.29–1.32, Design Examples 1.5–1.6',
  intro: 'Response of a mount with a known natural frequency and Q to a flat random input, how far a step shock overshoots, and how long the ringing takes to settle.',
  inputs: [{ h: 'Mount' }, { id: 'fn', label: 'Natural frequency fn', q: 'hz', def: 393 }, { id: 'Q', label: 'Quality factor Q', q: 'none', def: 35, note: 'Q = 1/(2ζ); 10–50 for bolted metal' },
    { h: 'Random input' }, { id: 'psd', label: 'Input PSD (flat)', q: 'psd', def: 0.02 },
    { h: 'Shock' }, { id: 'x1', label: 'Step amplitude', q: 'slen', def: 10e-6 }, { id: 'settle', label: 'Settled when the ringing falls to', q: 'pct', def: 0.01 }],
  example: { label: 'Design Examples 1.5–1.6', vals: { fn: 393, Q: 35, psd: 0.02, settle: 0.01 }, book: [['rms acceleration', 21, 'g'], ['rms displacement', 33e-6, 'slen'], ['settling time', 0.131, 'sec']] },
  compute: v => OMC.shock(v),
  hero: r => ['Settling time', r.tSettle, 'sec'],
  results: r => [['rms acceleration (Eq. 1.29)', r.Arms, 'g'], ['3σ acceleration', r.A3, 'g'], ['rms displacement (Eq. 1.30)', r.Xrms, 'slen'], ['3σ displacement', r.X3, 'slen'],
    ['Peak response to the step', r.peak, 'slen'], ['Overshoot factor', r.overshoot, 'none'], ['Damped frequency', r.fd, 'hz'], ['Time constant (1/e)', r.tau, 'sec']],
  flags: () => [['A suddenly applied load can reach about twice its static effect: hence the rule-of-thumb safety factor of 2.', true]],
  draw(W, H, v, r) {
    const tEnd = Math.max(r.tSettle * 1.2, 6 / v.fn), n = Math.min(1500, Math.max(300, Math.round(tEnd * v.fn * 24)));
    const pts = range(0, tEnd, n).map(t => [t * 1e3, r.x(t) / v.x1]);
    const F = frame(W, H, { x: [0, tEnd * 1e3], y: [-1.05, 1.05], xl: 'time after the shock (ms)', yl: 'response / step amplitude' });
    const env = range(0, tEnd, 120).map(t => [t * 1e3, Math.exp(-Math.PI * v.fn * t / v.Q)]);
    const xs = F.X(r.tSettle * 1e3);
    return F.s + `<path d="${path(pts, F.X, F.Y)}" fill="none" stroke="var(--accent)" stroke-width="1.5"/><path d="${path(env, F.X, F.Y)}" fill="none" stroke="var(--text)" stroke-dasharray="5 4"/><path d="${path(env.map(p => [p[0], -p[1]]), F.X, F.Y)}" fill="none" stroke="var(--text)" stroke-dasharray="5 4"/><line x1="${xs}" x2="${xs}" y1="${F.M.t}" y2="${H - F.M.b}" stroke="var(--ok)" stroke-width="2" stroke-dasharray="6 4"/><text x="${xs - 6}" y="${F.M.t + 14}" text-anchor="end" fill="var(--ok)">settled ${esc(nf(r.tSettle * 1e3, 3))} ms</text>`;
  },
  method: ['A_rms = √((π/2)·fn·Q·PSD) in g (Eq. 1.29); X_rms = A_rms·g/(4π²fn²) (Eq. 1.30); design to 3σ', 'x(t) = x1·e^(−π·fn·t/Q)·cos(2π·fn·t·√(1 − 1/(4Q²))) (Eq. 1.31)', 't(1 %) = ln(100)·Q/(π·fn) = 1.466·Q/fn (Eq. 1.32)', 'Step overshoot 1 + exp(−πζ/√(1 − ζ²)), ζ = 1/(2Q)'],
  notes: ['Eq. 1.31 is written for an instantaneous step; a real shock with finite rise time gives less response, so these are worst-case figures.', 'For a flat PSD the rms acceleration grows as √fn and the displacement falls as fn^−1.5: stiffening helps settling and displacement, not acceleration.'] },

{ id: 'vc', group: 'Environment', title: 'Vibration criteria (VC curves)', ref: 'Vol. 1 Sec. 2.2.4, Fig. 2.10, Table 2.3; Vol. 2 Table 1.5',
  intro: 'Which generic vibration criterion a measured floor vibration meets, the displacement and acceleration it means, and the detail size it supports.',
  inputs: [{ id: 'f', label: 'One-third octave band centre', q: 'hz', def: 16 }, { id: 'kind', label: 'You measured', type: 'select', def: 'vel', opts: [['vel', 'rms velocity'], ['acc', 'rms acceleration'], ['disp', 'rms displacement']] },
    { id: 'vv', label: 'rms velocity', q: 'uvel', def: 10e-6, show: v => v.kind === 'vel' }, { id: 'aa', label: 'rms acceleration', q: 'g', def: 1e-4, show: v => v.kind === 'acc' },
    { id: 'dd', label: 'rms displacement', q: 'slen', def: 0.1e-6, show: v => v.kind === 'disp' }],
  example: { label: 'VC-E at 10 Hz', src: 'Table 2.3', vals: { f: 10, kind: 'vel', vv: 3.12e-6 }, book: [['VC-E level', 3.12e-6, 'uvel']] },
  compute: v => {
    if (!(v.f > 0)) return { error: 'Frequency must be positive.' };
    const w = 2 * Math.PI * v.f, vel = v.kind === 'acc' ? v.aa * G0 / w : v.kind === 'disp' ? v.dd * w : v.vv;
    return OMC.vcCheck({ f: v.f, v: vel });
  },
  hero: r => ['rms velocity', r.v, 'uvel'],
  results: r => [['rms displacement', r.disp, 'slen'], ['rms acceleration', r.accG, 'g'], ...r.lim.map(c => [`${c.n} at this frequency`, c.lim, 'uvel', '', c.lim == null ? '' : r.v <= c.lim ? 'good' : 'bad'])],
  flags: (r, v) => [...(v.f < 1 || v.f > 80 ? [['The VC curves run from 1 to 80 Hz (8 Hz for the ISO curves, 4 Hz for VC-A and VC-B).', false]] : []),
    r.best ? [`Meets ${r.best.n}: ${r.best.use}${r.best.d ? ` Detail size about ${fq(r.best.d, 'slen', 2)}.` : ''}`, true] : ['Above every curve at this frequency, or outside its range.', false],
    ['A site complies only if every one-third octave band lies below the curve; check each band.', true]],
  draw(W, H, v, r) {
    const fs = range(1, 80, 60, true), cols = ['var(--text-3)', 'var(--text-3)', 'var(--text-3)', 'var(--text-3)'];
    const ser = OMC.VCCURVES.map((c, i) => ({ pts: fs.map(f => [f, OMC.vcLimit(c, f)]).filter(p => p[1] != null).map(p => [p[0], toDisp(p[1], 'uvel')]), color: i < 4 ? cols[i] : 'var(--text-2)', w: r.best && r.best.n === c.n ? 3 : 1.3, label: c.n.replace(' (ISO)', ''), dash: i < 4 ? '5 4' : '' }));
    if (r.best) ser.find(s => s.label === r.best.n.replace(' (ISO)', '')).color = 'var(--ok)';
    return lines(W, H, ser, { logx: true, logy: true, xl: 'one-third octave band (Hz)', yl: `rms velocity (${U('uvel')[0]})`, x: [1, 100], mark: [v.f, toDisp(r.v, 'uvel'), 'measured'] });
  },
  method: ['Velocity criteria, rms in one-third octave bands: ISO workshop 800, office 400, residential 200, operating theatre 100 µm/s; VC-A 50, B 25, C 12.5, D 6.25, E 3.12, F 1.56, G 0.78 µm/s (Table 2.3)',
    'VC-A and VC-B: constant 256 and 128 µg from 4 to 8 Hz, so the velocity limit is a·g/(2πf) there (Fig. 2.10)', 'Displacement = v/(2πf); acceleration = 2πf·v (sinusoid in each band)'],
  notes: ['The curves assume the equipment sits on rigid, damped tables; amplification by table resonances is not included.', 'Below 8 Hz the ISO curves rise in the figure; this calculator does not judge ISO compliance there.'] },
{ id: 'mfreq', group: 'Environment', title: 'Mirror natural frequencies', ref: 'Vol. 2 Sec. 1.7, Eqs. 1.16–1.24, Design Examples 1.3–1.4',
  intro: 'Rigid-body frequencies of a mirror on N blade flexures (lateral, axial, rocking, twist) and its drumhead frequency from the self-weight sag.',
  inputs: [{ h: 'Mirror (solid disc)' }, { mat: 'mm', label: 'Mirror material', cats: ['Mirror substrate', 'Metal'], map: { rho: 'rho' } },
    { id: 'D', label: 'Diameter', q: 'len', def: 100 * mm }, { id: 'h', label: 'Thickness', q: 'len', def: 20 * mm }, { id: 'rho', label: 'Density', q: 'dens', def: 2700 },
    { h: 'Flexures' }, { id: 'N', label: 'Number of flexures N', q: 'none', def: 3 },
    { id: 'kmode', label: 'Stiffness from', type: 'select', def: 'blade', opts: [['blade', 'Blade dimensions (Eqs. 1.19–1.21)'], ['direct', 'Known stiffness per flexure']] },
    { mat: 'fx', label: 'Flexure material', cats: METAL, map: { E: 'E' } }, { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 110 * GPa, show: v => v.kmode === 'blade' },
    { id: 'b', label: 'Blade width b', q: 'len', def: 10 * mm, show: v => v.kmode === 'blade' }, { id: 't', label: 'Blade thickness', q: 'len', def: 0.5 * mm, show: v => v.kmode === 'blade' },
    { id: 'L', label: 'Blade length L', q: 'len', def: 20 * mm, show: v => v.kmode === 'blade' },
    { id: 'kR0', label: 'Radial stiffness kR', q: 'stiff', def: 4.3e3, show: v => v.kmode === 'direct' }, { id: 'kT0', label: 'Tangential stiffness kT', q: 'stiff', def: 1.7e6, show: v => v.kmode === 'direct' },
    { id: 'kA0', label: 'Axial stiffness kA', q: 'stiff', def: 2.8e7, show: v => v.kmode === 'direct' },
    { h: 'Drumhead mode' }, { id: 'delta', label: 'Self-weight sag, p–v', q: 'slen', def: 0.27 * 633e-9, note: '0 = skip; Design Example 1.3: 0.27 wave at 633 nm' }],
  example: { label: 'Design Example 1.4', vals: { D: 0.1, h: 0.02, rho: 2700, N: 3, kmode: 'blade', E: 110e9, b: 0.01, t: 0.0005, L: 0.02, delta: 0.27 * 633e-9 },
    book: [['lateral', 393, 'hz'], ['axial', 2220, 'hz'], ['drumhead (Design Example 1.3)', 1206, 'hz']] },
  compute: v => v.N >= 3 && v.D > 0 && v.h > 0 ? OMC.mirrorFreq({ ...v, N: Math.round(v.N) }) : { error: 'Use at least three flexures and a positive mirror size.' },
  hero: r => ['Lowest natural frequency', r.lowest, 'hz'],
  results: r => [['Lateral (X, Y), Eq. 1.22', r.fX, 'hz'], ['Axial (Z), Eq. 1.23', r.fZ, 'hz'], ['Rocking about X, Y', r.fRock, 'hz'], ['Twist about Z', r.fTwist, 'hz'],
    ...(r.fDrum ? [['Drumhead, Eq. 1.16', r.fDrum, 'hz']] : []), ['Mirror mass', r.m, 'mass'], ['kR per flexure', r.kR, 'stiff'], ['kT per flexure', r.kT, 'stiff'], ['kA per flexure', r.kA, 'stiff'],
    ['Total lateral stiffness N(kR + kT)/2', r.kX, 'stiff'], ['Total axial stiffness N·kA', r.kZ, 'stiff']],
  flags: r => [r.fX < 100 ? ['The lateral mode is below 100 Hz: expect large response to launch or transport vibration.', false] : ['All rigid-body modes are above 100 Hz.', true],
    ['Rocking uses the rigid-disc result (2N·kA/m with a thickness term). Eq. 1.24 as printed comes out 4 times higher' + (r.fRockBook ? ` (${fq(r.fRockBook, 'hz', 4)} here).` : '.'), true],
    ['Rule of thumb (Sec. 1.7.1): 1 µm of self-weight sag means about 500 Hz drumhead frequency.', true]],
  draw(W, H, v, r) {
    const items = [['Lateral', r.fX], ['Axial', r.fZ], ['Rocking', r.fRock], ['Twist', r.fTwist], ...(r.fDrum ? [['Drumhead', r.fDrum]] : [])].map(([l, f]) => [l, f, f === r.lowest]);
    return hbars(W, H, items, 'hz');
  },
  method: ['Blade flexure (long axis parallel to the optical axis): kR = Ebt³/4L³, kT = Eb³t/4L³, kA = Ebt/L (Eqs. 1.19–1.21)', 'kX = kY = N(kR + kT)/2, kZ = N·kA (Eqs. 1.17–1.18); f = (1/2π)√(k/m)',
    'Rocking: kθ = N·kA·D²/8 over I = m(D²/16 + h²/12); twist: N·kT·D²/4 over mD²/8 (rigid disc, flexures at the rim)', 'Drumhead: fn = (1/2π)√(g/δ), δ the p–v self-weight sag (Eq. 1.16, Blevins)'],
  notes: ['Eqs. 1.22–1.23 are written for N = 3 with m = ρπD²h/4; this calculator uses the mass directly, so any N works. Design Example 1.4 rounds kR + kT, giving 393 Hz against 392.9 Hz here.', 'Get the self-weight sag from the mirror sag or self-weight calculators.'] },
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
  flags: (r, v) => v.Pmax < v.P ? [['The highest preload is below the preload at assembly: enter at least the assembly value.', false]] : v.p < r.pmin ? [['Chosen pitch is finer than allowed: threads may yield.', false]] : [['Chosen pitch is coarse enough.', true]],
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

{ id: 'flange', group: 'Lens mounting', title: 'Flange retainer', ref: 'Vol. 1 Eqs. 4.19–4.23, Design Example 4.10',
  intro: 'Thickness, deflection and bending stress of a continuous flange (a cantilevered annulus) that clamps a lens.',
  inputs: [{ mat: 'mt', label: 'Flange material', cats: METAL, map: { E: 'E', nu: 'nu', Sy: 'S' } },
    { h: 'Load and geometry' }, { id: 'P', label: 'Total preload', q: 'force', def: 120 * LBF }, { id: 'a', label: 'Outer radius a (flange root)', q: 'len', def: 7.885 * IN },
    { id: 'b', label: 'Inner radius b (contact)', q: 'len', def: 7.75 * IN }, { id: 't', label: 'Flange thickness', q: 'len', def: 0, note: '0 = design for the safety factor' },
    { h: 'Material' }, { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 113.8 * GPa }, { id: 'nu', label: 'Poisson ratio', q: 'none', def: 0.34 },
    { id: 'Sy', label: 'Yield stress', q: 'stress', def: 827 * MPa }, { id: 'fs', label: 'Safety factor', q: 'none', def: 2 }],
  example: { label: 'Design Example 4.10', vals: { P: 120 * LBF, a: 7.885 * IN, b: 7.75 * IN, t: 0, E: 1.65e7 * PSI, nu: 0.34, Sy: 120000 * PSI, fs: 2 }, book: [['thickness', 0.0057 * IN, 'len'], ['deflection', 0.0067 * IN, 'len']] },
  compute: v => OMC.flange(v),
  hero: (r, v) => v.t > 0 ? ['Flange deflection at preload', r.delta, 'len'] : ['Minimum flange thickness', r.tmin, 'len'],
  results: (r, v) => [['Minimum thickness for the safety factor', r.tmin, 'len'], ['Thickness used', r.t, 'len'], ['Deflection to reach the preload', r.delta, 'len'],
    ['Bending stress', r.SB, 'stress', '', r.sf < v.fs ? 'bad' : 'good'], ['Safety factor on yield', r.sf, 'none'], ['Flange spring rate', r.k, 'stiff'], ['K_C', r.KC, 'none']],
  flags: (r, v) => v.t > 0 && r.sf < v.fs ? [['The flange is thinner than the safety factor needs.', false]] : [['Machine the deflection Δ into the flange (or set it with a ground spacer) so the preload is reached when it seats.', true]],
  draw(W, H, v, r) {
    const pts = range(r.tmin * 0.6, r.tmin * 2.5, 50).map(t => [toDisp(t, 'len'), toDisp(OMC.flange({ ...v, t }).SB, 'stress')]);
    return curve(W, H, pts, { xl: `flange thickness (${U('len')[0]})`, yl: `bending stress (${U('stress')[0]})`, limit: ['yield / safety factor', toDisp(v.Sy / v.fs, 'stress')], mark: [toDisp(r.t, 'len'), toDisp(r.SB, 'stress'), 'this design'] });
  },
  method: ['m = 1/ν; Δ = (K_A − K_B)·P / t³ (Eq. 4.19), K_A and K_B from Eqs. 4.20–4.21', 'σ_B = K_C·P / t² (Eq. 4.23); t = √(f_S·K_C·P / S_Y) (Eq. 4.22)'],
  notes: ['a is the radius where the flange joins the cell wall, b the radius where it presses on the lens; a − b is the cantilever length.', 'The book prints K_C = 0.0164 for Design Example 4.10; the thickness and deflection match.'] },

{ id: 'clips', group: 'Lens mounting', title: 'Spring clips', ref: 'Vol. 1 Eqs. 4.24–4.25, 8.5, Design Example 4.11',
  intro: 'Deflection, bending stress and bend angle of N cantilevered spring clips that share the preload on a lens or prism.',
  inputs: [{ mat: 'mt', label: 'Clip material', cats: METAL, map: { E: 'E', nu: 'nu', Sy: 'S' } },
    { h: 'Load' }, { id: 'P', label: 'Total preload', q: 'force', def: 1.9 * LBF }, { id: 'N', label: 'Number of clips', q: 'none', def: 3 },
    { h: 'Clip' }, { id: 'L', label: 'Free length L', q: 'len', def: 0.313 * IN }, { id: 'b', label: 'Width b', q: 'len', def: 0.2 * IN }, { id: 't', label: 'Thickness t', q: 'len', def: 0.01 * IN },
    { h: 'Material' }, { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 113.8 * GPa }, { id: 'nu', label: 'Poisson ratio', q: 'none', def: 0.34 }, { id: 'Sy', label: 'Yield stress', q: 'stress', def: 827 * MPa }],
  example: { label: 'Design Example 4.11', vals: { P: 1.9 * LBF, N: 3, L: 0.313 * IN, b: 0.2 * IN, t: 0.01 * IN, E: 16.5e6 * PSI, nu: 0.34, Sy: 120000 * PSI }, book: [['deflection', 0.021 * IN, 'len'], ['bending stress', 59375 * PSI, 'stress']] },
  compute: v => ({ ...OMC.clips({ ...v, N: Math.max(1, Math.round(v.N)) }), Pi: v.P / Math.max(1, Math.round(v.N)) }),
  hero: r => ['Clip deflection', r.delta, 'len'],
  results: r => [['Load per clip', r.Pi, 'force'], ['Bending stress at the root', r.SB, 'stress', '', r.sf < 2 ? 'bad' : 'good'], ['Safety factor on yield', r.sf, 'none'], ['Bend angle at the tip', r.phi, 'ang'], ['Combined spring rate', r.k, 'stiff']],
  flags: r => r.sf < 2 ? [['Safety factor below 2: use a thicker or wider clip, or a longer one with more deflection.', false]] : [['Set the deflection with a spacer or shim under the clip so the preload is repeatable.', true]],
  draw(W, H, v, r) {
    const pts = range(v.t * 0.5, v.t * 2, 50).map(t => [toDisp(t, 'len'), toDisp(OMC.clips({ ...v, t, N: Math.max(1, Math.round(v.N)) }).SB, 'stress')]);
    return curve(W, H, pts, { xl: `clip thickness (${U('len')[0]})`, yl: `bending stress (${U('stress')[0]})`, limit: ['yield', toDisp(v.Sy, 'stress')], mark: [toDisp(v.t, 'len'), toDisp(r.SB, 'stress'), 'this clip'] });
  },
  method: ['Δ = (1 − ν²)·4P·L³ / (E·b·t³·N) (Eq. 4.24)', 'σ_B = 6P·L / (b·t²·N) (Eq. 4.25)', 'φ = (1 − ν²)·6L²·P / (E·b·t³·N) (Eq. 8.5)'],
  notes: ['P is the total preload; each of the N clips carries P/N.', 'The same equations size the cantilevered springs on a prism (Design Example 8.2): see the prism clamp calculator.'] },

{ id: 'spacer', group: 'Lens mounting', title: 'Spacer length', ref: 'Vol. 1 Eqs. 5.1–5.3, Design Example 5.1',
  intro: 'Axial length of a spacer or shoulder between two lenses, from the air space at the vertices and the sags at the contact heights.',
  inputs: [{ h: 'Air space' }, { id: 't', label: 'Vertex air space t', q: 'len', def: 0.196 * IN },
    { h: 'Rear surface of lens J' }, { id: 'RJ', label: 'Radius R_J', q: 'len', def: -2.944 * IN, note: '+ when the centre is to the right; 0 = flat' }, { id: 'yJ', label: 'Contact height y_J', q: 'len', def: 0.96 * IN },
    { h: 'Front surface of lens K' }, { id: 'RK', label: 'Radius R_K', q: 'len', def: 2.72 * IN }, { id: 'yK', label: 'Contact height y_K', q: 'len', def: 0.864 * IN }],
  example: { label: 'Design Example 5.1', vals: { t: 0.196 * IN, RJ: -2.944 * IN, yJ: 0.96 * IN, RK: 2.72 * IN, yK: 0.864 * IN }, book: [['spacer length', 0.498 * IN, 'len']] },
  compute: v => OMC.spacer(v),
  hero: r => ['Spacer length at the contacts', r.L, 'len'],
  results: r => [['Sag S_J at y_J', r.SJ, 'len'], ['Sag S_K at y_K', r.SK, 'len']],
  flags: r => r.L <= 0 ? [['The surfaces cross at these contact heights: lower them or increase the air space.', false]] : [],
  draw(W, H, v, r) {
    const ytop = Math.max(v.yJ, v.yK) * 1.35;
    const arc = (R, z0, ym) => { const p = []; for (let i = 0; i <= 40; i++) { const y = -ym + 2 * ym * i / 40; p.push([z0 + OMC.sag(R, Math.abs(y)), y]); } return p; };
    const A = arc(v.RJ, 0, v.yJ), B = arc(v.RK, v.t, v.yK), zs = A.concat(B).map(p => p[0]), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const k = Math.min((W - 100) / (z1 - z0 || 1), (H - 50) / (2 * ytop)), ox = W / 2 - (z0 + z1) / 2 * k, oy = H / 2;
    const X = z => ox + z * k, Y = y => oy - y * k, zJ = r.SJ, zK = v.t + r.SK;
    const sp = s => `<path d="M${X(zJ)},${Y(s * v.yJ)}L${X(zK)},${Y(s * v.yK)}L${X(zK)},${Y(s * ytop)}L${X(zJ)},${Y(s * ytop)}Z" fill="var(--accent)" opacity=".3" stroke="var(--accent)" stroke-width="2"/>`;
    return `<line x1="10" x2="${W - 10}" y1="${oy}" y2="${oy}" stroke="var(--text-3)" stroke-dasharray="10 4 2 4"/>` + sp(1) + sp(-1) +
      `<path d="${path(A, X, Y)}" fill="none" stroke="var(--text)" stroke-width="2.5"/><path d="${path(B, X, Y)}" fill="none" stroke="var(--text)" stroke-width="2.5"/>` +
      `<text x="${X(zJ) - 8}" y="${oy + 18}" text-anchor="end">lens J</text><text x="${X(zK) + 8}" y="${oy + 18}">lens K</text>` +
      `<text x="${(X(zJ) + X(zK)) / 2}" y="${Y(ytop) - 8}" text-anchor="middle">L = ${esc(fq(r.L, 'len', 4))}</text>`;
  },
  method: ['Sag S = R − √(R² − y²), signed with R (Eq. 5.2)', 'L = t + S_K − S_J (Eqs. 5.1, 5.3)'],
  notes: ['Contact heights are where the spacer ends touch each surface; they need not be equal.', 'For a sharp-corner contact, also check the contact stress at each end.'] },

{ id: 'diopter', group: 'Lens mounting', title: 'Eyepiece dioptre adjustment', ref: 'Vol. 1 Sec. 5.5.6, Eqs. 5.5–5.6, Design Example 5.2',
  intro: 'Axial eyepiece travel for a ± dioptre range, and the thread lead that gives it within a chosen turn of the focus ring.',
  inputs: [{ h: 'Eyepiece' }, { id: 'fE', label: 'Eyepiece focal length fE', q: 'len', def: 39.843 * mm }, { id: 'Dr', label: 'Dioptre range each side (±)', q: 'none', def: 4, note: 'at least ±4 D in military instruments' },
    { h: 'Focus ring' }, { id: 'phi', label: 'Ring rotation each side of zero φ', q: 'ang', def: 120 * D2R, note: 'keep the whole sweep under about 270°' }, { id: 'starts', label: 'Thread starts', q: 'none', def: 1, note: 'Fig. 5.40 uses 6' }],
  example: { label: 'Design Example 5.2', vals: { fE: 1.569 * IN, Dr: 4, phi: 120 * D2R, starts: 1 }, book: [['travel per dioptre', 0.0625 * IN, 'len'], ['lead, from half the travel (see notes)', 0.375 * IN, 'len']] },
  compute: v => v.fE > 0 && v.phi > 0 ? OMC.diopter(v) : { error: 'Focal length and ring rotation must be positive.' },
  hero: r => ['Thread lead (axial travel per turn)', r.lead, 'len'],
  results: (r, v) => [['Travel per dioptre fE² (Eq. 5.5)', r.perD, 'len'], [`Travel each side for ±${nf(v.Dr, 3)} D`, r.half, 'len'], ['Total travel', r.travel, 'len'], ['Lead (Eq. 5.6)', r.lead, 'len'],
    ['As a single-start thread', 1 / r.lead, 'pitch'], [`Groove spacing with ${r.n} start${r.n > 1 ? 's' : ''}`, r.pitch, 'len'], ['Whole sweep of the ring', 2 * v.phi, 'ang', '', 2 * v.phi > 270.5 * D2R ? 'bad' : 'good']],
  flags: (r, v) => [...(2 * v.phi > 270.5 * D2R ? [['The ring turns more than 270° end to end, so the dioptre scale can be misread. Use a coarser lead.', false]] : []),
    r.n === 1 && r.lead > 2 * mm ? ['A single thread this coarse is awkward to cut and to turn smoothly: use a multiple-start thread (Fig. 5.40) or a helical cam.', false]
      : [r.n > 1 ? 'With every start engaged, small thread errors average out and the focus feels smooth.' : 'The lead is practical as a single thread.', true]],
  draw(W, H, v, r) {
    const pts = range(30, 180, 60).map(a => [a, toDisp(r.travel * 180 / a, 'len')]);
    return curve(W, H, pts, { xl: 'ring rotation each side φ (°)', yl: `lead (${U('len')[0]})`, mark: [v.phi / D2R, toDisp(r.lead, 'len'), 'this design'] });
  },
  method: ['Travel per dioptre Δ = fE²/1000 with fE in mm (Eq. 5.5b); in SI, Δ = fE² per dioptre', 'Total travel = 2·D·Δ for a ±D range', 'Lead = total travel · 360°/(2φ) (Eq. 5.6)', 'Groove spacing = lead / number of starts'],
  notes: ['Design Example 5.2 prints 0.0625 in. per dioptre from Eq. 5.5a, then works with half of that (0.031 in., 0.795 mm) to get ±0.124 in. and a 0.375 in. lead. The equations give ±0.250 in. and a 0.750 in. lead; the tests check each step on the book\'s own numbers.',
    'Figure 5.40 shows the six-start version of the book\'s design: 0.375 in. per turn, grooves 0.0625 in. apart.'] },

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

{ id: 'stack', group: 'Interface stress', title: 'Lens stack thermal dimensions', ref: 'Vol. 1 Sec. 11.7.5, Tables 11.12–11.14',
  intro: 'Axial and radial dimensions of a lens and spacer stack in its cell at the assembly, highest and lowest temperatures, and the spacer change that makes the stack athermal.',
  inputs: [{ h: 'Cell' }, { mat: 'cm', label: 'Cell material', cats: METAL, map: { aC: 'a' } }, { id: 'aC', label: 'Cell CTE', q: 'cte', def: 13.1 * PPMF }, { id: 'rC', label: 'Cell bore radius', q: 'len', def: 0.801 * IN },
    ...[['L1 (lens)', 0.118, 4.5], ['S1 (spacer)', 0.112, 13.1], ['L2 (lens)', 0.53, 3.9], ['S2 (spacer)', 0.058, 13.1], ['L3 (lens)', 0.246, 3.5]].flatMap(([n, t, a], i) => [{ h: n },
      { id: 't' + i, label: 'Length at contact height', q: 'len', def: t * IN, note: i === 0 ? '0 = not used' : undefined }, { id: 'a' + i, label: 'CTE', q: 'cte', def: a * PPMF }, { id: 'r' + i, label: 'Outer radius', q: 'len', def: 0.8 * IN }]),
    { h: 'Temperatures' }, { id: 'TA', label: 'Assembly', q: 'temp', def: 20 }, { id: 'Tmin', label: 'Minimum', q: 'temp', def: -62.22 }, { id: 'Tmax', label: 'Maximum', q: 'temp', def: 71.11 },
    { id: 'comp', label: 'Athermalize by lengthening', type: 'select', def: 's2', opts: [['s2', 'S2, shortening L2 (step bevel)'], ['s1', 'S1, shortening L2'], ['none', 'Nothing']] }],
  example: { label: 'Tables 11.12–11.13', vals: { aC: 13.1 * PPMF, rC: 0.801 * IN, t0: 0.118 * IN, a0: 4.5 * PPMF, t1: 0.112 * IN, a1: 13.1 * PPMF, t2: 0.53 * IN, a2: 3.9 * PPMF, t3: 0.058 * IN, a3: 13.1 * PPMF, t4: 0.246 * IN, a4: 3.5 * PPMF, r0: 0.8 * IN, r1: 0.8 * IN, r2: 0.8 * IN, r3: 0.8 * IN, r4: 0.8 * IN, TA: 20, Tmin: -62.22, Tmax: 71.11 },
    book: [['cell minus stack at Tmax', 0.000759 * IN, 'slen'], ['at Tmin', -0.001221 * IN, 'slen'], ['L1 radial clearance at Tmax', 0.001634 * IN, 'slen']] },
  compute(v) {
    const items = [0, 1, 2, 3, 4].map(i => ({ t: v['t' + i], a: v['a' + i], r: v['r' + i] })).filter(i => i.t > 0);
    const idx = [0, 1, 2, 3, 4].filter(i => v['t' + i] > 0), pos = k => idx.indexOf(k);
    const [ci, ti] = v.comp === 's2' ? [3, 2] : v.comp === 's1' ? [1, 2] : [null, null];
    const r = OMC.thermStack({ items, aC: v.aC, rC: v.rC, TA: v.TA, Tmin: v.Tmin, Tmax: v.Tmax, comp: ci == null || pos(ci) < 0 ? null : pos(ci), trim: ti == null || pos(ti) < 0 ? null : pos(ti) });
    r.names = idx.map(i => ['L1', 'S1', 'L2', 'S2', 'L3'][i]); r.items = items;
    return r;
  },
  hero: r => ['Cell minus stack at the minimum temperature', r.lo.dd, 'slen'],
  results: (r, v) => [['Stack length at assembly', r.L, 'len'], ['Effective CTE of the stack', r.aStack, 'cte'], ['Cell minus stack at Tmax (gap opens if +)', r.hi.dd, 'slen', '', r.hi.dd > 0 ? 'bad' : ''],
    ['Cell minus stack at Tmin (squeeze if −)', r.lo.dd, 'slen', '', r.lo.dd < 0 ? 'bad' : ''],
    ...r.names.map((n, i) => [`${n} radial clearance at Tmax`, r.hi.clear[i], 'slen']),
    ...r.names.map((n, i) => [`${n} radial clearance at Tmin`, r.lo.clear[i], 'slen', '', r.lo.clear[i] < 0 ? 'bad' : '']),
    ...(r.compT != null ? [['Athermal compensating spacer length', r.compT, 'len'], ['Trimmed lens length (step bevel)', r.trimT, 'len']] : [])],
  flags: (r, v) => [r.hi.dd > 0 ? ['At Tmax the cell grows more than the stack: preload is lost and the lenses can rattle and decentre.', false] : ['Preload is kept at Tmax.', true],
    r.lo.dd < 0 ? ['At Tmin the cell shrinks onto the stack: preload and axial stress rise (see Preload vs temperature).', false] : ['No added axial squeeze at Tmin.', true],
    ...(Math.min(...r.lo.clear) < 0 ? [['A negative radial clearance at Tmin means the cell bore touches that part: radial stress builds up.', false]] : []),
    ...(r.compT != null && (r.compT < 0 || r.trimT < 0) ? [['The athermal solution needs a negative length: choose other materials.', false]] : [])],
  draw(W, H, v, r) {
    const n = r.items.length, L = r.L, x0 = 40, span = W - 80, k = span / L, y = H / 2 - 10, hgt = Math.min(110, H * 0.45);
    let s = `<rect x="${x0 - 8}" y="${y - hgt / 2 - 22}" width="${span + 16}" height="12" fill="var(--text-3)"/><rect x="${x0 - 8}" y="${y + hgt / 2 + 10}" width="${span + 16}" height="12" fill="var(--text-3)"/>`;
    let x = x0;
    r.items.forEach((it, i) => { const w = it.t * k, lens = r.names[i][0] === 'L';
      s += `<rect x="${x}" y="${y - (lens ? hgt / 2 : hgt / 2 - 10)}" width="${w}" height="${lens ? hgt : hgt - 20}" fill="${lens ? 'var(--glass)' : 'var(--text-3)'}" stroke="var(--text)" stroke-width="1.5"/>`;
      if (w > 18) s += `<text x="${x + w / 2}" y="${y + 4}" text-anchor="middle">${r.names[i]}</text>`; x += w; });
    s += `<text x="${x0}" y="${y - hgt / 2 - 30}">cell</text>`;
    s += `<text x="${W / 2}" y="${H - 30}" text-anchor="middle">Tmax: cell − stack ${esc(fq(r.hi.dd, 'slen', 3))}</text><text x="${W / 2}" y="${H - 10}" text-anchor="middle">Tmin: cell − stack ${esc(fq(r.lo.dd, 'slen', 3))}</text>`;
    return s;
  },
  method: ['Each length at T: t·(1 + α·(T − TA)); the cell wall between the contacts has the stack length at TA', 'Δ(ΔL) = L·αcell·ΔT − Σ ti·αi·ΔT (Table 11.12)', 'Radial clearance at T = rcell·(1 + αcell·ΔT) − ri·(1 + αi·ΔT) (Table 11.13)', 'Athermal: lengthen a spacer by x and shorten a lens by x, x = (L·αcell − Σ ti·αi)/(αspacer − αlens) (Table 11.14)'],
  notes: ['Defaults are the aluminium triplet of Fig. 11.43a. Table 11.14\'s fix (CRES 416 cell, CRES 303 spacer 2, step-bevelled lens 2) gives a spacer of 0.122737 in, which this calculator reproduces.', 'Lengths are at the height where the mount touches the lens; changing the contact height changes the edge thickness.'] },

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

{ id: 'pads', group: 'Interface stress', title: 'Pad contact stress', ref: 'Vol. 1 Eqs. 11.32–11.42, Design Examples 11.3–11.4',
  intro: 'Hertz stresses under spherical (point) or cylindrical (line) pads pressing on a convex, concave or flat optical surface.',
  inputs: [{ h: 'Pads' }, { id: 'pad', label: 'Pad shape', type: 'select', def: 'sph', opts: [['sph', 'Spherical (point contact)'], ['cyl', 'Cylindrical (line contact)']] },
    { id: 'surf', label: 'Optic surface', type: 'select', def: 'convex', opts: [['convex', 'Convex'], ['concave', 'Concave'], ['flat', 'Flat']] },
    { id: 'R', label: 'Optic surface radius', q: 'len', def: 16 * IN, show: v => v.surf !== 'flat' }, { id: 'Rp', label: 'Pad radius', q: 'len', def: 20 * IN },
    { id: 'b', label: 'Cylinder contact length', q: 'len', def: 0.125 * IN, show: v => v.pad === 'cyl' },
    { id: 'P', label: 'Total preload', q: 'force', def: 5.4 * LBF }, { id: 'N', label: 'Number of pads', q: 'none', def: 3 },
    { mat: 'gl', label: 'Optic material', cats: GLASS, map: { EG: 'E', nuG: 'nu' } }, { mat: 'mt', label: 'Pad material', cats: METAL, map: { EM: 'E', nuM: 'nu' } },
    { h: 'Materials' }, { id: 'EG', label: 'Optic modulus', q: 'mod', def: 82.7 * GPa }, { id: 'nuG', label: 'Optic Poisson ratio', q: 'none', def: 0.206 },
    { id: 'EM', label: 'Pad modulus', q: 'mod', def: 68.26 * GPa }, { id: 'nuM', label: 'Pad Poisson ratio', q: 'none', def: 0.332 },
    { id: 'allow', label: 'Allowable tensile stress', q: 'stress', def: 6.9 * MPa, note: '1000 psi rule of thumb' }],
  example: { label: 'Design Example 11.3', vals: { pad: 'sph', surf: 'convex', R: 16 * IN, Rp: 20 * IN, P: 5.4 * LBF, N: 3, EG: 1.2e7 * PSI, nuG: 0.206, EM: 9.9e6 * PSI, nuM: 0.332 }, book: [['peak tensile (convex)', 1048 * PSI, 'stress']] },
  compute: v => OMC.padStress({ ...v, R: v.surf === 'flat' ? 0 : v.R, N: Math.max(1, Math.round(v.N)) }),
  hero: r => ['Peak tensile stress', r.st, 'stress'],
  results: (r, v) => [['Load per pad', r.Pi, 'force'], ['Peak compressive stress', r.sc, 'stress'], ['Peak tensile stress', r.st, 'stress', '', r.st > v.allow ? 'bad' : 'good'],
    ['Average compressive stress', r.sAvg, 'stress'], ['Average tensile stress', r.stAvg, 'stress'],
    v.pad === 'sph' ? ['Contact radius', r.rc, 'slen'] : ['Contact width', r.width, 'slen'], ...(v.pad === 'cyl' ? [['Line load', r.p, 'lin']] : []), ['K2', r.K2, 'compl']],
  flags: (r, v) => [...(r.flatterPad ? [['The pad is flatter than the concave surface, so the contact is conformal: Hertz theory overestimates the area. Use a pad radius smaller than the surface radius.', false]] : []),
    r.st > v.allow ? ['Peak tensile stress exceeds the allowable: use more pads, a larger pad radius or less preload.', false] : ['Peak tensile stress is within the allowable.', true]],
  draw: (W, H, v, r) => hbars(W, H, [['Peak compressive', r.sc], ['Peak tensile', r.st, 1], ['Average compressive', r.sAvg], ['Average tensile', r.stAvg]], 'stress', ['allowable tensile', v.allow]),
  method: ['D1 = 2R (optic), D2 = 2R_pad; K1 = (D1 ± D2)/(D1·D2), or 1/D2 on a flat (Eq. 11.37); K2 = (1−ν_G²)/E_G + (1−ν_M²)/E_M (Eq. 11.38)',
    'Sphere: σ_C = 0.918·(K1²·P_i/K2²)^⅓ (Eq. 11.39), contact radius 0.721·(P_i·K2/K1)^⅓ (Eq. 11.35)',
    'Cylinder: p = P_i/b, σ_C = 0.798·√(p·K1/K2) (Eq. 11.40), width Δy = 1.6·√(K2·p/K1) (Eq. 11.41)', 'σ_T = (1 − 2ν_G)·σ_C / 3 (Eq. 11.32)'],
  notes: ['Design Example 11.4 (cylindrical pad on a flat prism face) is reproduced by the tests: 2284 psi peak compressive.', 'In the concave case of Design Example 11.3 the pad radius (20 in.) is larger than the surface radius (16 in.); the book still applies Hertz and gets 243 psi.'] },

{ id: 'offset', group: 'Interface stress', title: 'Offset-contact bending', ref: 'Vol. 1 Eqs. 11.54–11.59, Design Examples 11.8–11.9',
  intro: 'Bending stress and surface sag change when a preloaded optic is held at different radii on its two sides.',
  inputs: [{ h: 'Load and contacts' }, { id: 'P', label: 'Total preload', q: 'force', def: 2000 * LBF }, { id: 'y1', label: 'Contact radius, side 1', q: 'len', def: 9.5 * IN },
    { id: 'y2', label: 'Contact radius, side 2', q: 'len', def: 9.88 * IN }, { id: 'tE', label: 'Optic thickness at the contacts', q: 'len', def: 2.5 * IN },
    { mat: 'gl', label: 'Optic material', cats: GLASS, map: { E: 'E', nu: 'nu' } },
    { h: 'Material' }, { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 73.1 * GPa }, { id: 'nu', label: 'Poisson ratio', q: 'none', def: 0.17 },
    { id: 'lam', label: 'Wavelength', q: 'slen', def: 0.6328e-6 }, { id: 'allow', label: 'Allowable tensile stress', q: 'stress', def: 6.9 * MPa }],
  example: { label: 'Design Examples 11.8 and 11.9', vals: { P: 2000 * LBF, y1: 9.5 * IN, y2: 9.88 * IN, tE: 2.5 * IN, E: 1.06e7 * PSI, nu: 0.17 }, book: [['tensile stress', 11.79 * PSI, 'stress'], ['sag change', 3.604e-5 * IN, 'slen']] },
  compute: v => v.y1 === v.y2 ? { error: 'The contact radii are equal: there is no bending moment.' } : OMC.offsetBend(v),
  hero: r => ['Bending tensile stress', r.sT, 'stress'],
  results: (r, v) => [['Bending tensile stress', r.sT, 'stress', '', r.sT > v.allow ? 'bad' : 'good'], ['Change in surface sag', r.dSag, 'slen'], ['Sag change in waves', r.dSag / v.lam, 'waves'],
    ['K7', r.K7, 'none'], ['K9', r.K9, 'area']],
  flags: (r, v) => [r.sT > v.allow ? ['Bending stress exceeds the allowable: bring the contact radii closer together.', false] : ['Matching the contact radii on both sides removes this bending entirely.', true]],
  draw(W, H, v, r) {
    const yb = Math.max(v.y1, v.y2), k = Math.min((W - 60) / (2.4 * yb), (H - 110) / v.tE), cx = W / 2, cy = H / 2, hw = 1.15 * yb * k, ht = v.tE * k / 2;
    const arr = (y, top) => { const x = cx + y * k, y0 = top ? cy - ht - 40 : cy + ht + 40, y1 = top ? cy - ht - 3 : cy + ht + 3; return `<path d="M${x},${y0}L${x},${y1}" stroke="var(--accent)" stroke-width="3" marker-end="url(#ob)"/>`; };
    return ARROW('ob') + `<rect x="${cx - hw}" y="${cy - ht}" width="${2 * hw}" height="${2 * ht}" fill="var(--glass)" stroke="var(--text)" stroke-width="2"/>` +
      arr(v.y1, 1) + arr(-v.y1, 1) + arr(v.y2, 0) + arr(-v.y2, 0) +
      `<text x="${cx}" y="${cy - ht - 46}" text-anchor="middle">side 1 at ±${esc(fq(v.y1, 'len', 4))}</text><text x="${cx}" y="${cy + ht + 58}" text-anchor="middle">side 2 at ±${esc(fq(v.y2, 'len', 4))}</text>`;
  },
  method: ['m = 1/ν; K6 = 3P/(2π·m), K7 = (m−1)/2 + (m+1)·ln(y_b/y_a) − (m−1)·y_a²/(2y_b²) (Eqs. 11.55–11.56)', 'σ_T = K6·K7 / t_E² (Eq. 11.54)',
    'K8 = 3P(m²−1)/(2π·E·m²), K9 from Eq. 11.59; Δsag = K8·K9 / t_E³ (Eq. 11.57)'],
  notes: ['y_a is the smaller and y_b the larger contact radius, whichever side they are on.'] },

{ id: 'fracture', group: 'Interface stress', title: 'Glass fracture mechanics', ref: 'Vol. 1 Sec. 11.3.2, Eqs. 11.12a–b, Table 11.2',
  intro: 'Strength of a brittle optic with a surface flaw of known depth, and the largest flaw it can carry at a given stress.',
  inputs: [{ mat: 'kc', src: 'kic', label: 'Material (Table 11.2)', map: { KIC: 'K' }, fc: { K: 1e6 } },
    { h: 'Material and flaw' }, { id: 'KIC', label: 'Fracture toughness K_IC', q: 'kic', def: 0.75e6 }, { id: 'c', label: 'Flaw depth c', q: 'slen', def: 350e-6, note: 'about 3× the grit size of the last grind' },
    { id: 'Y', label: 'Geometry factor Y', q: 'none', def: 1.12, note: '1.12 shallow surface crack; 1.77 (√π) in Eq. 11.12b' },
    { h: 'Design' }, { id: 's', label: 'Applied tensile stress', q: 'stress', def: 6.9 * MPa }],
  example: { label: 'the Sec. 11.3.2 ULE example', vals: { KIC: 0.7e6, c: 350e-6, Y: 1.12 }, book: [['strength', 19 * MPa, 'stress']] },
  compute: v => OMC.fracture(v),
  hero: r => ['Critical stress for this flaw', r.sCr, 'stress'],
  results: (r, v) => [['Critical stress σ_cr', r.sCr, 'stress'], ['Critical flaw depth at the applied stress', r.cCr, 'slen'], ['Safety factor σ_cr / σ', r.sCr / v.s, 'none', '', v.s > r.sCr ? 'bad' : 'good']],
  flags: (r, v) => [v.s > r.sCr ? ['The applied stress exceeds the critical stress: the flaw will grow to fracture.', false] : ['Below critical. Static fatigue still lowers the long-term strength: keep a margin (Sec. 11.3.4).', true]],
  draw(W, H, v, r) {
    const pts = range(1e-6, 1e-2, 60, true).map(c => [toDisp(c, 'slen'), toDisp(OMC.fracture({ ...v, c }).sCr, 'stress')]);
    return curve(W, H, pts, { logx: true, logy: true, xl: `flaw depth (${U('slen')[0]})`, yl: `critical stress (${U('stress')[0]})`, limit: ['applied', toDisp(v.s, 'stress')], mark: [toDisp(v.c, 'slen'), toDisp(r.sCr, 'stress'), 'this flaw'] });
  },
  method: ['σ_cr = K_IC / (Y·√(π·c)) (Eq. 11.12a with K_I = Y·σ·√(πc))', 'c_cr = (K_IC / (Y·σ))² / π'],
  notes: ['The ULE example in Sec. 11.3.2 (K_IC = 0.7 MPa·√m, 350 µm flaw, 19 MPa) needs Y = 1.12; Eq. 11.12b as printed corresponds to Y = √π.', 'The 6.9 MPa (1000 psi) default is the book\'s rule of thumb for tensile stress in glass (Sec. 11.4.2).'] },

{ id: 'fatigue', group: 'Interface stress', title: 'Static fatigue and proof testing', ref: 'Vol. 1 Sec. 11.3.5–11.3.6, Eqs. 11.25, 11.27, 11.28, 11.32, Table 11.6',
  intro: 'Glass under sustained tension weakens as moisture grows its flaws. Find the stress it can carry for a lifetime, the life at a given stress, and what a proof test guarantees.',
  inputs: [{ mat: 'fm', src: 'fat', label: 'Material (Table 11.6)', map: { n: 'n' }, fc: { n: 1 } },
    { h: 'Stress corrosion' }, { id: 'n', label: 'Exponent n', q: 'none', def: 20, note: 'Eq. 11.25 estimate: n ≈ 38 − 2.6·α (ppm/K)' },
    { h: 'Allowable sustained stress (Eq. 11.28)' }, { id: 's0', label: 'Short-term strength σ0', q: 'stress', def: 50 * MPa, note: 'e.g. Weibull σ0 from a strength test' },
    { id: 't0', label: 'Duration of that test', q: 'sec', def: 10 }, { id: 'tf', label: 'Required lifetime', q: 'life', def: 10 * YR }, { id: 'FS', label: 'Safety factor', q: 'none', def: 2 },
    { id: 'm', label: 'Weibull modulus m', q: 'none', def: 0, note: '0 = no area scaling' }, { id: 'A0', label: 'Test area', q: 'area', def: 113e-6, show: v => v.m > 0 }, { id: 'A', label: 'Stressed area of the part', q: 'area', def: 1000e-6, show: v => v.m > 0 },
    { h: 'Life at a service stress (Eq. 11.27)' }, { id: 'sA', label: 'Service stress σA', q: 'stress', def: 10 * MPa },
    { h: 'Proof test (Eq. 11.32)' }, { id: 'rp', label: 'Proof ratio σp/σA', q: 'none', def: 2 }, { mat: 'kc', src: 'kic', label: 'K_IC (Table 11.2)', map: { KIC: 'K' }, fc: { K: 1e6 } },
    { id: 'KIC', label: 'Fracture toughness K_IC', q: 'kic', def: 0.85e6 }, { id: 'Y', label: 'Flaw factor Y (K = Y·σ·√a)', q: 'none', def: 1.985, note: '1.12·√π for a surface flaw' },
    { id: 'v0', label: 'Crack velocity at K_IC', q: 'vel', def: 1, note: 'v = v0·(K/K_IC)^n; measure for your glass' }, { id: 'tLife', label: 'Life the proof test must guarantee', q: 'life', def: 10 * YR }],
  example: { label: 'Table 11.6 with Eq. 11.25 (BK7)', vals: { n: OMC.nFromCTE(7.1e-6) }, book: [['n for BK7 in Table 11.6', 20, 'none']] },
  compute: v => OMC.fatigue(v),
  hero: r => ['Allowable sustained stress', r.sAllow, 'stress'],
  results: (r, v) => [['Lifetime at the service stress', r.tAtS, 'life', '', r.tAtS < v.tf ? 'bad' : 'good'], ['Proof stress σp', r.sp, 'stress'], ['Largest flaw that survives the proof test', r.aProof, 'slen'],
    ['Guaranteed life after the proof test', r.tProof, 'life', '', r.tProof < v.tLife ? 'bad' : 'good'], ['Proof ratio needed for the required life', r.rpReq, 'none'], ...(v.m > 0 ? [['Area factor (A/A0)^(−1/m)', r.area, 'none']] : [])],
  flags: (r, v) => [v.sA > r.sAllow ? ['The service stress exceeds the allowable sustained stress for the required life.', false] : ['The service stress is within the allowable sustained stress.', true],
    ...(v.n < 15 ? [['Low n: strength falls quickly with load duration (MgF₂ has n ≈ 10).', false]] : [])],
  draw(W, H, v, r) {
    const pts = range(1, 100 * YR, 80, true).map(t => [t / YR, toDisp(OMC.fatigue({ ...v, tf: t }).sAllow, 'stress')]);
    return curve(W, H, pts, { logx: true, logy: true, xl: 'lifetime (years)', yl: `allowable stress (${U('stress')[0]})`, limit: ['service stress', toDisp(v.sA, 'stress')], mark: [v.tf / YR, toDisp(r.sAllow, 'stress'), 'required life'] });
  },
  method: ['n ≈ 38 − 2.6·α, α in ppm/K (Eq. 11.25); Table 11.6 lists measured values', 'σA = (σ0/FS)·(tf/t0)^(−1/n)·(A/A0)^(−1/m) (Eq. 11.28, without the probability term)', 'tf2 = tf1·(σ1/σ2)^n (Eq. 11.27)', 'After a proof test at σp: tf = 2·K_IC²/(v0·Y²·σA²·(n − 2))·(σp/σA)^(n−2) (Eq. 11.32 with v0 = A·K_IC^n)'],
  notes: ['The proof-test life depends on v0, which varies over decades with humidity and glass: treat it as an order-of-magnitude figure unless v0 is measured.', 'Eq. 11.32 as printed carries K_IC^(2−n) because the book writes v = A·K_I^n; written with v0 the same result has K_IC².', 'Run proof tests fast and dry (inert gas) so the test itself does not grow flaws, then protect the surface afterwards.'] },

{ id: 'bondstress', group: 'Interface stress', title: 'Cemented or bonded joint stress', ref: 'Vol. 1 Eqs. 4.32, 11.89–11.96, Design Examples 11.13–11.14',
  intro: 'Shear stress in a cement or adhesive layer joining two parts of different CTE when the temperature changes (Chen and Nelson).',
  inputs: [{ mat: 'g1', label: 'Part 1', cats: GLASS.concat(METAL), map: { E1: 'E', nu1: 'nu', a1: 'a' } }, { mat: 'g2', label: 'Part 2', cats: GLASS.concat(METAL), map: { E2: 'E', nu2: 'nu', a2: 'a' } },
    { mat: 'ad', src: 'adh', label: 'Adhesive', map: { Ee: 'E', nue: 'nu' } },
    { h: 'Part 1' }, { id: 'a1', label: 'CTE', q: 'cte', def: 8.82 * ppm }, { id: 'E1', label: 'Young\'s modulus', q: 'mod', def: 113.8 * GPa }, { id: 'nu1', label: 'Poisson ratio', q: 'none', def: 0.31 }, { id: 't1', label: 'Thickness', q: 'len', def: 0.866 * IN },
    { h: 'Part 2' }, { id: 'a2', label: 'CTE', q: 'cte', def: 0.576 * ppm }, { id: 'E2', label: 'Young\'s modulus', q: 'mod', def: 73.08 * GPa }, { id: 'nu2', label: 'Poisson ratio', q: 'none', def: 0.17 }, { id: 't2', label: 'Thickness', q: 'len', def: 1.378 * IN },
    { h: 'Bond' }, { id: 'Ee', label: 'Adhesive modulus', q: 'mod', def: 0.6895 * GPa }, { id: 'nue', label: 'Adhesive Poisson ratio', q: 'none', def: 0.43 }, { id: 'te', label: 'Adhesive thickness', q: 'len', def: 0.004 * IN },
    { id: 'R', label: 'Bond radius', q: 'len', def: 0.9745 * IN, note: 'circle circumscribing the bond' }, { id: 'dT', label: 'Temperature change from cure', q: 'dtemp', def: -50 },
    { id: 'allow', label: 'Allowable stress', q: 'stress', def: 6.9 * MPa }],
  example: { label: 'Design Example 11.13', vals: { a1: 13.30 * ppm, a2: 4.896 * ppm, E1: 1.175e7 * PSI, E2: 9.86e6 * PSI, nu1: 0.274, nu2: 0.293, t1: 0.866 * IN, t2: 1.1 * IN, Ee: 1.6e5 * PSI, nue: 0.43, te: 0.001 * IN, R: 1.575 * IN, dT: -82.22 },
    book: [['joint shear stress', 58.5 * MPa, 'stress']] },
  compute: v => OMC.bondStress(v),
  hero: r => ['Shear stress in the joint', r.Ss, 'stress'],
  results: (r, v) => [['Adhesive shear modulus (Eq. 4.32)', r.Se, 'stress'], ['β (Eq. 11.90)', r.beta * 1e-3, 'none', '1/mm'], ['x = β·R', r.x, 'none'], ['I0(x)', r.I0, 'none'], ['I1(x)', r.I1, 'none'],
    ['Differential strain |Δα·ΔT|', r.strain * 1e6, 'none', 'µε'], ['Safety factor on the allowable', v.allow / r.Ss, 'none', '', r.Ss > v.allow ? 'bad' : 'good']],
  flags: (r, v) => [r.Ss > v.allow ? ['Joint stress exceeds the allowable: use a softer or thicker adhesive, smaller bond pads, or closer CTEs.', false] : ['Joint stress is within the allowable.', true],
    ...(v.Ee > 2e9 ? [['A stiff adhesive breaks the method\'s assumption that the bond is much softer than the parts.', false]] : [])],
  draw(W, H, v, r) {
    const pts = range(v.R / 20, v.R * 3, 70).map(R => [toDisp(R, 'len'), toDisp(OMC.bondStress({ ...v, R }).Ss, 'stress')]);
    return curve(W, H, pts, { xl: `bond radius (${U('len')[0]})`, yl: `joint shear stress (${U('stress')[0]})`, limit: ['allowable', toDisp(v.allow, 'stress')], mark: [toDisp(v.R, 'len'), toDisp(r.Ss, 'stress'), 'this bond'] });
  },
  method: ['Se = Ee/(2(1 + νe)) (Eq. 4.32)', 'β = √[(Se/te)·((1 − ν1²)/(E1·t1) + (1 − ν2²)/(E2·t2))] (Eq. 11.90); x = β·R (Eq. 11.91)', 'Ci = −[2/(1 + νi)]·[(1 − νi)·I1(x)/x − I0(x)] (Eqs. 11.92–11.93)', 'Ss = 2(α1 − α2)·ΔT·Se·I1(x)/(te·β·(C1 + C2)) (Eq. 11.89), modified Bessel functions from their exact series'],
  notes: ['Design Example 11.13 gives 58.5 MPa (8479 psi); this calculator gives 56.0 MPa because Table 11.16 prints two wrong I0 coefficients (d0, f0) and the example adds C1 as 33.672 instead of 33.769.', 'Design Example 11.14(a): the book\'s β (1.018/in; the equation gives 1.065) and C2 (1.310; 1.350) are slips that nearly cancel (book 10.4 MPa, here 10.0 MPa). In part (b) the I1 series lacks its factor x, so the book\'s 3.78 MPa should be about 1.5 MPa.', 'The method agrees with FEA to about 20 % (Sec. 11.8). Small bond pads cut the stress sharply, as the figure shows.'] },

{ id: 'biref', group: 'Interface stress', title: 'Stress birefringence', ref: 'Vol. 1 Sec. 3.2, Eq. 3.8, Table 3.2, Sec. 11.4.3',
  intro: 'Optical path difference between the two polarizations when light crosses stressed glass, and the stress a birefringence tolerance allows.',
  inputs: [{ mat: 'gl', label: 'Glass (Table 3.2)', cats: ['Optical glass (Schott)'], map: { Ks: 'Ks' }, fc: { Ks: 1e-12 } },
    { id: 'Ks', label: 'Stress optic coefficient K_S', q: 'ks', def: 2.77e-12 },
    { h: 'Stress and path' }, { id: 'S', label: 'Stress in the light path', q: 'stress', def: 1 * MPa, note: 'tension or compression' }, { id: 't', label: 'Path length in the glass', q: 'len', def: 10 * mm },
    { h: 'Tolerance (Kimmel and Parks)' }, { id: 'tol', label: 'Application', type: 'select', def: 1e-6, opts: [[2e-7, 'Polarimeter, interferometer: 2 nm/cm'], [5e-7, 'Lithography, astronomical: 5 nm/cm'],
      [1e-6, 'Camera, telescope, microscope objective: 10 nm/cm'], [2e-6, 'Eyepiece, viewfinder: 20 nm/cm']] },
    { id: 'lam', label: 'Wavelength', q: 'slen', def: 0.5893e-6 }],
  example: { label: 'N-BK7, 1 MPa over 10 mm', src: 'By hand with Eq. 3.8', vals: { Ks: 2.77e-12, S: 1 * MPa, t: 10 * mm, tol: 1e-6 }, book: [['OPD', 27.7e-9, 'nm'], ['stress for 10 nm/cm', 0.361 * MPa, 'stress']] },
  compute: v => v.Ks > 0 ? OMC.birefringence({ ...v, tol: +v.tol }) : { error: 'K_S must be positive. SF57-type glasses have K_S near zero: stress gives them almost no birefringence.' },
  hero: r => ['Optical path difference', r.OPD, 'nm'],
  results: (r, v) => [['Birefringence per path length', r.perLen, 'nmcm', '', r.ok ? 'good' : 'bad'], ['Tolerance for the application', +v.tol, 'nmcm'], ['OPD in waves', r.waves, 'waves'],
    ['Highest stress for the tolerance', r.Sallow, 'stress'], ['OPD the tolerance allows over this path', r.OPDallow, 'nm']],
  flags: r => [r.ok ? ['Within the birefringence tolerance.', true] : ['Over the tolerance: lower the stress (softer seat, less preload) or choose a glass with a smaller K_S.', false]],
  draw(W, H, v, r) {
    const sMax = Math.max(2 * v.S, 1.3 * r.Sallow), pts = range(0, sMax, 40).map(s => [toDisp(s, 'stress'), v.Ks * s / 1e-7]);
    return curve(W, H, pts, { xl: `stress (${U('stress')[0]})`, yl: 'birefringence (nm/cm)', limit: ['tolerance', +v.tol / 1e-7], mark: [toDisp(v.S, 'stress'), r.perLen / 1e-7, 'this stress'] });
  },
  method: ['OPD = (n∥ − n⊥)·t = K_S·S·t (Eq. 3.8)', 'K_S in 10⁻⁶ mm²/N (Table 3.2); 1 nm/cm = 10⁻⁷', 'Highest stress = tolerance / K_S'],
  notes: ['K_S is quoted at 589.3 nm and about 21 °C. The catalogue runs from 0.02 (SF57 types) to 4.21 (N-KZFS11).', 'Mounting stress is highest near the seats, usually outside the clear aperture (Sec. 11.4.3), so the peak contact stress overstates the birefringence across the beam.'] },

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

{ id: 'dome', group: 'Windows and prisms', title: 'Dome under air load and launch', ref: 'Vol. 1 Eqs. 6.3–6.6, Design Examples 6.2–6.3',
  intro: 'Survival thickness of a thin spherical dome loaded by the stagnation pressure of supersonic flight, and the pressure from a gun or mortar launch.',
  inputs: [{ mat: 'mat', label: 'Dome material', cats: ['IR & crystal optics', 'Optical glass (Schott)', 'Mirror substrate'], map: { SF: 'S', rho: 'rho' } },
    { h: 'Load' }, { id: 'src', label: 'Pressure from', type: 'select', def: 'mach', opts: [['mach', 'Air flow (Eqs. 6.4–6.5)'], ['accel', 'Launch acceleration (Eq. 6.6)'], ['p', 'Pressure difference']] },
    { id: 'M', label: 'Mach number', q: 'none', def: 4, show: v => v.src === 'mach' }, { id: 'Pinf', label: 'Ambient pressure P∞', q: 'stress', def: 0.07 * MPa, show: v => v.src === 'mach', note: '0.070 MPa at 3 km' },
    { id: 'eta', label: 'Heat capacity ratio η', q: 'none', def: 1.4, show: v => v.src === 'mach' }, { id: 'aG', label: 'Acceleration', q: 'g', def: 15000, show: v => v.src === 'accel' },
    { id: 'dP', label: 'Pressure difference', q: 'stress', def: 1 * MPa, show: v => v.src === 'p' },
    { h: 'Dome' }, { id: 'R', label: 'Radius of curvature R', q: 'len', def: 50 * mm }, { id: 'th', label: 'Half angle θ at the edge', q: 'ang', def: 30 * D2R }, { id: 't', label: 'Chosen thickness', q: 'len', def: 6 * mm },
    { h: 'Material' }, { id: 'SF', label: 'Fracture strength', q: 'stress', def: 100 * MPa }, { id: 'fs', label: 'Safety factor', q: 'none', def: 4 }, { id: 'rho', label: 'Density', q: 'dens', def: 4090 }],
  example: { label: 'Design Example 6.2', vals: { src: 'mach', M: 4, Pinf: 0.07 * MPa, eta: 1.4, R: 50 * mm, th: 30 * D2R, SF: 100 * MPa, fs: 4, t: 5.475 * mm },
    book: [['P_ST/P∞', 21.068, 'none'], ['thickness', 5.475 * mm, 'len'], ['stress', 25.007 * MPa, 'stress']] },
  compute: v => OMC.dome(v),
  hero: (r, v) => v.src === 'accel' ? ['Pressure on the dome', r.dP, 'stress'] : ['Minimum thickness to survive', r.tReq, 'len'],
  results: (r, v) => [...(r.ratio ? [['Stagnation ratio P_ST/P∞ (Eq. 6.5)', r.ratio, 'none'], ['Stagnation pressure', r.Pst, 'stress']] : []), ['Pressure difference', r.dP, 'stress'],
    ['Allowable stress SF/fs', r.sAllow, 'stress'], ['Stress at the chosen thickness (Eq. 6.3)', r.s, 'stress'], ['Safety factor at the chosen thickness', r.sf, 'none', '', r.sf < v.fs ? 'bad' : 'good'], ['Base diameter 2R·sin θ', r.DG, 'len']],
  flags: (r, v) => [r.s > r.sAllow ? ['The chosen thickness is over-stressed for this safety factor.', false] : ['The chosen thickness survives with the safety factor.', true],
    ...(r.tReq === Infinity ? [['No thickness up to the dome radius keeps the stress under the allowable.', false]] : []),
    ...(v.t > v.R / 5 ? [['Thickness over R/5: the thin-shell equation loses accuracy.', false]] : [])],
  draw(W, H, v, r) {
    const P = v.src === 'accel' ? null : r.dP;
    if (P == null) { const pts = range(v.t / 4, v.t * 3, 50).map(t => [toDisp(t, 'len'), toDisp(OMC.dome({ ...v, t }).dP, 'stress')]); return curve(W, H, pts, { xl: `dome thickness (${U('len')[0]})`, yl: `launch pressure (${U('stress')[0]})`, mark: [toDisp(v.t, 'len'), toDisp(r.dP, 'stress'), 'chosen'] }); }
    const tmax = Math.max(v.t, r.tReq || v.t) * 2.5, pts = range(tmax / 30, tmax, 70).map(t => [toDisp(t, 'len'), toDisp(OMC.domeStress(v.R, P, t, v.th), 'stress')]);
    return curve(W, H, pts, { xl: `dome thickness (${U('len')[0]})`, yl: `tensile stress (${U('stress')[0]})`, limit: ['allowable', toDisp(r.sAllow, 'stress')], mark: [toDisp(v.t, 'len'), toDisp(r.s, 'stress'), 'chosen'] });
  },
  method: ['σ = (R·ΔP/(2t))·[cos θ·(1.6 + 2.44·sin θ·√(R/t)) − 1] (Eq. 6.3), unclamped edge', 'ΔP = P_ST − P∞ (Eq. 6.4); P_ST/P∞ = [((η+1)/2)·M²]^(η/(η−1))·[2ηM²/(η+1) − (η−1)/(η+1)]^(−1/(η−1)) (Eq. 6.5)', 'Launch: P = ρ·t·aG·g (Eq. 6.6)', 'Thickness solved for σ = SF/fs by bisection'],
  notes: ['Design Example 6.2 uses P_ST (1.475 MPa) where Eq. 6.4 gives ΔP = 1.405 MPa, and subtracts cos θ (0.866) instead of 1 in Eq. 6.3. With both slips it gives 5.475 mm; the equations as printed give 5.16 mm for the same 25 MPa.', 'Aerodynamic heating and rain or sand erosion usually matter as much as the pressure on a fast dome.'] },

{ id: 'prism', group: 'Windows and prisms', title: 'Prism sizer', ref: 'Vol. 1 Sec. 7.3–7.6; Eqs. 7.14–7.110, 7.123–7.138; Design Examples 7.4–7.28',
  intro: 'Dimensions, glass path, volume and mass of 22 prism types and erecting systems for a given aperture.',
  inputs: [{ id: 'type', label: 'Prism type', type: 'select', def: 'right', opts: [['right', 'Right-angle'], ['cube', 'Beamsplitter cube'], ['rhomboid', 'Rhomboid'], ['porro', 'Porro'], ['abbeporro', 'Abbe–Porro'], ['penta', 'Penta'], ['dove', 'Dove'],
      ...Object.entries(OMC.PRISMS2).map(([k, p]) => [k, p.n]), ['ddove', 'Double Dove'], ['axicon', 'Internally reflecting axicon']] },
    { mat: 'gl', label: 'Glass', cats: ['Optical glass (Schott)', 'IR & crystal optics'], map: { n: 'nd', rho: 'rho' } },
    { h: 'Size' }, { id: 'A', label: 'Aperture A', q: 'len', def: 38.1 * mm }, { id: 'B', label: 'Axis displacement B', q: 'len', def: 135 * mm, show: v => v.type === 'rhomboid' },
    { id: 'D', label: 'Apex chamfer allowance D', q: 'len', def: 9.144 * mm, show: v => v.type === 'porro' || v.type === 'abbeporro', note: 'book uses 0.24A (Porro), 0.05A (Abbe–Porro)' },
    { id: 'theta', label: 'Cone half-angle θ', q: 'ang', def: 60 * D2R, show: v => v.type === 'axicon', note: 'A is the output annulus diameter' },
    { h: 'Glass' }, { id: 'n', label: 'Refractive index nd', q: 'none', def: 1.517 }, { id: 'rho', label: 'Density', q: 'dens', def: 2510 }],
  example: { label: 'Design Example 7.4', vals: { type: 'right', A: 38.1 * mm, n: 1.517, rho: 2510 }, book: [['volume', 27.653e-6, 'vol'], ['mass', 0.069, 'mass']] },
  compute: v => ['right', 'cube', 'rhomboid', 'porro', 'penta', 'dove'].includes(v.type) ? OMC.prism(v.type, v) : OMC.prism2(v.type, v),
  hero: r => r.m != null ? ['Prism mass', r.m, 'mass'] : ['Glass path length tA', r.tA, 'len'],
  results: r => [['Glass path length tA', r.tA, 'len'], ...(r.V != null ? [['Volume', r.V, 'vol']] : []), ['Equivalent air thickness tA/n', r.airEq, 'len'], ['Focus shift in a converging beam', r.shift, 'len'],
    ...r.dims.map(d => [`${d[0]}${d[2] ? ' (' + d[2] + ')' : ''}`, d[1], 'len']),
    ...(r.fovTIR != null ? [['Critical angle', r.Ic, 'ang'], ['Max. field for TIR, in air (±)', r.fovTIR, 'ang']] : []), ...(r.delta != null ? [['Ray deviation inside δ', r.delta, 'ang']] : [])],
  flags: (r, v) => [...(v.type === 'right' && r.fovTIR < 3 * D2R ? [['Small TIR margin: coat the hypotenuse or use a higher-index glass.', false]] : []),
    ...(r.V == null ? [[`The book gives no volume for this prism (Design Example ${r.de}), so no mass is shown.`, true]] : []), ...(r.de ? [[`Dimensions follow Design Example ${r.de}; letters refer to its figure.`, true]] : []),
    ...(['porroErect', 'abbePorroErect'].includes(v.type) ? [['Coefficients hold for the plate thickness D of the book\'s example only.', true]] : [])],
  draw(W, H, v, r) {
    const A = 1, t = v.type; let P, ray, extra = '';
    if (!['right', 'cube', 'rhomboid', 'porro', 'abbeporro', 'penta', 'dove', 'amici', 'rpenta', 'ddove', 'cubecorner'].includes(t)) {
      // unfolded tunnel diagram: the glass block a ray traverses, as in the book's figures
      const L = r.tA / v.A, k = Math.min((W - 60) / L, (H - 110) / 1), x0 = (W - L * k) / 2, y0 = H / 2 - k / 2;
      return `<rect x="${x0}" y="${y0}" width="${L * k}" height="${k}" fill="var(--glass)" stroke="var(--text)" stroke-width="2"/>` + `<line x1="${x0 - 24}" x2="${x0 + L * k + 24}" y1="${y0 + k / 2}" y2="${y0 + k / 2}" stroke="var(--accent)" stroke-width="2.5"/>`
        + `<text x="${W / 2}" y="${y0 - 14}" text-anchor="middle">${esc(OMC.PRISMS2[t] ? OMC.PRISMS2[t].n : t === 'axicon' ? 'Axicon' : t)}: unfolded glass path (tunnel diagram)</text>`
        + `<text x="${W / 2}" y="${y0 + k + 22}" text-anchor="middle">tA = ${esc(fq(r.tA, 'len', 4))} = ${nf(r.tA / v.A, 4)}·A</text><text x="${x0}" y="${H - 10}">A = ${esc(fq(v.A, 'len', 4))}</text>`;
    }
    if (t === 'amici') { P = [[0, 0], [1, 0], [1, 1]]; ray = [[0.62, -0.45], [0.62, 0.62], [1.45, 0.62]]; extra = 'roof'; }
    else if (t === 'rpenta') { P = [[0, 0], [1, 0], [1.5, 1.207], [1.207, 1.5], [0, 1]]; ray = [[-0.4, 0.5], [1.207, 0.5], [0.5, 1.207], [0.5, -0.4]]; extra = 'proof'; }
    else if (t === 'abbeporro') { const d = Math.min(0.9, v.D / v.A / 2); P = [[0, 0], [2, 0], [1 + d, 1 - d], [1 - d, 1 - d]]; ray = [[0.5, -0.4], [0.5, 0.5], [1.5, 0.5], [1.5, -0.4]]; }
    else if (t === 'ddove') { const B = r.dims[1][1] / v.A * 2, h = 0.55; P = [[0, 0], [h, -h], [B - h, -h], [B, 0], [B - h, h], [h, h]]; ray = [[-0.45, 0.25], [-0.05, 0.25]]; extra = 'cement'; }
    else if (t === 'cubecorner') { P = Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3), Math.sin(i * Math.PI / 3)]); ray = [[0.35, 0.2], [-0.35, -0.2]]; extra = 'corner'; }
    else if (t === 'right') { P = [[0, 0], [1, 0], [1, 1]]; ray = [[0.62, -0.45], [0.62, 0.62], [1.45, 0.62]]; }
    else if (t === 'cube') { P = [[0, 0], [1, 0], [1, 1], [0, 1]]; ray = [[-0.4, 0.5], [0.5, 0.5], [0.5, 1.4]]; }
    else if (t === 'rhomboid') { const b = v.B / v.A; P = [[0, 0], [b, 0], [b + 1, 1], [1, 1]]; ray = [[0.5, -0.4], [0.5, 0.5], [b + 0.5, 0.5], [b + 0.5, 1.4]]; }
    else if (t === 'porro') { const d = Math.min(0.9, v.D / v.A / 2); P = [[0, 0], [2, 0], [1 + d, 1 - d], [1 - d, 1 - d]]; ray = [[0.5, -0.4], [0.5, 0.5], [1.5, 0.5], [1.5, -0.4]]; }
    else if (t === 'penta') { P = [[0, 0], [1, 0], [1.5, 1.207], [1.207, 1.5], [0, 1]]; ray = [[-0.4, 0.5], [1.207, 0.5], [0.5, 1.207], [0.5, -0.4]]; }
    else { const a = 0.05, Bd = r.dims[1][1] / v.A, h = 1 + 2 * a, del = r.delta, yb = h * 0.55, xe = yb, xb = xe + yb / Math.tan(del); P = [[0, 0], [Bd, 0], [Bd - h, h], [h, h]]; ray = [[-0.4, yb], [xe, yb], [xb, 0], [Bd - yb, yb], [Bd + 0.4, yb]]; }
    const all = P.concat(ray), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
    const [xa, xb2, ya, yb2] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const k = Math.min((W - 60) / (xb2 - xa), (H - 60) / (yb2 - ya)), ox = (W - (xb2 - xa) * k) / 2 - xa * k, oy = (H + (yb2 - ya) * k) / 2 + ya * k;
    const X = x => ox + x * k, Y = y => oy - y * k;
    return `<path d="${path(P, X, Y)}Z" fill="var(--glass)" stroke="var(--text)" stroke-width="2"/>${t === 'cube' ? `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}" stroke="var(--text)" stroke-dasharray="5 4"/>` : ''}<path d="${path(ray, X, Y)}" fill="none" stroke="var(--accent)" stroke-width="2.5"/><text x="${X(xa) + 4}" y="${H - 10}">A = ${esc(fq(v.A, 'len', 4))}</text>`
      + (extra === 'roof' ? `<line x1="${X(0.2)}" y1="${Y(0.1)}" x2="${X(0.9)}" y2="${Y(0.8)}" stroke="var(--text)" stroke-dasharray="5 4"/><text x="${X(0.3)}" y="${Y(0.55)}" text-anchor="end">90° roof (hypotenuse)</text>` : '')
      + (extra === 'proof' ? `<line x1="${X(1.207)}" y1="${Y(1.5)}" x2="${X(0)}" y2="${Y(1)}" stroke="var(--text)" stroke-width="5" stroke-opacity="0.35"/><text x="${X(0.55)}" y="${Y(1.35) - 6}" text-anchor="middle">roof face</text>` : '')
      + (extra === 'cement' ? `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(r.dims[1][1] / v.A * 2)}" y2="${Y(0)}" stroke="var(--text)" stroke-dasharray="5 4"/><text x="${X(0.6)}" y="${Y(0) + 16}">cemented</text><text x="${X(r.dims[1][1] / v.A)}" y="${Y(0.55) - 10}" text-anchor="middle">two Dove prisms; the beam fills both halves</text>` : '')
      + (extra === 'corner' ? [0, 2, 4].map(i => `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(Math.cos(i * Math.PI / 3))}" y2="${Y(Math.sin(i * Math.PI / 3))}" stroke="var(--text)" stroke-width="1.5"/>`).join('') + `<text x="${X(0)}" y="${Y(-1) + 22}" text-anchor="middle">front view: three mutually perpendicular faces</text>` : '');
  },
  method: ['Right-angle: V = 0.5A³; TIR edge ray I1 = asin[n·sin(45° − asin(1/n))] (Eqs. 7.14–7.19)', 'Cube V = A³ (7.20); rhomboid V = A³ + A²(B − A) (7.25); Porro V = A³ + A²D (7.29); penta V = 1.5A³ (7.52)', 'Dove (θ = I = 45°, a = 0.05A): δ = 45° − asin(sin45°/n), tA = (A + 2a)/sin δ (Eqs. 7.87–7.94)', 'Other types: dimensions and V as multiples of A from Design Examples 7.8–7.28 (Eqs. 7.30–7.110); Double Dove Eqs. 7.95–7.98; axicon Eqs. 7.123–7.132', 'Mass = V·ρ (7.19); air-equivalent thickness tA/n; focus shift tA(n − 1)/n'],
  notes: ['Dimensions are to sharp corners. The Dove path length differs from Design Example 7.20 by 0.2% (book rounding).', 'Book slips: Design Example 7.16 prints tA = 162.918 mm where 4.801A gives 182.918 mm; Design Example 7.19 (Leman) says A = 20 mm but its values are for 38.1 mm.', 'The delta prism has its own calculator. Amici/penta and right-angle/roof-penta erecting systems are sums of their two prisms.'] },

{ id: 'porro', group: 'Windows and prisms', title: 'Porro prism TIR field', ref: 'Vol. 1 Eqs. 7.1, 7.11–7.12, Design Example 7.3',
  intro: 'Largest field a telescope can pass through unsilvered Porro prisms in its converging beam before the edge rays stop reflecting totally.',
  inputs: [{ mat: 'gl', label: 'Prism glass', cats: ['Optical glass (Schott)', 'IR & crystal optics'], map: { n: 'nd' } },
    { id: 'n', label: 'Refractive index', q: 'none', def: 1.62 }, { h: 'Objective' }, { id: 'EFL', label: 'Focal length', q: 'len', def: 177.8 * mm }, { id: 'EP', label: 'Entrance pupil diameter', q: 'len', def: 50 * mm }],
  example: { label: 'Design Example 7.3', vals: { n: 1.62, EFL: 177.8 * mm, EP: 50 * mm }, book: [['half field', 3.278 * D2R, 'ang'], ['image height', 10.183 * mm, 'len']] },
  compute: v => OMC.porroField(v),
  hero: r => ['Largest half field with TIR', r.half, 'ang'],
  results: r => [['Critical angle', r.Ic, 'ang'], ['Margin inside the glass 45° − I_c', r.Ip, 'ang'], ['Largest angle in air at the prism face', r.I, 'ang'], ['Largest image height', r.H, 'len'], ['f-number', r.fno, 'none']],
  flags: r => r.H <= 0 ? [['The marginal rays alone exceed the TIR limit: silver the reflecting faces or use a higher-index glass.', false]] : [],
  draw(W, H, v, r) {
    const pts = range(1.45, 2.0, 55).map(n => [n, OMC.porroField({ ...v, n }).half / D2R]);
    return curve(W, H, pts, { xl: 'refractive index', yl: 'largest half field (°)', mark: [v.n, r.half / D2R, 'this glass'] });
  },
  method: ['I_c = asin(1/n) (Eq. 7.1); inside the glass the ray may be tilted by I′ = 45° − I_c', 'In air: I = asin(n·sin I′) (Eq. 7.11)', 'Image height H′ = EFL·tan I − EP/2; half field = atan(H′/EFL) (Eq. 7.12)'],
  notes: ['The marginal ray of the converging cone uses up EP/2 of the allowance, so faster objectives pass less field.'] },

{ id: 'delta', group: 'Windows and prisms', title: 'Delta prism', ref: 'Vol. 1 Sec. 7.5.5, Eqs. 7.111–7.122, Design Examples 7.24–7.26',
  intro: 'Apex angle that makes a delta image rotator straight-through, the TIR check at the edge of the field, and the prism size and mass.',
  inputs: [{ mat: 'gl', label: 'Glass', cats: ['Optical glass (Schott)'], map: { n: 'nd', rho: 'rho' } },
    { id: 'n', label: 'Refractive index', q: 'none', def: 1.8503, note: 'typically above 1.70' }, { id: 'rho', label: 'Density', q: 'dens', def: 4440 },
    { h: 'Prism' }, { id: 'A', label: 'Aperture A', q: 'len', def: 34 * mm },
    { h: 'Telescope (TIR check)' }, { id: 'EFL', label: 'Objective focal length', q: 'len', def: 175 * mm }, { id: 'EP', label: 'Entrance pupil diameter', q: 'len', def: 35 * mm },
    { id: 'hfov', label: 'Half field in object space', q: 'ang', def: 3.5 * D2R }],
  example: { label: 'Design Examples 7.24–7.26', vals: { n: 1.8503, rho: 4440, A: 34 * mm, EFL: 175 * mm, EP: 35 * mm, hfov: 3.5 * D2R }, book: [['θ', 25.916 * D2R, 'ang'], ['I2', 33.74 * D2R, 'ang'], ['mass', 0.262, 'mass']] },
  compute: v => OMC.deltaPrism(v),
  hero: r => ['Apex half-angle θ', r.th, 'ang'],
  results: r => [['Apex angle 2θ', r.apex, 'ang'], ['Base angle ω = 90° − θ', r.omega, 'ang'], ["Internal angle I1′ = 4θ − 90°", r.I1p0, 'ang'],
    ['Lower rim ray angle U′ (Eq. 7.113)', r.U, 'ang'], ['I2 for that ray at the TIR face', r.I2, 'ang', '', r.tir ? 'good' : 'bad'], ['Critical angle', r.Ic, 'ang'], ['TIR margin', r.margin, 'ang'],
    ...r.dims.map(d => [`${d[0]}, ${d[2]}`, d[1], 'len']), ['Unfolded path tA (Eq. 7.121)', r.tA, 'len'], ['Volume (Eq. 7.122)', r.V, 'vol'], ['Mass', r.m, 'mass']],
  flags: r => [r.tir ? ['Every field ray reflects by TIR at the entrance and exit faces.', true] : ['The edge-of-field ray is below the critical angle and leaks out: use a higher index, a smaller field or a smaller pupil.', false],
    ...(Math.abs(r.th / D2R - 25.916) > 0.3 ? [['The sizes use the Design Example 7.26 proportions, worked out for θ = 25.916°; treat them as estimates here.', false]] : [])],
  draw(W, H, v, r) {
    const pts = range(1.6, 2.0, 40).map(n => [n, OMC.deltaPrism({ ...v, n }).th / D2R]);
    return curve(W, H, pts, { ylo: 25.4, xl: 'refractive index n', yl: 'apex half-angle θ (°)', mark: [v.n, r.th / D2R, 'this glass'] });
  },
  method: ['sin I1′ = sin θ / n (Eq. 7.111) and I1′ = 4θ − 90° (Eq. 7.112), solved together by bisection (the book iterates by hand to 5 arcsec)', 'U′ = atan[(H′ + EP/2)/EFL], H′ = EFL·tan(half field) (Eq. 7.113)',
    'I1 = θ + U′, I2 = 2θ − I1′ (Eqs. 7.114–7.115); TIR when I2 ≥ asin(1/n) (Eq. 7.11)', 'a = 0.1A, B = 1.483A, C = 2.414A, t1 = 0.667A, t2 = 0.824A, tA = 2.982A, V = 1.503A³ (Design Example 7.26)'],
  notes: ['The proportions are those of Design Example 7.26 (θ = 25.916°). θ moves by only about half a degree across the usable glasses (Fig. 7.39), so they hold as estimates.', 'Collimated light only: the tilted entrance and exit faces add aberrations in a converging beam. The base is silvered or aluminized.'] },

{ id: 'anamorphic', group: 'Windows and prisms', title: 'Anamorphic prism pair', ref: 'Vol. 1 Sec. 7.7, Fig. 7.55',
  intro: 'Beam-width magnification of a prism used away from minimum deviation, and of two identical prisms in opposition, which cancel the deviation.',
  inputs: [{ mat: 'gl', label: 'Glass', cats: ['Optical glass (Schott)'], map: { n: 'nd' } }, { id: 'n', label: 'Refractive index', q: 'none', def: 1.785 },
    { id: 'A', label: 'Apex angle', q: 'ang', def: Math.asin(Math.sin(Math.atan(1.785)) / 1.785) }, { id: 'I1', label: 'Angle of incidence', q: 'ang', def: Math.atan(1.785), note: 'Brewster angle = atan n' },
    { id: 'w', label: 'Input beam width', q: 'len', def: 2 * mm }],
  example: { label: 'Brewster entry, normal exit', src: 'Identity M = n (Sec. 7.7 has no equations)', vals: { n: 1.5168, I1: Math.atan(1.5168), A: Math.asin(Math.sin(Math.atan(1.5168)) / 1.5168) }, book: [['one prism', 1.5168, 'none'], ['pair', 1.5168 ** 2, 'none']] },
  compute: v => OMC.anamorphic(v),
  hero: r => ['Pair magnification M²', r.pair, 'none'],
  results: (r, v) => [['One prism, M', r.M, 'none'], ['Beam width after one prism', v.w * r.M, 'len'], ['Beam width after the pair', v.w * r.pair, 'len'], ['Deviation of one prism', r.dev, 'ang'],
    ['Deviation of the pair', 0, 'ang'], ['Internal angle I1′', r.I1p, 'ang'], ['Exit angle I2′', r.I2p, 'ang'], ['Brewster angle', r.brewster, 'ang'], ['Same pair, beam reversed (1/M²)', 1 / r.pair, 'none']],
  flags: (r, v) => [Math.abs(v.I1 - r.brewster) < 1 * D2R ? ['Entry at Brewster\'s angle: p-polarized light goes in without reflection loss.', true] : ['Away from Brewster\'s angle: coat the entrance face or expect several per cent loss.', false],
    ...(r.normalExit ? [['Normal exit: the magnification equals n per prism.', true]] : []), ...(r.M < 1 ? [['M below 1: the prism compresses the beam; turn it round to expand.', true]] : [])],
  draw(W, H, v, r) {
    const cap = Math.max(6, 2 * r.pair), pts = range(0, 89, 178).map(a => [a, OMC.prismPass(v.n, v.A, a * D2R)]).filter(p => p[1] && p[1].M * p[1].M <= cap);
    return lines(W, H, [{ pts: pts.map(p => [p[0], p[1].M]), label: 'one prism', color: 'var(--text-2)' }, { pts: pts.map(p => [p[0], p[1].M * p[1].M]), label: 'pair' }],
      { xl: 'angle of incidence (°)', yl: 'magnification', mark: [v.I1 / D2R, r.pair, ''] });
  },
  method: ['I1′ = asin(sin I1 / n); I2 = A − I1′; I2′ = asin(n·sin I2)', 'M = (cos I1′·cos I2′)/(cos I1·cos I2): width out over width in, in the plane of refraction only', 'Two identical prisms in opposition: M², with zero deviation and no chromatic spread (Fig. 7.55b)', 'Brewster entry (I1 = atan n) with normal exit (A = I1′) gives M = n'],
  notes: ['Sec. 7.7 describes anamorphic prisms without equations; these are standard refraction formulas. Fig. 7.55 shows magnifications of 0.693, 0.480 and 1.443 for different set-ups.', 'Typical use: making an elliptical diode-laser beam round. The pair offsets the axis sideways but does not tilt it.'] },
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

{ id: 'wedge', group: 'Windows and prisms', title: 'Wedge, Risley pair and reflectance', ref: 'Vol. 1 Eqs. 7.142–7.143, 9.15–9.18, Design Example 9.3',
  intro: 'Beam deviation and dispersion of a thin wedge, the deviation of a counter-rotated Risley pair, and the surface reflectance with and without a single-layer coating.',
  inputs: [{ mat: 'gl', label: 'Glass', cats: ['Optical glass (Schott)', 'IR & crystal optics'], map: { n: 'nd', V: 'vd' } },
    { id: 'n', label: 'Refractive index', q: 'none', def: 1.517 }, { id: 'V', label: 'Abbe number V', q: 'none', def: 64.2, note: '0 = ignore dispersion' },
    { h: 'Wedge' }, { id: 'th', label: 'Wedge angle θ', q: 'ang', def: 1 * D2R }, { id: 'beta', label: 'Risley rotation β from maximum', q: 'ang', def: 30 * D2R },
    { h: 'Surfaces' }, { id: 'I', label: 'Angle of incidence', q: 'ang', def: 0 }, { id: 'nf', label: 'Coating film index', q: 'none', def: 1.38, note: '0 = uncoated; MgF₂ 1.38' }],
  example: { label: 'Design Example 9.3', vals: { n: 1.517, nf: 1.38, I: 0 }, book: [['ideal film index', 1.232, 'none'], ['uncoated reflectance', 0.042, 'pct'], ['coated (see notes)', 0.017, 'pct']] },
  compute: v => OMC.wedge(v),
  hero: r => ['Deviation of the wedge', r.dev, 'ang'],
  results: (r, v) => [['Deviation, exact at normal incidence', r.exact, 'ang'], ['Dispersion nF − nC', r.dn, 'none'], ['Chromatic spread of the deviation (Eq. 7.143)', r.disp / D2R * 3600, 'none', 'arcsec'],
    ['Risley pair deviation 2δ·cos β', r.risley, 'ang'], ['Reflectance per uncoated surface, normal (Eq. 9.15)', r.R0, 'pct'], ['Reflectance per uncoated surface at the incidence (Eq. 9.16)', r.R1, 'pct'],
    ...(r.co ? [['Ideal single-layer index √n (Eq. 9.17)', r.co.ideal, 'none'], ['Coated reflectance per surface (Eq. 9.18)', r.co.R, 'pct']] : []),
    ['Transmission, two surfaces (no absorption)', r.T2, 'pct'], ['Ghost after two internal reflections', r.ghost, 'pct'], ['Ghost angle from the main beam ≈ 2nθ', r.ghostAng, 'ang']],
  flags: (r, v) => [...(v.th > 10 * D2R ? [['Wedge over 10°: use the exact deviation, the thin-wedge formula is off.', false]] : []), ...(r.co && Math.abs(v.nf - r.co.ideal) > 0.1 ? [['Film index far from √n: a single layer leaves much of the reflection.', false]] : [])],
  draw(W, H, v, r) {
    const pts = range(0, 89, 89).map(a => [a, OMC.fresnelOblique(v.n, a * D2R).R * 100]);
    return curve(W, H, pts, { xl: 'angle of incidence (°)', yl: 'uncoated reflectance (%)', mark: [v.I / D2R, r.R1 * 100, 'this angle'], limit: r.co ? ['coated, normal', r.co.R * 100] : null });
  },
  method: ['δ = (n − 1)·θ (Eq. 7.142); exact at normal incidence δ = asin(n·sin θ) − θ', 'dδ = (nF − nC)·θ = θ·(n − 1)/V (Eq. 7.143)', 'Risley: δsys = 2δ·cos β', 'R = ((n − 1)/(n + 1))² (Eq. 9.15); oblique R = ½[sin²(I−I′)/sin²(I+I′) + tan²(I−I′)/tan²(I+I′)] (Eq. 9.16)', 'Single layer: n2 = √(n1·n3) (Eq. 9.17), R = (√R12 − √R23)² (Eq. 9.18)'],
  notes: ['Design Example 9.3(b) gives 0.017 for MgF₂ on N-BK7 by putting 1.380 against air in Eq. 9.15 (the reflection of the film alone); Eq. 9.18 gives 0.0126.', 'The ghost lines are standard thin-wedge optics, not from the book: two internal reflections give a beam of about R² intensity, deviated by about 2nθ from the main one.'] },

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
  notes: ['J falls steeply with temperature: use the joint strength at the hottest operating temperature (Table 3.25).', 'Bond to one element only; do not bridge a cemented joint (Sec. 7.3.2).'] },

{ id: 'clamp', group: 'Windows and prisms', title: 'Prism clamp', ref: 'Vol. 1 Eqs. 8.1–8.7, Design Examples 8.1–8.3',
  intro: 'Size the elastomer pad, cantilevered springs or straddling springs that hold a prism against its seat under acceleration.',
  inputs: [{ id: 'type', label: 'Clamp', type: 'select', def: 'cant', opts: [['pad', 'Resilient (elastomer) pad'], ['cant', 'Cantilevered springs'], ['strad', 'Straddling springs']] },
    { h: 'Load' }, { id: 'm', label: 'Prism mass', q: 'mass', def: 0.267 * LB }, { id: 'aG', label: 'Acceleration', q: 'g', def: 8 }, { id: 'fs', label: 'Safety factor', q: 'none', def: 1.5 },
    { h: 'Pad' }, { id: 'Cs', label: 'Compressive stress at that deflection', q: 'stress', def: 3.7 * PSI, show: v => v.type === 'pad', note: 'from the pad maker\'s chart' },
    { id: 'pct', label: 'Pad deflection', q: 'pct', def: 0.2, show: v => v.type === 'pad' }, { id: 'tP', label: 'Pad thickness', q: 'len', def: 0.375 * IN, show: v => v.type === 'pad' },
    { id: 'shape', label: 'Pad shape', type: 'select', def: 'circ', opts: [['circ', 'Disc'], ['square', 'Square'], ['ring', 'Ring']], show: v => v.type === 'pad' },
    { id: 'ID', label: 'Ring inside diameter', q: 'len', def: 5 * mm, show: v => v.type === 'pad' && v.shape === 'ring' },
    { h: 'Springs' }, { id: 'N', label: 'Number of springs', q: 'none', def: 3, show: v => v.type !== 'pad' }, { id: 'L', label: 'Free length L', q: 'len', def: 0.375 * IN, show: v => v.type !== 'pad', note: 'straddle: span between supports' },
    { id: 'b', label: 'Width b', q: 'len', def: 0.25 * IN, show: v => v.type !== 'pad' }, { id: 't', label: 'Thickness t', q: 'len', def: 0.02 * IN, show: v => v.type !== 'pad' },
    { mat: 'mt', label: 'Spring material', cats: METAL, map: { E: 'E', nu: 'nu', Sy: 'S' } },
    { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 127.6 * GPa, show: v => v.type !== 'pad' }, { id: 'nu', label: 'Poisson ratio', q: 'none', def: 0.35, show: v => v.type !== 'pad' },
    { id: 'Sy', label: 'Yield stress', q: 'stress', def: 1069 * MPa, show: v => v.type !== 'pad' }],
  example: { label: 'Design Example 8.2', vals: { type: 'cant', m: 0.267 * LB, aG: 8, fs: 1.5, N: 3, L: 0.375 * IN, b: 0.25 * IN, t: 0.02 * IN, E: 18.5e6 * PSI, nu: 0.35, Sy: 155000 * PSI }, book: [['deflection', 0.0053 * IN, 'len'], ['bending stress', 24030 * PSI, 'stress']] },
  compute(v) {
    const P = v.m * G0 * v.aG * v.fs, N = Math.max(1, Math.round(v.N));
    if (v.type === 'pad') return { P, ...OMC.resilientPad({ P, Cs: v.Cs, pct: v.pct, tP: v.tP, shape: v.shape, ID: v.ID }) };
    if (v.type === 'strad') return { P, Pi: P / N, ...OMC.straddle({ Pi: P / N, L: v.L, b: v.b, t: v.t, E: v.E, nu: v.nu, Sy: v.Sy }) };
    return { P, Pi: P / N, ...OMC.clips({ P, N, L: v.L, b: v.b, t: v.t, E: v.E, nu: v.nu, Sy: v.Sy }) };
  },
  hero: (r, v) => v.type === 'pad' ? [v.shape === 'square' ? 'Pad side' : v.shape === 'ring' ? 'Pad outside diameter' : 'Pad diameter', r.size, 'len'] : ['Spring deflection', r.delta, 'len'],
  results: (r, v) => v.type === 'pad'
    ? [['Required preload', r.P, 'force'], ['Shape factor', r.SF, 'none'], ['Loaded area', r.A, 'area'], ['Compression modulus', r.CCM, 'stress'], ['Pad compression', r.delta, 'len']]
    : [['Required preload', r.P, 'force'], ['Load per spring', r.Pi, 'force'], ['Bending stress', r.SB, 'stress', '', r.sf < 2 ? 'bad' : 'good'], ['Safety factor on yield', r.sf, 'none'], ...(r.phi != null ? [['Bend angle at the tip', r.phi, 'ang']] : [])],
  flags: (r, v) => v.type === 'pad' ? [['Pads creep: check the maker\'s compression set data for long storage at high temperature.', true]]
    : r.sf < 2 ? [['Safety factor below 2: use a thicker, wider or longer spring.', false]] : [['Spring stress has a safety factor of 2 or more on yield.', true]],
  draw(W, H, v, r) {
    if (v.type !== 'pad') return hbars(W, H, [['Bending stress', r.SB, 1], ['Yield / 2', v.Sy / 2]], 'stress', ['yield', v.Sy]);
    const pts = range(0.05, 0.4, 35).map(p => { const s = OMC.resilientPad({ P: r.P, Cs: v.Cs * p / v.pct, pct: p, tP: v.tP, shape: v.shape, ID: v.ID }); return [p * 100, toDisp(s.size, 'len')]; });
    return curve(W, H, pts, { xl: 'pad deflection (%), stress scaled linearly', yl: `pad size (${U('len')[0]})`, mark: [v.pct * 100, toDisp(r.size, 'len'), 'this pad'] });
  },
  method: ['Preload P = W·a_G·f_S', 'Pad: shape factor SF = loaded area / free area = D/(4t) (Eq. 8.2); compression modulus CCM = C_S·(1 + 2SF²)/deflection (Eq. 8.1); Δ = P·t/(CCM·A) (Eq. 8.3), solved for the size',
    'Cantilever: Δ = (1 − ν²)·4P·L³/(E·b·t³·N), σ = 6P·L/(b·t²·N) (Eqs. 4.24–4.25, 8.5)', 'Straddle, per spring: Δ = 0.0625·(1 − ν²)·P_i·L³/(E·b·t³), σ = 0.75·P_i·L/(b·t²) (Eqs. 8.6–8.7)'],
  notes: ['Design Example 8.1 (Sorbothane pad) gives D_P = 0.94 in. and is reproduced by the tests; the book prints a wrong coefficient in its intermediate CCM value.',
    'Design Example 8.3 (straddling spring) is internally inconsistent: its stress line uses t = 0.1 in. With its stated inputs these equations give about 0.49 in. deflection and 347 ksi.',
    'The figure for the pad scales C_S in proportion to deflection; read the real value off the maker\'s chart.'] },

{ id: 'selfweight', group: 'Mirrors', title: 'Self-weight sag', ref: 'Vol. 1 Eqs. 9.20–9.22, 11.1–11.3, Design Examples 9.5–9.7, 11.1',
  intro: 'Gravity sag of a mirror or plate with its axis vertical: rim-supported disc, rim-supported rectangle, or disc on three points.',
  inputs: [{ id: 'shape', label: 'Support', type: 'select', def: 'circ', opts: [['circ', 'Disc on its rim'], ['rect', 'Rectangle on its rim'], ['three', 'Disc on three points (0.68 R)']] },
    { mat: 'gl', label: 'Material', cats: GLASS.concat(METAL), map: { E: 'E', nu: 'nu', rho: 'rho' } },
    { h: 'Geometry' }, { id: 'D', label: 'Diameter', q: 'len', def: 4 * IN, show: v => v.shape !== 'rect' }, { id: 'a', label: 'Long side', q: 'len', def: 500 * mm, show: v => v.shape === 'rect' },
    { id: 'b', label: 'Short side', q: 'len', def: 300 * mm, show: v => v.shape === 'rect' }, { id: 't', label: 'Thickness', q: 'len', def: 0.5 * IN },
    { h: 'Material and load' }, { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 58.1 * GPa }, { id: 'nu', label: 'Poisson ratio', q: 'none', def: 0.22 }, { id: 'rho', label: 'Density', q: 'dens', def: 3460 },
    { id: 'aG', label: 'Acceleration', q: 'g', def: 1 }, { id: 'allow', label: 'Allowable sag', q: 'slen', def: 0.0316e-6, note: 'λ/20 at 633 nm' }],
  example: { label: 'Design Example 11.1', vals: { shape: 'circ', D: 4 * IN, t: 0.5 * IN, E: 8.42e6 * PSI, nu: 0.22, rho: 0.125 * 27679.9, aG: 1 }, book: [['sag', 7.25e-7 * IN, 'slen']] },
  compute: v => ({ ...OMC.selfWeight(v), tReq: OMC.selfWeightThickness(v, v.allow) }),
  hero: r => ['Self-weight sag', r.dy, 'slen'],
  results: (r, v) => [['Sag', r.dy, 'slen', '', r.dy > v.allow ? 'bad' : 'good'], ['Sag in waves at 633 nm', r.dy / 632.8e-9, 'waves'], ['Thickness for the allowable sag', r.tReq, 'len'], ['Mass', r.mass, 'mass'],
    ['Aspect ratio', (v.shape === 'rect' ? Math.max(v.a, v.b) : v.D) / v.t, 'none']],
  flags: (r, v) => [r.dy > v.allow ? ['Sag exceeds the allowable: thicken the plate, use a stiffer or lighter material, or support it at more points.', false] : ['Sag is within the allowable.', true]],
  draw(W, H, v, r) {
    const pts = range(v.t * 0.3, v.t * 3, 50).map(t => [toDisp(t, 'len'), toDisp(OMC.selfWeight({ ...v, t }).dy, 'slen')]);
    return curve(W, H, pts, { logy: true, xl: `thickness (${U('len')[0]})`, yl: `sag (${U('slen')[0]})`, limit: ['allowable', toDisp(v.allow, 'slen')], mark: [toDisp(v.t, 'len'), toDisp(r.dy, 'slen'), 'this plate'] });
  },
  method: ['Disc on rim: Δy = 3w·r⁴·(5 + ν)(1 − ν) / (16·E·t²), w = ρ·g·a_G (Eqs. 11.1–11.2; Roark)', 'Rectangle on rim: Δy = 0.1442·q·b⁴ / [E·t³·(1 + 2.21ξ³)], q = w·t, ξ = b/a (Eq. 9.21)',
    'Three points at 68 % of the radius: Δy = 0.343·w·r⁴·(1 − ν²) / (E·t²) (Eq. 9.22)', 'Every case scales as 1/t², so t_req = t·√(Δy/allowable) (Eq. 11.3)'],
  notes: ['Design Examples 9.5–9.7 are also reproduced by the tests, with two book slips: Eq. 9.20 prints 5m + 2 where Roark has 5m + 1, and Design Example 9.6 uses t = 3.333 in. in its arithmetic.', 'Thin-plate theory: for aspect ratios below about 6 shear adds sag that these equations miss.'] },

{ id: 'metal', group: 'Mirrors', title: 'Metal mirror sag and diamond turning', ref: 'Vol. 2 Secs. 6.8–6.9, Design Example 6.1, Tables 6.14, 6.17',
  intro: 'Self-weight sag of a rim-supported metal mirror against a glass one of the same size, the thinner metal mirror that matches it, and what diamond turning holds.',
  inputs: [{ mat: 'mm', label: 'Mirror metal', cats: METAL, map: { E: 'E', nu: 'nu', rho: 'rho' } },
    { h: 'Mirror' }, { id: 'D', label: 'Diameter', q: 'len', def: 508 * mm }, { id: 't', label: 'Thickness', q: 'len', def: 84.67 * mm }, { id: 'aG', label: 'Acceleration', q: 'g', def: 1 },
    { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 303 * GPa }, { id: 'nu', label: 'Poisson ratio', q: 'none', def: 0.08 }, { id: 'rho', label: 'Density', q: 'dens', def: 1850 },
    { h: 'Glass mirror to compare' }, { mat: 'rf', label: 'Glass', cats: GLASS, map: { Er: 'E', nur: 'nu', rhor: 'rho' } },
    { id: 'Er', label: 'Young\'s modulus', q: 'mod', def: 73 * GPa }, { id: 'nur', label: 'Poisson ratio', q: 'none', def: 0.17 }, { id: 'rhor', label: 'Density', q: 'dens', def: 2205 },
    { h: 'Diamond-turned surface' }, { id: 'fin', label: 'Surface (Table 6.14)', type: 'select', def: 'al', opts: [['al', 'Aluminium 6061: 60–100 Å rms'], ['ap', 'Alumiplate: 20–40 Å rms'], ['eln', 'Electroless nickel: 20–40 Å rms']] },
    { id: 'lam', label: 'Wavelength', q: 'slen', def: 0.6328e-6 }],
  example: { label: 'Design Example 6.1', vals: { D: 20 * IN, t: 20 * IN / 6, E: 42e6 * PSI, nu: 0.08, rho: 0.067 * 27679.9, aG: 1 }, book: [['weight', 70.16 * LB, 'mass'], ['sag', 1.26e-6 * IN, 'slen']] },
  compute: v => {
    const F = { al: [60e-10, 100e-10], ap: [20e-10, 40e-10], eln: [20e-10, 40e-10] }[v.fin] || [60e-10, 100e-10];
    const a = OMC.metalMirror({ ...v, sigma: F[0], I: 0 });
    return { ...a, TISlo: a.TIS, TIShi: OMC.metalMirror({ ...v, sigma: F[1], I: 0 }).TIS, sig: F };
  },
  hero: r => ['Self-weight sag', r.dy, 'slen'],
  results: (r, v) => [['Sag in waves', r.dy / v.lam, 'waves'], ['Glass mirror of the same size', r.dyRef, 'slen'], ['Metal sag / glass sag', r.ratio, 'pct'], ['Mass', r.m, 'mass'], ['Glass mirror mass', r.mRef, 'mass'],
    ['Metal thickness that sags like the glass', r.tEq, 'len'], ['Mass at that thickness', r.mEq, 'mass'],
    [`Scatter TIS at ${nf(r.sig[0] * 1e10, 3)} Å rms`, r.TISlo, 'pct'], [`Scatter TIS at ${nf(r.sig[1] * 1e10, 3)} Å rms`, r.TIShi, 'pct', '', r.TIShi > 0.01 ? 'bad' : 'good'],
    ['Diamond turning (Table 6.17): flatness ±', 2.5e-6, 'slen'], ['Parallelism ±', 5e-6, 'slen'], ['Perpendicularity ±', 2.5e-6, 'slen'], ['Optical surface runout to datums ±', 12.5e-6, 'slen'],
    ['Minimum radial assembly clearance', 10e-6, 'slen'], ['Diameter ±', 20e-6, 'slen'], ['Location by pinning ±', 10e-6, 'slen']],
  flags: (r, v) => [r.ratio < 1 ? ['The metal mirror sags less than glass of the same size, so it can be made thinner: see the matched thickness.', true] : ['The metal mirror sags more than glass of the same size: thicken it or lightweight it to win back stiffness per mass.', false],
    ...(r.TIShi > 0.01 ? [['More than 1 % of the light scatters at the rough end of this finish: plate the mirror (Alumiplate or electroless nickel) and diamond turn the plating, or use it at longer wavelengths.', false]] : [])],
  draw(W, H, v, r) {
    const names = ['Beryllium I-70H', 'AlBeMet 162', 'Aluminum 6061-T6', 'Copper C10100 (OFHC)', 'Titanium 6Al-4V', 'Invar 36'];
    const items = names.map(n => MATERIALS.find(m => m.name === n)).filter(Boolean).map(m => [m.name, OMC.selfWeight({ shape: 'circ', D: v.D, t: v.t, E: m.E * 1e9, nu: m.nu, rho: m.rho * 1000, aG: v.aG }).dy, false]);
    return hbars(W, H, [['This mirror', r.dy, true], ['Glass to compare', r.dyRef, false], ...items], 'slen');
  },
  method: ['Disc on its rim: Δy = 3·ρg·r⁴·(5 + ν)(1 − ν)/(16·E·t²) (the equation of Design Example 6.1)', 'Equal sag: t_metal = t·√(Δy_metal/Δy_glass), since the sag goes as 1/t²',
    'TIS = (4πσ/λ)² at normal incidence (scalar scatter theory; not printed in the book)', 'Tolerances: Table 6.17, typical of single-point diamond turning'],
  notes: ['Design Example 6.1 calls its 1.26 µin. sag about 0.06 wave at 633 nm; 1.26 µin. is 0.050 wave.', 'Surface finish depends on alloy purity, grain size, inclusions and tool wear (Sec. 6.8); "no remelt" aluminium and fine-grained forgings turn best.', 'Thin-plate theory: below about 6:1, shear adds sag that this misses.'] },

{ id: 'footprint', group: 'Mirrors', title: 'Beam footprint on a mirror', ref: 'Vol. 1 Eqs. 9.6–9.11, Design Example 9.2',
  intro: 'Size and offset of the elliptical beam print on a tilted flat mirror, for a diverging or collimated beam.',
  inputs: [{ id: 'D', label: 'Beam diameter at the reference plane', q: 'len', def: 2 * IN }, { id: 'L', label: 'Distance to the mirror', q: 'len', def: 2 * IN },
    { id: 'alpha', label: 'Beam half divergence α', q: 'ang', def: 0.6 * D2R }, { id: 'theta', label: 'Mirror angle to the axis θ', q: 'ang', def: 30 * D2R, note: '45° for a 90° fold' }],
  example: { label: 'Design Example 9.2', vals: { D: 2 * IN, L: 2 * IN, alpha: 0.6 * D2R, theta: 30 * D2R }, book: [['major axis', 4.086 * IN, 'len'], ['minor axis', 2.042 * IN, 'len'], ['offset', 0.037 * IN, 'len']] },
  compute: v => v.theta <= v.alpha ? { error: 'The mirror angle must be larger than the beam divergence.' } : OMC.footprint(v),
  hero: r => ['Major axis of the footprint', r.A, 'len'],
  results: r => [['Beam width at the mirror W', r.W, 'len'], ['Minor axis B', r.B, 'len'], ['Axis to the far end E', r.E, 'len'], ['Axis to the near end F', r.F, 'len'], ['Ellipse centre offset from the axis G', r.G, 'len']],
  flags: () => [['Add a margin for mounting and figure roll-off at the edge before choosing the mirror size.', true]],
  draw(W, H, v, r) {
    const k = Math.min((W - 60) / r.A, (H - 90) / r.B), cx = W / 2, cy = H / 2 - 10, xa = cx - r.A / 2 * k + r.F * k;
    return `<ellipse cx="${cx}" cy="${cy}" rx="${r.A / 2 * k}" ry="${r.B / 2 * k}" fill="var(--glass)" stroke="var(--text)" stroke-width="2"/>` +
      `<line x1="${cx - r.A / 2 * k}" x2="${cx + r.A / 2 * k}" y1="${cy}" y2="${cy}" stroke="var(--text-3)" stroke-dasharray="6 4"/>` +
      `<circle cx="${cx}" cy="${cy}" r="3" fill="var(--text)"/><path d="M${xa - 8},${cy - 8}L${xa + 8},${cy + 8}M${xa - 8},${cy + 8}L${xa + 8},${cy - 8}" stroke="var(--accent)" stroke-width="3"/>` +
      `<text x="${xa}" y="${cy - 14}" text-anchor="middle" fill="var(--accent)">beam axis</text><text x="${cx}" y="${cy + r.B / 2 * k + 26}" text-anchor="middle">${esc(fq(r.A, 'len', 4))} × ${esc(fq(r.B, 'len', 4))}</text>`;
  },
  method: ['W = D + 2L·tan α (Eq. 9.6)', 'E = W·cos α / [2 sin(θ − α)], F = W·cos α / [2 sin(θ + α)] (Eqs. 9.7–9.8)', 'A = E + F, G = A/2 − F (Eqs. 9.9–9.10); B = A·W / √(A² − 4G²) (Eq. 9.11)'],
  notes: ['With α = 0 the print is W/sin θ long and W wide, centred on the axis.'] },

{ id: 'periscope', group: 'Mirrors', title: 'Two-mirror periscope', ref: 'Vol. 1 Eqs. 9.1–9.5, Design Example 9.1',
  intro: 'Mirror tilts for a periscope that raises a horizontal beam by Δy, shifts it sideways by Δx, and sends it out at a final deviation δ.',
  inputs: [{ id: 'dy', label: 'Vertical separation Δy', q: 'len', def: 24 * IN }, { id: 'dx', label: 'Horizontal offset Δx', q: 'len', def: -2 * IN, note: '+ along the input direction' }, { id: 'delta', label: 'Final deviation δ', q: 'ang', def: 30 * D2R }],
  example: { label: 'Design Example 9.1', vals: { dy: 24 * IN, dx: -2 * IN, delta: 30 * D2R }, book: [['σ', -4.764 * D2R, 'ang'], ['θ1', 42.618 * D2R, 'ang'], ['θ2', -27.618 * D2R, 'ang'], ['δ1', 94.764 * D2R, 'ang']] },
  compute: v => OMC.periscope(v),
  hero: r => ['Mirror 1 tilt θ1', r.th1, 'ang'],
  results: r => [['Tilt of the vertical leg σ (Eq. 9.1)', r.sigma, 'ang'], ['Mirror 2 tilt θ2 (Eq. 9.3)', r.th2, 'ang'], ['Deviation at mirror 1 δ1 (Eq. 9.4)', r.d1, 'ang'], ['Deviation at mirror 2 δ2 (Eq. 9.5)', r.d2, 'ang'], ['Path between the mirrors', r.path, 'len']],
  flags: () => [],
  draw(W, H, v, r) {
    const P1 = [0, 0], P2 = [v.dx, v.dy], dOut = v.delta, L = Math.hypot(v.dx, v.dy), arm = L * 0.45;
    const pts = [[-arm, 0], P1, P2, [P2[0] + arm * Math.cos(dOut), P2[1] + arm * Math.sin(dOut)]];
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), k = Math.min((W - 80) / (Math.max(...xs) - Math.min(...xs) || 1), (H - 60) / (Math.max(...ys) - Math.min(...ys) || 1));
    const ox = (W - (Math.max(...xs) + Math.min(...xs)) * k) / 2, oy = (H + (Math.max(...ys) + Math.min(...ys)) * k) / 2, X = x => ox + x * k, Y = y => oy - y * k;
    const mir = (p, a1, a2) => { const nrm = (a1 + a2) / 2 + Math.PI / 2, m = 28; return `<line x1="${X(p[0]) - m * Math.cos(nrm)}" y1="${Y(p[1]) + m * Math.sin(nrm)}" x2="${X(p[0]) + m * Math.cos(nrm)}" y2="${Y(p[1]) - m * Math.sin(nrm)}" stroke="var(--text)" stroke-width="5"/>`; };
    const up = Math.atan2(v.dy, v.dx);
    return ARROW('pa') + mir(P1, Math.PI, up) + mir(P2, up + Math.PI, dOut) + `<path d="${path(pts, X, Y)}" fill="none" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#pa)"/><text x="${X(P1[0]) + 14}" y="${Y(P1[1]) + 22}">mirror 1</text><text x="${X(P2[0]) + 14}" y="${Y(P2[1]) - 16}">mirror 2</text>`;
  },
  method: ['σ = atan(Δx/Δy) (Eq. 9.1)', 'θ1 = (σ + 90°)/2 (Eq. 9.2); θ2 = (δ − σ − 90°)/2 (Eq. 9.3)', 'δ1 = 180° − 2θ1 (Eq. 9.4); δ2 = δ + σ − 90° (Eq. 9.5)'],
  notes: ['Design Example 9.1 prints δ2 = 64.764°; Eq. 9.5 gives −64.764°, which with δ1 = 94.764° sums to the required 30°.', 'Angles follow the book\'s sign convention; the figure draws the beam in the plane of the two mirrors.'] },

{ id: 'oblique', group: 'Mirrors', title: 'Heated fold mirror', ref: 'Vol. 2 Sec. 1.9.2, Eq. 1.34, Table 1.6, Design Example 1.7',
  intro: 'Astigmatic optical path difference from a flat mirror bent by the power it absorbs, when the beam reflects off it at an angle.',
  inputs: [{ mat: 'gl', label: 'Mirror material', cats: GLASS.concat(METAL), map: { a: 'a', k: 'k' } },
    { id: 'a', label: 'CTE α', q: 'cte', def: 3.3 * ppm }, { id: 'k', label: 'Thermal conductivity k', q: 'cond', def: 1.13 },
    { h: 'Load' }, { id: 'Ir', label: 'Irradiance', q: 'irr', def: 1050, note: 'sunlight about 1050 W/m²' }, { id: 'Db', label: 'Beam diameter on the mirror', q: 'len', def: 200 * mm },
    { id: 'Rf', label: 'Coating reflectance', q: 'pct', def: 0.95 },
    { h: 'Geometry' }, { id: 'th', label: 'Angle of incidence θ', q: 'ang', def: 45 * D2R }, { id: 'lam', label: 'Wavelength', q: 'slen', def: 0.54e-6 }],
  example: { label: 'Design Example 1.7', vals: { a: 3.3 * ppm, k: 1.13, Ir: 1050, Db: 200 * mm, Rf: 0.95, th: 45 * D2R, lam: 0.54e-6 }, book: [['OPD', 0.767e-6, 'slen'], ['in waves', 1.4, 'waves']] },
  compute: v => { const P = v.Ir * Math.PI * v.Db ** 2 / 4; return { ...OMC.obliqueFlat({ P, eps: 1 - v.Rf, th: v.th, a: v.a, k: v.k, lam: v.lam }), P }; },
  hero: r => ['Optical path difference', r.OPD, 'slen'],
  results: r => [['OPD in waves', r.waves, 'waves', '', r.waves > 0.25 ? 'bad' : 'good'], ['Incident power', r.P, 'none', 'W'], ['Absorbed power', r.Pabs, 'none', 'W'], ['Thermal distortion index α/k', r.tdi * 1e9, 'none', '×10⁻⁹ m/W']],
  flags: r => [r.waves > 0.25 ? ['More than a quarter wave: choose a material with a lower α/k (Table 1.6), a more reflective coating, or a smaller angle of incidence.', false] : ['Within a quarter wave.', true]],
  draw(W, H, v, r) {
    const pts = range(0, 85, 85).map(a => [a, OMC.obliqueFlat({ P: r.P, eps: 1 - v.Rf, th: a * D2R, a: v.a, k: v.k, lam: v.lam }).waves]);
    return curve(W, H, pts, { xl: 'angle of incidence (°)', yl: 'OPD (waves)', limit: ['λ/4', 0.25], mark: [v.th / D2R, r.waves, 'this fold'] });
  },
  method: ['OPD = (P/π)·(α/k)·sin²θ·ε (Eq. 1.34), with ε = 1 − reflectance the absorbed fraction', 'P = irradiance · πD²/4', 'The heated face takes a sphere; reflected at an angle it gives different curvatures in and across the plane of incidence, i.e. astigmatism'],
  notes: ['Table 1.6, α/k in 10⁻⁹ m/W: reaction-bonded SiC 12.3, silicon 16.0, ULE 22.9, OFHC copper 43.4, beryllium S-200 52.8, Zerodur 68.5, 6061 aluminium 141, fused silica 7980 400, Pyrex 2920.', 'Eq. 1.34 is ambiguous as printed; the P/π form reproduces Design Example 1.7 (0.767 µm), so that is the form used.'] },

{ id: 'budget', group: 'Large mirrors', title: 'Error budget', ref: 'Vol. 2 Eqs. 1.1a–1.2, Tables 1.1–1.2, Design Example 1.1',
  intro: 'Combine independent errors by root-sum-square, and convert between rms and peak-to-valley for the expected error shape.',
  inputs: [{ id: 'C', label: 'Error shape for p–v / rms', type: 'select', def: 'rule', opts: [['rule', 'Rule of thumb (4)'], ['defocus', 'Defocus (3.5)'], ['sa3', 'Third-order spherical (13.4)'], ['sa5', 'Fifth-order spherical (57.1)'], ['coma', 'Coma (8.6)'], ['astig', 'Astigmatism (5.0)'], ['random', 'Smooth random (≈ 5)']] },
    { h: 'Errors (any one unit, 0 = unused)' }, ...[0.24, 0.15, 0.1, 0.12, 0.1, 0, 0, 0].map((d, i) => ({ id: 'e' + (i + 1), label: 'Error ' + (i + 1), q: 'none', def: d }))],
  example: { label: 'Design Example 1.1', vals: { e1: 0.24, e2: 0.15, e3: 0.1, e4: 0.12, e5: 0.1, e6: 0, e7: 0, e8: 0 }, book: [['rss', 0.338, 'none'], ['rms', 0.151, 'none']] },
  compute: v => OMC.errorBudget([1, 2, 3, 4, 5, 6, 7, 8].map(i => v['e' + i]), OMC.CRMS[v.C]),
  hero: r => ['Root-sum-square total', r.rss, 'none'],
  results: r => [['Number of errors', r.n, 'none'], ['rss total (Eq. 1.1b)', r.rss, 'none'], ['rms of the errors (Eq. 1.1a)', r.rms, 'none'], ['Arithmetic sum (worst case)', r.sum, 'none'],
    ['p–v if the rss is an rms figure (Eq. 1.2)', r.pv, 'none'], ['Largest share of the rss²', Math.max(...r.shares), 'pct']],
  flags: r => [[Math.max(...r.shares) > 0.5 ? 'One error dominates the budget: tightening the others gains little.' : 'No single error dominates the budget.', Math.max(...r.shares) <= 0.5]],
  draw(W, H, v, r) {
    const items = [1, 2, 3, 4, 5, 6, 7, 8].map(i => [`Error ${i} · ${nf(r.shares[i - 1] * 100, 2)} %`, Math.abs(v['e' + i]), r.shares[i - 1] === Math.max(...r.shares)]).filter(x => x[1] > 0);
    return items.length ? hbars(W, H, items, 'none', ['rss', r.rss]) : '';
  },
  method: ['rss: δ = √(Σ δ_i²) (Eq. 1.1b); rms of n values: √(Σ δ_i² / n) (Eq. 1.1a)', 'p–v ≈ C·rms, with C from Table 1.2 for the error shape, or 4 as a rule of thumb (Eq. 1.2)', 'A mirror doubles a surface error in the reflected wavefront.'],
  notes: ['rss assumes the errors are independent; correlated errors add linearly.', 'Use one unit for all the errors (waves, nm, arcsec, µm); the results are in the same unit.'] },

{ id: 'msag', group: 'Large mirrors', title: 'Mirror sag on its support', ref: 'Vol. 2 Eqs. 1.10–1.11, 2.11, Table 1.4, Design Example 1.2',
  intro: 'Self-weight sag of a solid mirror for ten support geometries, at any angle to gravity, with the thickness for an allowable sag.',
  inputs: [{ id: 'sup', label: 'Support', type: 'select', def: '0.0263', opts: [['0.00232', 'Ring at 68 % of D'], ['0.00259', '6 points at 68 %'], ['0.0156', 'Edge clamped'], ['0.0263', '3 points at 64.5 %'], ['0.0269', '3 points at 66.7 %'], ['0.0299', '3 points at 70.7 %'], ['0.0658', 'Edge simply supported'], ['0.0786', 'Along a diameter (scan mirror)'], ['0.0972', 'Central stalk'], ['0.113', '3 points at the edge']] },
    { mat: 'gl', label: 'Mirror material', cats: GLASS.concat(METAL), map: { E: 'E', nu: 'nu', rho: 'rho' } },
    { h: 'Mirror' }, { id: 'D', label: 'Diameter', q: 'len', def: 200 * mm }, { id: 'h', label: 'Thickness', q: 'len', def: 33.333 * mm }, { id: 'theta', label: 'Axis angle to gravity', q: 'ang', def: 0, note: '0 = axis vertical' },
    { h: 'Material' }, { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 63 * GPa }, { id: 'nu', label: 'Poisson ratio', q: 'none', def: 0.2 }, { id: 'rho', label: 'Density', q: 'dens', def: 2230 },
    { h: 'Requirement' }, { id: 'lam', label: 'Wavelength', q: 'slen', def: 0.6328e-6 }, { id: 'allow', label: 'Allowable sag', q: 'slen', def: 0.6328e-6 / 20 }],
  example: { label: 'Design Example 1.2', vals: { sup: '0.0263', D: 200 * mm, h: 200 * mm / 6, theta: 45 * D2R, E: 6.3e10, nu: 0.2, rho: 2230, lam: 633.3e-9 }, book: [['sag in the tilt plane', 6.7e-9, 'slen']] },
  compute: v => OMC.mirrorSag({ ...v, CA: +v.sup }),
  hero: r => ['Sag at this angle', r.d, 'slen'],
  results: (r, v) => [['Sag at this angle', r.d, 'slen', '', r.d > v.allow ? 'bad' : 'good'], ['In waves (surface)', r.d / v.lam, 'waves'], ['Sag with the axis vertical', r.dA, 'slen'],
    ['Thickness for the allowable sag (axis vertical)', r.hReq, 'len'], ['Natural frequency from the sag (Eq. 2.11)', r.fn, 'hz'], ['Mass', r.mass, 'mass'], ['Aspect ratio D/h', r.aspect, 'none']],
  flags: (r, v) => [r.aspect < 6 ? ['Aspect ratio below 6: shear adds sag that plate theory misses, most of all on many-point supports (Sec. 1.4).', false] : [r.d > v.allow ? 'Sag exceeds the allowable: change the support, thicken the mirror or lightweight it.' : 'Sag is within the allowable.', r.d <= v.allow]],
  draw(W, H, v, r) {
    const o = this.inputs[0].opts;
    return hbars(W, H, o.map(([c, l]) => [l, OMC.mirrorSag({ ...v, CA: +c }).d, c === v.sup]), 'slen', ['allowable', v.allow]);
  },
  method: ['δ = C_A·(ρg(1 − ν²)/E)·(V0/I0)·r⁴·cos θ, V0/I0 = 12/h² for a solid mirror (Eqs. 1.10–1.11)', 'C_A from Table 1.4', 'δ ∝ 1/h², so h_req = h·√(δ/δ_allow); f_n = (1/2π)·√(g/δ) (Eq. 2.11)'],
  notes: ['Plate theory: good for conceptual design, a few percent from finite elements for aspect ratios above 6.', 'At large angles the horizontal-axis (radial) sag matters for big mirrors; it is not included here.'] },

{ id: 'nsup', group: 'Large mirrors', title: 'Number of support points', ref: 'Vol. 2 Eqs. 2.31–2.33, Tables 2.2–2.3, Design Example 2.4',
  intro: 'How many axial support points a large mirror needs to keep the sag between them within a tolerance, and its stiffness category.',
  inputs: [{ mat: 'gl', label: 'Mirror material', cats: GLASS.concat(METAL), map: { E: 'E', nu: 'nu', rho: 'rho' } },
    { h: 'Mirror' }, { id: 'D', label: 'Diameter', q: 'len', def: 6 }, { id: 'h', label: 'Thickness', q: 'len', def: 0.6 },
    { id: 'SE', label: 'Structural efficiency V0/I0', q: 'se', def: 0, note: '0 = solid (12/h²); from the lightweight calculator' },
    { id: 'cell', label: 'Support pattern', type: 'select', def: 'hex', opts: [['tri', 'Triangular'], ['square', 'Square'], ['hex', 'Hexagonal']] },
    { id: 'spec', label: 'Tolerance is', type: 'select', def: 'pv', opts: [['pv', 'Peak-to-valley'], ['rms', 'rms']] },
    { h: 'Material and tolerance' }, { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 63 * GPa }, { id: 'nu', label: 'Poisson ratio', q: 'none', def: 0.2 }, { id: 'rho', label: 'Density', q: 'dens', def: 2230 },
    { id: 'delta', label: 'Allowable sag between supports', q: 'slen', def: 27.5e-9 }],
  example: { label: 'Design Example 2.4', vals: { D: 6, h: 0.6, SE: 0, cell: 'hex', spec: 'pv', E: 63 * GPa, nu: 0.2, rho: 2230, delta: 27.5e-9 }, book: [['supports', 55.6, 'none']] },
  compute: v => OMC.supportsN({ ...v, gamma: { pv: { tri: 4.95e-3, square: 5.8e-3, hex: 9.7e-3 }, rms: { tri: 1.19e-3, square: 1.33e-3, hex: 2.36e-3 } }[v.spec][v.cell] }),
  hero: r => ['Support points needed', r.Nint, 'none'],
  results: r => [['N before rounding', r.N, 'none'], ['Supports per square metre', r.perM2, 'none'], ['Bely parameter h³/D²', r.bely, 'len'], ['Couder parameter D⁴/h²', r.couder, 'area']],
  flags: r => { const b = r.bely, c = r.couder < 5 ? 'rigid: defining points are enough (Couder)' : b > 1e-2 ? 'semirigid: 0.1–0.5 supports/m²' : b > 1e-6 ? 'low rigidity: 1–10 supports/m²' : 'very low rigidity: 10–100 supports/m²';
    return [['Bely category (Table 2.2): ' + c + '.', true], ['Semi-infinite plate: add supports near the rim for edge effects (the BTA-6 uses 64, not 56).', true]]; },
  draw(W, H, v, r) {
    const g = { pv: { tri: 4.95e-3, square: 5.8e-3, hex: 9.7e-3 }, rms: { tri: 1.19e-3, square: 1.33e-3, hex: 2.36e-3 } }[v.spec][v.cell];
    const pts = range(v.h * 0.4, v.h * 2.5, 50).map(h => [toDisp(h, 'len'), OMC.supportsN({ ...v, h, gamma: g }).N]);
    return curve(W, H, pts, { xl: `thickness (${U('len')[0]})`, yl: 'support points', mark: [toDisp(v.h, 'len'), r.N, 'this mirror'] });
  },
  method: ['δ = γ·(ρg(1 − ν²)/E)·(V0/I0)·(πD²/4N)² (Eq. 2.32)', 'N = (π/4)·D²·√[γ·ρg(1 − ν²)·(V0/I0)/(E·δ)] (Eq. 2.33); γ from Table 2.3', 'Bely: 12·I0/D², which is h³/D² for a solid mirror (Table 2.2)'],
  notes: ['The figure varies the thickness of a solid mirror; with a lightweight V0/I0 entered it does not change with thickness.'] },

{ id: 'ring', group: 'Large mirrors', title: 'Optimum support radius', ref: 'Vol. 2 Eqs. 4.4–4.10, Tables 4.2–4.3, Design Examples 4.2–4.3',
  intro: 'Best radius for a ring, three-point or six-point axial support of a solid mirror with or without a central hole, and the sag on it.',
  inputs: [{ id: 'type', label: 'Support', type: 'select', def: 'three', opts: [['three', 'Three points'], ['six', 'Six points'], ['ring', 'Continuous ring']] },
    { mat: 'gl', label: 'Mirror material', cats: GLASS.concat(METAL), map: { E: 'E', nu: 'nu', rho: 'rho' } },
    { h: 'Mirror' }, { id: 'D', label: 'Outer diameter', q: 'len', def: 500 * mm }, { id: 'Dh', label: 'Central hole diameter', q: 'len', def: 150 * mm }, { id: 'h', label: 'Thickness', q: 'len', def: 100 * mm },
    { id: 'ratio', label: 'Your support radius / mirror radius', q: 'none', def: 0.7, show: v => v.type !== 'ring', note: 'checked with the Table 4.3 polynomial' },
    { h: 'Material' }, { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 63 * GPa }, { id: 'nu', label: 'Poisson ratio', q: 'none', def: 0.2 }, { id: 'rho', label: 'Density', q: 'dens', def: 2230 },
    { id: 'lam', label: 'Wavelength', q: 'slen', def: 0.6328e-6 }],
  example: { label: 'Design Example 4.3', vals: { type: 'three', D: 500 * mm, Dh: 150 * mm, h: 100 * mm, E: 63 * GPa, nu: 0.2, rho: 2230 }, book: [['support radius', 159 * mm, 'len'], ['sag', 79.1e-9, 'slen']] },
  compute: v => OMC.ringSupport(v),
  hero: r => ['Optimum support radius', r.r2, 'len'],
  results: (r, v) => [['As a fraction of the mirror radius', r.opt, 'none'], [v.type === 'three' ? 'p–v sag at the optimum, with shear (Eq. 4.9)' : 'p–v sag at the optimum', r.dOpt, 'slen'], ['In waves (surface)', r.dOpt / v.lam, 'waves'],
    ...(r.dEq46 != null ? [['Bending only (Eq. 4.6, C_S = 0.316)', r.dEq46, 'slen']] : []),
    ...(r.dUser != null ? [['Sag at your radius (polynomial C_S)', r.dUser, 'slen'], ['C_S at your radius', r.csUser, 'none']] : [])],
  flags: (r, v) => [...(!r.holeOK ? [['The hole fits stop at a hole of half the mirror diameter.', false]] : []),
    ...(v.type === 'six' ? [['The six-point polynomial (Table 4.3) gives about three times the Table 4.2 value at the optimum; the optimum sag here uses Table 4.2 (C_S = 0.0311).', false]] : []),
    ...(v.type === 'three' && v.nu > 0.2 ? [['Eq. 4.9 is fitted for ν ≤ 0.2; for higher ν the bending-only value is closer.', false]] : [])],
  draw(W, H, v, r) {
    if (v.type === 'ring') { const pts = range(0, 0.5, 40).map(x => [x, 0.326 * x * x + 0.0143 * x + 0.682]); return curve(W, H, pts, { xl: 'hole radius / mirror radius', yl: 'optimum ring radius / mirror radius', mark: [v.Dh / v.D, r.opt, 'this mirror'] }); }
    const c = v.type === 'six' ? OMC.CS6 : OMC.CS3, pts = range(0, 1, 60).map(x => [x, OMC.csPoly(c, x)]);
    return curve(W, H, pts, { xl: 'support radius / mirror radius', yl: `C_S (${v.type === 'six' ? 6 : 3} points, Table 4.3)`, mark: [v.ratio, OMC.csPoly(c, v.ratio), 'your radius'] });
  },
  method: ['Ring: r2/r1 = 0.326x² + 0.0143x + 0.682, x = r0/r1 (Eq. 4.4); δ = 0.00238·(ρg(1 − ν²)/E)·(V0/I0)·r1⁴·exp[−(x − 0.05)²/0.115] (Eq. 4.5)',
    'Three points: r2/r1 = 0.6443 + 0.0445x − 0.2296x² (Eq. 4.10); δ = r1²·(ρg/E)·[0.3(1 − ν²)(r1/h)² + 0.13(12 + 11ν)] (Eq. 4.9)',
    'Six points: r2/r1 from 0.681 to 0.698 as the hole grows to x = 0.5; δ = (C_S/12)·(ρg(1 − ν²)/E)·(V0/I0)·r1⁴ (Eq. 4.6)', 'Any radius: C_S polynomial of Table 4.3 (Eq. 4.7)'],
  notes: ['The central hole changes the three-point sag by only about 3 %, so Eq. 4.9 ignores it.', 'Design Example 4.2 (ring, 0.358 m and 22.1 nm) is reproduced by the tests.'] },

{ id: 'hsupport', group: 'Large mirrors', title: 'Horizontal-axis edge support', ref: 'Vol. 2 Sec. 3.2, Eqs. 3.1–3.3, Tables 3.1–3.2',
  intro: 'Gravity distortion of a mirror standing on its edge in a V-mount, strap or radial push–pull support (Schwesinger), and the largest diameter for a given error.',
  inputs: [{ mat: 'ms', label: 'Mirror material', cats: GLASS, map: { E: 'E', rho: 'rho' } },
    { id: 'type', label: 'Support', type: 'select', def: 'v45', opts: [['v45', '±45° V-mount'], ['v30', '±30° V-mount'], ['one', 'One point at the bottom'], ['strap', 'Strap (sling)'], ['push', 'Radial push–pull (ideal)']] },
    { id: 'src', label: 'C_K from', type: 'select', def: 'sch', opts: [['sch', 'Schwesinger, Table 3.1 (where given)'], ['vuk', 'Vukobratovich fit, Eq. 3.3']] },
    { h: 'Mirror' }, { id: 'D', label: 'Diameter D', q: 'len', def: 1000 * mm }, { id: 't', label: 'Edge thickness t', q: 'len', def: 125 * mm }, { id: 'R', label: 'Surface radius', q: 'len', def: 5000 * mm, note: '0 = flat' },
    { h: 'Material and limit' }, { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 63 * GPa }, { id: 'rho', label: 'Density', q: 'dens', def: 2230 }, { id: 'lam', label: 'Wavelength', q: 'slen', def: 0.55e-6 },
    { id: 'limit', label: 'Limit on δrms', q: 'waves', def: 0.071, note: '0.071 = Maréchal' }],
  example: { label: 'Sec. 3.2 Pyrex flat in a ±45° V-mount', vals: { type: 'v45', src: 'sch', D: 56.7 * IN, t: 56.7 * IN / 8, R: 0, E: 63 * GPa, rho: 2230, lam: 0.55e-6, limit: 0.071 }, book: [['largest diameter', 56.7 * IN, 'len'], ['δrms', 0.071, 'waves']] },
  compute: v => OMC.hSupport(v),
  hero: r => ['Surface error δrms (Eq. 3.1)', r.delta, 'waves'],
  results: (r, v) => [['K = D²/(8·t·R) (Eq. 3.2)', r.K, 'none'], ['C_K used', r.CK, 'none', r.usedS ? 'Table 3.1' : 'Eq. 3.3'], ['C_K Schwesinger (Table 3.1)', r.cS, 'none'], ['C_K Vukobratovich (Eq. 3.3)', r.cV, 'none'],
    ['Reflected wavefront 2δrms', r.wf, 'waves'], ['Largest diameter for the limit (same K)', r.Dmax, 'len', '', r.Dmax < v.D ? 'bad' : 'good'], ['Surface δrms in length', r.delta * v.lam, 'slen']],
  flags: (r, v) => [r.delta > v.limit ? ['Gravity distortion exceeds the limit: use a strap or push–pull support, a stiffer material, or a smaller mirror.', false] : ['Within the limit.', true],
    ...(r.K > 0.3 ? [['K over 0.3 lies outside Schwesinger\'s tables; the fit is extrapolated.', false]] : []), ...(Math.abs(v.D / v.t - 8) > 1 ? [['Schwesinger computed for D/t = 8; Eq. 3.1 has no thickness term, so treat other ratios as estimates.', false]] : [])],
  draw(W, H, v, r) {
    const pts = range(v.D / 10, Math.max(v.D, r.Dmax || v.D) * 1.6, 60).map(D => [toDisp(D, 'len'), OMC.hSupport({ ...v, D, t: D * v.t / v.D, R: v.R ? v.R * D / v.D : 0 }).delta]);
    return curve(W, H, pts, { xl: `diameter at the same D/t and f-number (${U('len')[0]})`, yl: 'δrms (waves)', limit: ['limit', v.limit], mark: [toDisp(v.D, 'len'), r.delta, 'this mirror'] });
  },
  method: ['δrms = C_K·ρ·g·D²/(E·λ) in waves (Eq. 3.1)', 'K = D²/(8·t·R) (Eq. 3.2); with D = 8t, K = 0.5/(f-number)', 'C_K from Table 3.1 (interpolated in K) or C_K = a0 + a1·K + a2·K² (Eq. 3.3, Table 3.2)'],
  notes: ['The text says δrms is a wavefront error and the reflected wavefront is 2δrms; the Pyrex limits it quotes (56.7 in flat, 34.6 in at K = 0.3) match δrms = 0.071 wave from Eq. 3.1 at λ ≈ 0.55 µm, which this calculator reproduces.', 'In Table 3.2 the strap (0.0340) and ±30° (0.6348) values in the K = 0.2 column do not follow from their own constants (0.0233 and 0.281); the calculator uses the constants.'] },

{ id: 'hindle', group: 'Large mirrors', title: 'Hindle nine-point support', ref: 'Vol. 2 Sec. 4.5.1–4.5.2, Eqs. 4.12–4.15',
  intro: 'Radii, plate geometry and loads of a nine-point Hindle whiffletree that floats a vertical-axis mirror on three pivoted triangular plates.',
  inputs: [{ mat: 'mh', label: 'Mirror material', cats: GLASS, map: { rho: 'rho' } },
    { id: 'D', label: 'Mirror diameter D', q: 'len', def: 1000 * mm }, { id: 'h', label: 'Thickness', q: 'len', def: 125 * mm }, { id: 'rho', label: 'Density', q: 'dens', def: 2530 }],
  example: { label: 'Eqs. 4.12–4.15 for D = 1 m', vals: { D: 1 }, book: [['R_E', 0.289, 'len'], ['R_I', 0.144, 'len'], ['R_O', 0.408, 'len'], ['R_S', 0.304, 'len']] },
  compute: v => { const m = v.rho * Math.PI / 4 * v.D * v.D * v.h; return { ...OMC.hindle({ D: v.D, W: m * OMC.G0 }), m }; },
  hero: r => ['Load on each of the nine points', r.Wpt, 'force'],
  results: r => [['Mirror mass', r.m, 'mass'], ['Equilibrium radius R_E (Eq. 4.12)', r.RE, 'len'], ['Inner point radius R_I (Eq. 4.13)', r.RI, 'len'], ['Outer point radius R_O (Eq. 4.14)', r.RO, 'len'],
    ['Plate pivot radius R_S (Eq. 4.15)', r.RS, 'len'], ['Outer points at ± about each plate axis', r.phi, 'ang'], ['Plate side, inner to outer point', r.sIn, 'len'], ['Plate side, outer to outer point', r.sOut, 'len'],
    ['Load on each plate pivot', r.Wplate, 'force'], ['Best single three-point radius (0.645·R)', r.r3, 'len']],
  flags: () => [['Each plate must be balanced and kept from turning in its plane (Hindle); add three hard points to define the mirror position.', true]],
  draw(W, H, v, r) {
    const cx = W / 2, cy = H / 2, k = (Math.min(W, H) / 2 - 16) / (v.D / 2), C = (rr, st) => `<circle cx="${cx}" cy="${cy}" r="${rr * k}" fill="none" stroke="var(--text)" ${st || ''}/>`;
    let s = `<circle cx="${cx}" cy="${cy}" r="${v.D / 2 * k}" fill="var(--glass)" stroke="var(--text)" stroke-width="2"/>` + C(r.RE, 'stroke-dasharray="6 4"') + C(r.RS, 'stroke-dasharray="2 4"');
    for (let j = 0; j < 3; j++) { const a = j * 2 * Math.PI / 3 - Math.PI / 2, pts = [[r.RI, a], [r.RO, a + r.phi], [r.RO, a - r.phi]].map(([rr, b]) => [cx + rr * k * Math.cos(b), cy + rr * k * Math.sin(b)]);
      s += `<path d="M${pts.map(p => p.join(',')).join('L')}Z" fill="var(--accent)" fill-opacity="0.15" stroke="var(--accent)" stroke-width="2"/>`;
      s += pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="var(--accent)"/>`).join('');
      s += `<circle cx="${cx + r.RS * k * Math.cos(a)}" cy="${cy + r.RS * k * Math.sin(a)}" r="4" fill="var(--surface)" stroke="var(--text)" stroke-width="2"/>`; }
    return s + `<text x="${cx + r.RE * k * 0.72}" y="${cy + r.RE * k * 0.72 + 14}">R_E</text>`;
  },
  method: ['R_E = (√3/6)·D splits the face into a centre disk of one third and an annulus of two thirds of the weight (Eq. 4.12)', 'R_I = (√3/12)·D, R_O = (√6/6)·D (Eqs. 4.13–4.14); pivots at R_S = 0.304·D (Eq. 4.15)', 'Each plate pivots at the centroid of its three points, so the outer points sit at ±acos((3R_S − R_I)/(2R_O)) about the plate axis', 'Load per point = W/9; three-point optimum 0.645·R for a solid disk (Sec. 4.5.1)'],
  notes: ['The angle of the outer points is not stated in the book; it follows from putting each pivot at the centroid of its plate, and matches Fig. 4.17a.', 'For deflection under this support use Number of support points with N = 9.', 'Three- and six-point supports (Table 4.3) are in Optimum support radius. Hindle\'s 18-point version (Fig. 4.17b: two plates on each of three bars, pivots near R_E) is described without equations, so it is not calculated here.'] },

{ id: 'lwmirror', group: 'Large mirrors', title: 'Lightweight mirror', ref: 'Vol. 2 Eqs. 2.6–2.26, 2.45–2.61, Tables 2.3, 2.7, Design Examples 2.2–2.3',
  intro: 'Weight, stiffness, self-weight sag on N points and polishing quilting of an open-back or sandwich mirror with a cellular core.',
  inputs: [{ id: 'type', label: 'Construction', type: 'select', def: 'open', opts: [['open', 'Open back'], ['sandwich', 'Sandwich (closed back)']] },
    { mat: 'gl', label: 'Mirror material', cats: GLASS.concat(METAL), map: { E: 'E', nu: 'nu', rho: 'rho' } },
    { h: 'Geometry' }, { id: 'D', label: 'Diameter', q: 'len', def: 1 }, { id: 'tF', label: 'Face sheet thickness t_F', q: 'len', def: 6 * mm, note: 'each sheet for a sandwich' },
    { id: 'hC', label: 'Core (rib) height h_C', q: 'len', def: 129 * mm }, { id: 'tW', label: 'Rib thickness t_W', q: 'len', def: 6 * mm },
    { id: 'B', label: 'Cell inscribed circle B', q: 'len', def: 61.16 * mm }, { id: 'cell', label: 'Cell shape', type: 'select', def: 'tri', opts: [['tri', 'Triangular'], ['square', 'Square'], ['hex', 'Hexagonal']] },
    { id: 'eta', label: 'Rib solidity η', q: 'none', def: 0, note: '0 = from t_W and B (Eq. 2.50)' },
    { h: 'Material' }, { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 72 * GPa }, { id: 'nu', label: 'Poisson ratio', q: 'none', def: 0.17 }, { id: 'rho', label: 'Density', q: 'dens', def: 2190 },
    { h: 'Support, polishing, mass' }, { id: 'N', label: 'Axial support points', q: 'none', def: 3 }, { id: 'P', label: 'Polishing pressure', q: 'stress', def: 2000 },
    { id: 'lam', label: 'Wavelength', q: 'slen', def: 0.6328e-6 }, { id: 'mMax', label: 'Mass limit', q: 'mass', def: 50, note: '0 = none; gives the largest core height' }],
  example: { label: 'Design Example 2.2', vals: { type: 'open', D: 0.5, tF: 15 * mm, hC: 47.5 * mm, eta: 0.27, E: 68.3 * GPa, nu: 0.33, rho: 2700, mMax: 0 }, book: [['unit volume', 27.83 * mm, 'len'], ['mass', 14.82, 'mass'], ['solid mass', 33.08, 'mass']] },
  compute: v => OMC.lightweight({ ...v, N: Math.max(3, Math.round(v.N)) }),
  hero: r => ['Mirror mass', r.mass, 'mass'],
  results: (r, v) => [['Rib solidity η', r.eta, 'none'], ['Overall thickness', r.t, 'len'], ['Unit volume V0', r.V0, 'len'], ['Lightweighting ε', r.eps, 'pct'], ['Areal density', r.rhoA, 'adens'],
    ['Solid mirror of the same thickness', r.massSolid, 'mass'], ['Equivalent bending thickness t_B', r.tB, 'len'],
    ['Sag on the supports, p–v (Eq. 2.56)', r.dPV, 'slen'], ['of which shear', r.shear / r.dPV, 'pct'], ['Solid mirror of the same weight (bending)', r.dSolidEqW, 'slen'],
    ['Natural frequency from the sag', r.fn, 'hz'], ['Quilting from polishing δ_C (Eq. 2.60)', r.dC, 'slen'], ['Quilting in waves', r.dC / v.lam, 'waves'], ['Strehl ratio from quilting (Eq. 2.61)', r.SR, 'none'],
    ...(r.hCmax != null ? [['Largest core height for the mass limit (Eq. 2.14)', r.hCmax, 'len']] : [])],
  flags: (r, v) => [r.dPV > r.dSolidEqW ? ['This core is less stiff than a solid mirror of the same weight: use a deeper core or larger cells.', false] : ['Stiffer than a solid mirror of the same weight.', true],
    ...(r.eta < 0.04 ? [['η below about 0.04 is beyond current manufacturing (Sec. 2.7.1).', false]] : []), ...(r.SR < 0.8 ? [['Quilting alone drops the Strehl ratio below 0.8: thicken the face sheet or use smaller cells.', false]] : [])],
  draw(W, H, v, r) {
    const p = v.B + v.tW, n = 4, sw = v.type === 'sandwich', tt = r.t, k = Math.min((W - 60) / (n * p), (H - 70) / tt), x0 = (W - n * p * k) / 2, y0 = (H - tt * k) / 2 - 6;
    let s = `<rect x="${x0}" y="${y0}" width="${n * p * k}" height="${v.tF * k}" fill="var(--glass)" stroke="var(--text)" stroke-width="1.5"/>`;
    if (sw) s += `<rect x="${x0}" y="${y0 + (v.tF + v.hC) * k}" width="${n * p * k}" height="${v.tF * k}" fill="var(--glass)" stroke="var(--text)" stroke-width="1.5"/>`;
    for (let i = 0; i <= n; i++) s += `<rect x="${Math.min(Math.max(x0 + i * p * k - v.tW * k / 2, x0), x0 + n * p * k - v.tW * k)}" y="${y0 + v.tF * k}" width="${Math.max(1.5, v.tW * k)}" height="${v.hC * k}" fill="var(--glass)" stroke="var(--text)" stroke-width="1.5"/>`;
    return s + `<text x="${W / 2}" y="${H - 10}" text-anchor="middle">section through ${n} cells · B = ${esc(fq(v.B, 'len', 3))}, η = ${esc(nf(r.eta, 3))}</text>`;
  },
  method: ['η = t_W(2B + t_W)/(B + t_W)² (Eq. 2.50); V0 = t_F + η·h_C open back, 2t_F + η·h_C sandwich (Eqs. 2.8, 2.53); ε = 1 − V0/t (Eq. 2.10)',
    'Sandwich: I0 = [(2t_F + h_C)³ − (1 − η)h_C³]/12 (Eq. 2.54); open back: T-section with smeared ribs (Eq. 2.47a); t_B = ∛(12·I0)',
    'Sag on N points: 0.025·(W/A)·(r⁴/D_F)·(3/N)² + 0.65·(W/A)·(r²/(S_C·G·A0))·(3/N) (Eq. 2.56); A0, S_C from Eqs. 2.17–2.25 or 2.58–2.59',
    'Quilting δ_C = ψ·12(1 − ν²)·P·B⁴/(E·t_F³), ψ from Table 2.3 (Eq. 2.60); Strehl from Eq. 2.61'],
  notes: ['Eq. 2.16 as printed (open-back flexural rigidity) does not reduce to a solid plate when η = 1; this calculator uses the T-section of Eq. 2.47a instead.',
    'Design Example 2.3 uses η = 0.179 for t_W = 6 mm and B = 61.16 mm; Eq. 2.50 gives 0.171. Its face sheet (6 mm) and core height (129 mm) are reproduced by the tests.',
    'Minimum rib thicknesses by process are in Table 2.7: about 0.5–1 mm water-jet ULE, 2–5 mm machined Zerodur, 12 mm cast or spin-cast glass.'] },

{ id: 'mcg', group: 'Large mirrors', title: 'Mirror mass and centre of gravity', ref: 'Vol. 2 Eqs. 2.42–2.43, Design Example 2.7',
  intro: 'Volume, mass and axial CG of a solid mirror with spherical or flat surfaces and a central hole, from a flat back to a thin meniscus.',
  inputs: [{ mat: 'gl', label: 'Mirror material', cats: GLASS.concat(METAL), map: { rho: 'rho' } },
    { h: 'Geometry' }, { id: 'D', label: 'Outer diameter', q: 'len', def: 500 * mm }, { id: 'Dh', label: 'Central hole diameter', q: 'len', def: 0 },
    { id: 'R1', label: 'Front radius', q: 'len', def: 2000 * mm, note: '+ concave, − convex, 0 flat' }, { id: 'R2', label: 'Back radius', q: 'len', def: 0, note: '+ curved like a concave front (meniscus), 0 flat' },
    { id: 'tc', label: 'Centre thickness', q: 'len', def: 80 * mm }, { id: 'rho', label: 'Density', q: 'dens', def: 2530 }],
  example: { label: 'Design Example 2.7', vals: { D: 8.2, Dh: 0, R1: 2 * 1.76 * 8.2, R2: 2 * 1.76 * 8.2, tc: 0.175, rho: 2530 }, book: [['CG from the front edge', 233 * mm, 'len'], ['CG in front of the vertex', 58.2 * mm, 'len']] },
  compute: v => OMC.mirrorCG(v),
  hero: r => ['Mirror mass', r.mass, 'mass'],
  results: r => [['Volume', r.V, 'vol'], ['CG behind the front vertex (− = in front)', r.cg, 'len'], ['CG behind the plane of the front edge', r.cgRim, 'len'], ['Edge thickness', r.tEdge, 'len'], ['Front sag at the edge', r.sag1, 'len'],
    ['Aspect ratio D/t', r.zeta, 'none'], ['Focal ratio of the front', r.fno, 'none'], ['Meniscus mass, Eq. 2.42', r.massApprox, 'mass'], ...(r.cgApprox != null ? [['Meniscus CG from the edge, Eq. 2.43', r.cgApprox, 'len']] : [])],
  flags: r => r.cg < 0 ? [['The CG lies in front of the vertex: a support through the CG plane needs an edge mount (Sec. 2.5).', false]] : [],
  draw(W, H, v, r) {
    const r1 = v.D / 2, r0 = v.Dh / 2, n = 40, half = s => { const F = [], B = []; for (let i = 0; i <= n; i++) { const y = r0 + (r1 - r0) * i / n; F.push([-OMC.sag(v.R1, y), s * y]); B.push([v.tc - OMC.sag(v.R2, y), s * y]); } return F.concat(B.reverse()); };
    const P = half(1), zs = P.map(p => p[0]), z0 = Math.min(...zs, r.cg), z1 = Math.max(...zs), k = Math.min((W - 80) / (z1 - z0 || 1), (H - 50) / v.D), ox = W / 2 - (z0 + z1) / 2 * k, cy = H / 2;
    const X = z => ox + z * k, Y = y => cy - y * k;
    return `<line x1="10" x2="${W - 10}" y1="${cy}" y2="${cy}" stroke="var(--text-3)" stroke-dasharray="10 4 2 4"/>` + [1, -1].map(s => `<path d="${path(half(s), X, Y)}Z" fill="var(--glass)" stroke="var(--text)" stroke-width="2"/>`).join('') +
      `<circle cx="${X(r.cg)}" cy="${cy}" r="7" fill="var(--surface)" stroke="var(--accent)" stroke-width="2.5"/><text x="${X(r.cg) + 10}" y="${cy - 10}">CG</text><text x="${X(0)}" y="${H - 8}" text-anchor="middle">vertex</text>`;
  },
  method: ['Thickness t(r) = t_c − s2(r) + s1(r) with exact spherical sags; V = ∫2πr·t dr from the hole to the rim; CG = ∫2πr·t·z_mid dr / V', 'Thin meniscus: W ≈ (π/4)·ρ·D³/ζ·[1 + 1/(128·f²)] (Eq. 2.42); CG ≈ (D/2)·(16f + ζ)/(16f·ζ) from the edge (Eq. 2.43)'],
  notes: ['The book compares Eq. 2.43 with a finite-element CG of 232 mm for the VLT mirror (about 1 %).'] },

{ id: 'mscale', group: 'Large mirrors', title: 'Mirror scaling laws', ref: 'Vol. 2 Sec. 2.9, Eqs. 2.82–2.93, Table 2.6; Sec. 5.4.3, Eq. 5.4',
  intro: 'A first guess at mirror mass from the published fits against diameter, Pearson\'s lightweight test, and the sag and natural frequency of a mirror scaled from one you know.',
  inputs: [{ id: 'cls', label: 'Mirror type', type: 'select', def: 'solid', opts: Object.entries(OMC.MASSFITS).map(([k, f]) => [k, f[2]]) },
    { id: 'D', label: 'Diameter', q: 'len', def: 1 }, { id: 'mKnown', label: 'Mass if known', q: 'mass', def: 0, note: '0 = use the fit' },
    { mat: 'gl', label: 'Material', cats: GLASS.concat(METAL), map: { rho: 'rho', E: 'E', nu: 'nu' } },
    { id: 'rho', label: 'Density', q: 'dens', def: 2530 }, { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 90.6 * GPa }, { id: 'nu', label: 'Poisson ratio', q: 'none', def: 0.24 },
    { id: 'h', label: 'Thickness', q: 'len', def: 1 / 6, note: 'for the sag scaling' },
    { h: 'Reference mirror (Eq. 5.4)' }, { id: 'yRef', label: 'Its self-weight sag', q: 'slen', def: 0.05e-6, note: '0 = skip the scaling' }, { id: 'DRef', label: 'Its diameter', q: 'len', def: 0.5 },
    { id: 'hRef', label: 'Its thickness', q: 'len', def: 0.5 / 6 }, { mat: 'rf', label: 'Its material', cats: GLASS.concat(METAL), map: { rhoRef: 'rho', ERef: 'E', nuRef: 'nu' } },
    { id: 'rhoRef', label: 'Its density', q: 'dens', def: 2530 }, { id: 'ERef', label: 'Its Young\'s modulus', q: 'mod', def: 90.6 * GPa }, { id: 'nuRef', label: 'Its Poisson ratio', q: 'none', def: 0.24 }],
  example: { label: 'Table 2.6, tapered back', vals: { cls: 'contour', D: 18.2 * IN, mKnown: 36.3 * LB, rho: 2205 }, book: [['Pearson ratio', 8.9, 'none']] },
  compute: v => {
    if (!(v.D > 0 && v.rho > 0)) return { error: 'Diameter and density must be positive.' };
    const r = OMC.mirrorScaling(v), A = Math.PI * v.D ** 2 / 4;
    if (v.mKnown > 0) { const V = v.mKnown / v.rho, P = OMC.pearson(A, V); Object.assign(r, { V, P, light: P > 7, tEq: V / A }); }
    return { ...r, mUse: v.mKnown > 0 ? v.mKnown : r.m };
  },
  hero: (r, v) => [v.mKnown > 0 ? 'Mass (as entered)' : 'Mass from the fit', r.mUse, 'mass'],
  results: r => [['Mass from the fit for this type', r.m, 'mass'], ['Volume', r.V, 'vol'], ['Equivalent solid thickness', r.tEq, 'len'], ['Pearson\'s ratio A^1.5 / V', r.P, 'none', '', r.light ? 'good' : ''],
    ...(r.y ? [['Scaled self-weight sag (Eq. 5.4)', r.y, 'slen'], ['Natural frequency from that sag', r.fn, 'hz'], ['Natural frequency of the reference', r.fnRef, 'hz']] : [])],
  flags: r => [r.light ? ['Pearson\'s ratio is above 7: lightweight by his definition.', true] : ['Pearson\'s ratio is 7 or less: not lightweight by his definition.', false],
    ['The fits average very different designs; expect a factor of two either way. A solid mirror\'s mount weighs about as much as the mirror (Vukobratovich).', true]],
  draw(W, H, v, r) {
    const short = { solid: 'Solid, 6:1', conv: 'Conventional lightweight', lw: 'All lightweight', struct: 'Structured (cored)', contour: 'Contoured back', ultra: 'Ultra-lightweight', be: 'Beryllium' };
    return hbars(W, H, r.all.map(([k, m]) => [short[k], m, k === v.cls]), 'mass');
  },
  method: ['W = k·D^n with W in kg and D in m: solid 246·D^2.92, conventional lightweight 120·D^2.82, all lightweight 82·D^2.95, structured 68·D^2.90, contoured 106·D^2.71, ultra-lightweight 53·D^2.67, beryllium 26·D^2.31 (Eqs. 2.82–2.93)',
    'Pearson: (face area)^1.5 / volume > 7 means lightweight (Sec. 2.9)', 'Δy = Δy_ref·(d/d_ref)²·[(d/h)/(d/h)_ref]²·(ρ/ρ_ref)·[(1 − ν²)/(1 − ν_ref²)]·(E_ref/E) (Eq. 5.4)', 'fn ≈ (1/2π)·√(g/Δy) (Vol. 2 Eq. 1.16, Sec. 1.7.1)'],
  notes: ['Valente (1990) fitted 13 solid and 48 lightweight mirrors; the beryllium and ultra-lightweight fits rest on few designs.', 'Eq. 5.4 assumes the same support geometry, scaled with the mirror.', 'Table 2.6 lists Pearson ratios for contoured backs: flat back 4.9, concentric meniscus 5.3, tapered back 8.9, single arch 15.8.'] },

{ id: 'dlsize', group: 'Large mirrors', title: 'Largest diffraction-limited mirror', ref: 'Vol. 2 Sec. 2.2.1, Eqs. 2.4–2.5, Design Example 2.1',
  intro: 'The diameter at which a solid mirror of a given aspect ratio sags past the diffraction limit under its own weight, and the Danjon–Couder rigidity limit.',
  inputs: [{ mat: 'gl', label: 'Mirror material', cats: GLASS.concat(METAL), map: { E: 'E', nu: 'nu', rho: 'rho' } },
    { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 68.2 * GPa }, { id: 'nu', label: 'Poisson ratio', q: 'none', def: 0.332 }, { id: 'rho', label: 'Density', q: 'dens', def: 2680 },
    { h: 'Mirror' }, { id: 'zeta', label: 'Aspect ratio D/h', q: 'none', def: 8 }, { id: 'Dact', label: 'Your diameter', q: 'len', def: 0.4, note: 'for the check' },
    { h: 'Criterion' }, { id: 'lam', label: 'Wavelength', q: 'slen', def: 1e-6 }, { id: 'wf', label: 'Allowed wavefront p-v', q: 'waves', def: 0.25, note: 'λ/4 (Rayleigh); the surface gets half' }],
  example: { label: 'Design Example 2.1', vals: { E: 68.2e9, nu: 0.33, rho: 390e-9 * 68.2e9 / G0, zeta: 8, lam: 1e-6, wf: 0.25 }, book: [['limiting diameter', 0.53, 'len']] },
  compute: v => {
    if (!(v.E > 0 && v.rho > 0 && v.zeta > 0 && v.wf > 0)) return { error: 'Modulus, density, aspect ratio and the allowance must be positive.' };
    const dPV = v.wf * v.lam / 2, r = OMC.dlMirror({ ...v, dPV });
    return { ...r, dPV, sagAct: r.sag(v.Dact) };
  },
  hero: r => ['Largest diffraction-limited diameter', r.Dmax, 'len'],
  results: (r, v) => [['Allowed surface sag p-v', r.dPV, 'slen'], ['Weight density / modulus ρg/E', r.sw * 1e9, 'none', '×10⁻⁹ /m'], ['Thickness at that diameter', r.Dmax / v.zeta, 'len'],
    ['Danjon–Couder rigid limit, D⁴/h² < 5 m² (glass)', r.Drigid, 'len'], ['Sag of your mirror (Eq. 2.4)', r.sagAct, 'slen', '', r.sagAct > r.dPV ? 'bad' : 'good'], ['Your mirror, waves of surface sag', r.sagAct / v.lam, 'waves']],
  flags: (r, v) => [v.Dact > r.Dmax ? ['Your mirror is past the limit: it needs a multi-point support (see Number of support points) or a lower aspect ratio.', false] : ['Your mirror counts as small: a simple mount holds its figure.', true]],
  draw(W, H, v, r) {
    const names = ['Beryllium I-70H', 'AlBeMet 162', 'Silicon', 'Zerodur', 'Aluminum 6061-T6', 'Fused silica 7940', 'ULE 7971', 'Pyrex 7740'];
    const items = names.map(n => MATERIALS.find(m => m.name === n)).filter(Boolean).map(m => [m.name, OMC.dlMirror({ E: m.E * 1e9, nu: m.nu, rho: m.rho * 1000, zeta: v.zeta, dPV: r.dPV }).Dmax, false]);
    return hbars(W, H, [['This material', r.Dmax, true], ...items], 'len', ['your D', v.Dact]);
  },
  method: ['δ_PV ≈ 0.02·(ρg/E)·(1 − ν²)·ζ²·D² (Eq. 2.4)', 'D_max = √[δ_PV / (0.02·(ρg/E)·(1 − ν²)·ζ²)]', 'Surface allowance = half the wavefront allowance (λ/4 wavefront → λ/8 surface)', 'Danjon and Couder: rigid when D⁴/h² < 5 m², i.e. D < √5/ζ in m'],
  notes: ['For 6:1 borosilicate in visible light (λ/8 at 560 nm = 70 nm), Eq. 2.5 gives 0.58 m and Danjon–Couder 0.37 m; the book takes about 0.5 m as the change from small to large mirrors.', 'Eq. 2.4 is for a solid mirror on a simple support; ρ/E there is weight density over modulus, in 1/m.'] },

{ id: 'mtherm', group: 'Large mirrors', title: 'Mirror thermal distortion', ref: 'Vol. 2 Eqs. 1.35–1.50, Table 1.7, Design Examples 1.8–1.10',
  intro: 'Spherical aberration and focus shift from an axial temperature gradient, sag from CTE inhomogeneity, and how long the mirror takes to settle.',
  inputs: [{ mat: 'gl', label: 'Mirror material', cats: GLASS.concat(METAL), map: { a: 'a', k: 'k', rho: 'rho' } },
    { h: 'Mirror' }, { id: 'D', label: 'Diameter', q: 'len', def: 2.5 }, { id: 'h0', label: 'Axial thickness', q: 'len', def: 0.3 }, { id: 'R', label: 'Surface radius of curvature', q: 'len', def: 25, note: '0 = flat' },
    { h: 'Temperatures' }, { id: 'dTz', label: 'Front-to-back difference ΔT_Z', q: 'dtemp', def: 10 }, { id: 'dT0', label: 'Uniform (soak) change', q: 'dtemp', def: 0 },
    { h: 'Material' }, { id: 'a', label: 'CTE', q: 'cte', def: 7.1 * ppm }, { id: 'dA', label: 'CTE variation through the thickness', q: 'cte', def: 0, note: 'Table 1.7; about 5 % of the CTE' },
    { id: 'k', label: 'Thermal conductivity', q: 'cond', def: 1.11 }, { id: 'rho', label: 'Density', q: 'dens', def: 2510 }, { id: 'cp', label: 'Specific heat', q: 'cp', def: 858 },
    { id: 'lam', label: 'Wavelength', q: 'slen', def: 0.546e-6 }],
  example: { label: 'Design Example 1.10', vals: { D: 2.5, h0: 0.3, R: 25, dTz: 10, dT0: 0, a: 7.1 * ppm, dA: 0, k: 1.11, rho: 2510, cp: 858, lam: 0.546e-6 }, book: [['time constant', 4.915 * 3600, 'time'], ['spherical (surface)', 0.114e-6, 'slen']] },
  compute: v => OMC.thermalMirror(v),
  hero: r => ['Spherical aberration (surface)', r.sph, 'slen'],
  results: (r, v) => [['Spherical, wavefront waves', 2 * r.sph / v.lam, 'waves'], ['Focus shift (surface)', r.focus, 'slen'], ['Sag from CTE inhomogeneity (Eq. 1.47)', r.aniso, 'slen'],
    ['Thermal diffusivity', r.Dth * 1e6, 'none', 'mm²/s'], ['Thermal time constant τ', r.tau, 'time'], ['To within 1 % of equilibrium (4.6τ)', r.t99, 'time']],
  flags: (r, v) => [2 * r.sph / v.lam > 0.25 ? ['Wavefront spherical aberration exceeds a quarter wave: wait several time constants or use a lower-CTE material.', false] : ['Wavefront spherical aberration is within a quarter wave.', true]],
  draw(W, H, v, r) {
    const T = r.tau / 3600, pts = range(0, 6 * T, 60).map(t => [t, 1 - Math.exp(-t / T)]);
    return curve(W, H, pts, { xl: 'time (h)', yl: 'interior / surface temperature change', mark: [4.605 * T, 0.99, '1 % left'] });
  },
  method: ['T = C0 + C1x + C2y + C3z, C3 = ΔT_Z/h0 (Eqs. 1.35–1.38)', 'Spherical αC3r⁴/(8R²); focus (αr²/2)·(C3h0/R − C3 + C0/R) (Eq. 1.39)', 'δ ≈ r²·Δα_Z·ΔT/(2h0) (Eq. 1.47)', 'Diffusivity D = k/(ρc_p), τ = h0²/(π²·D) (Eqs. 1.48–1.49); T_i = T_S[1 − exp(−t/τ)] (Eq. 1.50)'],
  notes: ['Design Example 1.8 puts r in place of h0 in the focus term; with h0 its focus shift is −9.2 µm rather than −8.5 µm. Design Examples 1.8 and 1.9 are reproduced by the tests.', 'Radial gradients (C1, C2) add coma and tilt; they are not included.'] },

{ id: 'balljoint', group: 'Large mirrors', title: 'Ball-and-socket breakaway moment', ref: 'Vol. 2 Sec. 5.3, Eq. 5.3, Design Example 5.1',
  intro: 'Friction moment a ball-and-socket defining point puts into a mirror, and the largest ball that keeps it under the moment the mirror can accept.',
  inputs: [{ id: 'MB', label: 'Allowable moment', q: 'torque', def: 75e-3 }, { id: 'F', label: 'Axial load on the joint', q: 'force', def: 2.6 * OMC.G0 },
    { id: 'mu', label: 'Static friction μ', q: 'none', def: 1, note: 'often near 1 in practice' }, { id: 'th', label: 'Socket half angle θ', q: 'ang', def: 50 * D2R },
    { id: 'phi', label: 'Angle between socket axis and vertical φ', q: 'ang', def: 90 * D2R }, { id: 'R', label: 'Chosen ball radius', q: 'len', def: 3 * mm }],
  example: { label: 'Design Example 5.1', vals: { MB: 75e-3, F: 2.6 * 9.807, mu: 1, th: 50 * D2R, phi: 90 * D2R }, book: [['largest ball radius', 3.5 * mm, 'len']] },
  compute: v => ({ Rmax: OMC.ballRadius(v), M: OMC.ballJoint(v).M }),
  hero: r => ['Largest ball radius', r.Rmax, 'len'],
  results: (r, v) => [['Moment with the chosen ball', r.M, 'torque', '', r.M > v.MB ? 'bad' : 'good'], ['Margin on the allowable', v.MB / r.M, 'none']],
  flags: (r, v) => [r.M > v.MB ? ['The chosen ball is too big: its friction moment exceeds the allowable.', false] : ['The chosen ball keeps the moment under the allowable.', true]],
  draw(W, H, v) {
    const pts = range(0, 90, 60).map(a => [a, toDisp(OMC.ballJoint({ ...v, phi: a * D2R }).M, 'torque')]);
    return curve(W, H, pts, { xl: 'angle φ between socket axis and vertical (°)', yl: `friction moment (${U('torque')[0]})`, limit: ['allowable', toDisp(v.MB, 'torque')], mark: [v.phi / D2R, toDisp(OMC.ballJoint(v).M, 'torque'), 'this case'] });
  },
  method: ['M_B(φ) = μ·F_A·R·cot θ·sin φ (Eq. 5.3)', 'R_max = M_B·tan θ/(μ·F_A·sin φ)'],
  notes: ['Dust shields on commercial ball joints and rod ends add friction and hysteresis; Sec. 5.3 suggests removing them or using unshielded bearings.'] },

{ id: 'handling', group: 'Large mirrors', title: 'Lifting stress', ref: 'Vol. 2 Sec. 5.8, Eqs. 5.12–5.13, Table 5.5, Design Examples 5.2–5.3',
  intro: 'Bending stress in a large mirror lifted by a plug in its central hole or by a ring at its edge, against the handling stresses observatories allow.',
  inputs: [{ mat: 'mh', label: 'Mirror material', cats: GLASS, map: { rho: 'rho' } },
    { id: 'type', label: 'Lifted by', type: 'select', def: 'plug', opts: [['plug', 'Plug in the central hole (Eq. 5.12)'], ['edge', 'Ring at the edge (Eq. 5.13)']] },
    { id: 'd', label: 'Mirror diameter d', q: 'len', def: 4000 * mm }, { id: 'd0', label: 'Central hole diameter d0', q: 'len', def: 1300 * mm }, { id: 'h', label: 'Thickness h', q: 'len', def: 570 * mm },
    { id: 'rho', label: 'Density', q: 'dens', def: 2200 }, { id: 'allow', label: 'Allowable handling stress', q: 'stress', def: 1 * MPa, note: 'Table 5.5: 0.7 to 5 MPa' }],
  example: { label: 'Design Example 5.3', vals: { type: 'plug', d: 8, d0: 1, h: 8 / 47, rho: 2530 }, book: [['lifting stress', 15.8 * MPa, 'stress']] },
  compute: v => OMC.handling(v),
  hero: r => ['Maximum bending stress', r.s, 'stress'],
  results: (r, v) => [['Hole ratio d0/d', r.k, 'none'], ['Mirror mass', r.mass, 'mass'], ['Safety factor on the allowable', v.allow / r.s, 'none', '', r.s > v.allow ? 'bad' : 'good']],
  flags: (r, v) => [r.s > v.allow ? ['Lifting stress exceeds the allowable: lift at the edge or with a distributed fixture.', false] : ['Within the allowable handling stress.', true],
    ...(!r.inRange ? [['d0/d is outside the 0.1–0.8 fit range of the equation.', false]] : [])],
  draw(W, H, v, r) {
    const pts = range(0.1, 0.8, 50).map(k => [k, toDisp(OMC.handling({ ...v, d0: k * v.d }).s, 'stress')]);
    return curve(W, H, pts, { xl: 'central hole ratio d0/d', yl: `lifting stress (${U('stress')[0]})`, limit: ['allowable', toDisp(v.allow, 'stress')], mark: [r.k, toDisp(r.s, 'stress'), 'this mirror'] });
  },
  method: ['Plug: σ = 2.58·exp(−3.35·d0/d)·ρg·d·(d/h), 0.1 ≤ d0/d ≤ 0.8 (Eq. 5.12)', 'Edge ring: σ = [0.647 − 0.467·(d0/d) − 0.201·(d0/d)²]·ρg·d·(d/h) (Eq. 5.13)', 'Both are empirical fits to plate theory for ν = 0.3'],
  notes: ['Design Example 5.3 takes d = 8 m for the 8.2 m VLT mirror; with 8.2 m the stress is 16.6 MPa.', 'Design Example 5.2 (Mayall, 4 m fused silica) gives 526 kPa, which this calculator reproduces with its default inputs.'] },

{ id: 'dof', group: 'Flexures', title: 'Constraint counter', ref: 'Vol. 1 Sec. 10.2, Table 10.1',
  intro: 'Counts the degrees of freedom a set of struts, leaf springs and ball or cylinder contacts removes from a rigid body, and whether it is under- or over-constrained.',
  inputs: [{ h: 'Elements (constraints each)' }, ...OMC.DOFELEMENTS.map(([k, c, name]) => ({ id: k, label: `${name} (${c})`, q: 'none', def: { scone: 1, sv: 1, sflat: 1 }[k] || 0 })),
    { h: 'Intent' }, { id: 'free', label: 'DOFs meant to stay free', q: 'none', def: 0, note: '1 for a pivot or a slide' }],
  example: { label: 'Cross-spring flex pivot of Fig. 10.30', src: 'Sec. 10.2.6, three leaf springs for one free rotation', vals: { strut: 0, leaf: 3, folded: 0, cls: 0, sflat: 0, sv: 0, scone: 0, cflat: 0, cv: 0, free: 1 }, book: [['overdetermined by', 4, 'none']] },
  compute: v => OMC.dofCount(v),
  hero: r => ['Constraints', r.C, 'none'],
  results: r => [['Constraints wanted (6 − free)', r.want, 'none'], ['Over-constrained by', r.over, 'none', '', r.over ? 'bad' : 'good'], ['Under-constrained by', r.under, 'none', '', r.under ? 'bad' : 'good'], ['DOFs the body keeps', r.free, 'none']],
  flags: r => [r.over ? [`Over-constrained by ${r.over}: the elements fight each other through tolerances and temperature unless made very accurately (Sec. 10.2.1).`, false]
    : r.under ? [`${r.under} more DOF free than intended: the body can still move that way.`, false] : ['Exactly constrained (statically determined), by count.', true],
    ['A count cannot tell when two constraints act on the same DOF, such as parallel struts. Check the direction of each one.', true]],
  draw(W, H, v, r) {
    const items = OMC.DOFELEMENTS.filter(([k]) => v[k] > 0).map(([k, c, name]) => [`${Math.round(v[k])} × ${name}`, c * Math.round(v[k]), true]);
    if (items.length > 1) items.push(['Total', r.C, false]);
    return items.length ? hbars(W, H, items, 'none', [`${r.want} needed`, r.want]) : '';
  },
  method: ['Constraints: strut 1, leaf spring 3, folded leaf spring 1, constricted leaf spring 2 (Sec. 10.2); sphere on a flat 1, in a V-groove 2, in a cone 3; cylinder on a flat 2, in a V-groove 3 (Table 10.1)', 'A rigid body has six DOFs; over-constraint = Σ − (6 − free)'],
  notes: ['Kelvin clamp: cone + V-groove + flat = 6. Maxwell clamp: three V-grooves = 6 (Sec. 10.4).', 'The book\'s cross-spring pivot with leaf springs is (3 × 3) − 5 = 4 times overdetermined; whether that matters depends on the tolerances.'] },
{ id: 'strut', group: 'Flexures', title: 'Strut stiffness', ref: 'Vol. 1 Eqs. 10.1–10.5, Design Examples 10.2–10.4',
  intro: 'Axial and lateral stiffness of a plain rod, a stepped rod, or a rod with thin blade flexures at its ends.',
  inputs: [{ id: 'type', label: 'Strut', type: 'select', def: 'rod', opts: [['rod', 'Plain rod'], ['stepped', 'Stepped rod (1:5:1)'], ['blade', 'Blade-flexure ends (1:5:1)']] },
    { mat: 'mt', label: 'Material', cats: METAL, map: { E: 'E' } },
    { h: 'Geometry' }, { id: 'L', label: 'Length', q: 'len', def: 50 * mm }, { id: 'd', label: 'End diameter d', q: 'len', def: 2 * mm, note: 'rod diameter for a plain rod' },
    { id: 'Dc', label: 'Centre diameter', q: 'len', def: 10 * mm, show: v => v.type !== 'rod' }, { id: 'bw', label: 'Blade width', q: 'len', def: 6 * mm, show: v => v.type === 'blade', note: 'blade area = end-rod area' },
    { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 70 * GPa }],
  example: { label: 'Design Example 10.2', vals: { type: 'rod', L: 50 * mm, d: 2 * mm, E: 70 * GPa }, book: [['tensile stiffness', 4.399e6, 'stiff'], ['bending stiffness', 1.32e3, 'stiff']] },
  compute: v => OMC.strut(v),
  hero: r => ['Axial stiffness', r.Ct, 'stiff'],
  results: r => [['Lateral (bending) stiffness, end loaded', r.Cb, 'stiff'], ['Axial / lateral ratio', r.ratio, 'none'], ...(r.h != null ? [['Blade thickness', r.h, 'len']] : [])],
  flags: r => [[r.ratio > 1000 ? 'Good decoupling: the strut constrains one direction only.' : 'Axial and lateral stiffness are close: the strut constrains more than one direction.', r.ratio > 1000]],
  draw(W, H, v, r) {
    const e = v.type === 'blade' ? r.h : v.d, segs = v.type === 'rod' ? [[0, v.L, v.d]] : [[0, v.L / 7, e], [v.L / 7, 6 * v.L / 7, v.Dc], [6 * v.L / 7, v.L, e]];
    const sx = (W - 80) / v.L, maxd = Math.max(...segs.map(s => s[2])), sy = Math.min(sx, (H - 90) / maxd), cy = H / 2 - 10, x0 = 40;
    let s = `<rect x="${x0 - 14}" y="${cy - maxd * sy / 2 - 16}" width="14" height="${maxd * sy + 32}" fill="var(--text-3)"/>`;
    for (const [a, b, d] of segs) s += `<rect x="${x0 + a * sx}" y="${cy - d * sy / 2}" width="${(b - a) * sx}" height="${Math.max(1.5, d * sy)}" fill="var(--glass)" stroke="var(--text)" stroke-width="2"/>`;
    return s + `<text x="${W / 2}" y="${H - 14}" text-anchor="middle">L = ${esc(fq(v.L, 'len', 4))}${sy < sx * 0.99 ? ` · heights ×${nf(sx / sy, 2)} smaller than drawn` : ''}</text>`;
  },
  method: ['Axial: C_t = 1 / Σ(L_i / (E·A_i)) (Eqs. 10.1, 10.5)', 'Lateral: tip load on a cantilever, δ = ∫(L − x)² / (E·I(x)) dx over the sections; plain rod C_b = 3E·I/L³ (Eq. 10.2a)', 'Blade ends: thickness h = (πd²/4)/b_w, bending about the thin axis'],
  notes: ['Design Examples 10.3 and 10.4 approximate the bending of the stepped strut with a (7/6)³ factor, and 10.4 has a typo in h; this calculator integrates the sections exactly.'] },

{ id: 'hinge', group: 'Flexures', title: 'Two-hole flexure hinge', ref: 'Vol. 1 Eqs. 10.12–10.19, Design Example 10.5',
  intro: 'Stiffness, torque and stress of an elastic hinge cut by two drilled holes that leave a thin bridge between them.',
  inputs: [{ mat: 'mt', label: 'Material', cats: METAL, map: { E: 'E', Sy: 'S' } },
    { h: 'Geometry' }, { id: 'D1', label: 'Hole diameter D1', q: 'len', def: 10 * mm }, { id: 'D2', label: 'Hole diameter D2', q: 'len', def: 10 * mm },
    { id: 'h', label: 'Bridge thickness h', q: 'len', def: 0.4 * mm }, { id: 't', label: 'Hinge width (plate thickness)', q: 'len', def: 50 * mm },
    { h: 'Material and motion' }, { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 70 * GPa }, { id: 'Sy', label: 'Yield stress', q: 'stress', def: 276 * MPa }, { id: 'psi', label: 'Rotation ψ', q: 'ang', def: 1 * D2R }],
  example: { label: 'Design Example 10.5', vals: { D1: 10 * mm, D2: 10 * mm, h: 0.4 * mm, t: 50 * mm, E: 70 * GPa, Sy: 276 * MPa, psi: 1 * D2R }, book: [['torque', 0.183, 'torque'], ['stress', 142 * MPa, 'stress'], ['C_X', 3.4e8, 'stiff']] },
  compute: v => OMC.cls(v),
  hero: r => ['Torque for the rotation', r.T, 'torque'],
  results: (r, v) => [['Bending stress at the rotation', r.s, 'stress', '', r.s > v.Sy ? 'bad' : 'good'], ['Largest rotation before yield', v.psi * v.Sy / r.s, 'ang'], ['Rotational stiffness k_ψ', r.kpsi, 'rstiff'],
    ['Axial stiffness C_x', r.Cx, 'stiff'], ['Shear stiffness C_z', r.Cz, 'stiff'], ['Rotational stiffness about x', r.ktheta, 'rstiff'], ['Rotational stiffness about z', r.kphi, 'rstiff']],
  flags: (r, v) => [r.s > v.Sy ? ['The hinge yields at this rotation: use a thinner bridge or larger holes.', false] : ['Below yield. For many cycles keep the stress under the fatigue limit, not the yield.', true]],
  draw(W, H, v, r) {
    const R1 = v.D1 / 2, R2 = v.D2 / 2, span = v.D1 + v.D2 + v.h, Hh = Math.max(v.D1, v.D2) * 1.5, k = Math.min((W - 60) / (span * 1.3), (H - 60) / Hh), cx = W / 2, cy = H / 2 - 8;
    return `<rect x="${cx - span * 0.65 * k}" y="${cy - Hh / 2 * k}" width="${span * 1.3 * k}" height="${Hh * k}" fill="var(--surface-2)" stroke="var(--text)" stroke-width="2"/>` +
      `<circle cx="${cx - (v.h / 2 + R1) * k}" cy="${cy}" r="${R1 * k}" fill="var(--surface)" stroke="var(--text)" stroke-width="2"/><circle cx="${cx + (v.h / 2 + R2) * k}" cy="${cy}" r="${R2 * k}" fill="var(--surface)" stroke="var(--text)" stroke-width="2"/>` +
      `<rect x="${cx - Math.max(1.5, v.h * k / 2)}" y="${cy - Math.min(R1, R2) * 0.35 * k}" width="${Math.max(3, v.h * k)}" height="${Math.min(R1, R2) * 0.7 * k}" fill="var(--accent)"/>` +
      `<text x="${cx}" y="${cy + Hh / 2 * k + 20}" text-anchor="middle">bridge h = ${esc(fq(v.h, 'len', 3))}</text>`;
  },
  method: ['D = 2/(1/D1 + 1/D2), r = √(h/D)', 'C_x = 0.48·r·E·t (Eq. 10.13); C_z = 0.56·r·E·t / (1.2 + D/h) (Eq. 10.14)', 'k_ψ = 0.093·r·E·t·h², T = k_ψ·ψ (Eqs. 10.15–10.16); σ = 0.58·ψ·E·r (Eq. 10.17)', 'k_θ = C_x·t²/12, k_φ = C_z·t²/12 (Eqs. 10.18–10.19)'],
  notes: ['Equations from Design Example 10.5; they assume h much smaller than D.'] },

{ id: 'leaf', group: 'Flexures', title: 'Leaf and folded leaf spring', ref: 'Vol. 1 Eqs. 10.6–10.11, 10.21–10.27, Design Example 10.6',
  intro: 'In-plane stiffness of a leaf spring including shear, its stresses under load, and the folded-leaf alternative to a strut.',
  inputs: [{ mat: 'mt', label: 'Material', cats: METAL, map: { E: 'E', nu: 'nu', Sy: 'S' } },
    { h: 'Leaf' }, { id: 'L', label: 'Length L (along the load)', q: 'len', def: 20 * mm }, { id: 'b', label: 'Width b (in the stiff plane)', q: 'len', def: 40 * mm }, { id: 't', label: 'Thickness t', q: 'len', def: 0.5 * mm },
    { h: 'Material and load' }, { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 70 * GPa }, { id: 'nu', label: 'Poisson ratio', q: 'none', def: 0.33 }, { id: 'Sy', label: 'Yield stress', q: 'stress', def: 276 * MPa },
    { id: 'F', label: 'In-plane force', q: 'force', def: 100 }],
  example: { label: 'Design Example 10.6', vals: { L: 20 * mm, b: 40 * mm, t: 0.5 * mm, E: 70 * GPa, nu: 0.3 }, book: [['area ratio for b = 2L', 3.6, 'none']] },
  compute: v => OMC.leaf(v),
  hero: r => ['In-plane stiffness (bending + shear)', r.Cs, 'stiff'],
  results: (r, v) => [['Axial stiffness along L', r.Ct, 'stiff'], ['Folded leaf in-plane stiffness', r.Cf, 'stiff'], ['Out-of-plane stiffness', r.Cout, 'stiff'],
    ['Bending share of the in-plane compliance', r.bendShare, 'pct'], ['Length where bending equals shear', r.Lcrit, 'len'],
    ['Shear stress at the force', r.tau, 'stress'], ['In-plane bending stress at the force', r.sigma, 'stress', '', r.sigma > v.Sy ? 'bad' : 'good'],
    ['Bending stress if the force acts out of plane', r.sigmaOut, 'stress', '', r.sigmaOut > v.Sy ? 'bad' : ''], ['Strut / folded leaf material ratio for equal stiffness', r.areaRatio, 'none']],
  flags: (r, v) => [r.sigma > v.Sy ? ['The in-plane bending stress exceeds yield at this force.', false] : [v.L < r.Lcrit ? 'Short leaf: shear dominates the in-plane compliance, so plain beam formulas overestimate the stiffness.' : 'Bending dominates the in-plane compliance.', true]],
  draw(W, H, v, r) {
    const pts = range(0.1, 5, 60).map(q => [q, OMC.leaf({ ...v, L: q * v.b }).bendShare * 100]);
    return curve(W, H, pts, { xl: 'length / width L/b', yl: 'bending share of compliance (%)', mark: [v.L / v.b, r.bendShare * 100, 'this leaf'] });
  },
  method: ['Bending f_b = L³/(3E·I), I = t·b³/12; shear f_s = L/(G·b·t) (Eqs. 10.6–10.7); C = 1/(f_b + f_s)', 'Bending equals shear at L = b·√((1 + ν)/2) (Eq. 10.9)',
    'τ = F/(b·t), σ = 6F·L/(t·b²) (Eqs. 10.10–10.11)', 'Folded leaf: two leaves in series, C_f = 1/(2(f_b + f_s)) (Eq. 10.21); material ratio 8(L/b)²·[2(L/b)² + 1 + ν] (Eq. 10.26)'],
  notes: ['Design Example 10.6 finds that a folded leaf with b = 2L needs 3.6 times the material of a strut of equal stiffness.'] },

{ id: 'barrel', group: 'Structures and athermalization', title: 'Lens barrel', ref: 'Vol. 2 Eqs. 7.2–7.3, 7.12–7.15, Design Examples 7.1–7.2',
  intro: 'Wall thickness, droop with shear, self-weight sag, mass and natural frequency of a thin-walled barrel cantilevered from its mount.',
  inputs: [{ mat: 'mt', label: 'Barrel material', cats: METAL, map: { E: 'E', nu: 'nu', rho: 'rho' } },
    { h: 'Load and geometry' }, { id: 'm', label: 'Load mass (lens and cell)', q: 'mass', def: 0.3 }, { id: 'L', label: 'Distance from the mount to the load', q: 'len', def: 180 * mm },
    { id: 'R', label: 'Barrel radius', q: 'len', def: 30 * mm }, { id: 't', label: 'Wall thickness', q: 'len', def: 0.9 * mm }, { id: 'delta', label: 'Allowable decentre', q: 'slen', def: 25e-6 },
    { h: 'Material' }, { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 69 * GPa }, { id: 'nu', label: 'Poisson ratio', q: 'none', def: 0.33 }, { id: 'rho', label: 'Density', q: 'dens', def: 2700 }],
  example: { label: 'Design Examples 7.1 and 7.2', vals: { m: 0.3, L: 180 * mm, R: 30 * mm, t: 0.9 * mm, delta: 25e-6, E: 69 * GPa, nu: 0.33, rho: 2700 }, book: [['wall for 25 µm', 39e-6, 'slen'], ['decentre with shear', 1.3e-6, 'slen'], ['frequency', 437, 'hz']] },
  compute: v => OMC.barrel(v),
  hero: r => ['Decentre of the load, with shear', r.dBS, 'slen'],
  results: (r, v) => [['Wall for the allowable decentre (bending)', r.tReq, 'slen'], ['Bending only', r.dB, 'slen'], ['With shear (Eq. 7.12)', r.dBS, 'slen', '', r.dTot > v.delta ? 'bad' : 'good'], ['Shear share', r.shearShare, 'pct'],
    ['Barrel self-weight sag (Eq. 7.14)', r.dG, 'slen'], ['Total', r.dTot, 'slen'], ['Natural frequency, load only (Eq. 7.15)', r.fn, 'hz'], ['Natural frequency, with barrel sag', r.fnTot, 'hz'], ['Barrel mass', r.mass, 'mass']],
  flags: (r, v) => [r.dTot > v.delta ? ['The decentre exceeds the allowable: thicken the wall, enlarge the radius or support the barrel nearer the load.', false] : ['Within the allowable. The practical wall is usually set by stock tubing, not by stiffness.', true]],
  draw(W, H, v, r) {
    const pts = range(v.t * 0.2, v.t * 5, 50, true).map(t => [toDisp(t, 'len'), toDisp(OMC.barrel({ ...v, t }).dTot, 'slen')]);
    return curve(W, H, pts, { logx: true, logy: true, xl: `wall thickness (${U('len')[0]})`, yl: `decentre (${U('slen')[0]})`, limit: ['allowable', toDisp(v.delta, 'slen')], mark: [toDisp(v.t, 'len'), toDisp(r.dTot, 'slen'), 'this wall'] });
  },
  method: ['Bending: δ = W·L³/(3π·E·R³·t), t = W·L³/(3π·E·R³·δ) (Eqs. 7.2–7.3)', 'With shear: δ = W·L/(π·R·t·E)·[(4 + ν)/2 + (L/R)²/3] (Eq. 7.12)', 'Own weight: δ_G = (ρg/4E)·(L/R)²·L² (Eq. 7.14); f_n = (1/2π)·√(g/δ) (Eq. 7.15)'],
  notes: ['Shear matters for short barrels: it equals bending at L/D ≈ 1.4 and is under 10 % above L/D ≈ 4.'] },

{ id: 'athermal', group: 'Structures and athermalization', title: 'Thermal defocus and athermal mount', ref: 'Vol. 2 Eqs. 7.24–7.31, Design Examples 7.4–7.5',
  intro: 'Focus shift of a thin lens or doublet in a barrel over temperature, and the two-material spacer lengths that cancel it.',
  inputs: [{ id: 'type', label: 'Lens', type: 'select', def: 'single', opts: [['single', 'Thin singlet'], ['doublet', 'Thin doublet']] },
    { h: 'Optics' }, { id: 'f1', label: 'Focal length (element 1)', q: 'len', def: 100 * mm }, { id: 'f2', label: 'Focal length, element 2', q: 'len', def: -150 * mm, show: v => v.type === 'doublet' },
    { id: 'd', label: 'Element separation', q: 'len', def: 0.05 * mm, show: v => v.type === 'doublet' }, { mat: 'g1', src: 'dg', label: 'Glass (Vol. 1 Table 3.11)', map: { dG1: 'dG' }, fc: { dG: 1e-6 } }, { id: 'dG1', label: 'Thermal defocus coefficient δ_G', q: 'cte', def: 4.33 * ppm, note: 'N-BK7: −4.33' },
    { mat: 'g2', src: 'dg', label: 'Glass, element 2', map: { dG2: 'dG' }, fc: { dG: 1e-6 } }, { id: 'dG2', label: 'δ_G, element 2', q: 'cte', def: -3.33 * ppm, show: v => v.type === 'doublet' },
    { h: 'Barrel and temperature' }, { mat: 'm0', label: 'Barrel material', cats: METAL, map: { aM: 'a' } }, { id: 'aM', label: 'Barrel CTE', q: 'cte', def: 23.6 * ppm }, { id: 'dT', label: 'Temperature change', q: 'dtemp', def: 40 },
    { h: 'Two-material athermal mount' }, { mat: 'm1', label: 'Material 1', cats: METAL, map: { a1: 'a' } }, { mat: 'm2', label: 'Material 2', cats: METAL, map: { a2: 'a' } },
    { id: 'a1', label: 'CTE material 1', q: 'cte', def: 1.26 * ppm }, { id: 'a2', label: 'CTE material 2', q: 'cte', def: 23.6 * ppm }],
  example: { label: 'Design Example 7.5', vals: { type: 'doublet', f1: 60 * mm, f2: -150 * mm, d: 0.05 * mm, dG1: -4.33 * ppm, dG2: -3.33 * ppm, aM: 23.6 * ppm, dT: 20, a1: 1.26 * ppm, a2: 23.6 * ppm }, book: [['L1', 128.008 * mm, 'len'], ['L2', -28.008 * mm, 'len']] },
  compute: v => OMC.defocus(v),
  hero: r => ['Defocus in a one-material barrel', r.defocus, 'len'],
  results: r => [['Focal length', r.f, 'len'], ['Lens δ_G (Eq. 7.27)', r.dG, 'cte'], ['Focal length change Δf', r.df, 'len'], ['Barrel length change', r.dL, 'len'], ['Barrel CTE for an athermal one-material barrel', r.dG, 'cte'],
    ...(r.L2 != null ? [['Length of material 1, L1', r.L1, 'len'], ['Length of material 2, L2 (− = re-entrant)', r.L2, 'len']] : [])],
  flags: (r, v) => r.dG < 0 ? [['δ_G is negative: no single positive-CTE barrel is athermal. Use the two-material mount.', false]] : r.L2 != null && r.L2 < 0 ? [['L2 is negative: material 2 runs back toward the lens (re-entrant, Fig. 7.68a).', true]] : [],
  draw(W, H, v, r) {
    if (r.L2 == null) return '';
    const xs = [0, r.L1, r.L1 + r.L2, r.f], lo = Math.min(...xs), hi = Math.max(...xs), k = (W - 80) / (hi - lo || 1), X = z => 40 + (z - lo) * k, y1 = H * 0.38, y2 = H * 0.6;
    return ARROW('at') + `<line x1="${X(0)}" x2="${X(0)}" y1="${H * 0.2}" y2="${H * 0.78}" stroke="var(--text)" stroke-width="3"/><text x="${X(0)}" y="${H * 0.16}" text-anchor="middle">lens</text>` +
      `<rect x="${Math.min(X(0), X(r.L1))}" y="${y1 - 8}" width="${Math.abs(r.L1) * k}" height="16" fill="var(--text)" opacity=".7"/><text x="${(X(0) + X(r.L1)) / 2}" y="${y1 - 14}" text-anchor="middle">L1 = ${esc(fq(r.L1, 'len', 4))}</text>` +
      `<rect x="${Math.min(X(r.L1), X(r.L1 + r.L2))}" y="${y2 - 8}" width="${Math.abs(r.L2) * k}" height="16" fill="var(--accent)"/><text x="${(X(r.L1) + X(r.L1 + r.L2)) / 2}" y="${y2 + 26}" text-anchor="middle">L2 = ${esc(fq(r.L2, 'len', 4))}</text>` +
      `<line x1="${X(r.L1)}" x2="${X(r.L1)}" y1="${y1}" y2="${y2}" stroke="var(--text)" stroke-width="2"/><line x1="${X(r.f)}" x2="${X(r.f)}" y1="${H * 0.2}" y2="${H * 0.78}" stroke="var(--ok)" stroke-width="2" stroke-dasharray="6 4"/><text x="${X(r.f)}" y="${H * 0.86}" text-anchor="middle" fill="var(--ok)">focus</text>`;
  },
  method: ['Δf = δ_G·f·ΔT (Eq. 7.24); doublet δ_G = (f/f1)δ_G1 + (f/f2)δ_G2 (Eq. 7.27)', 'Barrel ΔL = α_M·f·ΔT; defocus = ΔL − Δf', 'Athermal: α1L1 + α2L2 = δ_G·f, L1 + L2 = f, so L2 = f(α1 − δ_G)/(α1 − α2) (Eqs. 7.29–7.31)'],
  notes: ['Design Example 7.4 gives δ_G for BK7 as +4.33 ppm/K; Design Example 7.5 uses −4.33 ppm/K for the same glass. Check the sign convention of your data source.',
    'Design Example 7.4 prints α = 8.5 ppm/K for the stainless barrel but computes with 9.9 ppm/K; the tests use 9.9 and reproduce its 0.0222 mm.', 'Thin-lens model: a thick lens system needs a ray trace at the temperature extremes.'] },

{ id: 'airn', group: 'Structures and athermalization', title: 'Refractive index of air', ref: 'Vol. 2 Sec. 7.5.4, Eqs. 7.21–7.23, Table 7.3',
  intro: 'Index of air and its change with temperature at any wavelength, and a glass\'s catalogue (relative) index turned into the absolute index.',
  inputs: [{ id: 'lam', label: 'Wavelength', q: 'slen', def: 0.55e-6 }, { id: 'T', label: 'Temperature', q: 'temp', def: 20 },
    { h: 'Glass (optional)' }, { mat: 'gl', label: 'Glass', cats: ['Optical glass (Schott)'], map: { nRel: 'nd' } },
    { id: 'nRel', label: 'Index relative to air', q: 'none', def: 1.5168, note: '0 = skip' }, { id: 'dnRel', label: 'dn/dT relative to air', q: 'cte', def: 1.1e-6, note: 'from the glass catalogue' }],
  example: { label: 'Table 7.3, 550 nm at 20 °C', src: 'Table 7.3', vals: { lam: 0.55e-6, T: 20 }, book: [['dn_air/dT', -9.313e-7, 'cte'], ['n_air − 1', 2.732e-4, 'none']] },
  compute: v => v.lam > 0.2e-6 ? OMC.airIndex(v) : { error: 'Wavelength must be above 0.2 µm for the Edlén formula.' },
  hero: r => ['dn_air/dT', r.dn, 'cte'],
  results: (r, v) => [['n_air − 1 at this temperature', r.nm1, 'none'], ['n_air − 1 at 15 °C (Eq. 7.22)', r.n15, 'none'],
    ...(v.nRel > 0 ? [['Absolute index − relative index (Eq. 7.21)', r.nAbs - v.nRel, 'none'], ['Absolute dn/dT of the glass', r.dnAbs, 'cte']] : [])],
  flags: () => [['Air index falls about 0.93 ppm per kelvin; in vacuum a lens sees its absolute index, so use the absolute dn/dT there.', true]],
  draw(W, H, v, r) {
    const pts = range(0.35, 2, 66).map(l => [l, OMC.airIndex({ lam: l * 1e-6, T: v.T }).dn * 1e6]);
    return curve(W, H, pts.map(p => [p[0], -p[1]]), { ylo: 0.85, xl: 'wavelength (µm)', yl: '−dn_air/dT (ppm/K)', mark: [v.lam * 1e6, -r.dn * 1e6, 'this wavelength'] });
  },
  method: ['(n15 − 1)·10⁸ = 6432.8 + 2 949 810/(146 − 1/λ²) + 25 540/(41 − 1/λ²), λ in µm (Eq. 7.22, Edlén)', 'dn_air/dT = −0.003861·(n15 − 1)/(1 + 0.00366·T)², T in °C (Eq. 7.23, Penndorf)',
    'n_T − 1 = (n15 − 1)·(0.003861/0.00366)/(1 + 0.00366·T), the integral of Eq. 7.23', 'n_abs = n_rel·n_air (Eq. 7.21); dn_abs/dT = n_air·dn_rel/dT + n_rel·dn_air/dT'],
  notes: ['Standard pressure is assumed; the book\'s equations carry no pressure or humidity term.', 'The integral reproduces the n_air − 1 column of Table 7.3 to within 0.05 %.'] },
{ id: 'cweight', group: 'Structures and athermalization', title: 'Counterweight compensation', ref: 'Vol. 2 Sec. 7.8 (beam formulas: Roark)',
  intro: 'Counterweight and lever that cancel the gravity droop at the end of a cantilevered telescope tube, at every elevation, in the manner of Fraunhofer\'s Dorpat refractor.',
  inputs: [{ h: 'Tube' }, { mat: 'mt', label: 'Tube material', cats: METAL, map: { E: 'E', rho: 'rho' } }, { id: 'L', label: 'Length from the pivot', q: 'len', def: 1.5 },
    { id: 'R', label: 'Mean radius', q: 'len', def: 100 * mm }, { id: 't', label: 'Wall thickness', q: 'len', def: 3 * mm }, { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 68.2 * GPa }, { id: 'rho', label: 'Density', q: 'dens', def: 2680 },
    { id: 'mTip', label: 'Mass at the free end', q: 'mass', def: 15, note: 'e.g. the objective in its cell' },
    { h: 'Counterweight lever' }, { id: 'a', label: 'Lever pushes the tube at', q: 'len', def: 1.2, note: 'distance from the pivot' }, { id: 'c', label: 'Counterweight arm behind the pivot', q: 'len', def: 0.4 },
    { id: 'el', label: 'Elevation', q: 'ang', def: 0, note: '0 = horizontal' }],
  example: { label: 'Lever at the tip', src: 'Roark: the force that nulls the tip is 3qL/8 + P', vals: { L: 1.5, R: 0.1, t: 0.003, E: 68.2e9, rho: 2680, mTip: 15, a: 1.5, c: 0.4, el: 0 },
    book: [['lever force', 3 / 8 * 2680 * 2 * Math.PI * 0.1 * 0.003 * G0 * 1.5 + 15 * G0, 'force']] },
  compute: v => v.a > 0 && v.a <= v.L && v.c > 0 ? OMC.counterweight(v) : { error: 'The lever must push between the pivot and the end of the tube, and the counterweight arm must be positive.' },
  hero: r => ['Counterweight mass', r.mc, 'mass'],
  results: r => [['Tip droop without compensation', r.tip, 'slen'], ['Lever force on the tube', r.F, 'force'], ['Largest droop left along the tube', r.resid, 'slen'], ['Tube mass', r.mTube, 'mass'], ['Moment left at the pivot', r.Mpivot, 'torque']],
  flags: r => [['Droop and lever force both scale with the cosine of elevation, so one counterweight compensates at every pointing angle (Sec. 7.8).', true],
    r.resid > 0.2 * r.tip ? ['Much droop remains between pivot and tip: move the lever point toward the tip.', false] : ['Lever placement leaves little droop along the tube.', true]],
  draw(W, H, v, r) {
    const P = r.prof.map(p => [toDisp(p[0], 'len'), toDisp(p[1], 'slen'), toDisp(p[2], 'slen')]);
    return lines(W, H, [{ pts: P.map(p => [p[0], p[1]]), label: 'no counterweight', color: 'var(--text-2)', dash: '6 4' }, { pts: P.map(p => [p[0], p[2]]), label: 'compensated' }],
      { xl: `distance from the pivot (${U('len')[0]})`, yl: `droop (${U('slen')[0]})` });
  },
  method: ['Thin-wall tube: I = πR³t, weight per length q = ρ·2πRt·g', 'Cantilever droop: qx²(6L² − 4Lx + x²)/(24EI) + Px²(3L − x)/(6EI) (Roark)', 'Upward lever force F at a: Fx²(3a − x)/(6EI) for x ≤ a, Fa²(3x − a)/(6EI) beyond; F is chosen to null the tip',
    'Counterweight mass = F·a/(g·c); all forces scale with cos(elevation)'],
  notes: ['Sec. 7.8 describes counterweight compensation (Fraunhofer\'s 1824 Dorpat refractor; the Gemini near-infrared spectrograph collimator) without equations; the beam formulas are standard.', 'Sec. 7.9 covers optical compensation instead: pentaprisms and pentamirrors, optical hinges, and lenses turned about their rear nodal point.'] },
{ id: 'truss', group: 'Structures and athermalization', title: 'Athermal truss', ref: 'Vol. 2 Eqs. 7.18–7.19, Design Example 7.3',
  intro: 'Proportions of a two-material triangular truss whose vertex-to-base height grows with temperature at a chosen rate, for example zero or that of the mirror.',
  inputs: [{ mat: 'ms', label: 'Side members', cats: METAL, map: { aL: 'a' } }, { mat: 'mb', label: 'Base member', cats: METAL, map: { aB: 'a' } },
    { h: 'Expansion' }, { id: 'aL', label: 'CTE of the sides α_L', q: 'cte', def: 9.9 * ppm }, { id: 'aB', label: 'CTE of the base α_B', q: 'cte', def: 23.6 * ppm }, { id: 'aH', label: 'Target height CTE α_H', q: 'cte', def: 0.015 * ppm, note: 'e.g. the mirror CTE, or 0' },
    { h: 'Size' }, { id: 'b', label: 'Base length', q: 'len', def: 1 }],
  example: { label: 'Design Example 7.3', vals: { aL: 9.9 * ppm, aB: 23.6 * ppm, aH: 0.015 * ppm, b: 1 }, book: [['L/b', 0.772, 'none']] },
  compute: v => OMC.truss(v),
  hero: r => ['Side / base ratio L/b', r.Lb, 'none'],
  results: r => [['Height / base ratio h/b', r.hb, 'none'], ['Side length', r.L, 'len'], ['Height', r.h, 'len']],
  flags: () => [['A height-to-base ratio below the telescope\'s needs more bays stacked along the tube (the CTI used two).', true]],
  draw(W, H, v, r) {
    const k = Math.min((W - 80) / v.b, (H - 70) / r.h), cx = W / 2, yb = H - 34, X = x => cx + x * k, Y = y => yb - y * k;
    return `<path d="M${X(-v.b / 2)},${Y(0)}L${X(0)},${Y(r.h)}L${X(v.b / 2)},${Y(0)}" fill="none" stroke="var(--accent)" stroke-width="4"/><line x1="${X(-v.b / 2)}" x2="${X(v.b / 2)}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--text)" stroke-width="5"/>` +
      `<text x="${cx}" y="${yb + 22}" text-anchor="middle">base b, α_B</text><text x="${X(-v.b / 4) - 10}" y="${Y(r.h / 2)}" text-anchor="end">side L, α_L</text><text x="${X(0) + 10}" y="${Y(r.h) + 4}">h</text>`;
  },
  method: ['L/b = ½·√[(α_B − α_H)/(α_L − α_H)] (Eq. 7.18); α_H = 0 gives L/b = ½·√(α_B/α_L) (Eq. 7.19)', 'h/b = √[(L/b)² − ¼]'],
  notes: ['Design Example 7.3 prints h/b = 0.500, but √(0.772² − 0.25) = 0.588; this calculator gives 0.588.'] },

{ id: 'serrurier', group: 'Structures and athermalization', title: 'Serrurier truss and Airy points', ref: 'Vol. 2 Sec. 7.6.1, Eqs. 7.32–7.34',
  intro: 'Strut areas that make both ends of a Serrurier truss drop by the same amount so the optics stay parallel, and the Airy support points of a beam carrying end loads.',
  inputs: [{ mat: 'ts', label: 'Strut material', cats: METAL, map: { E: 'E' } },
    { h: 'Serrurier truss' }, { id: 'PA', label: 'Load at end A (primary)', q: 'force', def: 20000 }, { id: 'LA', label: 'Length to A', q: 'len', def: 2000 * mm },
    { id: 'PB', label: 'Load at end B (secondary)', q: 'force', def: 5000 }, { id: 'LB', label: 'Length to B', q: 'len', def: 4000 * mm },
    { id: 'b', label: 'Height of the centre box b', q: 'len', def: 1500 * mm }, { id: 'aA', label: 'Strut area on side A', q: 'area', def: 2000e-6 }, { id: 'aB', label: 'Strut area on side B', q: 'area', def: 1000e-6 },
    { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 200 * GPa }, { id: 'el', label: 'Elevation angle', q: 'ang', def: 0, note: '0 = tube horizontal' },
    { h: 'Airy points of a beam' }, { id: 'Lb', label: 'Beam length', q: 'len', def: 1000 * mm }, { id: 'WB', label: 'Beam weight', q: 'force', def: 100 }, { id: 'W0', label: 'Weight at each end', q: 'force', def: 0 }, { id: 'N', label: 'Number of supports (uniform beam)', q: 'none', def: 2 }],
  example: { label: 'Eq. 7.33 with no end loads', vals: { Lb: 1, W0: 0, N: 2 }, book: [['supports from each end', 0.2113, 'len']] },
  compute(v) { const r = OMC.serrurier(v); r.sAiry = OMC.airyEnd(v.Lb, v.W0, v.WB); r.LS = OMC.airyN(v.Lb, Math.max(2, Math.round(v.N))); return r; },
  hero: r => ['Strut area on side B for equal drop', r.aBreq, 'area'],
  results: r => [['Drop of end A (Eq. 7.34)', r.dA, 'slen'], ['Drop of end B with the chosen area', r.dB, 'slen'], ['Difference A − B', r.diff, 'slen', '', Math.abs(r.diff) > 0.05 * Math.max(r.dA, r.dB) ? 'bad' : 'good'],
    ['Airy support distance from each end (Eq. 7.33)', r.sAiry, 'len'], ['Spacing of N supports, no end loads (Eq. 7.32)', r.LS, 'len']],
  flags: r => [Math.abs(r.diff) > 0.05 * Math.max(r.dA, r.dB) ? ['The ends drop by different amounts: the optics tilt and decentre. Use the area shown in the hero.', false] : ['Both ends drop nearly equally: the optics stay parallel.', true],
    ['A Serrurier truss is less stiff for its weight than a multi-bay truss once the length exceeds about 1.4 times the width.', true]],
  draw(W, H, v, r) {
    const tot = v.LA + v.LB, k = Math.min((W - 60) / tot, (H - 80) / (v.b * 1.6)), cx = 30 + v.LA * k, cy = H / 2, hb = v.b * k / 2, xa = cx - v.LA * k, xb = cx + v.LB * k;
    const dmax = Math.max(r.dA, r.dB) || 1, ex = 30 / dmax, ya = cy + r.dA * ex, yb = cy + r.dB * ex;
    let s = `<rect x="${cx - 18}" y="${cy - hb}" width="36" height="${2 * hb}" fill="var(--text-3)"/>`;
    s += `<path d="M${cx},${cy - hb}L${xa},${cy}L${cx},${cy + hb}M${cx},${cy - hb}L${xb},${cy}L${cx},${cy + hb}" fill="none" stroke="var(--text)" stroke-width="2" opacity="0.5"/>`;
    s += `<path d="M${cx},${cy - hb}L${xa},${ya}L${cx},${cy + hb}M${cx},${cy - hb}L${xb},${yb}L${cx},${cy + hb}" fill="none" stroke="var(--accent)" stroke-width="2.5"/>`;
    s += `<line x1="${xa}" x2="${xb}" y1="${cy}" y2="${cy}" stroke="var(--text-3)" stroke-dasharray="8 4"/><text x="${xa}" y="${ya + 24}">A: ${esc(fq(r.dA, 'slen', 3))}</text><text x="${xb}" y="${yb + 24}" text-anchor="end">B: ${esc(fq(r.dB, 'slen', 3))}</text><text x="${W / 2}" y="${H - 8}" text-anchor="middle">drops exaggerated</text>`;
    return s;
  },
  method: ['d = (P·b/(4·E·a))·[4L²/b² + 1]^(3/2) for each side (Eq. 7.34), times cos(elevation)', 'Equal drop: aB = aA·(PB/PA)·[(4LB²/b² + 1)/(4LA²/b² + 1)]^(3/2)', 'Airy points with end weights W0: s = (LB/2)·{1 − [1 − WB/(6(W0/2 + WB/4))]^(1/2)} (Eq. 7.33); s = 0.2113·L with no end load', 'N supports on a uniform beam: spacing L/√(N² − 1) (Eq. 7.32)'],
  notes: ['Eq. 7.34 assumes the loads act at the truss apexes; mirror cells placed there need corrections (Sec. 7.6.1).', 'For least straightness error put two supports at 0.2232·L; for a moving point load, 0.1556·L minimizes deflection and 0.1189·L minimizes slope.'] },

{ id: 'spider', group: 'Structures and athermalization', title: 'Tangential spider vanes', ref: 'Vol. 2 Eqs. 7.36–7.37, Design Example 7.6',
  intro: 'Size the vanes of a tangential spider that holds a secondary mirror within a decentre tolerance under gravity, and its torsional stiffness.',
  inputs: [{ mat: 'mt', label: 'Vane material', cats: METAL, map: { E: 'E', rho: 'rho' } },
    { h: 'Load' }, { id: 'm', label: 'Secondary assembly mass', q: 'mass', def: 10 }, { id: 'delta', label: 'Allowable decentre', q: 'slen', def: 2.5e-6 },
    { h: 'Vanes' }, { id: 'n', label: 'Number of vanes', q: 'none', def: 3 }, { id: 'h', label: 'Vane thickness h', q: 'len', def: 2.5 * mm, note: 'about 1 % of the primary radius' },
    { id: 'L', label: 'Vane length L', q: 'len', def: 250 * mm }, { id: 'r', label: 'Radius of the attachment r', q: 'len', def: 250 * mm },
    { h: 'Material' }, { id: 'E', label: 'Young\'s modulus', q: 'mod', def: 69 * GPa }, { id: 'rho', label: 'Density', q: 'dens', def: 2700 }],
  example: { label: 'Design Example 7.6', vals: { m: 10, delta: 2.5e-6, n: 3, h: 2.5 * mm, L: 250 * mm, r: 250 * mm, E: 69 * GPa }, book: [['vane depth', 38 * mm, 'len'], ['θ/T', 204e-9, 'rcompl']] },
  compute: v => OMC.spider({ ...v, n: Math.max(2, Math.round(v.n)) }),
  hero: r => ['Vane depth b (along the axis)', r.b, 'len'],
  results: r => [['Axial stiffness of one vane k_t', r.kt, 'stiff'], ['Rotation per torque θ/T', r.thetaT, 'rcompl'], ['Torsional stiffness', r.kRot, 'rstiff'], ['Natural frequency from the decentre', r.fn, 'hz'], ['Mass of the vanes', r.mass, 'mass']],
  flags: () => [['Tangential vanes droop about 1.3 times as much as radial ones and lose about 12 % in frequency, in exchange for much higher torsional stiffness.', true]],
  draw(W, H, v, r) {
    const n = Math.max(2, Math.round(v.n)), Ro = Math.hypot(v.r, v.L), k = (Math.min(W, H) / 2 - 24) / Ro, cx = W / 2, cy = H / 2;
    let s = `<circle cx="${cx}" cy="${cy}" r="${Ro * k}" fill="none" stroke="var(--text)" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="${v.r * k}" fill="var(--glass)" stroke="var(--text)" stroke-width="2"/>`;
    for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n, px = cx + v.r * k * Math.cos(a), py = cy + v.r * k * Math.sin(a), tx = -Math.sin(a), ty = Math.cos(a);
      s += `<line x1="${px}" y1="${py}" x2="${px + tx * v.L * k}" y2="${py + ty * v.L * k}" stroke="var(--accent)" stroke-width="${Math.max(2, v.h * k)}"/>`; }
    return s;
  },
  method: ['Each of n vanes carries the weight in tension and compression: (n/2)·k_t = W/δ', 'k_t = A·E/L = b·h·E/L (Eq. 7.37), so b = L·k_t/(h·E)', 'θ/T = 1/(n·r²·k_t) (Eq. 7.36)'],
  notes: ['Keep opposite vanes parallel in a four-vane spider to keep the diffraction pattern simple.'] }
];

/* ---------- state ---------- */
let store = {};
try { store = JSON.parse(localStorage.getItem('omc-v1') || '{}'); SYS = localStorage.getItem('omc-units') || 'SI'; } catch (e) { store = {}; }
const save = () => { try { localStorage.setItem('omc-v1', JSON.stringify(store)); localStorage.setItem('omc-units', SYS); } catch (e) { } };
const defaults = c => Object.fromEntries(c.inputs.filter(i => i.id).map(i => [i.id, i.def]));
// One values object per calculator, kept in place so the form, examples and results all share it.
/* Path designs: { path: { _name, step: { input: value the user typed } } }, kept apart from the single calculators. */
let designs = {}, before = {}, D = null;                 // D = the path being worked on, or null
try { designs = JSON.parse(localStorage.getItem('omc-designs') || '{}') || {}; before = JSON.parse(localStorage.getItem('omc-designs-prev') || '{}') || {}; } catch (e) { designs = {}; before = {}; }
const saveDesigns = () => { try { localStorage.setItem('omc-designs', JSON.stringify(designs)); localStorage.setItem('omc-designs-prev', JSON.stringify(before)); } catch (e) { } };
const pathOf = id => PATHS.find(p => p.id === id);
const mineOf = (pid, step) => { const d = designs[pid] || (designs[pid] = {}); return step ? d[step] || (d[step] = {}) : d; };
const started = pid => !!designs[pid] && Object.keys(designs[pid]).some(k => k === '_name' ? designs[pid]._name : Object.keys(designs[pid][k]).length);
const solve = p => resolveDesign(p, designs[p.id] || {}, id => CALCS.find(c => c.id === id));
const setVal = (c, k, x) => { if (D) { mineOf(D.id, c.id)[k] = x; saveDesigns(); } else vals(c)[k] = x; };
const vals = c => { if (D) return solve(D)[c.id].v; const s = store[c.id] || (store[c.id] = {}), d = defaults(c); for (const k in d) if (!(k in s)) s[k] = d[k]; return s; };
let exampleOn = null;

/* ---------- render ---------- */
const nav = document.getElementById('nav'), main = document.getElementById('main');
const TOOLS = CALCS.length - 1, byId = id => CALCS.find(c => c.id === id);
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${SKDEFS}<defs><linearGradient id="omcglass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--glass-hi)"/><stop offset=".55" stop-color="var(--glass)"/><stop offset="1" stop-color="var(--glass-lo)"/></linearGradient></defs></svg>`);
const HAY = Object.fromEntries(CALCS.map(c => [c.id, [c.title, c.group, c.intro || '', c.ref || '', (LEARN[c.id] || [''])[0], (c.inputs || []).map(i => i.label || '').join(' ')].join(' ').toLowerCase()]));
/* every word must occur; matches in the title come first */
function findCalcs(q) {
  const w = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!w.length) return CALCS;
  const hit = CALCS.filter(c => w.every(x => HAY[c.id].includes(x))), t = c => w.every(x => c.title.toLowerCase().includes(x)) ? 0 : 1;
  return hit.sort((a, b) => t(a) - t(b));
}
nav.innerHTML = `<button type="button" class="btn nav-toggle" id="nav-toggle" aria-expanded="false" aria-controls="nav-body"><span id="nav-cur">All calculators</span><span aria-hidden="true">▾</span></button>
  <div id="nav-body"><input id="nav-q" type="search" placeholder="Find a calculator" aria-label="Find a calculator" autocomplete="off"><div id="nav-list"></div></div>`;
const navQ = document.getElementById('nav-q'), navList = document.getElementById('nav-list'), navT = document.getElementById('nav-toggle');
const openNav = on => { nav.classList.toggle('open', on); navT.setAttribute('aria-expanded', String(on)); };
navT.onclick = () => openNav(!nav.classList.contains('open'));
navQ.addEventListener('input', () => renderNav(cur ? cur.id : 'home'));
navQ.addEventListener('keydown', e => { const a = navList.querySelector('a[data-c]'); if (e.key === 'Enter' && navQ.value.trim() && a) location.hash = a.getAttribute('href'); if (e.key === 'Escape') { navQ.value = ''; renderNav(cur ? cur.id : 'home'); } });
document.addEventListener('keydown', e => {
  if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) || document.querySelector('dialog[open]')) return;
  e.preventDefault(); const q = document.getElementById('home-q') || navQ; if (q === navQ) openNav(true); q.focus();
});
function renderNav(cid) {
  const q = navQ.value.trim(), link = c => `<a data-c href="#${c.id}"${c.id === cid ? ' aria-current="page"' : ''}>${esc(c.title)}</a>`;
  let h = q ? '' : `<a href="#home"${cid === 'home' ? ' aria-current="page"' : ''}>Overview</a>`, g = '';
  const list = findCalcs(q);
  for (const c of list) { if (!q && c.group !== g) { g = c.group; h += `<h3>${esc(g)}</h3>`; } h += link(c); }
  if (!list.length) h = '<p class="none">No match. Try a part, a load or a symbol, for example “retainer”, “vibration” or “CTE”.</p>';
  navList.innerHTML = h;
  document.getElementById('nav-cur').textContent = cid === 'home' ? 'All calculators' : byId(cid).title;
  const a = navList.querySelector('[aria-current]');
  if (a && !q && innerWidth > 900) { const n = nav.getBoundingClientRect(), r = a.getBoundingClientRect(); if (r.top < n.top + 50 || r.bottom > n.bottom) nav.scrollTop += r.top - n.top - n.height / 3; }
}

/* ---------- overview page ---------- */
let recent = [];
try { recent = JSON.parse(localStorage.getItem('omc-recent') || '[]').filter(byId); } catch (e) { recent = []; }
function thumb(c) {
  if (c.lib) return `<svg viewBox="0 0 420 300" aria-hidden="true">${[[90, 'Optical glass (Schott)'], [170, 'IR & crystal optics'], [250, 'Mirror substrate'], [330, 'Metal']].map(([x, k], i) => { const n = MATERIALS.filter(m => m.cat === k).length, h = 40 + Math.sqrt(n) * 16; return `<rect x="${x - 28}" y="${250 - h}" width="56" height="${h}" rx="6" fill="var(--s${i + 1})" opacity=".75"/>`; }).join('')}</svg>`;
  const v = defaults(c); let s = '';
  try { s = (sketchOf(c) || c.draw).call(c, 420, 300, v, c.compute(v)); } catch (e) { console.error('thumb', c.id, e); }
  return `<svg viewBox="0 0 420 300" aria-hidden="true">${s}</svg>`;
}
const card = c => `<a class="card" href="#${c.id}" data-card="${c.id}"><span class="thumb">${thumb(c)}${MOTION[c.id] ? '<span class="badge">Motion</span>' : ''}</span><b>${esc(c.title)}</b><span class="card-d">${esc((c.intro || `${MATERIALS.length} glasses, crystals, mirror substrates and metals, with figures of merit.`).replace(/^(.{20,}?[.:;]) .*$/, '$1'))}</span></a>`;
function renderHome() {
  const groups = [...new Set(CALCS.map(c => c.group))], A = byId('athermal'), av = defaults(A), ar = A.compute(av);
  main.innerHTML = `<div class="home"><section class="welcome"><div><h2>Design the mechanics around the optics</h2>
    <p>${TOOLS} free calculators for holding, supporting and protecting lenses, windows, prisms and mirrors. Each one cites its equation, loads a worked example and shows the part as you change it.</p>
    <input id="home-q" type="search" placeholder="Try “preload”, “window” or “sag”" aria-label="Search the calculators" autocomplete="off">
    ${recent.length ? `<p class="recent">Continue: ${recent.slice(0, 4).map(i => `<a href="#${i}">${esc(byId(i).title)}</a>`).join('')}</p>` : `<p class="recent">New here? <a href="#lens-weight">Start with the weight of a lens</a></p>`}</div>
    <figure><div class="fig" id="figm"><svg id="mo" role="img" aria-label="A lens in a barrel losing focus as the temperature swings"></svg></div><figcaption class="mrow">${PLAY}<span>An aluminium barrel grows more than the focal length does. <a href="#athermal">Work out the defocus</a></span></figcaption></figure></section>
    <section id="home-paths" aria-labelledby="hp"><h3 id="hp">Follow a design task</h3><p class="lead">Results carry over from step to step, and a summary collects the whole design.</p><div class="paths">${PATHS.map(p => `<div class="path"><b>${esc(p.title)}</b><p>${esc(p.desc)}</p><ol>${p.steps.map(i => `<li><a href="#design/${p.id}/${i}">${esc(byId(i).title)}</a></li>`).join('')}</ol><div class="path-go"><a class="btn${started(p.id) ? ' btn-primary' : ''}" href="#design/${p.id}${started(p.id) ? '' : '/' + p.steps[0]}">${started(p.id) ? 'Continue' : 'Start'}</a>${started(p.id) && designs[p.id]._name ? `<span>${esc(designs[p.id]._name)}</span>` : ''}</div></div>`).join('')}</div></section>
    <div id="home-cards">${groups.map(g => `<section data-g><h3>${esc(g)}</h3><div class="cards">${CALCS.filter(c => c.group === g).map(card).join('')}</div></section>`).join('')}</div>
    <p class="none" id="home-none" hidden>No calculator matches. Try a part, a load or a symbol, for example “retainer”, “vibration” or “CTE”.</p></div>`;
  const q = document.getElementById('home-q');
  q.addEventListener('input', () => {
    const ids = new Set(findCalcs(q.value).map(c => c.id)), on = !!q.value.trim();
    document.getElementById('home-paths').hidden = on;
    main.querySelectorAll('[data-card]').forEach(a => { a.hidden = !ids.has(a.dataset.card); });
    main.querySelectorAll('[data-g]').forEach(s => { s.hidden = !s.querySelector('[data-card]:not([hidden])'); });
    document.getElementById('home-none').hidden = ids.size > 0;
  });
  q.addEventListener('keydown', e => { if (e.key === 'Enter' && q.value.trim()) { const c = findCalcs(q.value)[0]; if (c) location.hash = c.id; } });
  startMotion('athermal', () => [av, ar], A.compute);
}

/* ---------- motion figures ---------- */
const MOTION = makeMotion({ SK, SKDEFS, MET, GLS, fq, esc, D2R });
const PLAY = '<button type="button" class="btn btn-icon play" id="play"></button>';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let mo = null, playing = !calm.matches;
calm.addEventListener('change', () => { playing = !calm.matches; syncPlay(); });
function syncPlay() {
  const b = document.getElementById('play'); if (!b) return;
  b.innerHTML = `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="${playing ? 'M3 2h3v10H3zM8 2h3v10H8z' : 'M3 1.5L12 7L3 12.5z'}" fill="currentColor"/></svg>`;
  b.title = playing ? 'Pause' : 'Play'; b.setAttribute('aria-label', playing ? 'Pause the animation' : 'Play the animation');
}
function stopMotion() { if (mo) { cancelAnimationFrame(mo.raf); mo.obs.disconnect(); mo = null; } }
/* get() returns the current [inputs, results]; drawing stops while the figure is hidden, off screen or paused */
function startMotion(id, get, calc) {
  stopMotion();
  const el = document.getElementById('mo'), M = MOTION[id]; if (!el || !M) return;
  const m = mo = { t: playing ? 0 : 1.6, last: 0, seen: true, raf: 0, dirty: true };
  const step = now => {
    if (mo !== m) return;
    m.raf = requestAnimationFrame(step);
    if (now - m.last < 30) return;
    const dt = Math.min(0.1, (now - m.last) / 1000); m.last = now;
    if (!m.seen || (!playing && !m.dirty)) return;
    if (playing) m.t += dt;
    m.dirty = false;
    const W = el.clientWidth, H = el.clientHeight, [v, r] = get(); if (!W || !H) { m.dirty = true; return; }
    try { el.innerHTML = r && !r.error ? M.f(W, H, v, r, m.t, calc) : ''; } catch (e) { el.innerHTML = ''; cancelAnimationFrame(m.raf); console.error('motion', id, e); }
  };
  m.obs = new IntersectionObserver(e => { m.seen = e[e.length - 1].isIntersecting; m.dirty = true; }); m.obs.observe(el);
  document.getElementById('play').onclick = () => { playing = !playing; m.dirty = true; syncPlay(); };
  syncPlay(); m.raf = requestAnimationFrame(step);
}

/* ---------- what moves the answer: the main result with each input 10 % larger ---------- */
/* left out: whole numbers, a reflectance near 1, and radii that only matter through their small difference */
const COUNTS = { mfreq: ['N'], clips: ['N'], pads: ['N'], clamp: ['N'], bond: ['n'], lwmirror: ['N'], spider: ['n'], serrurier: ['N'], diopter: ['starts'], hardness: ['x'], oblique: ['Rf'], flange: ['a', 'b'], offset: ['y1', 'y2'] };
/* where the headline can be clamped to zero, follow the quantity behind it */
const BEHIND = { k3: r => ['Preload change per degree, K3', r.K3], porro: r => ['Image height the prisms pass', r.H] };
const main1 = (c, r, v) => BEHIND[c.id] ? BEHIND[c.id](r) : c.hero(r, v);
function sensitivity(c, v, r) {
  const y0 = main1(c, r, v)[1], out = [];
  if (typeof y0 !== 'number' || !isFinite(y0) || y0 === 0 || c.id === 'dof' || c.id === 'vc') return [];
  for (const i of c.inputs) {
    if (!i.id || i.type === 'select' || i.q === 'temp' || !v[i.id] || (i.show && !i.show(v)) || (COUNTS[c.id] || []).includes(i.id)) continue;
    try {
      const w = { ...v, [i.id]: v[i.id] * 1.1 }, q = c.compute(w); if (q.error) continue;
      const y = main1(c, q, w)[1], d = (y - y0) / Math.abs(y0); if (isFinite(d) && Math.abs(d) >= 0.0005) out.push([i.label, d]);
    } catch (e) { /* this input cannot go higher */ }
  }
  return out.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 6);
}
function sensHTML(c, v, r) {
  const s = sensitivity(c, v, r); if (s.length < 2) return '';
  const top = Math.max(...s.map(x => Math.abs(x[1]))), two = s.some(x => x[1] < 0) && s.some(x => x[1] > 0);
  return `<h3>What moves the answer</h3><p>Change in <b>${esc(main1(c, r, v)[0])}</b> when one input grows by 10 %, from your values.</p><div class="sens">${s.map(([l, d]) => {
    const w = Math.abs(d) / top * (two ? 50 : 100), neg = d < 0;
    return `<span>${esc(l)}</span><span class="bar"><i class="${neg ? 'neg' : ''}" style="width:${w.toFixed(1)}%;${two ? (neg ? `right:50%` : `left:50%`) : 'left:0'}"></i></span><b>${neg ? '−' : '+'}${esc(nf(Math.abs(d) * 100, 2))} %</b>`; }).join('')}</div>`;
}
let pathId = null;
function pathHTML(c) {
  const all = PATHS.filter(p => p.steps.includes(c.id)); if (!all.length) return '';
  const p = D || all.find(x => x.id === pathId) || all[0]; pathId = p.id;
  if (!D) return `<div class="trail joinbar"><span>Part of the design path “${esc(p.title)}”</span><a href="#design/${p.id}/${c.id}">Open the path</a><button type="button" class="btn" id="join">Use these values in it</button></div>`;
  return trailHTML(p, c.id);
}
function trailToCurrent() { const st = main.querySelector('.trail [aria-current]'), ol = st && st.closest('ol'); if (ol) ol.scrollLeft = st.offsetLeft - ol.offsetLeft - 12; }
const trailHTML = (p, at) => `<nav class="trail" aria-label="Design path"><span>${esc(p.title)}</span><ol>${p.steps.map((i, n) => `<li><a href="#design/${p.id}/${i}"${i === at ? ' aria-current="step"' : ''}><i>${n + 1}</i>${esc(byId(i).title)}</a></li>`).join('')}<li><a href="#design/${p.id}"${at ? '' : ' aria-current="step"'}><i>✓</i>Summary</a></li></ol></nav>`;

/* ---------- connected paths: origin of each input, what is carried on, and the summary ---------- */
const HELD = 'An earlier step has no valid result, so this one rests on example values. Fix the earlier step first.';
const originText = { link: 'carried', own: 'entered', example: 'example value', wait: 'waiting' };
const showVal = (i, x) => i.type === 'select' ? (i.opts.find(o => String(o[0]) === String(x)) || ['', x])[1] : fq(x, i.q, 4);
function syncOrigins(c) {
  if (!D) return;
  const all = solve(D), st = all[c.id], mine = mineOf(D.id, c.id);
  for (const i of c.inputs) {
    const el = i.id && main.querySelector(`[data-src="${i.id}"]`); if (!el) continue;
    const o = originOf(st, mine, i.id), l = st.link[i.id], from = l && `<a href="#design/${D.id}/${l.from}">${esc(byId(l.from).title)}</a>`;
    el.className = 'src ' + o;
    el.innerHTML = o === 'link' ? `From ${from}${l.note ? `: ${esc(l.note)}` : ''}` : o === 'wait' ? `Waiting for ${from}: fix its inputs. Showing an example value.`
      : o === 'own' && l && !l.wait ? `Your value. Carried: ${esc(showVal(i, l.value))} <button type="button" data-use="${i.id}">Use it</button>` : o === 'own' ? 'Your value' : 'Example value';
  }
  const out = document.getElementById('carry-list'); if (!out) return;
  const rows = CARRY[D.id].filter(x => x[2] === c.id).map(([to, k]) => { const i = byId(to).inputs.find(q => q.id === k), l = all[to].link[k]; return !l ? '' : `<li><a href="#design/${D.id}/${to}">${esc(byId(to).title)}</a>: ${esc(i.label)} ${l.wait ? '(waiting for this step)' : `<b>${esc(showVal(i, l.value))}</b>${k in mineOf(D.id, to) ? ' (not used: you entered your own)' : ''}`}</li>`; }).join('');
  out.innerHTML = rows ? `<ul>${rows}</ul>` : '<p>Nothing from this step feeds a later one automatically.</p>';
}
function carryHTML(c) {
  const n = D.steps.indexOf(c.id), prev = D.steps[n - 1], next = D.steps[n + 1];
  return `<section class="carry"><h3>Carried on from here</h3><div id="carry-list"></div><div class="steps">${prev ? `<a class="btn" href="#design/${D.id}/${prev}">Back: ${esc(byId(prev).title)}</a>` : ''}<a class="btn btn-primary" href="#design/${D.id}${next ? '/' + next : ''}">${next ? `Next: ${esc(byId(next).title)}` : 'See the summary'}</a></div>
    <p>This path keeps its own values, apart from the <a href="#${c.id}">single calculator</a>.</p></section>`;
}
function clearDesign(pid) { if (started(pid)) before[pid] = designs[pid]; designs[pid] = {}; saveDesigns(); }
function renderSummary(p) {
  const all = solve(p), own = mineOf(p.id), shownIn = (c, v) => c.inputs.filter(i => i.id && (!i.show || i.show(v)));
  let ex = 0, tot = 0, bad = 0;
  const steps = p.steps.map((id, n) => {
    const c = byId(id), { v, r } = all[id], err = r.error, warn = [...(all[id].held ? [HELD] : []), ...(err ? [] : (c.flags ? c.flags(r, v) : []).filter(f => !f[1]).map(f => f[0]))];
    bad += err ? 1 : warn.length;
    const rows = shownIn(c, v).map(i => { const o = originOf(all[id], own[id], i.id), l = all[id].link[i.id]; tot++; if (o === 'example' || o === 'wait') ex++;
      return `<tr class="${o}"><td>${esc(i.label)}</td><td class="v">${esc(showVal(i, v[i.id]))}</td><td>${o === 'link' ? `step ${p.steps.indexOf(l.from) + 1}${l.note ? `, ${esc(l.note)}` : ''}` : originText[o]}</td></tr>`; }).join('');
    let fig = ''; if (!err) try { fig = (sketchOf(c) || c.draw).call(c, 420, 300, v, r); } catch (e) { console.error('summary', id, e); }
    const h = err ? null : c.hero(r, v);
    return `<section class="rstep"><div class="rhead"><h3><i>${n + 1}</i><a href="#design/${p.id}/${id}">${esc(c.title)}</a></h3><span>${esc(c.ref)}</span></div>
      <div class="rbody"><div><p class="rhero">${err ? esc(err) : `${esc(h[0])}: <b>${esc(fq(h[1], h[2]))}</b>`}</p>${warn.map(t => `<div class="flag">${esc(t)}</div>`).join('')}
      <table class="rin"><thead><tr><th>Input</th><th class="v">Value</th><th>From</th></tr></thead><tbody>${rows}</tbody></table></div><div class="thumb">${fig ? `<svg viewBox="0 0 420 300" aria-hidden="true">${fig}</svg>` : ''}</div></div></section>`;
  }).join('');
  main.innerHTML = `${trailHTML(p, null)}<div class="sheet report"><div class="head"><div style="flex:1 1 320px"><h2>${esc(p.title)}</h2><input id="dname" type="text" maxlength="80" placeholder="Name this design" aria-label="Name of this design" value="${esc(own._name || '')}"></div>
    <div class="acts"><button type="button" class="btn btn-primary" id="d-link">Copy link</button><button type="button" class="btn" id="d-print">Print</button>${before[p.id] ? '<button type="button" class="btn" id="d-back">Bring back previous</button>' : ''}<button type="button" class="btn" id="d-new">Start over</button></div></div>
    <div class="flags"><div class="flag${bad ? '' : ' ok'}">${bad ? `<b>${bad} ${bad === 1 ? 'check needs' : 'checks need'} attention</b>, marked in the steps below.` : '<b>Every check in this path passes.</b>'}</div>
    <div class="flag${ex ? ' todo' : ' ok'}">${ex ? `<b>${ex} of ${tot} inputs are still example values.</b> Replace them before you rely on the results.` : `<b>All ${tot} inputs are yours or carried over.</b>`}</div></div>
    ${steps}<p class="foot">Preliminary-design estimates from the closed-form methods cited at each step. Check vendor data, and confirm critical designs by analysis and test.</p></div>`;
  trailToCurrent();
  document.getElementById('dname').addEventListener('input', e => { own._name = e.target.value; saveDesigns(); });
  document.getElementById('d-link').onclick = copyLink;
  document.getElementById('d-print').onclick = () => window.print();
  document.getElementById('d-new').onclick = () => { clearDesign(p.id); renderSummary(p); toast('Started over. The previous design can be brought back here.'); };
  const bk = document.getElementById('d-back'); if (bk) bk.onclick = () => { const x = before[p.id]; if (started(p.id)) before[p.id] = designs[p.id]; else delete before[p.id]; designs[p.id] = x; saveDesigns(); renderSummary(p); };
}
/* shared path link: #design/lens?u=SI&name=…&lens-weight.D=0.05 (SI values, only what the user typed) */
function readDesign(p, q) {
  const d = {}, name = q.get('name'); if (name) d._name = name.slice(0, 80);
  for (const id of p.steps) for (const i of byId(id).inputs) {
    const k = `${id}.${i.id}`; if (!i.id || !q.has(k)) continue;
    const s = q.get(k), o = i.type === 'select' ? i.opts.find(x => String(x[0]) === s) : null, x = o ? o[0] : i.type === 'select' ? NaN : parseFloat(s);
    if (o || isFinite(x)) (d[id] = d[id] || {})[i.id] = x;
  }
  if (JSON.stringify(d) !== JSON.stringify(designs[p.id])) { clearDesign(p.id); designs[p.id] = d; saveDesigns(); }
}
const learnHTML = c => { const L = LEARN[c.id]; return L ? `<section class="learn"><div class="insight"><h3>Design insight</h3><p>${esc(L[0])}</p></div><div id="sens"></div></section>` : ''; };
const nextHTML = c => { const L = LEARN[c.id]; return L ? `<section class="next"><h3>Where to go next</h3><div class="nexts">${L[1].map(([i, why]) => `<a href="#${i}"><b>${esc(byId(i).title)}</b><span>${esc(why[0].toUpperCase() + why.slice(1))}</span></a>`).join('')}</div></section>` : ''; };

/* ---------- chart readout: value of the nearest curve under the pointer ---------- */
function readout(svg, L) {
  svg.onpointermove = svg.onpointerdown = svg.onpointerleave = null;
  if (!L || !L.ser.length) return;
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('pointer-events', 'none'); svg.appendChild(g);
  svg.onpointerleave = () => { g.innerHTML = ''; };
  svg.onpointermove = svg.onpointerdown = e => {
    const b = svg.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top;
    if (px < L.M.l || px > L.W - L.M.r) { g.innerHTML = ''; return; }
    const x = L.inv(px); let best = null;
    for (const s of L.ser) for (let i = 1; i < s.length; i++) {
      const [a, c] = [s[i - 1], s[i]]; if ((a[0] - x) * (c[0] - x) > 0 || a[0] === c[0]) continue;
      const y = a[1] + (c[1] - a[1]) * (x - a[0]) / (c[0] - a[0]), d = Math.abs(L.Y(y) - py); if (isFinite(d) && (!best || d < best[1])) best = [y, d];
    }
    if (!best) { g.innerHTML = ''; return; }
    const y = L.Y(best[0]), left = px > L.W / 2;
    g.innerHTML = `<line x1="${px}" x2="${px}" y1="${L.M.t}" y2="${L.H - L.M.b}" stroke="var(--text-2)" stroke-dasharray="3 3"/><circle cx="${px}" cy="${y}" r="5" fill="var(--surface)" stroke="var(--accent)" stroke-width="2.5"/>` +
      `<text x="${px + (left ? -10 : 10)}" y="${L.M.t + 14}" text-anchor="${left ? 'end' : 'start'}" font-weight="600">${esc(nf(x, 3))} → ${esc(nf(best[0], 4))}</text>`;
  };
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
    const src = D ? `<div class="src" data-src="${i.id}"></div>` : '', id = `${c.id}-${i.id}`, lab = `<label for="${id}">${esc(i.label)}${i.note ? `<small>${esc(i.note)}</small>` : ''}</label>`;
    if (i.type === 'select') return `<div class="row" data-row="${i.id}">${lab}<select id="${id}" data-k="${i.id}">${i.opts.map(o => `<option value="${o[0]}"${String(o[0]) === String(v[i.id]) ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select>${src}</div>`;
    return `<div class="row" data-row="${i.id}">${lab}<div class="fld"><input id="${id}" data-k="${i.id}" inputmode="decimal" autocomplete="off" value="${esc(+toDisp(v[i.id], i.q).toPrecision(6))}"><span>${esc(U(i.q)[0])}</span></div>${src}</div>`;
  }).join('');
}
let figTab = 'm';                                   // m = motion, s = construction, c = chart
try { figTab = localStorage.getItem('omc-fig2') || 'm'; } catch (e) { }
const sketchOf = c => c.sketch || SKETCH[c.id];
const tabsOf = c => [...(MOTION[c.id] ? [['m', 'Motion']] : []), ...(sketchOf(c) ? [['s', 'Construction']] : []), ['c', 'Chart']];
const tabOf = c => { const t = tabsOf(c).map(x => x[0]); return t.includes(figTab) ? figTab : figTab === 'm' && t.includes('s') ? 's' : t[0]; };
function figHTML(c) {
  const T = tabsOf(c), t = tabOf(c), hid = k => t === k ? '' : ' hidden';
  const panel = { m: `<div class="fig" id="figm"${hid('m')}><svg id="mo" role="img" aria-label="${esc(c.title)}, animated"></svg></div><div class="mrow" id="mrow"${hid('m')}>${PLAY}<p id="mcap"></p></div>`,
    s: `<div class="fig" id="figs"${hid('s')}><svg id="sk" role="img" aria-label="${esc(c.title)} construction sketch"></svg></div>`,
    c: `<div class="fig" id="figc"${hid('c')}><svg id="fig" role="img" aria-label="${esc(c.title)} chart"></svg></div>` };
  return (T.length > 1 ? `<div class="ftabs" role="tablist" aria-label="Figure">${T.map(([k, l]) => `<button type="button" role="tab" data-f="${k}" aria-selected="${k === t}">${l}</button>`).join('')}</div>` : '') + T.map(([k]) => panel[k]).join('');
}
function realHTML(c) {
  const list = REAL[c.id];
  if (!list) return '';
  return `<section class="real" aria-labelledby="rw-h"><h3 id="rw-h">Real-world examples</h3><div class="rw-list">${list.map((x, i) => `<div class="rw"><div class="rw-t"><b>${esc(x.label)}</b><button type="button" class="btn" data-rw="${i}">Load</button></div><p>${esc(x.desc)}</p><p class="rw-src">Source: ${x.src.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(', ')}</p></div>`).join('')}</div></section>`;
}
function renderCalc(c) {
  const v = vals(c);
  main.innerHTML = `${pathHTML(c)}<div class="sheet"><div class="head"><div style="flex:1 1 320px"><h2>${esc(c.title)}</h2><div class="ref">${esc(c.ref)}</div></div>
    <div class="acts">${D ? '' : `<button class="btn btn-primary" id="ex">Load ${esc(c.example.label)}</button>`}<button class="btn" id="rs">${D ? 'Reset this step' : 'Reset'}</button><button class="btn" id="cp">Copy results</button></div></div>
    <p class="intro">${esc(c.intro)}</p>
    <div class="grid"><form class="inputs" id="inp" autocomplete="off">${inputsHTML(c, v)}</form>
    <div class="out"><div class="hero" id="hero"></div>${figHTML(c)}<div class="flags" id="flags"></div><table class="res" id="res"></table></div></div>${D ? carryHTML(c) : ''}${learnHTML(c)}${D ? '' : realHTML(c)}
    <div class="method"><div><h4>Method</h4><ul>${c.method.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>${c.notes.length ? `<div><h4>Notes</h4><ul>${c.notes.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>` : ''}</div>${D ? '' : nextHTML(c)}</div>`;
  const form = document.getElementById('inp');
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('input', e => {
    const k = e.target.dataset.k, inp = k && c.inputs.find(i => i.id === k);
    if (!inp) return;
    if (inp.type === 'select') setVal(c, k, e.target.value);
    else { const x = parseFloat(e.target.value); if (!isFinite(x)) return; setVal(c, k, toSI(x, inp.q)); }
    exampleOn = null; save(); update(c);
  });
  form.addEventListener('change', e => {
    const key = e.target.dataset.mat; if (!key) return;
    const spec = c.inputs.find(i => i.mat === key), m = SRC[spec.src || 'mat']().find(x => x.name === e.target.value);
    if (!m) return;
    for (const [k, f] of Object.entries(spec.map)) if (m[f] != null) setVal(c, k, m[f] * ((spec.fc && spec.fc[f]) || FC[f] || 1));
    exampleOn = null; save(); refreshFields(c);
  });
  form.addEventListener('click', e => { const k = e.target.dataset.use; if (k && D) { delete mineOf(D.id, c.id)[k]; saveDesigns(); refreshFields(c); } });
  const join = document.getElementById('join');
  if (join) join.onclick = () => {
    const p = pathOf(pathId), mine = {}, v0 = vals(c);
    for (const i of c.inputs) if (i.id && String(v0[i.id]) !== String(exampleValue(p.id, c.id, i))) mine[i.id] = v0[i.id];
    mineOf(p.id)[c.id] = mine; saveDesigns(); location.hash = `design/${p.id}/${c.id}`; toast('Your values are now in the path');
  };
  if (!D) document.getElementById('ex').onclick = () => { Object.assign(v, c.example.vals); exampleOn = c.id; save(); refreshFields(c); };
  main.querySelectorAll('[data-rw]').forEach(b => b.onclick = () => {
    const i = +b.dataset.rw; Object.assign(v, REAL[c.id][i].vals); exampleOn = `rw:${c.id}:${i}`; save(); refreshFields(c);
    document.getElementById('hero').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  main.querySelectorAll('.ftabs [data-f]').forEach(b => b.onclick = () => {
    figTab = b.dataset.f; try { localStorage.setItem('omc-fig2', figTab); } catch (e) { }
    main.querySelectorAll('.ftabs [data-f]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    for (const [k, ids] of [['m', ['figm', 'mrow']], ['s', ['figs']], ['c', ['figc']]]) for (const i of ids) { const el = document.getElementById(i); if (el) el.hidden = figTab !== k; }
  });
  document.getElementById('rs').onclick = () => { if (D) { mineOf(D.id)[c.id] = {}; saveDesigns(); renderCalc(c); return; } store[c.id] = defaults(c); exampleOn = null; save(); renderCalc(c); };
  document.getElementById('cp').onclick = async e => {
    const t = [c.title, ...[...document.querySelectorAll('#res tr')].map(tr => [...tr.cells].map(td => td.textContent).join('\t'))].join('\n');
    try { await navigator.clipboard.writeText(t); toast('Results copied'); } catch (err) { toast('Copy blocked by the browser'); }
  };
  update(c);
  trailToCurrent();
  if (MOTION[c.id]) startMotion(c.id, () => now, c.compute);
}
function refreshFields(c) {
  const v = vals(c);
  for (const i of c.inputs) if (i.id) { const el = document.getElementById(`${c.id}-${i.id}`); if (el) el.value = i.type === 'select' ? v[i.id] : +toDisp(v[i.id], i.q).toPrecision(6); }
  update(c);
}
let cur = null, figObs = null, now = [{}, null], sensT = 0;
function update(c) {
  const v = vals(c);
  for (const i of c.inputs) if (i.show && i.id) { const row = document.querySelector(`[data-row="${i.id}"]`); if (row) row.hidden = !i.show(v); }
  let r;
  try { r = c.compute(v); } catch (e) { r = { error: 'Check the inputs: ' + e.message }; }
  now = [v, r]; if (mo) mo.dirty = true;
  syncOrigins(c);
  clearTimeout(sensT);
  const sens = document.getElementById('sens'), cap = document.getElementById('mcap');
  if (cap) cap.textContent = r.error ? '' : MOTION[c.id].cap(v, r);
  if (sens) sensT = setTimeout(() => { if (sens.isConnected) sens.innerHTML = r.error ? '' : sensHTML(c, v, r); }, 60);
  const hero = document.getElementById('hero'), res = document.getElementById('res'), fl = document.getElementById('flags');
  if (r.error) { hero.innerHTML = `<div class="lab">${esc(r.error)}</div>`; res.innerHTML = ''; fl.innerHTML = ''; document.getElementById('fig').innerHTML = ''; const k = document.getElementById('sk'); if (k) k.innerHTML = ''; return; }
  const [hl, hv, hq] = c.hero(r, v);
  const alt = UNITS[hq].US ? `<span class="alt">${esc(nf(hv / UNITS[hq][SYS === 'SI' ? 'US' : 'SI'][1] - 0, 4))} ${esc(UNITS[hq][SYS === 'SI' ? 'US' : 'SI'][0])}</span>` : '';
  hero.innerHTML = `<div class="lab">${esc(hl)}</div><span class="val">${esc(nf(toDisp(hv, hq)))}</span><span class="u">${esc(U(hq)[0])}</span>${alt}`;
  res.innerHTML = c.results(r, v).map(([l, x, q, note, cls]) => `<tr class="${cls || ''}"><td>${esc(l)}</td><td class="v">${esc(nf(toDisp(x, q)))} ${esc(note && q === 'none' ? note : U(q)[0])}</td></tr>`).join('');
  let flags = (c.flags ? c.flags(r, v) : []).map(([t, ok]) => `<div class="flag${ok ? ' ok' : ''}">${esc(t)}</div>`).join('');
  if (D && solve(D)[c.id].held) flags = `<div class="flag">${esc(HELD)}</div>` + flags;
  if (exampleOn === c.id) flags = `<div class="flag ok"><b>${esc(c.example.label)} loaded.</b> ${esc(c.example.src || 'Book')}: ${c.example.book.map(b => `${esc(b[0])} ${esc(fq(b[1], b[2]))}`).join('; ')}. Compare with the results here.</div>` + flags;
  const rw = typeof exampleOn === 'string' && exampleOn.startsWith(`rw:${c.id}:`) && REAL[c.id][+exampleOn.split(':')[2]];
  if (rw) flags = `<div class="flag ok"><b>${esc(rw.label)} loaded.</b> ${esc(rw.note || 'Published figures where the source gives them; the rest are typical values, so treat the results as an estimate.')}</div>` + flags;
  fl.innerHTML = flags;
  const svg = document.getElementById('fig'), sks = document.getElementById('sk'), sk = sketchOf(c);
  const paint = (el, f) => { const W = el.clientWidth, H = el.clientHeight; if (W && H) { try { LF = null; el.innerHTML = f.call(c, W, H, v, r); if (el === svg) readout(el, LF); } catch (e) { el.innerHTML = ''; console.error('draw', c.id, e); } } };
  if (figObs) figObs.disconnect();
  figObs = new ResizeObserver(es => es.forEach(e => paint(e.target, e.target === sks ? sk : c.draw)));
  figObs.observe(svg); if (sks) figObs.observe(sks);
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
const TITLE = document.title;
let shown = null;
function route() {
  const [id, qs] = location.hash.slice(1).split('?'), c = byId(id);
  clearTimeout(sensT); stopMotion(); if (figObs) { figObs.disconnect(); figObs = null; }
  D = null;
  if (id.startsWith('design/')) {
    const [, pid, step] = id.split('/'), p = pathOf(pid);
    if (p) {
      if (qs) { const q = new URLSearchParams(qs); readDesign(p, q); if (q.get('u') === 'US' || q.get('u') === 'SI') { SYS = q.get('u'); save(); syncSys(); } history.replaceState(null, '', '#' + id); }
      D = p; pathId = pid; exampleOn = null; navQ.value = ''; openNav(false);
      const s = p.steps.includes(step) ? byId(step) : null; cur = s;
      renderNav(s ? s.id : 'home'); s ? renderCalc(s) : renderSummary(p);
      document.title = `${s ? s.title + ' · ' : ''}${p.title} · Opto-Mechanical Calculators`;
      if (shown !== id) scrollTo(0, 0); shown = id; return;
    }
  }
  if (!c) { cur = null; navQ.value = ''; openNav(false); renderNav('home'); renderHome(); document.title = TITLE; if (shown !== 'home') scrollTo(0, 0); shown = 'home'; return; }
  if (qs && !c.lib) {
    // Shared link: #calc?u=US&key=value… (values in SI). Apply once, then drop them from the address.
    const p = new URLSearchParams(qs), v = vals(c);
    for (const i of c.inputs) if (i.id && p.has(i.id)) { const x = p.get(i.id); v[i.id] = i.type === 'select' ? x : (isFinite(parseFloat(x)) ? parseFloat(x) : v[i.id]); }
    if (p.get('u') === 'US' || p.get('u') === 'SI') { SYS = p.get('u'); syncSys(); }
    exampleOn = null; save();
    history.replaceState(null, '', '#' + c.id);
  }
  cur = c; if (shown !== c.id) { navQ.value = ''; openNav(false); }
  renderNav(c.id);
  c.lib ? renderLib(c) : renderCalc(c);
  document.title = `${c.title} · Opto-Mechanical Calculators`;
  recent = [c.id, ...recent.filter(i => i !== c.id)].slice(0, 6); try { localStorage.setItem('omc-recent', JSON.stringify(recent)); } catch (e) { }
  if (shown !== c.id) scrollTo(0, 0); shown = c.id;
}
function syncSys() { for (const b of ['SI', 'US']) document.getElementById('u-' + b).setAttribute('aria-pressed', String(b === SYS)); }
function setSys(s) { SYS = s; save(); syncSys(); route(); }
function shareUrl() {
  const base = location.href.split('#')[0];
  if (D) {
    const d = designs[D.id] || {}, q = new URLSearchParams({ u: SYS }); if (d._name) q.set('name', d._name);
    for (const id of D.steps) for (const i of byId(id).inputs) if (i.id && d[id] && i.id in d[id]) q.set(`${id}.${i.id}`, i.type === 'select' ? d[id][i.id] : +(+d[id][i.id]).toPrecision(8));
    return `${base}#design/${D.id}${cur ? '/' + cur.id : ''}?${q}`;
  }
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
async function copyLink() {
  const url = shareUrl();
  try { await navigator.clipboard.writeText(url); toast(D ? 'Link to the whole design copied' : 'Link copied'); } catch (e) { prompt('Copy this link:', url); }
}
document.getElementById('share').addEventListener('click', copyLink);
document.getElementById('print').addEventListener('click', () => window.print());
document.getElementById('theme').addEventListener('click', () => {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark' ||
    (!document.documentElement.getAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches);
  const t = dark ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem('ehcrea.theme', t); } catch (e) { /* ignore */ }
});
document.getElementById('about-open').addEventListener('click', () => document.getElementById('about').showModal());
document.getElementById('help-list').innerHTML = CALCS.map(c => `<dt><a href="#${c.id}">${esc(c.title)}</a></dt><dd>${esc(c.intro || `${MATERIALS.length} materials with E, ν, α, ρ, k and strength, plus E/ρ (stiffness for weight) and α/k (thermal distortion).`)}</dd>`).join('');
document.getElementById('help-list').addEventListener('click', e => { if (e.target.closest('a')) document.getElementById('help').close(); });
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

// Google Analytics 4 (one property and stream for all ehcrea calculators on tools.ehcrea.com)
// plus a short "Privacy" section on the About page with an off switch. Texts in EN/DE/NL/TR/ES.
// - Loads only on tools.ehcrea.com, and never when the browser sends Do Not Track / Global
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
    if (loaded || location.hostname !== 'tools.ehcrea.com' || stored() === 'off' || browserOptOut()) return;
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
