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

/* ===================== Phase 3 (Vol. 2) ===================== */

/* K1. Error budget (V2 Eqs. 1.1a, 1.1b, 1.2, Table 1.2). terms = individual errors in any one unit. */
const CRMS = { rule: 4, defocus: 3.5, sa3: 13.4, sa5: 57.1, coma: 8.6, astig: 5.0, random: 5.0 };
function errorBudget(terms, C) {
  const a = terms.filter(x => isFinite(x) && x !== 0), ss = a.reduce((s, x) => s + x * x, 0);
  return { n: a.length, rss: Math.sqrt(ss), rms: a.length ? Math.sqrt(ss / a.length) : 0, sum: a.reduce((s, x) => s + Math.abs(x), 0),
    pv: C * Math.sqrt(ss), shares: terms.map(x => ss ? x * x / ss : 0) };
}

/* K2. Self-weight sag of a solid mirror on a given support (V2 Eqs. 1.10, 1.11, 2.11, Table 1.4). rho = mass density. */
function mirrorSag({ CA, D, h, rho, E, nu, theta, allow }) {
  const r = D / 2, k = rho * G0 * (1 - nu * nu) / E * 12 / (h * h) * r ** 4;
  const dA = CA * k, d = dA * Math.cos(theta);
  return { dA, d, hReq: allow > 0 ? h * Math.sqrt(dA / allow) : null, fn: Math.sqrt(G0 / dA) / (2 * Math.PI), mass: rho * Math.PI * r * r * h, aspect: D / h };
}

/* K3. Number of axial support points (V2 Eq. 2.33, Table 2.3; Bely categories Table 2.2). SE = V0/I0 (1/m²), 0 = solid of thickness h. */
function supportsN({ D, h, rho, E, nu, gamma, delta, SE }) {
  const se = SE > 0 ? SE : 12 / (h * h);
  const N = Math.PI / 4 * D * D * Math.sqrt(gamma * rho * G0 * (1 - nu * nu) / E * se / delta);
  return { N, Nint: Math.ceil(N), perM2: N / (Math.PI * D * D / 4), bely: h ** 3 / (D * D), couder: D ** 4 / (h * h) };
}

/* K4. Optimum support radius and sag on it (V2 Eqs. 4.4-4.10, Tables 4.2, 4.3). r1 = D/2, r0 = hole radius. rho = mass density. */
const CS3 = [1.4479, -5.5228, 30.203, -90.853, 115.83, -55.955, 6.1621], CS6 = [1.3030, -2.2425, 3.6934, 7.7029, -67.613, 105.83, -47.872];
const csPoly = (c, x) => c.reduce((s, a, i) => s + a * x ** i, 0);
function ringSupport({ type, D, Dh, h, rho, E, nu, ratio }) {
  const r1 = D / 2, x = Dh / D, w = rho * G0, base = w * (1 - nu * nu) / E * 12 / (h * h) * r1 ** 4;  // = ρg(1−ν²)/E · V0/I0 · r⁴
  let opt, dOpt, dEq46 = null;
  if (type === 'ring') { opt = 0.326 * x * x + 0.0143 * x + 0.682; dOpt = 0.00238 * base * Math.exp(-((x - 0.05) ** 2) / 0.115); }
  else if (type === 'six') { opt = 0.681 + 0.034 * x; dOpt = 0.0311 / 12 * base; }
  else {
    opt = 0.6443 + 0.0445 * x - 0.2296 * x * x;
    dOpt = r1 * r1 * w / E * (0.3 * (1 - nu * nu) * (r1 / h) ** 2 + 0.13 * (12 + 11 * nu));  // Eq. 4.9 with shear
    dEq46 = 0.3160 / 12 * base;
  }
  const c = type === 'six' ? CS6 : type === 'three' ? CS3 : null;
  return { opt, r2: opt * r1, dOpt, dEq46, dUser: c && ratio > 0 ? csPoly(c, ratio) / 12 * base : null, csUser: c && ratio > 0 ? csPoly(c, ratio) : null, holeOK: x <= 0.5 };
}

/* K7. Lightweight mirror (V2 Eqs. 2.6-2.10, 2.45-2.61). type 'open' | 'sandwich'. eta = 0 computes the rib solidity from tW and B. */
const PSI_CELL = { tri: 0.00151, square: 0.00126, hex: 0.00111 };
function lightweight({ type, D, tF, hC, tW, B, eta, cell, E, nu, rho, P, lam, N, mMax }) {
  const et = eta > 0 ? eta : tW * (2 * B + tW) / (B + tW) ** 2;                                   // Eq. 2.50
  const sw = type === 'sandwich', t = sw ? 2 * tF + hC : tF + hC, V0 = sw ? 2 * tF + et * hC : tF + et * hC; // Eqs. 2.8, 2.53
  let I0;
  if (sw) I0 = ((2 * tF + hC) ** 3 - (1 - et) * hC ** 3) / 12;                                    // ribs smeared over the core (Eq. 2.54 prints 1 − η/2)
  else { const NA = (tF * tF / 2 + et * hC * (tF + hC / 2)) / V0;                                  // smeared T-section (Eq. 2.47a with t_FB = 0)
    I0 = tF ** 3 / 12 + tF * (NA - tF / 2) ** 2 + et * hC ** 3 / 12 + et * hC * (tF + hC / 2 - NA) ** 2; }
  const A = Math.PI * D * D / 4, G = E / (2 * (1 + nu)), DF = E * I0 / (1 - nu * nu), q = rho * G0 * V0, r = D / 2;
  let A0, SC;
  if (sw) { A0 = (2 * (B + tW) * tF + hC * tW) / (B + tW); SC = 1 / (1 + 4 * tF / (et * hC)); }     // Eqs. 2.58, 2.59
  else { const M = B * tF / ((tF + hC) * tW), NM = B / (tF + hC), u = 10 * (1 + nu) * (1 + 4 * M) ** 2;  // Eqs. 2.17-2.25
    A0 = ((B + tW) * tF + hC * tW) / (B + tW);
    SC = u / ((12 + 96 * M + 276 * M * M + 192 * M ** 3) + (nu * (11 + 88 * M) + 248 * M * M + 216 * M ** 3) + 30 * NM * NM * (M + M * M) + 10 * nu * NM * NM * (4 * M + 5 * M * M + M ** 3)); }
  const bend = 0.025 * q * r ** 4 / DF * (3 / N) ** 2, shear = 0.65 * q * r * r / (SC * G * A0) * (3 / N); // Eq. 2.56
  const dS = 0.025 * q * r ** 4 / (E * V0 ** 3 / (12 * (1 - nu * nu))) * (3 / N) ** 2;              // solid of equal weight (bending only)
  const psi = PSI_CELL[cell] || PSI_CELL.tri, dC = psi * 12 * (1 - nu * nu) * P * B ** 4 / (E * tF ** 3); // Eq. 2.60
  const x = 4 * Math.PI ** 2 * (dC / (2 * lam)) ** 2, SR = 1 - x / ((1 - 2 * Math.PI ** 2 * (dC / (2 * lam)) ** 2) * (1 - x)); // Eq. 2.61
  return { eta: et, t, V0, I0, tB: Math.cbrt(12 * I0), SE: V0 / I0, eps: 1 - V0 / t, rhoA: rho * V0, mass: rho * V0 * A, massSolid: rho * t * A,
    bend, shear, dPV: bend + shear, dSolidEqW: dS, dC, SR, psi, hCmax: mMax > 0 ? ((mMax / (rho * A)) - (sw ? 2 * tF : tF)) / et : null,
    fn: Math.sqrt(G0 / (bend + shear)) / (2 * Math.PI) };
}
const quiltFace = ({ psi, nu, P, B, E, dC }) => Math.cbrt(12 * psi * (1 - nu * nu) * P * B ** 4 / (dC * E)); // Eq. 2.12

/* K9. Mirror volume, mass and CG by integration over the radius (exact for spherical surfaces), with the meniscus approximations
   of V2 Eqs. 2.42-2.43. R1 > 0: concave front; R2 > 0: back curved the same way (meniscus); 0 = flat. z is measured from the
   front vertex toward the back. */
function mirrorCG({ D, Dh, R1, R2, tc, rho }) {
  const r1 = D / 2, r0 = Dh / 2, n = 400, zF = r => -sag(R1, r), zB = r => tc - sag(R2, r);
  if ((R1 && Math.abs(R1) < r1) || (R2 && Math.abs(R2) < r1)) return { error: 'A surface radius is smaller than the mirror radius.' };
  let V = 0, Mz = 0, tmin = Infinity;
  for (let i = 0; i < n; i++) {
    const r = r0 + (r1 - r0) * (i + 0.5) / n, dr = (r1 - r0) / n, t = zB(r) - zF(r);
    tmin = Math.min(tmin, t); const dV = 2 * Math.PI * r * t * dr; V += dV; Mz += dV * (zF(r) + zB(r)) / 2;
  }
  if (tmin <= 0) return { error: 'The surfaces cross: the mirror is thinner than zero somewhere.' };
  const cg = Mz / V, zRim = zF(r1), fno = R1 ? Math.abs(R1) / (2 * D) : Infinity, zeta = D / tc;
  return { V, mass: rho * V, cg, cgRim: cg - zRim, tEdge: zB(r1) - zF(r1), sag1: sag(R1, r1), fno, zeta,
    massApprox: Math.PI / 4 * rho * D ** 3 / zeta * (1 + (isFinite(fno) ? 1 / (128 * fno * fno) : 0)),    // Eq. 2.42
    cgApprox: isFinite(fno) ? D / 2 * (16 * fno + zeta) / (16 * fno * zeta) : null };                    // Eq. 2.43 (from the rim)
}

/* K10/K11. Thermal effects in a mirror (V2 Eqs. 1.35-1.50). dTz = front-to-back difference, dT0 = soak change. */
function thermalMirror({ a, D, h0, R, dTz, dT0, dA, k, rho, cp }) {
  const r = D / 2, C3 = dTz / h0, C0 = dT0;
  const sph = a * C3 * r ** 4 / (8 * R * R);                                   // Eq. 1.39, first term
  const focus = R ? a * r * r / 2 * (C3 * h0 / R - C3 + C0 / R) : a * r * r / 2 * (-C3); // Eq. 1.39 focus term
  const aniso = r * r / (2 * h0) * dA * dT0;                                    // Eq. 1.47
  const Dth = k / (rho * cp), tau = h0 * h0 / (Math.PI ** 2 * Dth);             // Eqs. 1.48, 1.49
  return { C3, sph, focus, aniso, Dth, tau, t99: 4.605 * tau };
}

/* L1. Lens barrel as a thin-walled cantilever tube (V2 Eqs. 7.2-7.3, 7.12-7.15). m = load mass at distance L. */
function barrel({ m, L, R, t, E, nu, rho, delta }) {
  const W = m * G0;
  const tReq = W * L ** 3 / (3 * Math.PI * E * R ** 3 * delta);                                    // Eq. 7.2
  const dB = W * L ** 3 / (3 * Math.PI * E * R ** 3 * t);                                          // Eq. 7.3
  const dBS = W * L / (Math.PI * R * t * E) * ((4 + nu) / 2 + (L / R) ** 2 / 3);                   // Eq. 7.12
  const dG = rho * G0 / (4 * E) * (L / R) ** 2 * L * L;                                            // Eq. 7.14
  const f = d => Math.sqrt(G0 / d) / (2 * Math.PI);                                                // Eq. 7.15
  return { tReq, dB, dBS, dG, dTot: dBS + dG, fn: f(dBS), fnTot: f(dBS + dG), mass: 2 * Math.PI * R * t * L * rho, shearShare: 1 - dB / dBS };
}

/* L2/L3. Thermal defocus of a thin lens or thin doublet in a barrel, and a two-material athermal mount (V2 Eqs. 7.24-7.31). */
function defocus({ type, f1, f2, d, dG1, dG2, aM, a1, a2, dT }) {
  const dbl = type === 'doublet', f = dbl ? f1 * f2 / (f1 + f2 - d) : f1;
  const dG = dbl ? f / f1 * dG1 + f / f2 * dG2 : dG1;                       // Eq. 7.27
  const df = dG * f * dT, dL = aM * f * dT;                                 // Eq. 7.24
  const L2 = a1 !== a2 ? f * (a1 - dG) / (a1 - a2) : null;                  // Eq. 7.31
  return { f, dG, df, dL, defocus: dL - df, L2, L1: L2 != null ? f - L2 : null };
}

/* L4. Planar athermal truss (V2 Eqs. 7.18-7.19): side members αL, base αB, target vertex-to-base expansion αH. */
function truss({ aL, aB, aH, b }) {
  const q = (aB - aH) / (aL - aH);
  if (!(q > 0)) return { error: 'No real solution: the target CTE must lie outside the range between the side and base CTEs.' };
  const Lb = 0.5 * Math.sqrt(q), hb2 = Lb * Lb - 0.25;
  if (hb2 <= 0) return { error: 'The sides come out shorter than half the base: no triangle is possible. Swap the materials.' };
  return { Lb, hb: Math.sqrt(hb2), L: Lb * b, h: Math.sqrt(hb2) * b };
}

/* L6. Tangential spider vanes for a secondary mirror (V2 Eqs. 7.36-7.37, DE 7.6). */
function spider({ m, n, delta, h, L, r, E, rho }) {
  const W = m * G0, kt = 2 * W / (n * delta), b = L * kt / (h * E);
  return { kt, b, thetaT: 1 / (n * r * r * kt), kRot: n * r * r * kt, fn: Math.sqrt(G0 / delta) / (2 * Math.PI), mass: n * b * h * L * rho };
}

/* ---------- Phase 4a ---------- */

/* Static fatigue and proof testing (Vol. 1 Sec. 11.3.5-11.3.6, Eqs. 11.25, 11.27, 11.28, 11.32).
   s0: short-term strength measured over t0; n: stress-corrosion exponent; FS: safety factor;
   A/A0, m: optional Weibull area scaling; sA: service stress; rp: proof-test ratio σp/σA;
   KIC, Y (K_I = Y·σ·√a), v0: crack velocity at K_IC, so that v = v0·(K_I/K_IC)^n. */
function fatigue({ n, s0, t0, tf, FS, A, A0, m, sA, rp, KIC, Y, v0, tLife }) {
  const area = A && A0 && m ? (A / A0) ** (-1 / m) : 1;
  const sAllow = s0 / FS * (tf / t0) ** (-1 / n) * area;               // Eq. 11.28
  const tAtS = t0 * (s0 * area / sA) ** n;                              // Eq. 11.27
  const base = 2 * KIC * KIC / (v0 * Y * Y * sA * sA * (n - 2));
  const tProof = base * rp ** (n - 2);                                  // Eq. 11.32 (v0 form)
  const rpReq = tLife > 0 ? Math.max(1, (tLife / base) ** (1 / (n - 2))) : null;
  const aProof = (KIC / (Y * rp * sA)) ** 2;                            // largest flaw that survives the proof test
  return { sAllow, tAtS, tProof, rpReq, aProof, sp: rp * sA, area };
}
const nFromCTE = a => 38 - 2.6 * a * 1e6;                               // Eq. 11.25, a in 1/K -> ppm

/* Modified Bessel functions I0, I1 (exact series; asymptotic ratio for large x). */
function besselI(x) {
  if (x > 40) { const r = 1 - 1 / (2 * x) - 1 / (8 * x * x); return { I0: Infinity, I1: Infinity, ratio: r }; }
  let s0 = 0, s1 = 0, t0 = 1, t1 = x / 2;
  for (let k = 0; k < 300; k++) {
    if (k) { t0 *= (x / 2) ** 2 / (k * k); t1 *= (x / 2) ** 2 / (k * (k + 1)); }
    s0 += t0; s1 += t1;
    if (t0 < s0 * 1e-17 && t1 < s1 * 1e-17) break;
  }
  return { I0: s0, I1: s1, ratio: s1 / s0 };
}

/* Shear stress in a cemented or bonded joint from differential contraction (Chen & Nelson 2D method;
   Vol. 1 Eqs. 4.32, 11.89-11.96, Design Examples 11.13-11.14). Circular bond of radius R. */
function bondStress({ a1, a2, E1, E2, nu1, nu2, t1, t2, Ee, nue, te, R, dT }) {
  const Se = Ee / (2 * (1 + nue));                                                     // Eq. 4.32
  const beta = Math.sqrt(Se / te * ((1 - nu1 * nu1) / (E1 * t1) + (1 - nu2 * nu2) / (E2 * t2))); // Eq. 11.90
  const x = beta * R, B = besselI(x), q = B.ratio;                                     // Eq. 11.91
  // C_i divided by I0 to stay finite for large x (Eqs. 11.92-11.93)
  const c1 = -(2 / (1 + nu1)) * ((1 - nu1) * q / x - 1), c2 = -(2 / (1 + nu2)) * ((1 - nu2) * q / x - 1);
  const Ss = Math.abs(2 * (a1 - a2) * dT * Se * q / (te * beta * (c1 + c2)));            // Eq. 11.89
  return { Se, beta, x, I0: B.I0, I1: B.I1, C1: c1 * B.I0, C2: c2 * B.I0, Ss, strain: Math.abs((a1 - a2) * dT) };
}

/* Axial and radial dimensions of a lens/spacer stack in a cell at TA, Tmin, Tmax (Vol. 1 Sec. 11.7.5, Tables 11.12-11.14).
   items: [{ t, a, r, lens }]; the cell wall between the contacts has the stack length at TA.
   comp: index of the spacer lengthened (and lens trim shortened) to athermalize; trim: index of the lens shortened. */
function thermStack({ items, aC, rC, TA, Tmin, Tmax, comp, trim }) {
  const L = items.reduce((s, i) => s + i.t, 0), SA = items.reduce((s, i) => s + i.t * i.a, 0);
  const at = T => {
    const dT = T - TA, stack = L + SA * dT, cell = L * (1 + aC * dT);
    return { T, dT, stack, cell, dStack: SA * dT, dCell: L * aC * dT, dd: (L * aC - SA) * dT,
      clear: items.map(i => rC * (1 + aC * dT) - i.r * (1 + i.a * dT)) };
  };
  let xComp = null;
  if (comp != null && trim != null && items[comp] && items[trim] && items[comp].a !== items[trim].a) {
    xComp = (L * aC - SA) / (items[comp].a - items[trim].a);
  }
  return { L, SA, aStack: SA / L, hi: at(Tmax), lo: at(Tmin), xComp,
    compT: xComp != null ? items[comp].t + xComp : null, trimT: xComp != null ? items[trim].t - xComp : null };
}

/* Thin dome under aerodynamic pressure and launch acceleration (Vol. 1 Eqs. 6.3-6.6, Design Examples 6.2-6.3).
   c is the constant subtracted inside the bracket of Eq. 6.3 (1; the book example used cos θ). */
const pitotRatio = (M, eta) => ((eta + 1) / 2 * M * M) ** (eta / (eta - 1)) * (2 * eta * M * M / (eta + 1) - (eta - 1) / (eta + 1)) ** (-1 / (eta - 1)); // Eq. 6.5
function domeStress(R, dP, t, th, c = 1) {
  return R * dP / (2 * t) * (Math.cos(th) * (1.6 + 2.44 * Math.sin(th) * Math.sqrt(R / t)) - c);  // Eq. 6.3
}
function domeThickness(R, dP, th, sAllow, c = 1) {
  let lo = R * 1e-5, hi = R;
  if (domeStress(R, dP, hi, th, c) > sAllow) return Infinity;
  for (let i = 0; i < 200; i++) { const t = Math.sqrt(lo * hi); if (domeStress(R, dP, t, th, c) > sAllow) lo = t; else hi = t; }
  return hi;
}
function dome({ src, M, eta, Pinf, dP, R, th, SF, fs, t, rho, aG }) {
  const ratio = src === 'mach' ? pitotRatio(M, eta) : null;
  const P = src === 'mach' ? Pinf * (ratio - 1) : src === 'accel' ? rho * t * aG * G0 : dP;   // Eqs. 6.4, 6.6
  const sAllow = SF / fs, tReq = src === 'accel' ? null : domeThickness(R, P, th, sAllow);
  const s = domeStress(R, P, t, th);
  return { ratio, Pst: ratio ? Pinf * ratio : null, dP: P, sAllow, tReq, s, sf: SF / s, DG: 2 * R * Math.sin(th) };
}

/* Shock, random vibration and settling of a single-degree-of-freedom mount (Vol. 2 Eqs. 1.29-1.32, DE 1.5-1.6). */
function shock({ fn, Q, psd, x1, settle }) {
  if (!(Q > 0.5)) return { error: 'Q must be above 0.5 (less than critical damping) for the ringing of Eq. 1.31.' };
  const Arms = Math.sqrt(Math.PI / 2 * fn * Q * psd);                  // Eq. 1.29 (g)
  const Xrms = Arms * G0 / (4 * Math.PI ** 2 * fn * fn);               // Eq. 1.30
  const tau = Q / (Math.PI * fn);                                      // decay to 1/e (Eq. 1.31 envelope)
  const tSettle = tau * Math.log(1 / settle);                          // Eq. 1.32 for settle = 1 %
  const zeta = 1 / (2 * Q), overshoot = Q > 0.5 ? 1 + Math.exp(-Math.PI * zeta / Math.sqrt(1 - zeta * zeta)) : 1;
  const fd = fn * Math.sqrt(1 - 1 / (4 * Q * Q));
  const x = t => x1 * Math.exp(-Math.PI * fn * t / Q) * Math.cos(2 * Math.PI * fd * t);   // Eq. 1.31
  return { Arms, A3: 3 * Arms, Xrms, X3: 3 * Xrms, tau, tSettle, overshoot, peak: overshoot * x1, fd, zeta, x };
}

/* Horizontal-axis edge support, Schwesinger (Vol. 2 Eqs. 3.1-3.3, Tables 3.1-3.2).
   Returns delta = C_K·ρ·g·D²/(E·λ) in waves (the book's δrms) and the C_K used. */
const SCHW_K = [0, 0.1, 0.2, 0.3];
const SCHW = { v45: [0.0548, 0.0832, 0.1152, 0.1480], push: [0, 0.0018, 0.0036, 0.0055], strap: [0.00743, 0.0182, 0.0301, 0.0421] };
const VUK = { one: [0.06654, 0.7894, 0.4825], v45: [0.05466, 0.2786, 0.1100], v30: [0.09342, 0.7992, 0.6875], strap: [0.00074, 0.1067, 0.0308], push: [0, 0.0176, 0.0025] };
function schwesingerCK(type, K) {
  const t = SCHW[type];
  if (!t || K < 0 || K > 0.3) return null;
  const i = Math.min(2, Math.floor(K / 0.1)), f = (K - SCHW_K[i]) / 0.1;
  return t[i] + f * (t[i + 1] - t[i]);
}
const vukCK = (type, K) => { const a = VUK[type]; return a[0] + a[1] * K + a[2] * K * K; };   // Eq. 3.3
function hSupport({ type, D, t, R, rho, E, lam, limit, src }) {
  const K = R ? D * D / (8 * t * Math.abs(R)) : 0;                                        // Eq. 3.2
  const cS = schwesingerCK(type, K), cV = vukCK(type, K);
  const CK = src === 'vuk' || cS == null ? cV : cS;
  const unit = rho * G0 / (E * lam);
  const delta = CK * unit * D * D;                                                        // Eq. 3.1
  const Dmax = limit > 0 && CK > 0 ? Math.sqrt(limit / (CK * unit)) : Infinity;            // same K
  return { K, cS, cV, CK, delta, wf: 2 * delta, Dmax, fno: R ? Math.abs(R) / (2 * D) : Infinity, usedS: CK === cS };
}

/* Hindle nine-point whiffletree (Vol. 2 Sec. 4.5, Eqs. 4.12-4.15) */
function hindle({ D, W }) {
  const RE = Math.sqrt(3) / 6 * D, RI = Math.sqrt(3) / 12 * D, RO = Math.sqrt(6) / 6 * D, RS = 0.304 * D;
  const phi = Math.acos(Math.min(1, (3 * RS - RI) / (2 * RO)));           // outer points at ±φ about each plate axis
  const P = [[RI, 0], [RO * Math.cos(phi), RO * Math.sin(phi)], [RO * Math.cos(phi), -RO * Math.sin(phi)]];
  const side = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  return { RE, RI, RO, RS, phi, r3: 0.645 * D / 2, Wpt: W / 9, Wplate: W / 3, sOut: side(P[1], P[2]), sIn: side(P[0], P[1]), areaIn: (2 * RE / D) ** 2 };
}

/* Lifting stress of a large mirror (Vol. 2 Eqs. 5.12-5.13, Design Examples 5.2-5.3); ρ·g is weight density, ν = 0.3 */
function handling({ type, d, d0, h, rho }) {
  const w = rho * G0, k = d0 / d;
  const s = type === 'edge' ? (0.647 - 0.467 * k - 0.201 * k * k) * w * d * d / h : 2.58 * Math.exp(-3.35 * k) * w * d * d / h;
  return { s, k, inRange: type === 'edge' ? k <= 0.8 : k >= 0.1 && k <= 0.8, mass: rho * Math.PI / 4 * (d * d - d0 * d0) * h };
}

/* Ball-and-socket defining point: friction moment (Vol. 2 Eq. 5.3, Design Example 5.1) */
function ballJoint({ mu, F, R, th, phi }) {
  const M = mu * F * R / Math.tan(th) * Math.sin(phi);
  return { M };
}
const ballRadius = ({ MB, mu, F, th, phi }) => MB * Math.tan(th) / (mu * F * Math.sin(phi));

/* Serrurier truss and Airy points (Vol. 2 Eqs. 7.32-7.34) */
const serrDefl = (P, b, E, a, L) => P * b / (4 * E * a) * (4 * L * L / (b * b) + 1) ** 1.5;   // Eq. 7.34
function serrurier({ PA, PB, LA, LB, b, E, aA, aB, el }) {
  const c = Math.cos(el);
  const dA = serrDefl(PA * c, b, E, aA, LA), dB = serrDefl(PB * c, b, E, aB, LB);
  const aBreq = aA * (PB / PA) * ((4 * LB * LB / (b * b) + 1) / (4 * LA * LA / (b * b) + 1)) ** 1.5;
  return { dA, dB, diff: dA - dB, aBreq, tilt: (dA - dB) / (LA + LB) };
}
const airyN = (LB, N) => LB / Math.sqrt(N * N - 1);                                                // Eq. 7.32
const airyEnd = (LB, W0, WB) => LB / 2 * (1 - Math.sqrt(1 - WB / (6 * (W0 / 2 + WB / 4))));          // Eq. 7.33

/* Two-mirror periscope (Vol. 1 Eqs. 9.1-9.5, Design Example 9.1). dy: vertical separation, dx: horizontal offset, delta: final deviation. */
function periscope({ dy, dx, delta }) {
  const s = Math.atan(dx / dy) / D2R, d = delta / D2R;
  const th1 = (s + 90) / 2, th2 = (d - s - 90) / 2;
  return { sigma: s * D2R, th1: th1 * D2R, th2: th2 * D2R, d1: (180 - 2 * th1) * D2R, d2: (d + s - 90) * D2R, path: Math.hypot(dx, dy) };
}

/* Thin wedge, Risley pair and Fresnel reflectance (Vol. 1 Eqs. 7.142-7.143, 9.15-9.18, Design Example 9.3) */
const fresnel = n => ((n - 1) / (n + 1)) ** 2;                                                     // Eq. 9.15
function fresnelOblique(n, I) {
  if (I === 0) return { Rs: fresnel(n), Rp: fresnel(n), R: fresnel(n) };
  const Ip = Math.asin(Math.sin(I) / n);
  const Rs = Math.sin(I - Ip) ** 2 / Math.sin(I + Ip) ** 2, Rp = Math.tan(I - Ip) ** 2 / Math.tan(I + Ip) ** 2;
  return { Rs, Rp, R: (Rs + Rp) / 2 };                                                             // Eq. 9.16
}
function arCoat(n1, n2, n3) {
  const R12 = ((n2 - n1) / (n2 + n1)) ** 2, R23 = ((n3 - n2) / (n3 + n2)) ** 2;
  return { ideal: Math.sqrt(n1 * n3), R: (Math.sqrt(R12) - Math.sqrt(R23)) ** 2, R12, R23 };       // Eqs. 9.17-9.18
}
function wedge({ n, V, th, beta, I, nf }) {
  const dev = (n - 1) * th;                                                                         // Eq. 7.142
  const exact = Math.asin(Math.min(1, n * Math.sin(th))) - th;                                      // normal incidence on the first face
  const dn = V > 0 ? (n - 1) / V : 0, disp = dn * th;                                               // Eq. 7.143, dn = nF - nC
  const risley = 2 * dev * Math.cos(beta);
  const R1 = fresnelOblique(n, I).R, R0 = fresnel(n), co = nf > 1 ? arCoat(1, nf, n) : null;
  const Rs = co ? co.R : R0;
  return { dev, exact, dn, disp, risley, R0, R1, Rs, co, T2: (1 - Rs) ** 2, ghost: Rs * Rs, ghostAng: 2 * n * th };
}

/* C9. Eyepiece dioptre adjustment (Vol. 1 Sec. 5.5.6, Eqs. 5.5-5.6, Design Example 5.2).
   fE focal length (m), Dr dioptre range each side, phi ring rotation each side (rad), starts = thread starts. */
function diopter({ fE, Dr, phi, starts }) {
  const perD = fE * fE;                              // Eq. 5.5: m of travel per dioptre (fE in m, 1 D = 1/m)
  const travel = 2 * Dr * perD, lead = travel * Math.PI / phi;   // Eq. 5.6: lead = travel * 360 / (2 phi)
  const n = Math.max(1, Math.round(starts || 1));
  return { perD, half: Dr * perD, travel, lead, pitch: lead / n, n };
}

/* D7. Stress birefringence (Vol. 1 Eq. 3.8, Sec. 11.4.3). Ks in m^2/N (catalogue 10^-6 mm^2/N = 10^-12 m^2/N), S in Pa, t in m.
   tol: permitted OPD per path length (dimensionless; 10 nm/cm = 1e-6). */
function birefringence({ Ks, S, t, tol, lam }) {
  const OPD = Ks * S * t, perLen = Ks * S;
  return { OPD, perLen, waves: lam ? OPD / lam : null, Sallow: tol / Ks, OPDallow: tol * t, ok: perLen <= tol };
}

/* H4. Delta prism (Vol. 1 Sec. 7.5.5, Eqs. 7.111-7.115, Design Examples 7.24-7.26). n index, A aperture (m),
   EFL, EP and half field hfov of the telescope for the TIR check. */
function deltaPrism({ n, A, rho, EFL, EP, hfov }) {
  const f = th => Math.asin(Math.sin(th) / n) - (4 * th - Math.PI / 2);   // Eq. 7.111 minus Eq. 7.112
  let lo = 22.5 * D2R, hi = 30 * D2R;
  if (!(n > 1) || f(lo) * f(hi) > 0) return { error: 'No apex angle closes the path for this index: use a glass with n above about 1.5.' };
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; f(lo) * f(m) <= 0 ? hi = m : lo = m; }
  const th = (lo + hi) / 2, I1p0 = 4 * th - Math.PI / 2;
  const Hp = EFL * Math.tan(hfov), U = Math.atan((Hp + EP / 2) / EFL);      // Eq. 7.113
  const I1 = th + U, I1p = Math.asin(Math.sin(I1) / n), I2 = 2 * th - I1p;  // Eqs. 7.114, 7.1, 7.115
  const Ic = Math.asin(1 / n);                                                 // Eq. 7.11
  const V = 1.503 * A ** 3;                                                    // Eq. 7.122 (DE 7.26 proportions)
  return { th, apex: 2 * th, omega: Math.PI / 2 - th, I1p0, Hp, U, I1, I1p, I2, Ic, margin: I2 - Ic, tir: I2 >= Ic,
    dims: [['a', 0.1 * A, 'edge land (Eq. 7.66)'], ['B', 1.483 * A, 'entrance and exit faces (Eq. 7.117)'], ['C', 2.414 * A, 'silvered base (Eq. 7.118)'],
      ['t1', 0.667 * A, '(Eq. 7.119)'], ['t2', 0.824 * A, '(Eq. 7.120)']], tA: 2.982 * A, V, m: V * rho };
}

/* K8. Mirror mass scaling laws (Vol. 2 Sec. 2.9, Eqs. 2.82-2.93), Pearson's ratio, sag scaling (Eq. 5.4)
   and the frequency from self-weight sag fn = (1/2pi)sqrt(g/delta). */
const MASSFITS = {
  solid: [246, 2.92, 'All solid mirrors, 6:1 (Eqs. 2.82, 2.86)'], conv: [120, 2.82, 'Conventional lightweight, 30–40 % of solid (Eqs. 2.83, 2.92)'],
  lw: [82, 2.95, 'All lightweight mirrors (Eq. 2.87)'], struct: [68, 2.90, 'Structured (cored) mirrors (Eq. 2.88)'], contour: [106, 2.71, 'Contoured-back mirrors (Eq. 2.89)'],
  ultra: [53, 2.67, 'Ultra-lightweight, about 20 % of solid (Eqs. 2.84, 2.93)'], be: [26, 2.31, 'Beryllium mirrors (Eq. 2.90)'] };
const massFit = (cls, D) => MASSFITS[cls][0] * D ** MASSFITS[cls][1];
const pearson = (A, V) => A ** 1.5 / V;                                       // lightweight when > 7
const fnSag = d => Math.sqrt(G0 / d) / (2 * Math.PI);
function scaleSag({ yRef, DRef, hRef, rhoRef, nuRef, ERef, D, h, rho, nu, E }) {
  return yRef * (D / DRef) ** 2 * ((D / h) / (DRef / hRef)) ** 2 * (rho / rhoRef) * ((1 - nu * nu) / (1 - nuRef * nuRef)) * (ERef / E);   // Eq. 5.4
}
function mirrorScaling({ D, cls, rho, yRef, DRef, hRef, rhoRef, nuRef, ERef, h, nu, E }) {
  const m = massFit(cls, D), A = Math.PI * D * D / 4, V = m / rho, P = pearson(A, V);
  const all = Object.keys(MASSFITS).map(k => [k, massFit(k, D)]);
  const y = yRef > 0 ? scaleSag({ yRef, DRef, hRef, rhoRef, nuRef, ERef, D, h, rho, nu, E }) : null;
  return { m, V, P, light: P > 7, tEq: V / A, all, y, fn: y ? fnSag(y) : null, fnRef: yRef > 0 ? fnSag(yRef) : null };
}

/* K12. Astigmatic OPD of a flat mirror bent by absorbed power, reflecting at incidence th (Vol. 2 Eq. 1.34, Design Example 1.7).
   P incident power (W), eps absorptance, a CTE, k conductivity. */
function obliqueFlat({ P, eps, th, a, k, lam }) {
  const OPD = P / Math.PI * (a / k) * Math.sin(th) ** 2 * eps;
  return { OPD, waves: OPD / lam, Pabs: P * eps, tdi: a / k };
}

/* K13. Largest diffraction-limited mirror for its self-weight (Vol. 2 Eq. 2.4, Design Example 2.1) and Danjon-Couder rigidity.
   zeta aspect ratio D/h, dPV allowable surface p-v sag. */
function dlMirror({ rho, E, nu, zeta, dPV }) {
  const sw = rho * G0 / E;                                                     // weight density / modulus, 1/m
  const Dmax = Math.sqrt(dPV / (0.02 * sw * (1 - nu * nu) * zeta * zeta));    // Eq. 2.4 solved for D
  return { sw, Dmax, Drigid: Math.sqrt(5) / zeta, sag: D => 0.02 * sw * (1 - nu * nu) * zeta * zeta * D * D };
}

/* K15. Metal mirror self-weight sag against a reference material (Vol. 2 Design Example 6.1) and SPDT finish (Tables 6.14, 6.17).
   Total integrated scatter TIS = (4 pi sigma cos I / lambda)^2 (Bennett and Porteus), not printed in the book. */
function metalMirror({ D, t, E, nu, rho, Er, nur, rhor, aG, sigma, lam, I }) {
  const a = selfWeight({ shape: 'circ', D, t, E, nu, rho, aG }), b = selfWeight({ shape: 'circ', D, t, E: Er, nu: nur, rho: rhor, aG });
  const ratio = a.dy / b.dy, tEq = t * Math.sqrt(ratio);
  return { dy: a.dy, dyRef: b.dy, ratio, tEq, m: a.mass, mRef: b.mass, mEq: a.mass * tEq / t, TIS: (4 * Math.PI * sigma * Math.cos(I || 0) / lam) ** 2 };
}

/* A4. Approximate hardness conversion, digitized from Vol. 1 Fig. 3.22 (after Jastrzebski). Each scale is a list of
   [value, height on the figure]; values convert through the common height. Log scales interpolate in log(value). */
const HARDSCALES = {
  knoop: { name: 'Knoop (kg/mm²)', log: true, pts: [[10, 710], [20, 659], [50, 593], [100, 541], [200, 493], [500, 428], [1000, 376], [2000, 328]] },
  brinell: { name: 'Brinell', log: true, pts: [[5, 815], [10, 755], [20, 695], [50, 614], [100, 554], [200, 494], [500, 414], [1000, 353], [2000, 295], [5000, 213], [10000, 158]] },
  mohs: { name: 'Mohs', pts: [[1, 849], [2, 686], [3, 534], [4, 519], [5, 451], [6, 428], [7, 396], [8, 356], [9, 336], [10, 191]] },
  rc: { name: 'Rockwell C', pts: [[0, 520], [20, 489], [40, 435], [60, 397], [80, 363]] },
  rb: { name: 'Rockwell B', pts: [[0, 603], [20, 589], [40, 574], [60, 555], [80, 522], [100, 478], [110, 442]] },
  rm: { name: 'Rockwell M', pts: [[20, 777], [40, 745], [60, 708], [80, 673], [100, 647], [120, 622], [140, 606]] },
  rr: { name: 'Rockwell R', pts: [[40, 833], [60, 822], [80, 808], [100, 784], [120, 759], [130, 741]] } };
function hardToY(sc, x) {
  const S = HARDSCALES[sc], P = S.pts, f = v => S.log ? Math.log10(v) : v;
  if (!(x >= P[0][0] && x <= P[P.length - 1][0])) return null;
  for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const t = (f(x) - f(P[i - 1][0])) / (f(P[i][0]) - f(P[i - 1][0])); return P[i - 1][1] + t * (P[i][1] - P[i - 1][1]); }
  return null;
}
function yToHard(sc, y) {
  const S = HARDSCALES[sc], P = S.pts;
  if (y > P[0][1] || y < P[P.length - 1][1]) return null;
  for (let i = 1; i < P.length; i++) if (y >= P[i][1]) {
    const t = (y - P[i - 1][1]) / (P[i][1] - P[i - 1][1]);
    return S.log ? 10 ** (Math.log10(P[i - 1][0]) + t * (Math.log10(P[i][0]) - Math.log10(P[i - 1][0]))) : P[i - 1][0] + t * (P[i][0] - P[i - 1][0]);
  }
  return null;
}
function hardness(sc, x) {
  const y = hardToY(sc, x);
  if (y == null) return { error: `Outside the ${HARDSCALES[sc].name} scale of Fig. 3.22 (${HARDSCALES[sc].pts[0][0]} to ${HARDSCALES[sc].pts.at(-1)[0]}).` };
  const out = {}; for (const k of Object.keys(HARDSCALES)) out[k] = yToHard(k, y);
  return { y, ...out };
}

/* B5. Vibration criterion curves (Vol. 1 Fig. 2.10, Table 2.3; Vol. 2 Table 1.5). rms velocity in a one-third octave band, m/s.
   VC-A and VC-B hold constant acceleration (256 and 128 micro-g) from 4 to 8 Hz; VC-C to VC-G are flat from 1 Hz; ISO curves are taken from 8 Hz. */
const VCCURVES = [
  { n: 'Workshop (ISO)', v: 800e-6, f0: 8, d: null, use: 'Distinctly perceptible. Workshops and non-sensitive areas.' },
  { n: 'Office (ISO)', v: 400e-6, f0: 8, d: null, use: 'Perceptible. Offices and non-sensitive areas.' },
  { n: 'Residential day (ISO)', v: 200e-6, f0: 8, d: 75e-6, use: 'Barely perceptible. Computers, probe test equipment, microscopes below 40×.' },
  { n: 'Operating theatre (ISO)', v: 100e-6, f0: 8, d: 25e-6, use: 'Not perceptible. Microscopes to 100×, low-sensitivity equipment.' },
  { n: 'VC-A', v: 50e-6, f0: 4, acc: 256e-6, d: 8e-6, use: 'Optical microscopes to 400×, microbalances, proximity and projection aligners.' },
  { n: 'VC-B', v: 25e-6, f0: 4, acc: 128e-6, d: 3e-6, use: 'Inspection and lithography equipment (steppers) to 3 µm line widths.' },
  { n: 'VC-C', v: 12.5e-6, f0: 1, d: 1e-6, use: 'Microscopes to 1000×, lithography and inspection to 1 µm detail.' },
  { n: 'VC-D', v: 6.25e-6, f0: 1, d: 0.3e-6, use: 'Demanding equipment, many electron microscopes and e-beam systems.' },
  { n: 'VC-E', v: 3.12e-6, f0: 1, d: 0.1e-6, use: 'Hard to achieve: long-path laser systems, e-beam lithography at nanometre scale.' },
  { n: 'VC-F', v: 1.56e-6, f0: 1, d: null, use: 'Extremely quiet research spaces; for characterization, not as a design criterion.' },
  { n: 'VC-G', v: 0.78e-6, f0: 1, d: null, use: 'Extremely quiet research spaces; for characterization, not as a design criterion.' }];
function vcLimit(c, f) {
  if (f < c.f0 || f > 80) return null;
  return c.acc && f < 8 ? c.acc * G0 / (2 * Math.PI * f) : c.v;
}
function vcCheck({ f, v }) {
  const w = 2 * Math.PI * f, lim = VCCURVES.map(c => ({ ...c, lim: vcLimit(c, f) }));
  const met = lim.filter(c => c.lim != null && v <= c.lim), best = met.length ? met[met.length - 1] : null;
  return { v, disp: v / w, acc: v * w, accG: v * w / G0, best, lim };
}

/* H6. Anamorphic prism magnification (Vol. 1 Sec. 7.7, Fig. 7.55). Standard refraction, not printed in the book:
   beam width ratio M = (cos I1' cos I2') / (cos I1 cos I2). A pair of identical prisms in opposition gives M^2 and no deviation. */
function prismPass(n, A, I1) {
  const I1p = Math.asin(Math.sin(I1) / n), I2 = A - I1p, s = n * Math.sin(I2);
  if (Math.abs(s) >= 1) return null;
  const I2p = Math.asin(s);
  return { I1p, I2, I2p, dev: I1 + I2p - A, M: Math.cos(I1p) * Math.cos(I2p) / (Math.cos(I1) * Math.cos(I2)) };
}
function anamorphic({ n, A, I1, lam }) {
  const p = prismPass(n, A, I1);
  if (!p) return { error: 'The ray is totally reflected at the second face: lower the apex angle or the angle of incidence.' };
  const back = prismPass(n, A, p.I2p);
  return { ...p, pair: p.M * p.M, back: back ? back.M : null, brewster: Math.atan(n), Ic: Math.asin(1 / n), normalExit: Math.abs(p.I2p) < 1e-9 };
}

/* J4. Constraint count (Vol. 1 Sec. 10.2, Table 10.1). Constraints each element removes from a rigid body's six DOFs. */
const DOFELEMENTS = [['strut', 1, 'Strut or wire flexure'], ['leaf', 3, 'Leaf spring'], ['folded', 1, 'Folded leaf spring'], ['cls', 2, 'Constricted leaf spring (CLS)'],
  ['sflat', 1, 'Sphere on a flat'], ['sv', 2, 'Sphere in a V-groove'], ['scone', 3, 'Sphere in a cone'], ['cflat', 2, 'Cylinder on a flat'], ['cv', 3, 'Cylinder in a V-groove']];
function dofCount(v) {
  const C = DOFELEMENTS.reduce((s, [k, c]) => s + c * Math.max(0, Math.round(v[k] || 0)), 0), want = 6 - Math.max(0, Math.round(v.free || 0));
  return { C, want, over: Math.max(0, C - want), under: Math.max(0, want - C), free: Math.max(0, 6 - C) };
}

/* L7. Refractive index of air (Vol. 2 Sec. 7.5.4, Eqs. 7.21-7.23, Table 7.3). lam in m, T in deg C.
   n at T follows from integrating Eq. 7.23: (n_T - 1) = (n15 - 1)(0.003861/0.00366)/(1 + 0.00366 T). */
function airIndex({ lam, T, nRel, dnRel }) {
  const s = 1 / (lam * 1e6) ** 2;
  const n15 = (6432.8 + 2949810 / (146 - s) + 25540 / (41 - s)) * 1e-8;   // Eq. 7.22 (Edlen), n15 - 1
  const k = 1 + 0.00366 * T, nm1 = n15 * (0.003861 / 0.00366) / k, dn = -0.003861 * n15 / (k * k);   // Eq. 7.23 (Penndorf)
  return { n15, nm1, nAir: 1 + nm1, dn, nAbs: nRel ? nRel * (1 + nm1) : null, dnAbs: nRel ? (dnRel || 0) * (1 + nm1) + nRel * dn : null };  // Eq. 7.21
}

/* L8. Counterweight compensation of a cantilevered tube (Vol. 2 Sec. 7.8): a lever pivoted at the root pushes up at a with a
   force set by a counterweight, so the tip droop is nulled at every elevation (both scale with cos el). Beam formulas (Roark). */
function counterweight({ L, R, t, E, rho, mTip, a, c, el }) {
  const I = Math.PI * R ** 3 * t, q = rho * 2 * Math.PI * R * t * G0, P = mTip * G0, EI = E * I, g = Math.cos(el);
  const yq = x => q * x * x * (6 * L * L - 4 * L * x + x * x) / (24 * EI), yP = x => P * x * x * (3 * L - x) / (6 * EI);
  const yF = (F, x) => x <= a ? F * x * x * (3 * a - x) / (6 * EI) : F * a * a * (3 * x - a) / (6 * EI);
  const tip = yq(L) + yP(L), F = tip / yF(1, L);                          // force that nulls the tip at horizontal
  const prof = Array.from({ length: 61 }, (_, i) => { const x = L * i / 60; return [x, g * (yq(x) + yP(x)), g * (yq(x) + yP(x) - yF(F, x))]; });
  const resid = Math.max(...prof.map(p => Math.abs(p[2])));
  const mTube = q * L / G0, mc = F * a / (G0 * c);
  return { I, q, tip: tip * g, F: F * g, F0: F, mc, resid, prof, mTube, Mpivot: G0 * g * (mTube * L / 2 + mTip * L - mc * c) };
}

/* B2. Natural frequencies of a mirror on N blade flexures (Vol. 2 Sec. 1.7, Eqs. 1.16-1.23, Design Examples 1.3-1.4).
   Blade: modulus E, width b, thickness t, length L; compliant radially, long axis parallel to the optical axis. Mirror: disc D x h.
   Rocking uses the rigid-disc result 2N·kA/m with the thickness term (derived; Eq. 1.24 as printed is 4x larger). */
function mirrorFreq({ D, h, rho, N, E, b, t, L, delta, kmode, kR0, kT0, kA0 }) {
  const kR = kmode === 'direct' ? kR0 : E * b * t ** 3 / (4 * L ** 3);          // Eq. 1.19
  const kT = kmode === 'direct' ? kT0 : E * b ** 3 * t / (4 * L ** 3);          // Eq. 1.20
  const kA = kmode === 'direct' ? kA0 : E * b * t / L;                          // Eq. 1.21
  const m = rho * Math.PI * D * D / 4 * h, kX = N * (kR + kT) / 2, kZ = N * kA;  // Eqs. 1.17-1.18
  const w = k => Math.sqrt(k / m) / (2 * Math.PI);
  const Ixx = m * (D * D / 16 + h * h / 12), Izz = m * D * D / 8;
  const fX = w(kX), fZ = w(kZ);                                                 // Eqs. 1.22-1.23 for any N
  const fRock = Math.sqrt(kA * N * D * D / 8 / Ixx) / (2 * Math.PI), fTwist = Math.sqrt(kT * N * D * D / 4 / Izz) / (2 * Math.PI);
  const fDrum = delta > 0 ? Math.sqrt(G0 / delta) / (2 * Math.PI) : null;       // Eq. 1.16
  return { kR, kT, kA, kX, kZ, m, fX, fZ, fRock, fTwist, fDrum, fRockBook: N === 3 ? 4 / (Math.PI * D) * Math.sqrt(6 / Math.PI * kA / (rho * h)) : null,
    lowest: Math.min(fX, fZ, fRock, fTwist, ...(fDrum ? [fDrum] : [])) };
}

/* H3 (cont.). More prism types: dimensions as multiples of A from Vol. 1 Design Examples 7.8-7.28. V in units of A^3 (null: book gives none). */
const PRISMS2 = {
  amici: { n: 'Amici (roof right-angle)', de: '7.9', tA: 1.708, V: 0.888, d: [['a', 0.354], ['B', 1.414], ['C', 0.854], ['D', 1.354], ['E', 1.440]] },
  fa1: { n: 'Frankford Arsenal No. 1 (115°)', de: '7.10', tA: 1.570, V: null, d: [['a', 0.707], ['b', 0.732], ['B', 1.186], ['C', 0.931], ['D', 0.461], ['E', 1.104]] },
  fa2: { n: 'Frankford Arsenal No. 2 (60°)', de: '7.11', tA: 2.269, V: null, d: [['a', 0.155], ['b', 0.268], ['c', 0.707], ['B', 1.464]] },
  rpenta: { n: 'Roof penta', de: '7.13', tA: 4.223, V: 1.795, d: [['a', 0.237], ['b', 0.414], ['B', 0.414], ['C', 1.082], ['D', 1.651], ['E', 2.986], ['F', 1.874], ['G', 1.621]] },
  bauern: { n: '45° Bauernfeind (half penta)', de: '7.14', tA: 1.707, V: 0.750, d: [['B', 1.082], ['C', 1.707], ['D', 2.414]] },
  porroErect: { n: 'Porro erecting system (D = 0.1A)', de: '7.15', tA: 4.600, V: 2.200, d: [['D', 0.100], ['a', 0.100], ['B', 1.556]] },
  abbePorroErect: { n: 'Abbe–Porro erecting system (D = 0.2A)', de: '7.16', tA: 4.801, V: 3.283, d: [['D', 0.200], ['a', 0.100], ['b', 0.358], ['S', 0.050], ['B', 1.251]] },
  abbeKoenig: { n: 'Abbe–Koenig (roof)', de: '7.17', tA: 5.196, V: 3.719, d: [['a', 0.707], ['b', 0.577], ['c', 0.500], ['B', 1.414], ['C', 1.309], ['L', 3.464]] },
  schmidt: { n: 'Roof Schmidt', de: '7.18', tA: 3.045, V: null, d: [['a', 0.100], ['b', 0.185], ['c', 0.131], ['B', 1.468], ['C', 1.082], ['D', 1.527]] },
  leman: { n: 'Leman', de: '7.19', tA: 5.196, V: null, d: [['a', 0.707], ['b', 0.577], ['B', 1.310]] },
  reversion: { n: 'Reversion', de: '7.22', tA: 5.196, V: 4.196, d: [['a', 0.518], ['b', 0.634], ['B', 1.414], ['C', 1.464], ['D', 0.867], ['E', 1.268], ['F', 3.268], ['L', 3.464]] },
  pechan: { n: 'Pechan', de: '7.23', tA: 4.621, V: 1.801, d: [['a', 0.207], ['B', 1.082], ['C', 1.207], ['D', 1.707]] },
  cubecorner: { n: 'Cube corner', de: '7.28', tA: 1.414, V: null, d: [['B', 1.500], ['C', 1.732], ['D', 0.707], ['E', 0.866], ['F', 1.225]] } };
function prism2(type, { A, n, rho, D, theta }) {
  const out = { dims: [], tA: 0, V: null };
  const d = (k, v, note) => out.dims.push([k, v, note]);
  const P = PRISMS2[type];
  if (P) { out.tA = P.tA * A; P.d.forEach(([k, c]) => d(k, c * A, '')); out.V = P.V != null ? P.V * A ** 3 : null; out.de = P.de; }
  else if (type === 'abbeporro') {                                  // DE 7.8: same equations as the Porro prism
    out.tA = 2 * A + D; d('B', 2 * A + D, ''); d('C', Math.SQRT2 * A, 'reflecting face'); d('D', D, 'chamfer allowance'); out.V = A ** 3 + A * A * D; out.de = '7.8';
  } else if (type === 'ddove') {                                    // DE 7.21, Eqs. 7.95-7.98 (θ = I = 45°, a = 0.05A)
    const th = 45 * D2R, a = 0.05 * A, del = 45 * D2R - Math.asin(Math.sin(45 * D2R) / n);
    out.tA = 2 * (A / 4) / Math.sin(del);
    const B = (A + 2 * a) * (1 / Math.tan(del) + 1 / Math.tan(th)) / 2;
    d('a', a, 'edge land'); d('B', B, 'length'); d('C', (A / 2 + a) / Math.cos(th), ''); d('D', B - (A + 2 * a), '');
    out.V = A * B * (A + 2 * a) - 2 * A * (A / 2 + a) ** 2; out.delta = del; out.de = '7.21';
  } else if (type === 'axicon') {                                   // DE 7.27, Eqs. 7.123-7.132; A = output annulus OD
    const I1 = Math.PI / 2 - theta, del = I1 - Math.asin(Math.sin(I1) / n), a = 0.1 * A, Dd = A + 2 * a, r = Dd / 2;
    const d1 = (A / 2 + a) / Math.tan(theta), dd = A / 4 * (1 / Math.tan(theta) + 1 / Math.tan(del)), d2 = dd - d1;
    out.tA = A / (2 * Math.sin(del));
    d('a', a, 'rim'); d('D', Dd, 'outside diameter'); d('d1', d1, 'cone height'); d('d', dd, 'overall length'); d('d2', d2, 'cylinder length'); d('C', 2 * dd * Math.tan(del), '');
    out.V = Math.PI * r * r * (d1 / 3 + d2); out.delta = del; out.de = '7.27';
  }
  out.m = out.V != null ? out.V * rho : null;
  out.airEq = out.tA / n; out.shift = out.tA * (n - 1) / n;
  return out;
}

const OMC = { G0, D2R, sag, lensMass, lensPreload, retainer, elastomer, elastomerDecenter, contactStress, radialThermal,
  preloadK3, weibull, weibullStress, windowCalc, pressureFromAccel, pressureFromMach, plateShift, prism, bond, bondAccel, miles, merit,
  flange, clips, straddle, resilientPad, spacer, padStress, offsetBend, fracture, selfWeight, selfWeightThickness, porroField,
  footprint, strut, cls, leaf, CRMS, errorBudget, mirrorSag, supportsN, ringSupport, csPoly, CS3, CS6, PSI_CELL, lightweight, quiltFace,
  mirrorCG, thermalMirror, barrel, defocus, truss, spider,
  fatigue, nFromCTE, besselI, bondStress, thermStack, pitotRatio, domeStress, domeThickness, dome, shock, schwesingerCK, vukCK, hSupport, hindle,
  handling, ballJoint, ballRadius, serrDefl, serrurier, airyN, airyEnd, periscope, fresnel, fresnelOblique, arCoat, wedge,
  diopter, birefringence, deltaPrism, MASSFITS, massFit, pearson, fnSag, scaleSag, mirrorScaling, obliqueFlat, dlMirror, metalMirror,
  HARDSCALES, hardness, hardToY, yToHard, VCCURVES, vcLimit, vcCheck, prismPass, anamorphic, DOFELEMENTS, dofCount, airIndex, counterweight,
  mirrorFreq, PRISMS2, prism2 };
if (typeof module !== 'undefined') module.exports = OMC;
