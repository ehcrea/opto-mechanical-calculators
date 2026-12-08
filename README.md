# Opto-Mechanical Calculators

**Live:** https://ehcrea.github.io/opto-mechanical-calculators/

**Status:** v0.3: 37 calculators and a materials library, checked against the books' design examples. v0.3 adds the large-mirror and structures methods of Vol. 2: error budgets, mirror sag on its support, number of supports, optimum support radius, lightweight mirrors, mirror mass and CG, thermal distortion, lens barrels, thermal defocus and athermal mounts, athermal trusses and tangential spiders.

Browser-based design calculators for opto-mechanical engineering: lens mounting, interface stress, glass fracture, windows, prisms, mirrors and their supports, lightweight mirrors, flexures, lens barrels, athermal mounts, adhesive bonds and random vibration, with a built-in materials library. The equations follow P. R. Yoder Jr. and D. Vukobratovich, *Opto-Mechanical Systems Design*, 4th ed., Vols. 1 and 2 (CRC Press, 2015). Each calculator cites the equation numbers it uses; references without a volume are to Vol. 1.

SI and US units, light and dark themes, printable, installable as an app that works offline, and every calculation can be shared as a link.

## Calculators

| Group | Calculator | Book reference |
|---|---|---|
| Materials | Materials library and figures of merit (E/ρ, α/k) | Tables 3.2, 3.12, 3.17, 6.1 |
| Environment | Random vibration response (Miles equation) | Sec. 2.2.4, Eqs. 2.1–2.2 |
| Lens mounting | Lens weight and centre of gravity | Sec. 4.3, Eqs. 4.1–4.9 |
| | Axial preload to hold a lens | Sec. 4.6.1, Eqs. 4.10–4.12 |
| | Threaded retaining ring: torque and finest thread | Sec. 4.6.2, Eqs. 4.13–4.18 |
| | Elastomeric ring mount: athermal thickness, decentration | Sec. 4.8, Eqs. 4.27–4.32 |
| | Flange retainer: thickness, deflection, stress | Eqs. 4.19–4.23, DE 4.10 |
| | Spring clips | Eqs. 4.24–4.25, 8.5, DE 4.11 |
| | Spacer length between lenses | Eqs. 5.1–5.3, DE 5.1 |
| Interface stress | Contact stress at sharp-corner, tangent and toroidal seats | Sec. 11.4.6, Eqs. 11.32–11.53 |
| | Radial thermal stress and hoop stress | Sec. 11.7.1–11.7.2, Eqs. 11.59–11.65 |
| | Preload vs temperature (K3) | Sec. 11.7.3, Eqs. 11.66, 11.72–11.74 |
| | Glass strength (Weibull) | Sec. 11.3.3, Eq. 11.14 |
| | Pad contact stress (spherical and cylindrical pads) | Eqs. 11.32–11.42, DE 11.3–11.4 |
| | Offset-contact bending and sag change | Eqs. 11.54–11.59, DE 11.8–11.9 |
| | Glass fracture mechanics (K_IC, critical flaw) | Sec. 11.3.2, Eqs. 11.12a–b, Table 11.2 |
| Windows and prisms | Window under pressure: thickness, stress, deflection, OPD | Sec. 6.5, Eqs. 6.2, 6.7, 6.9–6.11 |
| | Prism sizer (right-angle, cube, rhomboid, Porro, penta, Dove) | Sec. 7.3, 7.5 |
| | Porro prism TIR field | Eqs. 7.1, 7.11–7.12, DE 7.3 |
| | Plate image shift | Sec. 7.2.2, Eqs. 7.3–7.4 |
| | Adhesive bond size | Sec. 8.4.1, Eq. 8.8 |
| | Prism clamp: elastomer pad, cantilever and straddling springs | Eqs. 8.1–8.7, DE 8.1–8.2 |
| Mirrors | Self-weight sag: disc or rectangle on its rim, disc on three points | Eqs. 9.20–9.22, 11.1–11.3, DE 9.5–9.7, 11.1 |
| | Beam footprint on a tilted mirror | Eqs. 9.6–9.11, DE 9.2 |
| Flexures | Strut stiffness: plain, stepped, blade-ended | Sec. 10.3.1, Eqs. 10.1–10.5, DE 10.2–10.4 |
| | Two-hole flexure hinge | Eqs. 10.12–10.19, DE 10.5 |
| | Leaf and folded leaf spring | Eqs. 10.6–10.11, 10.21–10.27, DE 10.6 |
| Large mirrors (Vol. 2) | Error budget: rss, rms, p–v by error shape | V2 Eqs. 1.1–1.2, Tables 1.1–1.2, DE 1.1 |
| | Mirror sag on ten support types, at any angle | V2 Eqs. 1.10–1.11, Table 1.4, DE 1.2 |
| | Number of axial support points, Bely category | V2 Eqs. 2.31–2.33, Tables 2.2–2.3, DE 2.4 |
| | Optimum ring, three- and six-point support radius | V2 Eqs. 4.4–4.10, Tables 4.2–4.3, DE 4.2–4.3 |
| | Lightweight mirror: open back or sandwich, sag on N points, quilting | V2 Eqs. 2.6–2.26, 2.45–2.61, DE 2.2–2.3 |
| | Mirror mass and centre of gravity | V2 Eqs. 2.42–2.43, DE 2.7 |
| | Thermal distortion and thermal time constant | V2 Eqs. 1.35–1.50, DE 1.8–1.10 |
| Structures (Vol. 2) | Lens barrel: wall, droop with shear, frequency | V2 Eqs. 7.2–7.15, DE 7.1–7.2 |
| | Thermal defocus and two-material athermal mount | V2 Eqs. 7.24–7.31, DE 7.4–7.5 |
| | Athermal truss | V2 Eqs. 7.18–7.19, DE 7.3 |
| | Tangential spider vanes | V2 Eqs. 7.36–7.37, DE 7.6 |

## Validation

`tests/calc.test.js` reproduces the book's worked design examples with the calculation core:

```bash
node tests/calc.test.js
```

132 checks pass. The largest difference is 3.2% in DE 9.5, where the book uses 5m + 2; all others are within 2.5% (the book's own rounding). Every calculator in the page also has a button that loads its book example.

## Files

- `index.html`: page, About and Help
- `css/style.css`: styles (the shared ehcrea tool theme, light and dark)
- `js/app.js`: user interface, units, charts, share links
- `js/calc.js`: calculation functions in SI units (also usable from Node)
- `js/data.js`: materials, adhesives, elastomers and Weibull parameters
- `tests/calc.test.js`: checks against the book's design examples
- `sw.js`: offline support, generated by `node tools/build-sw.js` (run it after changing any file of the site)
- `manifest.webmanifest`, `icons/`: app install and icons

## Caveats

- The window OPD formula (Eq. 6.7) does not reproduce the book's Design Example 6.4; treat that output as an estimate.
- Book slips found while checking, and how the calculators handle them (Vol. 1 unless marked V2):
  - V2 Eq. 2.16 (open-back flexural rigidity) does not reduce to a solid plate when η = 1; the calculator uses the T-section of Eq. 2.47a.
  - V2 DE 2.3 uses η = 0.179 where Eq. 2.50 gives 0.171 for its rib and cell size.
  - V2 Tables 4.2 and 4.3 disagree for six points: the polynomial gives about 0.10 at the optimum radius, the table 0.0311. The optimum uses the table and the calculator warns.
  - V2 DE 1.8 puts r in place of h0 in the focus term (−8.5 µm; with h0 it is −9.2 µm).
  - V2 DE 7.3 prints h/b = 0.500; its own L/b = 0.772 gives 0.588.
  - V2 DE 7.4 prints α = 8.5 ppm/K for stainless but computes with 9.9 ppm/K, and gives δ_G of BK7 as +4.33 ppm/K where DE 7.5 uses −4.33 ppm/K.
  - Eq. 9.20 (DE 9.5) prints 5m + 2 where Roark has 5m + 1; the calculator uses Roark.
  - DE 9.6 uses t = 3.333 in. in its arithmetic although the plate is 4 in. thick.
  - DE 8.1 prints a wrong coefficient in its intermediate CCM value; its pad diameter (0.94 in.) is right and is reproduced.
  - DE 8.3 (straddling spring) is internally inconsistent: its stress uses t = 0.1 in. With its stated inputs the equations give about 0.49 in. deflection and 347 ksi.
  - DE 10.3 and 10.4 approximate the stepped-strut bending with a (7/6)³ factor, and 10.4 has a typo in h; the strut calculator integrates the sections exactly.
  - The ULE example of Sec. 11.3.2 needs a crack geometry factor Y = 1.12; Eq. 11.12b as printed corresponds to Y = √π. Y is an input.
  - In the concave case of DE 11.3 the pad is flatter than the surface, so the contact is conformal and Hertz theory is only approximate; the calculator warns.
- IR crystal properties are typical published values; their fracture strengths come from the book's Table 6.1. Check vendor datasheets before relying on any material value.
- These are preliminary-design estimates, not a substitute for detailed analysis or testing.

## License

[MIT](LICENSE) © 2026 E. Tozlu. More engineering tools at [tools.ehcrea.com](https://tools.ehcrea.com).
