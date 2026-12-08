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

/* ===================== Phase 2 ===================== */

/* C4. Continuous flange retainer (Eqs. 4.19-4.23): a = outer and b = inner radius of the cantilevered annulus.
   t = 0 designs the thickness for the safety factor; otherwise the given thickness is checked. */
function flange({ P, a, b, E, nu, Sy, fs, t }) {
  if (!(a > b && b > 0)) return { error: 'The outer radius a must be larger than the inner radius b.' };
  const m = 1 / nu, L = Math.log(a / b), a2 = a * a, b2 = b * b;
  const KA = 3 * (m * m - 1) * (a2 * a2 - b2 * b2 - 4 * a2 * b2 * L) / (4 * Math.PI * m * m * E * a2);   // Eq. 4.20
  const KB = 3 * (m * m - 1) * (m + 1) * (2 * L + b2 / a2 - 1) * (b2 * b2 + 2 * a2 * b2 * L - a2 * b2)
    / (4 * Math.PI * m * m * E * (b2 * (m + 1) + a2 * (m - 1)));                                         // Eq. 4.21
  const KC = 3 / (2 * Math.PI) * (1 - (2 * m * b2 - 2 * b2 * (m + 1) * L) / (a2 * (m - 1) + b2 * (m + 1))); // Eq. 4.23
  const tmin = Math.sqrt(fs * KC * P / Sy);                                                              // Eq. 4.22
  const tt = t > 0 ? t : tmin;
  const delta = (KA - KB) * P / tt ** 3;                                                                 // Eq. 4.19
  const SB = KC * P / (tt * tt);
  return { KA, KB, KC, tmin, t: tt, delta, SB, sf: Sy / SB, k: P / delta };
}

/* C5 / I1. N cantilevered spring clips (Eqs. 4.24, 4.25, 8.5). P = total preload. */
function clips({ P, N, L, b, t, E, nu, Sy }) {
  const delta = (1 - nu * nu) * 4 * P * L ** 3 / (E * b * t ** 3 * N);   // Eq. 4.24
  const SB = 6 * P * L / (b * t * t * N);                               // Eq. 4.25
  const phi = (1 - nu * nu) * 6 * L * L * P / (E * b * t ** 3 * N);     // Eq. 8.5 (radians)
  return { delta, SB, sf: Sy / SB, phi, k: P / delta };
}

/* Straddling spring (Eqs. 8.6, 8.7): a spring held at both ends and loaded at its centre. Pi = preload per spring. */
function straddle({ Pi, L, b, t, E, nu, Sy }) {
  const delta = 0.0625 * (1 - nu * nu) * Pi * L ** 3 / (E * b * t ** 3); // Eq. 8.6
  const SB = 0.75 * Pi * L / (b * t * t);                                // Eq. 8.7
  return { delta, SB, sf: Sy / SB };
}

/* Resilient (elastomer) pad that is compressed to preload a prism (Eqs. 8.1-8.4).
   Cs = compressive stress for the chosen durometer and deflection (manufacturer chart), pct = deflection as a fraction of tP.
   Solves the pad size (diameter, square side or ring OD) that compresses by pct under the preload. */
function resilientPad({ P, Cs, pct, tP, shape, ID }) {
  const delta0 = pct * tP;
  const f = s => {
    const SF = shape === 'ring' ? (s - ID) / (4 * tP) : s / (4 * tP);                        // Eq. 8.2
    const A = shape === 'square' ? s * s : shape === 'ring' ? Math.PI / 4 * (s * s - ID * ID) : Math.PI * s * s / 4; // Eq. 8.4
    const CCM = Cs * (1 + 2 * SF * SF) / pct;                                                 // Eq. 8.1 (100·Cs/percent)
    return { SF, A, CCM, delta: P * tP / (CCM * A) };                                          // Eq. 8.3
  };
  let lo = shape === 'ring' ? ID * (1 + 1e-9) + 1e-9 : 1e-6, hi = 10;
  if (f(hi).delta > delta0) return { error: 'The pad would have to be larger than 10 m: check the inputs.' };
  for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; f(mid).delta > delta0 ? lo = mid : hi = mid; }
  const s = (lo + hi) / 2;
  return { size: s, ...f(s), delta0 };
}

/* C8. Axial length of a spacer or shoulder between two lenses (Eqs. 5.1-5.3).
   Optical sign convention: a radius is positive when its centre lies to the right. RJ = rear surface of the first lens,
   RK = front surface of the second, t = axial air space between their vertices. */
function spacer({ t, RJ, yJ, RK, yK }) {
  if ((RJ && Math.abs(RJ) < yJ) || (RK && Math.abs(RK) < yK)) return { error: 'A contact height is larger than its surface radius.' };
  const SJ = sag(RJ, yJ), SK = sag(RK, yK);
  return { SJ, SK, L: t + SK - SJ };
}

/* D2. Spherical (point) and cylindrical (short-line) pad contacts on an optical surface (Eqs. 11.32-11.42).
   surf: 'convex' | 'concave' | 'flat'; R = optic surface radius, Rp = pad radius, N pads share P, b = cylinder length. */
function padStress({ pad, surf, R, Rp, P, N, b, EG, nuG, EM, nuM }) {
  const D1 = 2 * Math.abs(R), D2 = 2 * Rp, Pi = P / N;
  let K1 = surf === 'flat' || !R ? 1 / D2 : surf === 'convex' ? (D1 + D2) / (D1 * D2) : (D1 - D2) / (D1 * D2); // Eq. 11.37a-c
  const flatterPad = surf === 'concave' && K1 <= 0;
  K1 = Math.abs(K1);
  const K2 = (1 - nuG * nuG) / EG + (1 - nuM * nuM) / EM;                                  // Eq. 11.38
  const ratio = (1 - 2 * nuG) / 3;                                                          // Eq. 11.32
  if (pad === 'sph') {
    const sc = 0.918 * Math.cbrt(K1 * K1 * Pi / (K2 * K2));                                // Eq. 11.39
    const rc = 0.721 * Math.cbrt(Pi * K2 / K1);                                             // Eq. 11.35
    const sAvg = Pi / (Math.PI * rc * rc);                                                  // Eq. 11.36
    return { Pi, K1, K2, sc, st: ratio * sc, rc, width: 2 * rc, sAvg, stAvg: ratio * sAvg, flatterPad };
  }
  const p = Pi / b;
  const sc = 0.798 * Math.sqrt(p * K1 / K2);                                                // Eq. 11.40
  const dy = 1.6 * Math.sqrt(K2 * p / K1);                                                  // Eq. 11.41
  const sAvg = Pi / (b * dy);                                                               // Eq. 11.42
  return { Pi, p, K1, K2, sc, st: ratio * sc, width: dy, sAvg, stAvg: ratio * sAvg, flatterPad };
}

/* D3. Bending of a plate-like optic held at unequal radii on its two sides (Eqs. 11.54-11.59). */
function offsetBend({ P, y1, y2, tE, E, nu }) {
  const m = 1 / nu, ya = Math.min(y1, y2), yb = Math.max(y1, y2);
  const K6 = 3 * P / (2 * Math.PI * m);                                                               // Eq. 11.55
  const K7 = 0.5 * (m - 1) + (m + 1) * Math.log(yb / ya) - (m - 1) * ya * ya / (2 * yb * yb);        // Eq. 11.56
  const K8 = 3 * P * (m * m - 1) / (2 * Math.PI * E * m * m);                                         // Eq. 11.58
  const K9 = ((3 * m + 1) * yb * yb - (m - 1) * ya * ya) / (2 * (m + 1)) - ya * ya * (Math.log(yb / ya) + 1); // Eq. 11.59
  return { K6, K7, K8, K9, sT: K6 * K7 / (tE * tE), dSag: K8 * K9 / tE ** 3 };                          // Eqs. 11.54, 11.57
}

/* E2. Fracture mechanics (Eqs. 11.12a, b): critical stress for a flaw of depth c, and critical flaw for a stress.
   Y is the crack geometry factor: √π in Eq. 11.12b; 1.12 for a shallow surface crack. */
function fracture({ KIC, c, Y, s }) {
  const sCr = KIC / (Y * Math.sqrt(Math.PI * c));
  const cCr = s > 0 ? (KIC / (Y * s)) ** 2 / Math.PI : null;
  return { sCr, cCr };
}

/* F1-F3. Self-weight sag of a plate-like optic with its axis vertical.
   circ: simply supported around the rim (Eqs. 11.1-11.3; Roark, same as Eq. 9.20 with 5m + 1);
   rect: rim-supported rectangle (Eq. 9.21), a = long side, b = short side;
   three: three points at the optimum 68 % zone (Eq. 9.22). rho = mass density, aG in g. */
function selfWeight({ shape, D, a, b, t, E, nu, rho, aG }) {
  const g = rho * G0 * aG;                     // weight density
  let dy;
  if (shape === 'rect') {
    const lo = Math.max(a, b), sh = Math.min(a, b), xi = sh / lo, w = g * t;
    dy = 0.1442 * w * sh ** 4 / (E * t ** 3 * (1 + 2.21 * xi ** 3));
  } else if (shape === 'three') dy = 0.343 * g * (D / 2) ** 4 * (1 - nu * nu) / (E * t * t);
  else dy = 3 * g * (D / 2) ** 4 * (5 + nu) * (1 - nu) / (16 * E * t * t);
  const mass = rho * t * (shape === 'rect' ? a * b : Math.PI * D * D / 4);
  return { dy, mass };
}
/* Thickness for a given allowable sag: every case above scales as 1/t². */
const selfWeightThickness = (v, allow) => v.t * Math.sqrt(selfWeight(v).dy / allow);

/* H2. Largest unvignetted field of a telescope with unsilvered Porro prisms in the converging beam (DE 7.3; Eqs. 7.1, 7.11, 7.12). */
function porroField({ n, EFL, EP }) {
  const Ic = Math.asin(1 / n), Ip = Math.PI / 4 - Ic;
  const I = Math.asin(Math.min(1, n * Math.sin(Ip)));
  const H = EFL * Math.tan(I) - EP / 2;
  return { Ic, Ip, I, H, half: H > 0 ? Math.atan(H / EFL) : 0, fno: EFL / EP };
}

/* I4. Elliptical beam print on a tilted flat mirror (Eqs. 9.6-9.14). theta = mirror tilt to the axis, alpha = beam divergence. */
function footprint({ D, L, alpha, theta }) {
  const W = D + 2 * L * Math.tan(alpha);                                     // Eq. 9.6
  const E = W * Math.cos(alpha) / (2 * Math.sin(theta - alpha));             // Eq. 9.7
  const F = W * Math.cos(alpha) / (2 * Math.sin(theta + alpha));             // Eq. 9.8
  const A = E + F, G = A / 2 - F;                                            // Eqs. 9.9, 9.10
  const B = A * W / Math.sqrt(A * A - 4 * G * G);                            // Eq. 9.11
  return { W, E, F, A, G, B };
}

/* J1. Struts (Sec. 10.3.1, Eqs. 10.1, 10.2a, 10.5). type: 'rod' | 'stepped' (ends of diameter d, centre Dc, lengths 1:5:1)
   | 'blade' (ends are thin rectangular blades bw wide with the area of a d-diameter rod, centre Dc).
   Bending stiffness: lateral stiffness of a cantilever loaded at its free end, integrated over the sections exactly. */
function strut({ type, L, d, Dc, bw, E }) {
  const Ar = Math.PI * d * d / 4, Ir = Math.PI * d ** 4 / 64, Ac = Math.PI * Dc * Dc / 4, Ic = Math.PI * Dc ** 4 / 64;
  let secs;  // [length, area, inertia]
  if (type === 'rod') secs = [[L, Ar, Ir]];
  else {
    const h = type === 'blade' ? Ar / bw : null, Ie = type === 'blade' ? bw * h ** 3 / 12 : Ir;
    secs = [[L / 7, Ar, Ie], [5 * L / 7, Ac, Ic], [L / 7, Ar, Ie]];
  }
  const Ct = 1 / secs.reduce((s, [l, A]) => s + l / (E * A), 0);                  // Eqs. 10.1, 10.5
  let x = 0, flex = 0;                                                            // δ = ∫ (L − x)² / (E·I) dx
  for (const [l, , I] of secs) { const u0 = L - x, u1 = L - x - l; flex += (u0 ** 3 - u1 ** 3) / (3 * E * I); x += l; }
  const Cb = 1 / flex;
  return { Ct, Cb, ratio: Ct / Cb, h: type === 'blade' ? Ar / bw : null, Cb7: type === 'rod' ? 3 * E * Ir / L ** 3 : null };
}

/* J2. Constricted leaf spring / elastic hinge made by two holes (Eqs. 10.12-10.20). Hole diameters D1, D2, bridge width h, sheet thickness t. */
function cls({ D1, D2, h, t, E, psi }) {
  const D = 2 / (1 / D1 + 1 / D2), r = Math.sqrt(h / D);
  const Cx = 0.48 * r * E * t;                          // Eq. 10.13
  const Cz = 0.56 * r * E * t / (1.2 + D / h);          // Eq. 10.14
  const kpsi = 0.093 * r * E * t * h * h;               // Eq. 10.15
  const T = psi * E * h * h * t / (10.7 / r);           // Eq. 10.16 solved for T (= kpsi·psi)
  const s = 0.58 * psi * E * r;                         // Eq. 10.17
  return { D, Cx, Cz, kpsi, T, s, ktheta: Cx * t * t / 12, kphi: Cz * t * t / 12 }; // Eqs. 10.18, 10.19
}

/* J3. Leaf spring and folded leaf spring (Eqs. 10.1, 10.6-10.11, 10.21-10.27). Leaf length L (along the load path), width b, thickness t. */
function leaf({ L, b, t, E, nu, F }) {
  const G = E / (2 * (1 + nu)), I = t * b ** 3 / 12;
  const fb = L ** 3 / (3 * E * I), fs = L / (G * b * t);                        // Eqs. 10.6, 10.7 per unit force
  const Ct = E * b * t / L;                                                     // Eq. 10.1
  const Cs = 1 / (fb + fs), Cf = 1 / (2 * (fb + fs));                           // in-plane; folded leaf Eq. 10.21
  const Cout = E * b * t ** 3 / (4 * L ** 3);                                   // out-of-plane cantilever
  const areaRatio = 8 * (L / b) ** 2 * (2 * (L / b) ** 2 + (1 + nu));            // Eq. 10.26
  return { G, Ct, Cs, Cf, Cout, bendShare: fb / (fb + fs), Lcrit: b * Math.sqrt((1 + nu) / 2), // Eq. 10.9
    tau: F / (b * t), sigma: 6 * F * L / (t * b * b), sigmaOut: 6 * F * L / (b * t * t), areaRatio };  // Eqs. 10.10, 10.11
}

const OMC = { G0, D2R, sag, lensMass, lensPreload, retainer, elastomer, elastomerDecenter, contactStress, radialThermal,
  preloadK3, weibull, weibullStress, windowCalc, pressureFromAccel, pressureFromMach, plateShift, prism, bond, bondAccel, miles, merit,
  flange, clips, straddle, resilientPad, spacer, padStress, offsetBend, fracture, selfWeight, selfWeightThickness, porroField,
  footprint, strut, cls, leaf };
if (typeof module !== 'undefined') module.exports = OMC;
