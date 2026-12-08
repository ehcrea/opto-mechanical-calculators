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

console.log(rows.join('\n'));
console.log(`\n${pass} passed, ${fail} failed`);
if (typeof process !== 'undefined') process.exitCode = fail ? 1 : 0;
