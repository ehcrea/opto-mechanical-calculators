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

console.log(rows.join('\n'));
console.log(`\n${pass} passed, ${fail} failed`);
if (typeof process !== 'undefined') process.exitCode = fail ? 1 : 0;
