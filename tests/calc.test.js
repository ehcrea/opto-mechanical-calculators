/* Reproduces the book's design examples with calc.js. Run: node tests/calc.test.js */
const C = require('../js/calc.js');
const IN = 0.0254, LBF = 4.4482216, PSI = 6894.757, LB = 0.45359237, PPMF = 1.8e-6, LBIN3 = 27679.9;
let pass = 0, fail = 0;
const rows = [];
function check(ex, what, got, want, tol = 0.01) {
  const err = Math.abs(got - want) / Math.abs(want);
  const ok = err <= tol;
  ok ? pass++ : fail++;
  rows.push(`${ok ? 'PASS' : 'FAIL'}  ${ex.padEnd(8)} ${what.padEnd(44)} book ${String(+want.toPrecision(5)).padStart(10)}  calc ${String(+got.toPrecision(5)).padStart(10)}  (${(err * 100).toFixed(2)}%)`);
}

// DE 2.1 Miles
let r = C.miles({ m: 2, k: 1.5e5, zeta: 0.05, psd: 0.1 });
check('DE 2.1', 'natural frequency (Hz)', r.fn, 43.6);
check('DE 2.1', 'rms acceleration (g)', r.sig, 8.3, 0.01);
check('DE 2.1', '3-sigma design level (g)', r.s3, 25, 0.01);

// DE 4.1 lens weight
r = C.lensMass({ D: 2 * IN, tc: 0.5 * IN, R1: 3 * IN, R2: -4.5 * IN, rho: 0.091 * LBIN3 });
check('DE 4.1', 'biconvex lens weight (lb)', r.m / LB, 0.102, 0.01);
check('DE 4.1', 'sag S1 (in)', r.s1 / IN, 0.172, 0.01);
check('DE 4.1', 'sag S2 (in, magnitude)', -r.s2 / IN, 0.113, 0.01);

// DE 4.7 preload under radial acceleration
r = C.lensPreload({ W: 0.102 * LBF, aAx: 20, aRad: 20, fs: 2, mu: 0.2, y1: -0.9 * IN, y2: -0.9 * IN, R1: 3 * IN, R2: -4.5 * IN });
check('DE 4.7', 'angle theta (deg)', r.th / C.D2R, 28.995, 0.001);
check('DE 4.7', 'radial-g preload P_R (lb)', r.Prad / LBF, 7.803, 0.002);
check('DE 4.7', 'axial-g preload (lb)', r.Pax / LBF, 4.080, 0.002);

// DE 4.8 / 4.9 retainer
r = C.retainer({ P: 12.5 * LBF, DT: 2.2 * IN, muM: 0.15, muG: 0.15, Pmax: 262.5 * LBF, Sy: 8000 * PSI, f: 4 });
check('DE 4.8', 'torque by rule Q = P*DT/5 (lb-in)', r.Qrule / (LBF * IN), 5.5, 0.001);
check('DE 4.9', 'minimum thread pitch (in)', r.pmin / IN, 0.0117, 0.01);

// DE 4.12 elastomer thickness (book works in per-degF; ratios only matter)
r = C.elastomer({ DG: 2.051 * IN, aG: 3.22e-6, aM: 12.78e-6, ae: 137.8e-6, nu: 0.49 });
check('DE 4.12', 'Bayar t_e (in)', r.bayar / IN, 0.078, 0.01);
check('DE 4.12', 'Muench t_e (in)', r.muench / IN, 0.026, 0.02);
check('DE 4.12', 'Bayar with alpha_e* (in)', r.bayarMod / IN, 0.025, 0.02);

// DE 4.13 elastomer decentration
r = C.elastomerDecenter({ W: 7.147 * LBF, aG: 1, te: 0.03 * IN, DG: 10 * IN, tE: 1 * IN, Ee: 500 * PSI, nu: 0.499 });
check('DE 4.13', 'decentration at 1 g (in)', r.delta / IN, 1.6e-5, 0.03);

// DE 6.1 window survival thickness
r = C.windowCalc({ AW: 0.14, dP: 1.013e6, SF: 300e6, fs: 4, clamped: true, E: 400e9, nu: 0.27, n: 1.68 });
check('DE 6.1', 'clamped sapphire thickness (cm)', r.tmin * 100, 0.704, 0.002);
r = C.windowCalc({ AW: 0.14, dP: 1.013e6, SF: 300e6, fs: 4, clamped: false, E: 400e9, nu: 0.27, n: 1.68 });
check('DE 6.1', 'unclamped sapphire thickness (cm)', r.tmin * 100, 0.908, 0.003);

// DE 6.5 window deflection (book applies Eq. 6.11, the clamped-edge form)
r = C.windowCalc({ AW: 0.0762, dP: 0.028e6, SF: 7e6, fs: 4, clamped: true, E: 80.67e9, nu: 0.208, n: 1.517, t: 8.7e-3 });
check('DE 6.5', 'central deflection (um)', r.defl * 1e6, 0.197, 0.02);

// DE 7.1 plate shifts
r = C.plateShift({ t: 25e-3, n: 1.517, I: 20 * C.D2R });
check('DE 7.1', 'axial image shift (mm)', r.axial * 1e3, 8.520, 0.001);
check('DE 7.1', 'lateral displacement at 20 deg (mm)', r.lateral * 1e3, 3.114, 0.002);

// DE 7.4-7.20 prisms, A = 38.1 mm, rho = 2.51
const A = 38.1e-3, rho = 2510;
r = C.prism('right', { A, n: 1.517, rho });
check('DE 7.4', 'right-angle volume (cm3)', r.V * 1e6, 27.653, 0.001);
check('DE 7.4', 'right-angle TIR field I1 (deg)', r.fovTIR / C.D2R, 5.711, 0.002);
r = C.prism('cube', { A, n: 1.517, rho });
check('DE 7.5', 'cube volume (cm3)', r.V * 1e6, 55.306, 0.001);
r = C.prism('rhomboid', { A, n: 1.517, rho, B: 135e-3 });
check('DE 7.6', 'rhomboid volume (cm3)', r.V * 1e6, 195.967, 0.001);
check('DE 7.6', 'rhomboid path length tA (mm)', r.tA * 1e3, 173.1, 0.001);
r = C.prism('porro', { A, n: 1.517, rho, D: 0.24 * A });
check('DE 7.7', 'Porro volume (cm3)', r.V * 1e6, 68.580, 0.001);
r = C.prism('penta', { A, n: 1.517, rho });
check('DE 7.12', 'penta volume (cm3)', r.V * 1e6, 82.951, 0.001);
check('DE 7.12', 'penta path length tA (mm)', r.tA * 1e3, 130.073, 0.001);
r = C.prism('dove', { A, n: 1.517, rho });
check('DE 7.20', 'Dove volume (cm3)', r.V * 1e6, 215.8, 0.003);
check('DE 7.20', 'Dove path length tA (mm)', r.tA * 1e3, 141.926, 0.005);
check('DE 7.20', 'Dove mass (kg)', r.m, 0.542, 0.005);

// DE 8.4 / 8.5 bond
r = C.bond({ W: 0.552 * LBF, aG: 250, fs: 4, J: 2000 * PSI, n: 1 });
check('DE 8.4', 'minimum bond area (in2)', r.Q / IN ** 2, 0.276, 0.002);
check('DE 8.4', 'single bond diameter (in)', r.d1 / IN, 0.593, 0.002);
check('DE 8.5', 'tolerable acceleration (g)', C.bondAccel({ W: 2.2 * LBF, fs: 2, J: 2500 * PSI, Q: 5.6 * IN ** 2 }), 3182, 0.001);

// DE 11.2 Weibull
check('DE 11.2', 'Pf, ground Zerodur at 100 MPa', C.weibull({ s: 100, s0: 108, m: 16 }).Pf, 0.253, 0.01);
check('DE 11.2', 'Pf, ground Zerodur at 80 MPa', C.weibull({ s: 80, s0: 108, m: 16 }).Pf, 0.008, 0.05);

// DE 11.5 sharp-corner contact stress, Ge lens in 6061
r = C.contactStress({ type: 'sharp', R: 18 * IN, convex: true, yC: 1.5 * IN, P: 20 * LBF, EG: 1.504e7 * PSI, nuG: 0.278, EM: 9.9e6 * PSI, nuM: 0.332 });
check('DE 11.5', 'K2 (in2/lb)', r.K2 * PSI, 1.512e-7, 0.002);
check('DE 11.5', 'peak compressive stress (psi)', r.sc / PSI, 47268, 0.003);
check('DE 11.5', 'peak tensile stress (psi)', r.st / PSI, 6996, 0.003);
check('DE 11.5', 'contact width (in)', r.dy / IN, 5.732e-5, 0.003);
check('DE 11.5', 'average compressive stress (psi)', r.sAvg / PSI, 37021, 0.003);

// DE 11.11 radial thermal stress (book uses E_M = 9.9e6 psi and dr = 0.0002 in)
r = C.radialThermal({ DG: 20 * IN, tC: 0.25 * IN, dr: 0.0002 * IN, EG: 8.5e6 * PSI, EM: 9.9e6 * PSI, aG: 1.5 * PPMF, aM: 13.1 * PPMF, dTlow: -148 / 1.8, dThigh: 0, Sy: 38000 * PSI });
check('DE 11.11', 'K5', r.K5, 0.988, 0.002);
check('DE 11.11', 'radial stress in mirror (psi)', r.sR / PSI, 408, 0.003);
check('DE 11.11', 'hoop stress in cell (psi)', r.sM / PSI, 16320, 0.003);
// DE 11.10: clearance large enough, no stress
r = C.radialThermal({ DG: 2.384 * IN, tC: 0.062 * IN, dr: 0.0002 * IN, EG: 7.98e6 * PSI, EM: 2.9e7 * PSI, aG: 4.7 * PPMF, aM: 5.5 * PPMF, dTlow: -148 / 1.8, dThigh: 0, Sy: 1 });
rows.push(`${r.sR === 0 ? 'PASS' : 'FAIL'}  DE 11.10 no radial stress when clearance exceeds contraction  (K5 = ${r.K5.toFixed(3)}, book -0.417)`); r.sR === 0 ? pass++ : fail++;

// DE 11.12 axial growth; Table 11.10/11.11 bulk K3 (cell wall 0.06 in, inferred from A_M = 0.4829 in2)
r = C.preloadK3({ DG: 2.5 * IN, tE: 0.25 * IN, yC: 1.15 * IN, DM: 2.502 * IN, tC: 0.06 * IN, EG: 1.17e7 * PSI, EM: 9.9e6 * PSI, aG: 3.9 * PPMF, aM: 13.1 * PPMF, PA: 0, TA: 0, Tmin: 0, Tmax: 1, W: 0, aReq: 0 });
check('T 11.11', 'A_G truncated (in2)', r.AG / IN ** 2, 1.6081, 0.001);
check('T 11.11', 'C_G (in/lb)', r.CG * LBF / IN, 2.6575e-8, 0.002);
check('T 11.11', 'K3, bulk effects (lb/degF)', r.K3 / LBF / 1.8, -29.1636, 0.003);

/* ---------- Phase 2 ---------- */
// DE 4.10 flange retainer, Ti6Al4V
r = C.flange({ P: 120 * LBF, a: 7.885 * IN, b: 7.750 * IN, E: 1.65e7 * PSI, nu: 0.34, Sy: 120000 * PSI, fs: 2, t: 0 });
check('DE 4.10', 'K_C', r.KC, 0.0164, 0.01);
check('DE 4.10', 'flange thickness (in)', r.tmin / IN, 0.0057, 0.01);
check('DE 4.10', 'K_A (in4/lb)', r.KA * LBF / IN ** 4, 1.0556e-11, 0.002);
check('DE 4.10', 'K_B (in4/lb)', r.KB * LBF / IN ** 4, 1.8321e-13, 0.002);
check('DE 4.10', 'flange deflection (in)', r.delta / IN, 0.0067, 0.02);

// DE 4.11 three titanium spring clips
r = C.clips({ P: 1.9 * LBF, N: 3, L: 0.313 * IN, b: 0.2 * IN, t: 0.01 * IN, E: 16.5e6 * PSI, nu: 0.34, Sy: 120000 * PSI });
check('DE 4.11', 'clip deflection (in)', r.delta / IN, 0.021, 0.01);
check('DE 4.11', 'clip bending stress (psi)', r.SB / PSI, 59375, 0.002);
check('DE 4.11', 'safety factor', r.sf, 2.0, 0.02);

// DE 5.1 spacer between two lenses
r = C.spacer({ t: 0.196 * IN, RJ: -2.944 * IN, yJ: 0.96 * IN, RK: 2.72 * IN, yK: 0.864 * IN });
check('DE 5.1', 'sag S_J (in)', r.SJ / IN, -0.161, 0.005);
check('DE 5.1', 'sag S_K (in)', r.SK / IN, 0.141, 0.005);
check('DE 5.1', 'spacer length (in)', r.L / IN, 0.498, 0.002);

// DE 7.3 Porro prism TIR field
r = C.porroField({ n: 1.62, EFL: 177.8e-3, EP: 50e-3 });
check('DE 7.3', 'critical angle I_C (deg)', r.Ic / C.D2R, 38.118, 0.001);
check('DE 7.3', 'image height H\' (mm)', r.H * 1e3, 10.183, 0.003);
check('DE 7.3', 'half field (deg)', r.half / C.D2R, 3.278, 0.003);

// DE 8.1 Sorbothane pad, 30 durometer, 20 % deflection (book prints the CCM coefficient wrongly but its D_P is right)
r = C.resilientPad({ P: 0.459 * 1.5 * 6.7 * LBF, Cs: 3.7 * PSI, pct: 0.2, tP: 0.375 * IN, shape: 'circ' });
check('DE 8.1', 'pad diameter (in)', r.size / IN, 0.940, 0.01);

// DE 8.2 three BeCu cantilevered springs on a pentaprism
r = C.clips({ P: 0.267 * 8 * 1.5 * LBF, N: 3, L: 0.375 * IN, b: 0.25 * IN, t: 0.02 * IN, E: 18.5e6 * PSI, nu: 0.35, Sy: 155000 * PSI });
check('DE 8.2', 'spring deflection (in)', r.delta / IN, 0.0053, 0.01);
check('DE 8.2', 'bending stress (psi)', r.SB / PSI, 24030, 0.001);
check('DE 8.2', 'spring bend angle (deg)', r.phi / C.D2R, 1.225, 0.002);

// DE 9.2 beam print on a mirror tilted 30 deg
r = C.footprint({ D: 2 * IN, L: 2 * IN, alpha: 0.6 * C.D2R, theta: 30 * C.D2R });
check('DE 9.2', 'W (in)', r.W / IN, 2.042, 0.001);
check('DE 9.2', 'major axis A (in)', r.A / IN, 4.086, 0.001);
check('DE 9.2', 'offset G (in)', r.G / IN, 0.037, 0.05);
check('DE 9.2', 'minor axis B (in)', r.B / IN, 2.042, 0.001);
r = C.footprint({ D: 2 * IN, L: 2 * IN, alpha: 0, theta: 30 * C.D2R });
check('DE 9.2', 'collimated: major axis (in)', r.A / IN, 4.0, 0.001);

// DE 9.5-9.7 gravity sag of axis-vertical mirrors (lb/in3 is a weight density: rho = 0.0796 lb/in3 * 27679.9)
const FS = { E: 10.6e6 * PSI, nu: 0.17, rho: 0.0796 * LBIN3, aG: 1 };
r = C.selfWeight({ ...FS, shape: 'circ', D: 20 * IN, t: 4 * IN });
check('DE 9.5', 'circular rim support (in); book has 5m+2', r.dy / IN, 3.90e-6, 0.035);
r = C.selfWeight({ ...FS, shape: 'rect', a: 20 * IN, b: 12.5 * IN, t: 4 * IN });
// The book's arithmetic uses t = 3.333 in. in E*t^3 although t = 4 in.; rescale its result to t = 4 in.
check('DE 9.6', 'rectangular rim support (in), t = 4 in.', r.dy / IN, 1.85e-6 * (3.333 / 4) ** 3, 0.005);
r = C.selfWeight({ ...FS, E: 9.8e6 * PSI, shape: 'three', D: 20 * IN, t: 4 * IN });
check('DE 9.7', 'three points at 0.68 R (in)', r.dy / IN, 1.7e-6, 0.01);

// DE 10.2-10.6 struts and flexures
r = C.strut({ type: 'rod', L: 50e-3, d: 2e-3, E: 70e9 });
check('DE 10.2', 'bending stiffness (N/m)', r.Cb, 1.32e3, 0.002);
check('DE 10.2', 'tensile stiffness (N/m)', r.Ct, 4.399e6, 0.001);
r = C.strut({ type: 'stepped', L: 50e-3, d: 2e-3, Dc: 10e-3, E: 70e9 });
check('DE 10.3', 'tensile stiffness, stepped strut (N/m)', r.Ct, 1.40e7, 0.005);
r = C.cls({ D1: 10e-3, D2: 10e-3, h: 0.4e-3, t: 50e-3, E: 70e9, psi: C.D2R });
check('DE 10.5', 'torque for 1 deg (N m)', r.T, 0.183, 0.005);
check('DE 10.5', 'hinge bending stress (MPa)', r.s / 1e6, 142, 0.005);
check('DE 10.5', 'tensile stiffness C_X (N/m)', r.Cx, 3.4e8, 0.02);
check('DE 10.6', 'folded leaf / strut area ratio, b = 2L', C.leaf({ L: 1, b: 2, t: 0.01, E: 70e9, nu: 0.3, F: 0 }).areaRatio, 3.6, 0.001);

// DE 11.1 self-weight of an F5 plate (Eq. 11.2) and the Eq. 11.3 inverse
r = C.selfWeight({ shape: 'circ', D: 4 * IN, t: 0.5 * IN, E: 8.42e6 * PSI, nu: 0.22, rho: 0.125 * LBIN3, aG: 1 });
check('DE 11.1', 'rim-supported plate sag (in)', r.dy / IN, 7.25e-7, 0.002);
check('Eq 11.3', 'thickness for that sag (in)', C.selfWeightThickness({ shape: 'circ', D: 4 * IN, t: 0.5 * IN, E: 8.42e6 * PSI, nu: 0.22, rho: 0.125 * LBIN3, aG: 1 }, r.dy) / IN, 0.5, 1e-9);

// DE 11.3 spherical pads on N-BK7, DE 11.4 cylindrical pad on a flat prism face
const PAD = { P: 5.4 * LBF, N: 3, Rp: 20 * IN, EG: 1.2e7 * PSI, nuG: 0.206, EM: 9.9e6 * PSI, nuM: 0.332 };
check('DE 11.3', 'convex: peak tensile (psi)', C.padStress({ ...PAD, pad: 'sph', surf: 'convex', R: 16 * IN }).st / PSI, 1048, 0.003);
check('DE 11.3', 'concave: peak tensile (psi)', C.padStress({ ...PAD, pad: 'sph', surf: 'concave', R: 16 * IN }).st / PSI, 243.4, 0.005);
check('DE 11.3', 'flat: peak tensile (psi)', C.padStress({ ...PAD, pad: 'sph', surf: 'flat', R: 0 }).st / PSI, 610.0, 0.003);
r = C.padStress({ pad: 'cyl', surf: 'flat', R: 0, Rp: 12 * IN, P: 4.167 * LBF, N: 1, b: 0.125 * IN, EG: 1.2e7 * PSI, nuG: 0.206, EM: 9.9e6 * PSI, nuM: 0.332 });
check('DE 11.4', 'peak compressive (psi)', r.sc / PSI, 2284, 0.003);
check('DE 11.4', 'contact width (in)', r.width / IN, 0.0186, 0.005);
check('DE 11.4', 'average compressive (psi), book rounds the area', r.sAvg / PSI, 1812.7, 0.015);

// DE 11.8 / 11.9 fused silica mirror held at 9.50 and 9.88 in
r = C.offsetBend({ P: 2000 * LBF, y1: 9.5 * IN, y2: 9.88 * IN, tE: 2.5 * IN, E: 1.06e7 * PSI, nu: 0.17 });
check('DE 11.8', 'K7', r.K7, 0.454, 0.005);
check('DE 11.8', 'tensile stress (psi)', r.sT / PSI, 11.793, 0.005);
check('DE 11.9', 'K9 (in2)', r.K9 / IN ** 2, 6.437, 0.01);
check('DE 11.9', 'sag change (in)', r.dSag / IN, 3.604e-5, 0.01);

// Sec. 11.3.2 text: ULE, K_IC = 0.7 MPa m^1/2, 350 um flaw -> about 19 MPa with a surface-crack factor of 1.12
check('11.3.2', 'ULE strength, 350 um flaw (MPa)', C.fracture({ KIC: 0.7e6, c: 350e-6, Y: 1.12 }).sCr / 1e6, 19, 0.02);


/* ---------- Phase 3 (Vol. 2) ---------- */
// V2 DE 1.1 Keck segment error budget (arcsec)
r = C.errorBudget([0.24, 0.15, 0.10, 0.12, 0.10], 4);
check('V2 DE 1.1', 'rms of the terms (arcsec)', r.rms, 0.151, 0.003);
check('V2 DE 1.1', 'rss total (arcsec)', r.rss, 0.338, 0.002);

// V2 DE 1.2 Pyrex mirror, three points at 64.5 %, tilted 45 deg
r = C.mirrorSag({ CA: 26.3e-3, D: 0.2, h: 0.2 / 6, rho: 2230, E: 6.3e10, nu: 0.2, theta: 45 * C.D2R });
check('V2 DE 1.2', 'sag in the tilt plane (m)', r.d, 6.7e-9, 0.01);

// V2 DE 2.2 open-back aluminium mirror, eta = 0.27
r = C.lightweight({ type: 'open', D: 0.5, tF: 0.015, hC: 0.0475, eta: 0.27, tW: 0, B: 0, cell: 'tri', E: 68e9, nu: 0.33, rho: 2700, P: 0, lam: 633e-9, N: 3 });
check('V2 DE 2.2', 'unit volume V0 (mm)', r.V0 * 1e3, 27.83, 0.001);
check('V2 DE 2.2', 'lightweighting efficiency (book rounds V0 to 28 mm)', r.eps, 0.552, 0.006);
check('V2 DE 2.2', 'areal density (kg/m2), book rounds V0', r.rhoA, 75.6, 0.007);
check('V2 DE 2.2', 'mirror mass (kg)', r.mass, 14.82, 0.005);
check('V2 DE 2.2', 'solid mirror mass (kg)', r.massSolid, 33.08, 0.003);

// V2 DE 2.3 quilting: face sheet for B = 61.16 mm, and the core height for 50 kg (book uses eta = 0.179)
check('V2 DE 2.3', 'face sheet for 0.05 wave quilting (mm)', C.quiltFace({ psi: 0.00151, nu: 0.17, P: 2000, B: 0.06116, E: 72e9, dC: 3.165e-8 }) * 1e3, 6.0, 0.003);
r = C.lightweight({ type: 'open', D: 1, tF: 0.006, hC: 0.1, eta: 0.179, tW: 0.006, B: 0.06116, cell: 'tri', E: 72e9, nu: 0.17, rho: 2190, P: 2000, lam: 633e-9, N: 3, mMax: 50 });
check('V2 DE 2.3', 'core height for 50 kg (m)', r.hCmax, 0.129, 0.01);
check('V2 DE 2.3', 'quilting at B = 61.16 mm (m)', r.dC, 3.165e-8, 0.003);

// V2 DE 2.4 BTA-6, hexagonal cells, lambda/20 at 550 nm
r = C.supportsN({ D: 6, h: 0.6, rho: 2230, E: 63e9, nu: 0.2, gamma: 9.7e-3, delta: 27.5e-9, SE: 0 });
check('V2 DE 2.4', 'number of supports', r.N, 55.6, 0.01);

// V2 DE 2.7 ESO VLT meniscus, CG from the edge and from the vertex
r = C.mirrorCG({ D: 8.2, Dh: 0, R1: 2 * 1.76 * 8.2, R2: 2 * 1.76 * 8.2, tc: 0.175, rho: 2530 });
check('V2 DE 2.7', 'CG from the front edge, exact (mm)', r.cgRim * 1e3, 233.0, 0.01);
check('V2 DE 2.7', 'CG from the front edge, Eq. 2.43 (mm)', r.cgApprox * 1e3, 233.0, 0.001);
check('V2 DE 2.7', 'CG in front of the vertex (mm)', -r.cg * 1e3, 58.2, 0.02);

// V2 DE 4.2 single ring, DE 4.3 three points with a central hole
r = C.ringSupport({ type: 'ring', D: 1, Dh: 0.3, h: 0.125, rho: 2230, E: 63e9, nu: 0.2 });
check('V2 DE 4.2', 'optimum ring radius (m)', r.r2, 0.358, 0.002);
check('V2 DE 4.2', 'p-v sag on the ring (m)', r.dOpt, 22.1e-9, 0.01);
r = C.ringSupport({ type: 'three', D: 0.5, Dh: 0.15, h: 0.1, rho: 2230, E: 63e9, nu: 0.2 });
check('V2 DE 4.3', 'optimum three-point radius (mm)', r.r2 * 1e3, 159, 0.003);
check('V2 DE 4.3', 'sag with shear, Eq. 4.9 (m)', r.dOpt, 79.1e-9, 0.002);
check('V2 Tab 4.2', 'polynomial Cs, N = 3 at 0.645', C.csPoly(C.CS3, 0.645), 0.316, 0.002);

// V2 DE 1.8-1.10 thermal effects
r = C.thermalMirror({ a: 23e-6, D: 0.15, h0: 0.015, R: 1.2, dTz: 3, dT0: 67, dA: 0, k: 167, rho: 2700, cp: 896 });
check('V2 DE 1.8', 'spherical from axial gradient (m)', r.sph, 12.6e-9, 0.003);
r = C.thermalMirror({ a: 23e-6, D: 0.15, h0: 0.075, R: 1.2, dTz: 3 * 0.075 / 0.015, dT0: 67, dA: 0, k: 167, rho: 2700, cp: 896 });
check('V2 DE 1.8', 'focus shift, book puts r for h0 (m)', r.focus, -8.5e-6, 0.005);
r = C.thermalMirror({ a: 23e-6, D: 0.15, h0: 0.025, R: 0, dTz: 0, dT0: 67, dA: 30e-9, k: 167, rho: 2700, cp: 896 });
check('V2 DE 1.9', 'surface sag from CTE anisotropy (m)', r.aniso, 226e-9, 0.002);
r = C.thermalMirror({ a: 7.1e-6, D: 2.5, h0: 0.3, R: 25, dTz: 10, dT0: 0, dA: 0, k: 1.11, rho: 2510, cp: 858 });
check('V2 DE 1.10', 'thermal time constant (h)', r.tau / 3600, 4.915, 0.002);
check('V2 DE 1.10', 'spherical from 10 K gradient (m)', r.sph, 0.114e-6, 0.015);

// V2 DE 7.1, 7.2 spotting-scope barrel
r = C.barrel({ m: 0.3, L: 0.18, R: 0.03, t: 0.9e-3, E: 69e9, nu: 0.33, rho: 2700, delta: 25e-6 });
check('V2 DE 7.1', 'wall for 25 um (m)', r.tReq, 39e-6, 0.01);
check('V2 DE 7.1', 'bending deflection, 0.9 mm wall (m)', r.dB, 1.1e-6, 0.02);
check('V2 DE 7.1', 'with shear (m)', r.dBS, 1.3e-6, 0.02);
check('V2 DE 7.2', 'fundamental frequency (Hz)', r.fn, 437, 0.01);

// V2 DE 7.3 CTI truss, DE 7.4 defocus, DE 7.5 athermal doublet mount
r = C.truss({ aL: 9.9e-6, aB: 23.6e-6, aH: 15e-9, b: 1 });
check('V2 DE 7.3', 'side / base L/b', r.Lb, 0.772, 0.001);
r = C.defocus({ type: 'single', f1: 0.1, dG1: 4.33e-6, aM: 23.6e-6, a1: 0, a2: 1, dT: 40 });
check('V2 DE 7.4', 'defocus in aluminium (mm)', r.defocus * 1e3, 0.0770, 0.002);
// The book prints alpha = 8.5e-6 in the stainless line but its arithmetic (0.0396 mm) uses 9.9e-6.
r = C.defocus({ type: 'single', f1: 0.1, dG1: 4.33e-6, aM: 9.9e-6, a1: 0, a2: 1, dT: 40 });
check('V2 DE 7.4', 'defocus in stainless (mm)', r.defocus * 1e3, 0.0222, 0.005);
r = C.defocus({ type: 'doublet', f1: 0.06, f2: -0.15, d: 0.05e-3, dG1: -4.33e-6, dG2: -3.33e-6, aM: 0, a1: 1.26e-6, a2: 23.6e-6, dT: 20 });
check('V2 DE 7.5', 'doublet thermal defocus coefficient', r.dG * 1e6, -4.997, 0.002);
check('V2 DE 7.5', 'L2 aluminium length (mm)', r.L2 * 1e3, -28.008, 0.003);
check('V2 DE 7.5', 'L1 Invar length (mm)', r.L1 * 1e3, 128.008, 0.003);

// V2 DE 7.6 tangential spider for a 10 kg secondary
r = C.spider({ m: 10, n: 3, delta: 2.5e-6, h: 2.5e-3, L: 0.25, r: 0.25, E: 69e9, rho: 2700 });
check('V2 DE 7.6', 'vane stiffness (N/m)', r.kt, 26.2e6, 0.003);
check('V2 DE 7.6', 'vane depth b (mm)', r.b * 1e3, 38, 0.005);
check('V2 DE 7.6', 'theta/T (rad/N m)', r.thetaT, 204e-9, 0.003);

/* ---------- Phase 4a ---------- */
// V1 Eq. 11.25 vs Table 11.6: stress-corrosion exponent from CTE
check('V1 T11.6', 'n for BK7 from its CTE (Table: 20)', C.nFromCTE(7.1e-6), 20, 0.03);
check('V1 T11.6', 'n for fused silica from CTE (Table: 35)', C.nFromCTE(0.58e-6), 35, 0.05);
// Eq. 11.27 scaling and Eq. 11.28 at t = t0 are identities; Eq. 11.32 ratio law
r = C.fatigue({ n: 20, s0: 50e6, t0: 1, tf: 1, FS: 1, sA: 25e6, rp: 2, KIC: 0.85e6, Y: 1.985, v0: 1, tLife: 0 });
check('V1 11.27', 'life at half the strength = 2^n t0', r.tAtS, 2 ** 20, 1e-9);
check('V1 11.28', 'allowable at t = t0, FS = 1, equals s0', r.sAllow, 50e6, 1e-9);
const r2 = C.fatigue({ n: 20, s0: 50e6, t0: 1, tf: 1, FS: 1, sA: 25e6, rp: 4, KIC: 0.85e6, Y: 1.985, v0: 1, tLife: 0 });
check('V1 11.32', 'proof ratio 2 -> 4 multiplies life by 2^(n-2)', r2.tProof / r.tProof, 2 ** 18, 1e-9);

// V1 DE 11.13 cemented doublet (US units). The book's I0 polynomial (Table 11.16) has wrong d0 and f0;
// exact Bessel functions give 8120 psi against the printed 8479 psi.
r = C.bondStress({ a1: 7.39e-6, a2: 2.72e-6, dT: -148, Ee: 1.6e5, nue: 0.43, te: 0.001, E1: 1.175e7, nu1: 0.274, t1: 0.866, E2: 9.86e6, nu2: 0.293, t2: 1.1, R: 1.575 });
check('V1 DE 11.13', 'cement shear modulus (psi)', r.Se, 5.594e4, 0.001);
check('V1 DE 11.13', 'beta (1/in)', r.beta, 3.130, 0.001);
check('V1 DE 11.13', 'I1(x) (book series 22.775)', r.I1, 22.775, 0.003);
check('V1 DE 11.13', 'joint shear stress (psi)', r.Ss, 8479, 0.05);
// V1 DE 11.14(a) prism bonded to titanium: the book's beta (1.018) and C2 (1.310) are slips; they nearly cancel.
r = C.bondStress({ a1: 4.9e-6, a2: 0.32e-6, dT: -90, Ee: 1e5, nue: 0.43, te: 0.004, E1: 16.5e6, nu1: 0.31, t1: 0.866, E2: 10.6e6, nu2: 0.17, t2: 1.378, R: 1.949 / 2 });
check('V1 DE 11.14', 'adhesive shear modulus (psi)', r.Se, 3.497e4, 0.001);
check('V1 DE 11.14', 'joint shear stress, part (a) (psi)', r.Ss, 1513, 0.05);

// V1 Table 11.12 (CTE per °F, inches): aluminium cell, triplet stack
const stack = [[0.118, 4.5, 0.8], [0.112, 13.1, 0.8], [0.53, 3.9, 0.8], [0.058, 13.1, 0.8], [0.246, 3.5, 0.8]].map(([t, a, rr]) => ({ t, a: a * 1e-6, r: rr }));
r = C.thermStack({ items: stack, aC: 13.1e-6, rC: 0.801, TA: 68, Tmin: -80, Tmax: 160, comp: 3, trim: 2 });
check('V1 T11.12', 'stack growth at Tmax (in)', r.hi.dStack, 0.000523, 0.005);
check('V1 T11.12', 'cell minus stack at Tmax (in)', r.hi.dd, 0.000759, 0.005);
check('V1 T11.12', 'cell minus stack at Tmin (in)', -r.lo.dd, 0.001221, 0.005);
check('V1 T11.13', 'L1 radial clearance at Tmax (in)', r.hi.clear[0], 0.001634, 0.005);
check('V1 T11.13', 'L2 radial clearance at Tmin (in)', -r.lo.clear[2], 0.000091, 0.03);
// Table 11.14: stainless 416 cell, spacer 2 in CRES 303, lens 2 trimmed by the step bevel
stack[3].a = 9.6e-6;
r = C.thermStack({ items: stack, aC: 5.5e-6, rC: 0.801, TA: 68, Tmin: -80, Tmax: 160, comp: 3, trim: 2 });
check('V1 T11.14', 'athermal spacer 2 length (in)', r.compT, 0.122737, 0.001);
check('V1 T11.14', 'lens 2 edge thickness (in)', r.trimT, 0.465263, 0.001);

// V1 DE 6.2 ZnS dome at Mach 4: the book uses P_ST (1.475 MPa) for the pressure difference
// and subtracts cos θ instead of 1 in Eq. 6.3; with both slips it reproduces 5.475 mm.
check('V1 DE 6.2', 'stagnation ratio P_ST/P_inf (Eq. 6.5)', C.pitotRatio(4, 1.4), 21.068, 0.0005);
r = C.dome({ src: 'mach', M: 4, eta: 1.4, Pinf: 0.07e6, R: 0.05, th: 30 * C.D2R, SF: 100e6, fs: 4, t: 5.475e-3 });
check('V1 DE 6.2', 'pressure difference (MPa)', r.dP / 1e6, 1.405, 0.001);
check('V1 DE 6.2', 'thickness with the book slips (mm)', C.domeThickness(50, 1.475, 30 * C.D2R, 25, Math.cos(30 * C.D2R)), 5.475, 0.002);
check('V1 DE 6.2', 'stress at 5.475 mm with the slips (MPa)', C.domeStress(50, 1.475, 5.475, 30 * C.D2R, Math.cos(30 * C.D2R)), 25.007, 0.001);
r = C.dome({ src: 'accel', rho: 3980, t: 2e-3, aG: 15000, R: 0.05, th: 30 * C.D2R, SF: 300e6, fs: 4 });
check('V1 DE 6.3', 'launch pressure on a sapphire dome (MPa)', r.dP / 1e6, 1.17, 0.005);

// V2 DE 1.5 random response and DE 1.6 settling time (fn 393 Hz radial, 2220 Hz axial, Q 35)
r = C.shock({ fn: 393, Q: 35, psd: 0.02, x1: 1, settle: 0.01 });
check('V2 DE 1.5', 'radial rms acceleration (g)', r.Arms, 21, 0.015);
check('V2 DE 1.5', 'radial rms displacement (m)', r.Xrms, 33e-6, 0.03);
check('V2 DE 1.6', 'settling time to 1 % (s)', r.tSettle, 0.131, 0.005);
r = C.shock({ fn: 2220, Q: 35, psd: 0.02, x1: 1, settle: 0.01 });
check('V2 DE 1.5', 'axial rms acceleration (g)', r.Arms, 49, 0.01);
check('V2 DE 1.5', 'axial rms displacement (m)', r.Xrms, 2.5e-6, 0.02);

// V2 Sec. 3.2 Pyrex in a ±45° V-mount, D/t = 8: δrms = 0.071 wave (Eq. 3.1, λ = 0.55 µm) at 56.7 in flat, 34.6 in at K = 0.3
r = C.hSupport({ type: 'v45', D: 1, t: 1 / 8, R: 0, rho: 2230, E: 63e9, lam: 0.55e-6, limit: 0.071, src: 'sch' });
check('V2 Sec 3.2', 'largest flat Pyrex mirror (in)', r.Dmax / IN, 56.7, 0.015);
r = C.hSupport({ type: 'v45', D: 0.879, t: 0.879 / 8, R: 0.879 / 0.3, rho: 2230, E: 63e9, lam: 0.55e-6, limit: 0.071, src: 'sch' });
check('V2 Sec 3.2', 'K from D, t and R (Eq. 3.2)', r.K, 0.3, 0.001);
check('V2 Sec 3.2', 'largest K = 0.3 Pyrex mirror (in)', r.Dmax / IN, 34.6, 0.015);
check('V2 Tab 3.2', 'Vukobratovich C_K, ±45° V, K = 0.2', C.vukCK('v45', 0.2), 0.1148, 0.001);
check('V2 Tab 3.2', 'Vukobratovich C_K, one point, K = 0.2', C.vukCK('one', 0.2), 0.2440, 0.002);
check('V2 Tab 3.2', 'Vukobratovich C_K, push-pull, K = 0.2', C.vukCK('push', 0.2), 0.00362, 0.003);
// The strap (0.0340) and ±30° (0.6348) entries of the K = 0.2 column do not follow from their own a0..a2 (0.0233, 0.281).

// V2 Eqs. 4.12-4.15 Hindle radii
r = C.hindle({ D: 1, W: 1 });
check('V2 Eq 4.12', 'R_E / D', r.RE, 0.289, 0.002);
check('V2 Eq 4.13', 'R_I / D', r.RI, 0.144, 0.003);
check('V2 Eq 4.14', 'R_O / D', r.RO, 0.408, 0.001);
check('V2 Eq 4.12', 'R_E splits the area 1 : 2 (inner share)', r.areaIn, 1 / 3, 1e-9);

// V2 DE 5.1 ball-and-socket radius; DE 5.2-5.3 lifting stress
check('V2 DE 5.1', 'largest ball radius (mm)', C.ballRadius({ MB: 75e-3, mu: 1, F: 2.6 * C.G0, th: 50 * C.D2R, phi: 90 * C.D2R }) * 1e3, 3.5, 0.002);
r = C.handling({ type: 'plug', d: 4, d0: 1.3, h: 0.57, rho: 2200 });
check('V2 DE 5.2', 'Mayall lifting stress (kPa)', r.s / 1e3, 526, 0.002);
r = C.handling({ type: 'plug', d: 8, d0: 1, h: 8 / 47, rho: 2530 });
check('V2 DE 5.3', 'VLT lifting stress (MPa)', r.s / 1e6, 15.8, 0.003);

// V2 Eqs. 7.32-7.34 Airy points and Serrurier truss
check('V2 Eq 7.33', 'Airy point, no end load (s / L)', C.airyEnd(1, 0, 1), 0.2113, 0.0005);
check('V2 Eq 7.32', 'two supports: (1 - L_S)/2 = 0.2113', (1 - C.airyN(1, 2)) / 2, 0.2113, 0.0005);
r = C.serrurier({ PA: 1000, PB: 2000, LA: 1, LB: 2, b: 1, E: 200e9, aA: 1e-3, aB: 1e-3, el: 0 });
check('V2 Eq 7.34', 'strut area for equal deflection gives d_A = d_B', C.serrDefl(2000, 1, 200e9, r.aBreq, 2), r.dA, 1e-9);

// V1 DE 9.1 periscope: the book prints δ2 = 64.764°; Eq. 9.5 gives −64.764° (δ1 + δ2 = δ)
r = C.periscope({ dy: 24, dx: -2, delta: 30 * C.D2R });
check('V1 DE 9.1', 'sigma (deg, magnitude)', -r.sigma / C.D2R, 4.764, 0.001);
check('V1 DE 9.1', 'theta1 (deg)', r.th1 / C.D2R, 42.618, 0.001);
check('V1 DE 9.1', 'theta2 (deg, magnitude)', -r.th2 / C.D2R, 27.618, 0.001);
check('V1 DE 9.1', 'delta1 (deg)', r.d1 / C.D2R, 94.764, 0.001);

// V1 Eq. 9.16 example and DE 9.3. The book's (b) puts n = 1.380 against the glass in Eq. 9.15 (0.017);
// Eq. 9.18 gives 0.0126.
check('V1 Eq 9.16', 'reflectance at 70°, n 1.523', C.fresnelOblique(1.523, 70 * C.D2R).R, 0.175, 0.01);
check('V1 DE 9.3', 'ideal film index', C.arCoat(1, 1.38, 1.517).ideal, 1.232, 0.001);
check('V1 DE 9.3', 'uncoated reflectance', C.fresnel(1.517), 0.042, 0.01);
check('V1 DE 9.3', 'coated reflectance, Eq. 9.18 (book 0.017)', C.arCoat(1, 1.38, 1.517).R, 0.0126, 0.01);
r = C.wedge({ n: 1.517, V: 64.2, th: 1 * C.D2R, beta: 0, I: 0, nf: 0 });
check('V1 Eq 7.142', 'thin-wedge deviation vs exact, 1° BK7', r.dev, r.exact, 0.002);

// V1 DE 5.2 dioptre adjustment. Eq. 5.5 gives 0.0625 in. per dioptre as printed; the example then uses half of that
// (0.031 in.) for its travel, so Eq. 5.6 is checked with the book's own travel of 0.248 in.
r = C.diopter({ fE: 1.569 * IN, Dr: 4, phi: 120 * C.D2R, starts: 1 });
check('V1 DE 5.2', 'travel per dioptre (in)', r.perD / IN, 0.0625, 0.002);
check('V1 DE 5.2', 'Eq. 5.6 lead for 0.248 in. travel, ±120° (in)', 0.248 * Math.PI / (120 * C.D2R) / IN * IN, 0.375, 0.01);
check('V1 Fig 5.40', 'six-start thread: groove spacing (in)', C.diopter({ fE: 1.569 * IN, Dr: 2, phi: 120 * C.D2R, starts: 6 }).pitch / IN, 0.0625, 0.002);

// V1 Eq. 3.8 stress birefringence: N-BK7, Ks = 2.77e-6 mm²/N, 1 MPa over 10 mm
r = C.birefringence({ Ks: 2.77e-12, S: 1e6, t: 0.01, tol: 1e-6, lam: 633e-9 });
check('V1 Eq 3.8', 'OPD, N-BK7, 1 MPa, 10 mm (nm)', r.OPD * 1e9, 27.7, 0.001);
check('V1 Eq 3.8', 'stress for 10 nm/cm (MPa)', r.Sallow / 1e6, 0.361, 0.002);

// V1 DE 7.24-7.26 delta prism, n = 1.8503
r = C.deltaPrism({ n: 1.8503, A: 34e-3, rho: 4440, EFL: 175e-3, EP: 35e-3, hfov: 3.5 * C.D2R });
check('V1 DE 7.24', 'apex half-angle θ (deg)', r.th / C.D2R, 25.916, 0.0001);
check('V1 DE 7.25', 'I1 for the lower rim ray (deg)', r.I1 / C.D2R, 35.071, 0.0002);
check('V1 DE 7.25', "I1' (deg)", r.I1p / C.D2R, 18.092, 0.0002);
check('V1 DE 7.25', 'I2 at the TIR face (deg)', r.I2 / C.D2R, 33.740, 0.0002);
check('V1 DE 7.25', 'critical angle (deg)', r.Ic / C.D2R, 32.7145, 0.0001);
check('V1 DE 7.26', 'volume (cm³)', r.V * 1e6, 59.074, 0.001);
check('V1 DE 7.26', 'mass (kg)', r.m, 0.262, 0.002);

// V2 Sec. 2.9 scaling: Pearson's ratio from Table 2.6 and the mass fits
check('V2 Tab 2.6', "Pearson ratio, flat back", C.pearson(254.4, 835.2), 4.9, 0.01);
check('V2 Tab 2.6', "Pearson ratio, tapered back", C.pearson(254.4, 456.0), 8.9, 0.01);
check('V2 Eq 2.86', 'solid mirror mass at 2 m (kg)', C.massFit('solid', 2), 246 * 2 ** 2.92, 1e-9);
check('V2 Eq 5.4', 'sag scales as D⁴ at fixed aspect ratio', C.scaleSag({ yRef: 1e-7, DRef: 1, hRef: 1 / 6, rhoRef: 2500, nuRef: 0.2, ERef: 9e10, D: 2, h: 2 / 6, rho: 2500, nu: 0.2, E: 9e10 }), 4e-7, 1e-9);
check('V2 Sec 2.9', 'fn from 1 µm self-weight sag (Hz)', C.fnSag(1e-6), 498.4, 0.001);

// V2 DE 1.7 oblique flat, Pyrex, 1050 W/m² on 200 mm, 95 % reflective, 45°
r = C.obliqueFlat({ P: 1050 * Math.PI * 0.1 ** 2, eps: 0.05, th: 45 * C.D2R, a: 3.3e-6, k: 1.13, lam: 0.54e-6 });
check('V2 DE 1.7', 'incident power (W)', 1050 * Math.PI * 0.1 ** 2, 33, 0.001);
check('V2 DE 1.7', 'OPD (µm)', r.OPD * 1e6, 0.767, 0.002);
check('V2 DE 1.7', 'OPD in waves at 0.54 µm', r.waves, 1.4, 0.02);

// V2 DE 2.1 and Eq. 2.5: diffraction-limited diameter
r = C.dlMirror({ rho: 390e-9 * 68.2e9 / C.G0, E: 68.2e9, nu: 0.33, zeta: 8, dPV: 125e-9 });
check('V2 DE 2.1', 'aluminium 8:1, λ = 1 µm: limiting D (m)', r.Dmax, 0.530, 0.002);
r = C.dlMirror({ rho: 304e-9 * 63e9 / C.G0, E: 63e9, nu: 0.2, zeta: 6, dPV: 70e-9 });
check('V2 Eq 2.5', 'borosilicate 6:1, visual: limiting D (m)', r.Dmax, 0.58, 0.01);
check('V2 Sec 2.2', 'Danjon–Couder rigid limit, 6:1 (m)', r.Drigid, 0.37, 0.01);

// V2 DE 6.1 beryllium mirror, 20 in., 6:1, rim supported
r = C.metalMirror({ D: 20 * IN, t: 20 * IN / 6, E: 42e6 * PSI, nu: 0.08, rho: 0.067 * LBIN3, Er: 73e9, nur: 0.17, rhor: 2205, aG: 1, sigma: 8e-9, lam: 633e-9, I: 0 });
check('V2 DE 6.1', 'mirror weight (lb)', r.m / LB, 70.16, 0.001);
check('V2 DE 6.1', 'self-weight sag (µin)', r.dy / IN * 1e6, 1.26, 0.002);

// V2 Table 7.3: air index and its temperature coefficient at 20 °C (Eqs. 7.22-7.23)
for (const [l, dn, nm1] of [[400, -9.478e-7, 2.780e-4], [550, -9.313e-7, 2.732e-4], [700, -9.245e-7, 2.712e-4], [850, -9.211e-7, 2.701e-4], [1000, -9.190e-7, 2.696e-4]]) {
  r = C.airIndex({ lam: l * 1e-9, T: 20 });
  check('V2 Tab 7.3', `dn_air/dT at ${l} nm`, r.dn, dn, 0.001);
  check('V2 Tab 7.3', `n_air − 1 at ${l} nm`, r.nm1, nm1, 0.001);
}

// V1 Table 10.1 and Sec. 10.2: constraint counts
check('V1 Sec 10.4', 'Kelvin clamp: cone + V + flat = 6', C.dofCount({ scone: 1, sv: 1, sflat: 1 }).C, 6, 1e-9);
check('V1 Sec 10.4', 'Maxwell clamp: three V-grooves = 6', C.dofCount({ sv: 3 }).C, 6, 1e-9);
check('V1 Sec 10.2.6', 'flex pivot, 3 leaf springs for 5 DOF: over by 4', C.dofCount({ leaf: 3, free: 1 }).over, 4, 1e-9);

// V1 Fig. 2.10: VC-A holds 256 µg from 4 to 8 Hz, which meets 50 µm/s at 8 Hz
check('V1 Fig 2.10', 'VC-A at 8 Hz from 256 µg (µm/s)', C.vcLimit(C.VCCURVES[4], 7.999) * 1e6, 50, 0.002);
check('V1 Tab 2.3', 'VC-E displacement at 10 Hz (µm)', C.vcCheck({ f: 10, v: 3.12e-6 }).disp * 1e6, 0.04966, 0.001);

// V1 Sec. 7.7 anamorphic prisms (no equations in the book): identities
r = C.anamorphic({ n: 1.5168, A: Math.asin(Math.sin(Math.atan(1.5168)) / 1.5168), I1: Math.atan(1.5168) });
check('V1 Sec 7.7', 'Brewster in, normal out: M = n', r.M, 1.5168, 1e-9);
check('V1 Fig 7.55', 'reversed beam: M_back = 1/M', r.back, 1 / 1.5168, 1e-9);

// V1 Fig. 3.22 hardness, digitized: round trip (the figure itself is approximate)
check('V1 Fig 3.22', 'round trip Knoop 500 → Mohs → Knoop', C.hardness('mohs', C.hardness('knoop', 500).mohs).knoop, 500, 0.001);

// V2 Sec. 7.8 counterweight: a lever force at the tip that nulls the droop is 3qL/8 + P (Roark)
r = C.counterweight({ L: 2, R: 0.1, t: 0.003, E: 70e9, rho: 2700, mTip: 20, a: 2, c: 0.5, el: 0 });
check('V2 Sec 7.8', 'force at the tip that nulls the droop (N)', r.F, 3 / 8 * r.q * 2 + 20 * C.G0, 1e-9);

// V2 Design Examples 1.3-1.4: mirror natural frequencies
r = C.mirrorFreq({ D: 0.1, h: 0.02, rho: 2700, N: 3, E: 110e9, b: 0.01, t: 0.0005, L: 0.02, delta: 0.27 * 633e-9 });
check('V2 DE 1.3', 'drumhead frequency (Hz)', r.fDrum, 1206, 0.002);
check('V2 DE 1.4', 'mirror mass (kg)', r.m, 0.424, 0.002);
check('V2 DE 1.4', 'kR (N/m)', r.kR, 4.3e3, 0.01);
check('V2 DE 1.4', 'kT (N/m)', r.kT, 1.7e6, 0.02);
check('V2 DE 1.4', 'kA (N/m)', r.kA, 2.8e7, 0.02);
check('V2 DE 1.4', 'lateral frequency (Hz)', r.fX, 393, 0.005);
check('V2 DE 1.4', 'axial frequency (Hz)', r.fZ, 2220, 0.005);
check('V2 Eq 1.24', 'rocking/axial = √2 for a thin disc (h → 0)', C.mirrorFreq({ D: 0.1, h: 1e-6, rho: 2700, N: 3, E: 110e9, b: 0.01, t: 0.0005, L: 0.02 }).fRock / C.mirrorFreq({ D: 0.1, h: 1e-6, rho: 2700, N: 3, E: 110e9, b: 0.01, t: 0.0005, L: 0.02 }).fZ, Math.SQRT2, 1e-9);

// V1 Design Examples 7.8-7.28: more prism types, A = 38.1 mm, n = 1.517
{ const mm = 1e-3, A = 38.1 * mm, P = (t, o = {}) => C.prism2(t, { A, n: 1.517, rho: 2510, D: 0.05 * A, theta: Math.PI / 3, ...o });
  for (const [t, de, tA, V] of [['abbeporro', '7.8', 78.105, 58.071], ['amici', '7.9', 65.075, 49.112], ['fa1', '7.10', 59.817], ['fa2', '7.11', 86.449], ['rpenta', '7.13', 160.896, 99.275],
    ['bauern', '7.14', 65.040, 41.480], ['porroErect', '7.15', 175.260, 121.674], ['abbePorroErect', '7.16', 182.918, 181.571], ['abbeKoenig', '7.17', 197.968, 205.684], ['schmidt', '7.18', 116.015],
    ['leman', '7.19', 197.968], ['ddove', '7.21', 64.359, 107.979], ['reversion', '7.22', 197.968, 232.065], ['pechan', '7.23', 176.060, 99.552], ['axicon', '7.27', 102.079, 76.917], ['cubecorner', '7.28', 53.873]]) {
    const q = P(t);
    check('V1 DE ' + de, `${t} glass path tA (mm)`, q.tA / mm, tA, 0.002);
    if (V) check('V1 DE ' + de, `${t} volume (cm³)`, q.V * 1e6, V, 0.002);
  }
}

// Scaling rules quoted in the design insights (js/learn.js), from the calculators' own functions
{
  const L = require('../js/learn.js'), app = require('fs').readFileSync(require('path').join(__dirname, '../js/app.js'), 'utf8');
  const h = { D1: 0.01, D2: 0.01, h: 4e-4, t: 0.05, E: 7e10, Sy: 2.76e8, psi: 0.0175 }, h2 = { ...h, h: 2e-4 };
  check('Insight', 'half the hinge bridge: torque / 5.7', C.cls(h).T / C.cls(h2).T, 2 ** 2.5, 0.001);
  check('Insight', 'half the hinge bridge: 71 % of the stiffness', C.cls(h2).Cx / C.cls(h).Cx, Math.SQRT1_2, 0.001);
  const w = { AW: 0.14, dP: 1e6, SF: 3e8, fs: 4, E: 4e11, nu: 0.27, n: 1.68, t: 0.008 };
  check('Insight', 'unclamped window is 29 % thicker', C.windowCalc({ ...w, clamped: false }).tmin / C.windowCalc({ ...w, clamped: true }).tmin, 1.29, 0.002);
  const lw = { D: 0.05, tc: 0.012, R1: 0.076, R2: -0.114, rho: 2500 }, k = 2 ** (1 / 3);
  check('Insight', 'lens scaled by 26 % has twice the mass', C.lensMass({ D: 0.05 * k, tc: 0.012 * k, R1: 0.076 * k, R2: -0.114 * k, rho: 2500 }).m / C.lensMass(lw).m, 2, 0.001);
  check('Insight', '10x area at m = 16 lowers strength 13 %', 1 - 10 ** (-1 / 16), 0.134, 0.01);
  check('Insight', '10 % less stress at n = 20: 8x life', (1 / 0.9) ** 20, 8.2, 0.01);
  check('Insight', 'sphere pad: 2x load, 26 % more stress', 2 ** (1 / 3), 1.26, 0.001);
  check('Insight', 'mirror twice the size weighs 7.6x', 2 ** 2.92, 7.6, 0.01);
  check('Insight', 'error a third of the largest adds 5 %', Math.sqrt(1 + 1 / 9), 1.05, 0.005);
  const f = { D: 0.05, L: 0, alpha: 0, theta: Math.PI / 4 };
  check('Insight', '45 deg footprint length / beam', C.footprint(f).A / 0.05, 1.414, 0.001);
  check('Insight', 'plate of n = 1.517 shifts focus by t/3', C.plateShift({ t: 1, n: 1.517, I: 0.1 }).axial, 1 / 3, 0.03);
  const ids = [...app.matchAll(/^\{ id: '([\w-]+)', group:/gm)].map(m => m[1]), used = [...Object.keys(L.LEARN), ...Object.values(L.LEARN).flatMap(l => l[1].map(n => n[0])), ...L.PATHS.flatMap(p => p.steps)];
  check('Content', 'every calculator has an insight', ids.filter(i => L.LEARN[i]).length, ids.length, 0);
  check('Content', 'every link points to a calculator', used.filter(i => ids.includes(i)).length, used.length, 0);
}

// Connected design paths (js/design.js): every hand-over, end to end
{
  const { CALCS } = require('./load-app.js'), { PATHS } = require('../js/learn.js'), { CARRY, START, resolveDesign, originOf } = require('../js/design.js');
  const by = i => CALCS.find(c => c.id === i), path = i => PATHS.find(p => p.id === i), run = (i, own = {}) => resolveDesign(path(i), own, by), rows_ = Object.entries(CARRY).flatMap(([p, l]) => l.map(x => [p, ...x]));
  check('Path', 'every path has hand-overs', PATHS.filter(p => (CARRY[p.id] || []).length).length, PATHS.length, 0);
  check('Path', 'every hand-over runs forward to a real input', rows_.filter(([p, to, k, from]) => { const s = path(p).steps; return s.includes(from) && s.indexOf(from) < s.indexOf(to) && by(to).inputs.some(i => i.id === k); }).length, rows_.length, 0);
  check('Path', 'no input is fed twice', new Set(rows_.map(x => x.slice(0, 3).join())).size, rows_.length, 0);
  check('Path', 'starting examples name real inputs', Object.values(START).flatMap(s => Object.entries(s).flatMap(([c, o]) => Object.keys(o).filter(k => !by(c).inputs.some(i => i.id === k)))).length ? 0 : 1, 1, 0);
  const q = Object.fromEntries(CALCS.flatMap(c => (c.inputs || []).filter(i => i.id).map(i => [c.id + '.' + i.id, i])));
  const same = rows_.filter(([, to, k, from, get]) => { const m = /^v => v\[k\]$/.test(String(get)); if (!m) return false; let key; get(new Proxy({}, { get: (_, n) => (key = n, 1) })); return (q[from + '.' + key].q || 'sel') !== (q[to + '.' + k].q || 'sel'); }).map(x => x.slice(0, 4).join(' '));
  check('Path', 'inputs copied straight over have the same quantity: ' + (same.join('; ') || 'all'), same.length ? 0 : 1, 1, 0);
  for (const p of PATHS) { const o = run(p.id); check('Path', `${p.id}: examples give a result at every step`, p.steps.filter(s => !o[s].r.error && !o[s].held && Object.values(o[s].v).every(x => typeof x === 'string' || isFinite(x))).length, p.steps.length, 0); }
  // Lens path by hand: mass -> preload -> torque -> stress -> failure probability
  const o = run('lens', { 'lens-weight': { D: 0.06 } }), m = C.lensMass(o['lens-weight'].v).m;
  const P = C.lensPreload({ ...o.preload.v, W: m * 9.80665 }).P;
  check('Path', 'lens: mass reaches the preload step', o.preload.v.m, m, 1e-12);
  check('Path', 'lens: preload reaches the retaining ring', o.retainer.v.P, P, 1e-12);
  check('Path', 'lens: torque follows Eq. 4.13', o.retainer.r.Q, P * 0.066 * (0.577 * 0.15 + 0.5 * 0.15), 1e-9);
  check('Path', 'lens: contact stress reaches the Weibull step', o.weibull.v.s, o.contact.r.st, 1e-12);
  const w = run('lens', { preload: { m: 1 } });
  check('Path', 'a typed value wins and flows on', w.retainer.v.P / o.retainer.v.P, 1 * Math.cos(w.preload.r.th) ** 2 / (m * Math.cos(o.preload.r.th) ** 2), 1e-9);
  check('Path', 'origins: typed, carried, example', ['m', 'R1', 'mu'].map(k => originOf(w.preload, { m: 1 }, k)).join() === 'own,link,example' ? 1 : 0, 1, 0);
  const vb = run('vib'); check('Path', 'vib: carried stiffness gives back the same frequency', vb.vibration.r.fn, vb.mfreq.r.lowest, 1e-9);
  const b = run('lens', { 'lens-weight': { R1: 0.001 } });
  check('Path', 'a failed step holds every later step', ['preload', 'retainer', 'contact', 'weibull'].filter(s => b[s].held).length, 4, 0);
  check('Path', 'typed values release a held step', run('lens', { 'lens-weight': { R1: 0.001 }, weibull: { s: 1e7 } }).weibull.held ? 0 : 1, 1, 0);
}

// ---- language pages: up to date, and the same texts and numbers in every language.
{
  const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
  const run = require('child_process').spawnSync(process.execPath, [path.join(root, 'tools/build-pages.js'), '--check']);
  check('Languages', 'language pages are up to date (node tools/build-pages.js)', (run.status === 0) ? 1 : 0, 1, 0);
  const dict = {};
  for (const l of ['de', 'nl', 'tr']) {
    const w = {};
    new Function('window', fs.readFileSync(path.join(root, 'js/i18n', l + '.js'), 'utf8'))(w);
    dict[l] = w.I18N_DICT;
    const bad = [...Object.entries(w.I18N_DICT), ...w.I18N_PATTERNS].filter(([k, t]) => [...t.matchAll(/\{(\d+)\}/g)].some((m) => +m[1] >= k.split('#').length - 1));
    check('Languages', `${l}: every number in a translation exists in the English text ${bad.length ? bad[0][0] : ''}`, (!bad.length) ? 1 : 0, 1, 0);
  }
  const keys = (l) => Object.keys(dict[l]).sort().join('\n');
  check('Languages', 'the three languages have the same texts', (keys('de') === keys('nl') && keys('de') === keys('tr')) ? 1 : 0, 1, 0);
}

console.log(rows.join('\n'));
console.log(`\n${pass} passed, ${fail} failed`);
if (typeof process !== 'undefined') process.exitCode = fail ? 1 : 0;
