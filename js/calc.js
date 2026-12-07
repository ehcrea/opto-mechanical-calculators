/* Opto-mechanical calculation core. All inputs and outputs in SI base units:
   m, N, Pa, kg, kg/m^3, 1/K, K (temperature differences), s.
   Equation numbers refer to Yoder & Vukobratovich, Opto-Mechanical Systems Design, 4th ed., Vol. 1 (2015). */
const G0 = 9.80665;
const D2R = Math.PI / 180;

/* Sag of a spherical surface at height r. R = 0 or Infinity means flat. Positive sag moves toward +z. */
function sag(R, r) {
  if (!R || !isFinite(R)) return 0;
  return R - Math.sign(R) * Math.sqrt(R * R - r * r);
}

/* C1. Lens volume, mass and centre of gravity (Sec. 4.3, Eqs. 4.1-4.9), by exact radial integration.
   Sign convention: a radius is positive when its centre lies to the right of the surface. */
function lensMass({ D, tc, R1, R2, rho }) {
  const a = D / 2, N = 4000;
  if ((R1 && isFinite(R1) && Math.abs(R1) < a) || (R2 && isFinite(R2) && Math.abs(R2) < a))
    return { error: 'A surface radius is smaller than the lens semi-diameter.' };
  let V = 0, M = 0, tmin = Infinity;
  for (let i = 0; i < N; i++) {
    const r = (i + 0.5) * a / N, dA = 2 * Math.PI * r * a / N;
    const z1 = sag(R1, r), z2 = tc + sag(R2, r), t = z2 - z1;
    tmin = Math.min(tmin, t);
    V += t * dA; M += (z2 * z2 - z1 * z1) / 2 * dA;
  }
  const te = tc + sag(R2, a) - sag(R1, a);
  return { V, m: V * rho, W: V * rho * G0, xcg: M / V, te, s1: sag(R1, a), s2: sag(R2, a),
    warn: tmin <= 0 ? 'Lens thickness goes to zero or below somewhere: check radii and centre thickness.' : null };
}

/* C2. Axial preload to hold a lens (Eqs. 4.10b, 4.11, 4.12a-c). W = lens weight (N). */
function lensPreload({ W, aAx, aRad, fs, mu, y1, y2, R1, R2 }) {
  const th1 = R1 && isFinite(R1) ? Math.asin(y1 / R1) : 0;
  const th2 = R2 && isFinite(R2) ? Math.asin(y2 / R2) : 0;
  const th = -th1 + th2;
  const Pax = W * aAx * fs;                        // Eq. 4.10b
  const Prad = (W * aRad / mu) * Math.cos(th) ** 2; // Eq. 4.11
  return { th1, th2, th, Pax, Prad, P: Math.max(Pax, Prad), governs: Prad > Pax ? 'radial' : 'axial' };
}

/* C3. Threaded retaining ring: torque (Eqs. 4.13, 4.14), thread stress and finest pitch (Eqs. 4.15-4.18). */
function retainer({ P, DT, muM, muG, Pmax, Sy, f, p }) {
  const Q = P * DT * (0.577 * muM + 0.5 * muG);  // Eq. 4.13 solved for Q
  const Qrule = P * DT / 5;                       // Eq. 4.14
  const pmin = 0.196 * f * Pmax / (DT * Sy);      // Eq. 4.18
  const St = p ? 0.196 * Pmax / (p * DT) : null;  // Eq. 4.17
  return { Q, Qrule, pmin, tpiMax: 0.0254 / pmin, St, sf: St ? Sy / St : null };
}

/* C7. Elastomeric ring mount: athermal thickness (Eqs. 4.27-4.30) and decentration (Eqs. 4.31, 4.32). */
function elastomer({ DG, aG, aM, ae, nu }) {
  const r = DG / 2, dA = aM - aG;
  const aeStar = ae * (1 + nu) / (1 - nu);                                    // Eq. 4.28
  const bayar = r * dA / (ae - aM);                                           // Eq. 4.27
  const bayarMod = r * dA / (aeStar - aM);
  const muench = r * (1 - nu) * dA / (ae - aM + nu * (ae - aG));              // Eq. 4.29
  const deluzio = r * ((1 - nu) / (1 + nu)) * dA / ((ae - aG) - (7 - 6 * nu) * dA / (4 * (1 + nu))); // Eq. 4.30
  return { aeStar, bayar, bayarMod, muench, deluzio };
}
function elastomerDecenter({ W, aG, te, DG, tE, Ee, nu }) {
  const Se = Ee / (2 * (1 + nu));                                              // Eq. 4.32
  const delta = 2 * aG * W * te / (Math.PI * DG * tE * (Ee / (1 - nu * nu) + Se)); // Eq. 4.31
  return { Se, delta };
}

/* D1. Contact stress at an annular lens-mount interface (Sec. 11.4.6, Eqs. 11.32, 11.36-11.42, 11.51, 11.53). */
function contactStress({ type, R, convex, RT, yC, P, EG, nuG, EM, nuM }) {
  const D1 = 2 * Math.abs(R);
  let D2 = null, K1;
  if (type === 'tangent') K1 = 1 / D1;
  else {
    D2 = type === 'sharp' ? 0.102e-3 : 2 * RT;
    K1 = (convex ? D1 + D2 : D1 - D2) / (D1 * D2);
  }
  const K2 = (1 - nuG * nuG) / EG + (1 - nuM * nuM) / EM; // Eq. 11.37
  const p = P / (2 * Math.PI * yC);
  if (K1 <= 0) return { error: 'For a concave surface the mount radius must be smaller than the lens radius.' };
  const sc = 0.798 * Math.sqrt(K1 * p / K2);               // Eq. 11.51
  const st = (1 - 2 * nuG) * sc / 3;                        // Eq. 11.32
  const dy = 1.6 * Math.sqrt(p * K2 / K1);                  // Eq. 11.40
  const sAvg = P / (2 * Math.PI * yC * dy);                 // Eq. 11.42
  return { D1, D2, K1, K2, p, sc, st, dy, sAvg, stAvg: (1 - 2 * nuG) * sAvg / 3 };
}

/* D4. Radial stress at low temperature, hoop stress, high-temperature gap (Eqs. 11.59-11.65). dT = Tmin - TA (negative). */
function radialThermal({ DG, tC, dr, EG, EM, aG, aM, dTlow, dThigh, Sy, tA }) {
  const dA = aM - aG;
  const K4 = dA / (1 / EG + DG / (2 * EM * tC));          // Eq. 11.61
  const K5 = 1 + 2 * dr / (DG * dTlow * dA);              // Eq. 11.62
  const interference = -dTlow * dA * DG / 2 - dr;         // >0 means the cell closes onto the rim
  const sR = interference > 0 ? -K4 * K5 * dTlow : 0;     // Eq. 11.59 (compressive, positive value)
  const sM = sR * DG / (2 * tC);                          // Eq. 11.63
  const gapHigh = dA * (DG / 2) * dThigh;                 // Eq. 11.64
  const gapTot = dr + gapHigh;
  const tilt = tA ? Math.atan(2 * gapTot / (2 * tA)) : null; // Eq. 11.65 with d_bore - d_lens = 2*gap
  return { K4, K5, interference, sR, sM, sfCell: sM > 0 ? Sy / sM : Infinity, gapHigh, gapTot, tilt };
}

/* D5. Preload change with temperature, bulk-effects K3 (Eqs. 11.66, 11.72-11.74). */
function preloadK3({ DG, tE, yC, DM, tC, EG, EM, aG, aM, PA, TA, Tmin, Tmax, W, aReq }) {
  const AG = 2 * yC + tE <= DG ? 2 * Math.PI * yC * tE
    : Math.PI / 4 * (DG - tE + 2 * yC) * (DG + tE - 2 * yC);   // Eqs. 11.73a, b
  const AM = Math.PI * tC * (DM + tC);                          // Eq. 11.74
  const CG = 2 * tE / (EG * AG), CM = tE / (EM * AM);
  const K3 = -(aM - aG) * tE / (CG + CM);                       // Eq. 11.72
  const Pmin = PA + K3 * (Tmin - TA), PmaxT = PA + K3 * (Tmax - TA);
  const Tc = K3 !== 0 ? TA - PA / K3 : Infinity;                // preload vanishes here
  const gap = PmaxT < 0 ? (aM - aG) * tE * (Tmax - Tc) : 0;     // DE 11.12 logic
  const Preq = W * aReq;
  const PAneeded = Preq - K3 * (Tmax - TA);
  return { AG, AM, CG, CM, K3, Pmin, PmaxT, Tc, gap, Preq, PAneeded, truncated: 2 * yC + tE > DG };
}

/* E1. Weibull probability of failure (Eq. 11.14), with optional area scaling A/A0. */
function weibull({ s, s0, m, A, A0 }) {
  const ar = A && A0 ? A / A0 : 1;
  return { Pf: 1 - Math.exp(-ar * (s / s0) ** m), ar };
}
function weibullStress({ Pf, s0, m, A, A0 }) {
  const ar = A && A0 ? A / A0 : 1;
  return s0 * (-Math.log(1 - Pf) / ar) ** (1 / m);
}

/* G1/G2. Plane-parallel circular window under pressure (Eqs. 6.2, 6.7, 6.9-6.11; Roark plate formulas). */
function windowCalc({ AW, dP, SF, fs, clamped, E, nu, n, t }) {
  const KW = clamped ? 0.75 : 1.25;
  const tmin = 0.5 * AW * Math.sqrt(KW * fs * dP / SF);  // Eq. 6.2
  const a = AW / 2, m = 1 / nu, W = dP * Math.PI * a * a;
  const res = { KW, tmin };
  if (t) {
    res.stress = KW * dP * a * a / (t * t);
    res.sf = SF / res.stress;
    const k = clamped ? (m * m - 1) : (m - 1) * (5 * m + 1);
    res.defl = 3 * W * k * a * a / (16 * Math.PI * E * m * m * t ** 3); // Eq. 6.11 (clamped), Roark (simply supported)
    res.opd = 0.00889 * (n - 1) * dP * dP * AW ** 6 / (E * E * t ** 5);   // Eq. 6.7 (simply supported)
  }
  return res;
}
const pressureFromAccel = (rho, aG, t) => rho * aG * G0 * t;  // Eq. 6.9
const pressureFromMach = (Pinf, M) => 0.7 * Pinf * M * M;     // Eq. 6.10

/* H1. Plane-parallel plate image shifts (Eqs. 7.3, 7.4). */
function plateShift({ t, n, I }) {
  const s = Math.sin(I), c = Math.cos(I);
  return { axial: t * (n - 1) / n, lateral: t * s * (1 - c / Math.sqrt(n * n - s * s)) };
}

/* H3. Prism geometry (Sec. 7.3, 7.5; Eqs. 7.14-7.29, 7.48-7.52, 7.87-7.94). Lengths in m, V in m^3. */
function prism(type, { A, n, rho, B, D }) {
  const out = { dims: [], tA: 0, V: 0 };
  const d = (k, v, note) => out.dims.push([k, v, note]);
  if (type === 'right') {
    out.tA = A; d('A', A, 'face'); d('B', Math.SQRT2 * A, 'hypotenuse');
    out.V = 0.5 * A ** 3;
    const Ic = Math.asin(1 / n), I1p = Math.PI / 4 - Ic;
    out.Ic = Ic; out.fovTIR = Math.asin(Math.min(1, n * Math.sin(I1p)));
  } else if (type === 'cube') {
    out.tA = A; d('A', A, 'edge'); out.V = A ** 3;
  } else if (type === 'rhomboid') {
    const C = B - A; out.tA = A + B;
    d('B', B, 'axis displacement'); d('C', C, 'plate length'); d('D', Math.SQRT2 * A, 'reflecting face'); d('E', 2 * A + C, 'overall length');
    out.V = A ** 3 + A * A * C;
  } else if (type === 'porro') {
    out.tA = 2 * A + D; d('B', 2 * A + D, 'hypotenuse length'); d('C', Math.SQRT2 * A, 'reflecting face'); d('D', D, 'chamfer allowance');
    out.V = A ** 3 + A * A * D;
  } else if (type === 'penta') {
    out.tA = 3.414 * A; d('B', 0.414 * A, ''); d('C', 1.082 * A, 'reflecting face'); d('D', 2.414 * A, '');
    out.V = 1.5 * A ** 3;
  } else if (type === 'dove') {
    const th = 45 * D2R, I = 45 * D2R, a = 0.05 * A;
    const Ip = Math.asin(Math.sin(I) / n), del = I - Ip;
    out.tA = 2 * (A / 2 + a) / Math.sin(del);
    const Bd = (A + 2 * a) * (1 / Math.tan(del) + 1 / Math.tan(th));
    d('a', a, 'edge land'); d('B', Bd, 'base length'); d('C', Bd - 2 * a, ''); d('D', Bd - 2 * (A + a), 'top face');
    out.V = A * Bd * (A + 2 * a) - A * (A + 2 * a) ** 2 - A * a * a;
    out.delta = del;
  }
  out.m = out.V * rho;
  out.airEq = out.tA / n;
  out.shift = out.tA * (n - 1) / n;
  return out;
}

/* I2. Adhesive bond area (Eq. 8.8) and the reverse: tolerable acceleration. W = weight (N). */
function bond({ W, aG, fs, J, n }) {
  const Q = W * aG * fs / J;
  return { Q, d1: Math.sqrt(4 * Q / Math.PI), dn: Math.sqrt(4 * Q / (Math.PI * n)) };
}
const bondAccel = ({ W, fs, J, Q }) => J * Q / (W * fs);

/* B1. Miles equation for an SDOF mount under random vibration (Eqs. 2.1, 2.2). */
function miles({ m, k, fn, zeta, psd }) {
  const f = fn || Math.sqrt(k / m) / (2 * Math.PI);
  const sig = Math.sqrt(Math.PI * f * psd / (4 * zeta));
  const xrms = sig * G0 / (2 * Math.PI * f) ** 2;
  return { fn: f, Q: 1 / (2 * zeta), sig, s3: 3 * sig, xrms, x3: 3 * xrms };
}

/* A2. Figures of merit for a material record (E GPa, a ppm/K, rho g/cc, k W/mK). */
function merit(mt) {
  return {
    spec: mt.E && mt.rho ? mt.E / mt.rho : null,                 // specific stiffness, GPa/(g/cc) = MN m/kg
    dist: mt.a != null && mt.k ? mt.a / mt.k : null,             // thermal distortion, (ppm/K)/(W/mK) = um/W
    Kc: mt.E && mt.nu != null ? (1 - mt.nu * mt.nu) / mt.E : null // (1 - nu^2)/E, 1/GPa
  };
}

const OMC = { G0, D2R, sag, lensMass, lensPreload, retainer, elastomer, elastomerDecenter, contactStress, radialThermal,
  preloadK3, weibull, weibullStress, windowCalc, pressureFromAccel, pressureFromMach, plateShift, prism, bond, bondAccel, miles, merit };
if (typeof module !== 'undefined') module.exports = OMC;
