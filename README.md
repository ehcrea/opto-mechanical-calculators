# Opto-Mechanical Calculators

**Live:** https://tools.ehcrea.com/opto-mechanical-calculators/

**Status:** v1.0: 63 calculators and a materials library, checked against the books' design examples. v1.0 connects the eight guided design paths: results carry over from step to step, and a summary collects the whole design to print or share. v0.9 added an overview page with search and guided design paths, a design insight on every calculator and a live sensitivity chart on most, 16 animated figures driven by the inputs, and value readout on the charts. v0.8 added mirror natural frequencies, extended the prism sizer from 6 to 22 types, and let the thermal defocus calculator take δG for 208 glasses, crystals, plastics and liquids from Vol. 1 Table 3.11. v0.7 added hardness scale conversion, vibration criteria (VC curves), the anamorphic prism pair, a constraint counter, the refractive index of air and counterweight compensation. v0.6 added the eyepiece dioptre adjustment, stress birefringence, the delta prism, a heated fold mirror, metal mirror sag with diamond-turning tolerances, mirror mass scaling laws and the largest diffraction-limited mirror. v0.5 added a labelled construction sketch, drawn live from the inputs, to every calculator, and real-world examples with sources (VLT, Gemini North, Subaru, Keck, a Thorlabs lens, NASA GEVS).

Browser-based design calculators for opto-mechanical engineering: lens mounting, interface stress, glass fracture, windows, prisms, mirrors and their supports, lightweight mirrors, flexures, lens barrels, athermal mounts, adhesive bonds and random vibration, with a built-in materials library. The equations follow P. R. Yoder Jr. and D. Vukobratovich, *Opto-Mechanical Systems Design*, 4th ed., Vols. 1 and 2 (CRC Press, 2015). Each calculator cites the equation numbers it uses; references without a volume are to Vol. 1.

SI and US units, light and dark themes, printable, installable as an app that works offline, and every calculation can be shared as a link.

## Learning from it

- **Design paths** take a design task, such as mounting a lens or supporting a large mirror, through several calculators in order (`js/learn.js`). Results carry over to later steps (`js/design.js`). Each input shows whether its value was carried, entered or is still the example, and any value can be typed over. If a step has no valid result, every step that depends on it says so. The summary lists all steps, failed checks and remaining example values, and can be named, printed or shared as a link. A path keeps its own values, apart from the single calculators.
  - Some hand-overs need an assumption, such as lens contact at 90 % of the radius or a retainer thread 10 % larger than the lens. These are choices made for this site, not from the books, and are stated next to the input.
- **Design insight**: one short rule of thumb per calculator, written for this site. The tests check the main scaling factors quoted.
- **What moves the answer**: the main result recalculated with each input 10 % larger, from the current values.
- **Motion figures** (`js/motion.js`) for vibration, shock, mirror modes, windows, tilted plates, Risley wedges, beam footprints, Porro prisms, radial and axial thermal fit, thermal defocus, barrels, Serrurier trusses, counterweights, hinges and leaf springs. They follow the inputs, state what is exaggerated, can be paused, and start paused when the system asks for reduced motion.

## Calculators

| Group | Calculator | Book reference |
|---|---|---|
| Materials | Materials library and figures of merit (E/ρ, α/k) | Tables 3.2, 3.12, 3.17, 6.1 |
| | Hardness scale conversion: Knoop, Brinell, Mohs, Rockwell B, C, M, R | Sec. 3.9, Fig. 3.22 |
| Environment | Random vibration response (Miles equation) | Sec. 2.2.4, Eqs. 2.1–2.2 |
| | Shock, random response and settling time | V2 Eqs. 1.29–1.32, DE 1.5–1.6 |
| | Vibration criteria (ISO, VC-A to VC-G): which curve a site meets | Sec. 2.2.4, Fig. 2.10, Table 2.3; V2 Table 1.5 |
| | Mirror natural frequencies: lateral, axial, rocking, twist, drumhead | V2 Eqs. 1.16–1.24, DE 1.3–1.4 |
| Lens mounting | Lens weight and centre of gravity | Sec. 4.3, Eqs. 4.1–4.9 |
| | Axial preload to hold a lens | Sec. 4.6.1, Eqs. 4.10–4.12 |
| | Threaded retaining ring: torque and finest thread | Sec. 4.6.2, Eqs. 4.13–4.18 |
| | Elastomeric ring mount: athermal thickness, decentration | Sec. 4.8, Eqs. 4.27–4.32 |
| | Flange retainer: thickness, deflection, stress | Eqs. 4.19–4.23, DE 4.10 |
| | Spring clips | Eqs. 4.24–4.25, 8.5, DE 4.11 |
| | Spacer length between lenses | Eqs. 5.1–5.3, DE 5.1 |
| | Eyepiece dioptre adjustment: travel and thread lead | Sec. 5.5.6, Eqs. 5.5–5.6, DE 5.2 |
| Interface stress | Contact stress at sharp-corner, tangent and toroidal seats | Sec. 11.4.6, Eqs. 11.32–11.53 |
| | Radial thermal stress and hoop stress | Sec. 11.7.1–11.7.2, Eqs. 11.59–11.65 |
| | Preload vs temperature (K3) | Sec. 11.7.3, Eqs. 11.66, 11.72–11.74 |
| | Lens stack thermal dimensions and athermal spacer | Sec. 11.7.5, Tables 11.12–11.14 |
| | Glass strength (Weibull) | Sec. 11.3.3, Eq. 11.14 |
| | Pad contact stress (spherical and cylindrical pads) | Eqs. 11.32–11.42, DE 11.3–11.4 |
| | Offset-contact bending and sag change | Eqs. 11.54–11.59, DE 11.8–11.9 |
| | Glass fracture mechanics (K_IC, critical flaw) | Sec. 11.3.2, Eqs. 11.12a–b, Table 11.2 |
| | Static fatigue and proof testing | Sec. 11.3.5–11.3.6, Eqs. 11.25–11.32, Table 11.6 |
| | Cemented or bonded joint stress (Chen and Nelson) | Eqs. 4.32, 11.89–11.96, DE 11.13–11.14 |
| | Stress birefringence and the stress a tolerance allows | Eq. 3.8, Table 3.2, Sec. 11.4.3 |
| Windows and prisms | Window under pressure: thickness, stress, deflection, OPD | Sec. 6.5, Eqs. 6.2, 6.7, 6.9–6.11 |
| | Dome under air load and launch | Eqs. 6.3–6.6, DE 6.2–6.3 |
| | Prism sizer: 22 types, from right-angle and penta to Pechan, Abbe–Koenig, cube corner and axicon | Sec. 7.3–7.6, DE 7.4–7.28 |
| | Porro prism TIR field | Eqs. 7.1, 7.11–7.12, DE 7.3 |
| | Delta prism: apex angle, TIR check, size | Sec. 7.5.5, Eqs. 7.111–7.122, DE 7.24–7.26 |
| | Anamorphic prism pair: beam magnification | Sec. 7.7, Fig. 7.55 (standard refraction formulas) |
| | Plate image shift | Sec. 7.2.2, Eqs. 7.3–7.4 |
| | Wedge, Risley pair, Fresnel reflectance and single-layer coating | Eqs. 7.142–7.143, 9.15–9.18, DE 9.3 |
| | Adhesive bond size | Sec. 8.4.1, Eq. 8.8 |
| | Prism clamp: elastomer pad, cantilever and straddling springs | Eqs. 8.1–8.7, DE 8.1–8.2 |
| Mirrors | Self-weight sag: disc or rectangle on its rim, disc on three points | Eqs. 9.20–9.22, 11.1–11.3, DE 9.5–9.7, 11.1 |
| | Metal mirror sag against glass, diamond-turning finish and tolerances | V2 DE 6.1, Tables 6.14, 6.17 |
| | Beam footprint on a tilted mirror | Eqs. 9.6–9.11, DE 9.2 |
| | Two-mirror periscope | Eqs. 9.1–9.5, DE 9.1 |
| | Heated fold mirror: astigmatic OPD | V2 Eq. 1.34, Table 1.6, DE 1.7 |
| Flexures | Strut stiffness: plain, stepped, blade-ended | Sec. 10.3.1, Eqs. 10.1–10.5, DE 10.2–10.4 |
| | Two-hole flexure hinge | Eqs. 10.12–10.19, DE 10.5 |
| | Leaf and folded leaf spring | Eqs. 10.6–10.11, 10.21–10.27, DE 10.6 |
| | Constraint counter: struts, leaf springs, ball and cylinder contacts | Sec. 10.2, Table 10.1 |
| Large mirrors (Vol. 2) | Error budget: rss, rms, p–v by error shape | V2 Eqs. 1.1–1.2, Tables 1.1–1.2, DE 1.1 |
| | Mirror sag on ten support types, at any angle | V2 Eqs. 1.10–1.11, Table 1.4, DE 1.2 |
| | Number of axial support points, Bely category | V2 Eqs. 2.31–2.33, Tables 2.2–2.3, DE 2.4 |
| | Optimum ring, three- and six-point support radius | V2 Eqs. 4.4–4.10, Tables 4.2–4.3, DE 4.2–4.3 |
| | Horizontal-axis edge support (Schwesinger) | V2 Eqs. 3.1–3.3, Tables 3.1–3.2 |
| | Hindle nine-point support | V2 Eqs. 4.12–4.15 |
| | Lightweight mirror: open back or sandwich, sag on N points, quilting | V2 Eqs. 2.6–2.26, 2.45–2.61, DE 2.2–2.3 |
| | Mirror mass and centre of gravity | V2 Eqs. 2.42–2.43, DE 2.7 |
| | Mirror scaling laws: mass fits, Pearson ratio, scaled sag and frequency | V2 Eqs. 2.82–2.93, 5.4, Table 2.6 |
| | Largest diffraction-limited mirror, Danjon–Couder limit | V2 Eqs. 2.4–2.5, DE 2.1 |
| | Thermal distortion and thermal time constant | V2 Eqs. 1.35–1.50, DE 1.8–1.10 |
| | Ball-and-socket breakaway moment | V2 Eq. 5.3, DE 5.1 |
| | Lifting stress (central plug or edge ring) | V2 Eqs. 5.12–5.13, Table 5.5, DE 5.2–5.3 |
| Structures (Vol. 2) | Lens barrel: wall, droop with shear, frequency | V2 Eqs. 7.2–7.15, DE 7.1–7.2 |
| | Thermal defocus and two-material athermal mount (glass δG from V1 Table 3.11) | V2 Eqs. 7.24–7.31, DE 7.4–7.5 |
| | Athermal truss | V2 Eqs. 7.18–7.19, DE 7.3 |
| | Serrurier truss and Airy points | V2 Eqs. 7.32–7.34 |
| | Tangential spider vanes | V2 Eqs. 7.36–7.37, DE 7.6 |
| | Refractive index of air, dn/dT, absolute glass index | V2 Eqs. 7.21–7.23, Table 7.3 |
| | Counterweight compensation of tube droop | V2 Sec. 7.8 (beam formulas: Roark) |

## Validation

`tests/calc.test.js` reproduces the book's worked design examples with the calculation core:

```bash
node tests/calc.test.js
```

299 checks pass, 13 of them on the design insights and links and 22 on the connected paths. The largest differences are 4.2% and 4.0% in DE 11.13 and 11.14, where the book has arithmetic slips (listed below), and 3.2% in DE 9.5, where the book uses 5m + 2; all others are within 2.5% (the book's own rounding). Where the book gives no worked example (static fatigue, Hindle radii, Airy points, birefringence, mass scaling, air index, constraint counts), the tests check the equations against the book's tables and limits. Every calculator in the page also has a button that loads its book example.

## Files

- `index.html`: page, About and Help
- `css/style.css`: styles (the shared ehcrea tool theme, light and dark)
- `js/learn.js`: design insights, next steps and guided paths
- `js/design.js`: what each step of a design path hands to later ones
- `js/motion.js`: animated figures
- `js/app.js`: user interface, units, charts, share links
- `js/calc.js`: calculation functions in SI units (also usable from Node)
- `js/data.js`: materials, adhesives, elastomers and Weibull parameters
- `tests/calc.test.js`: checks against the book's design examples (`tests/load-app.js` loads the calculator definitions without a browser)
- `sw.js`: offline support, generated by `node tools/build-sw.js` (run it after changing any file of the site)
- `manifest.webmanifest`, `icons/`: app install and icons

## Languages

English is at the root; German, Dutch and Turkish are at `de/`, `nl/` and `tr/`. The app itself is written in English only. On a language page `js/i18n.js` translates every text as it reaches the page, using `js/i18n/<lang>.js`:

- `I18N_DICT`: the English text as key, with each number written as `#`; `{0}`, `{1}`, … put the numbers back in the translation.
- `I18N_PATTERNS`: texts built from other texts, such as `Head on {A}`; each part is looked up on its own.
- `I18N_WORDS`: single words inside a pattern.

A text without an entry stays in English, so new texts need an entry in all three files. To list what is missing, set `window.I18N_MISSING = (key) => console.log(key)` before the scripts load.

`de/`, `nl/`, `tr/` and `sitemap.xml` are generated: after changing `index.html` or `tools/pages.config.js` (titles and descriptions), run `node tools/build-pages.js`, then `node tools/build-sw.js`. The tests fail if they are out of date.

## Caveats

- Construction sketches are schematic: they show what each input means, not the part to scale. Real-world examples use the figures their sources publish; anything a source does not give (allowable sag, damping, a mirror's radius) is an assumption stated on the card, so those results are estimates, not the makers' own analyses.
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
  - DE 5.2 prints 0.0625 in. per dioptre from Eq. 5.5a, then uses half of it (0.031 in.), so its travel (±0.124 in.) and lead (0.375 in.) are half what the equations give. The calculator follows the equations.
  - V2 DE 6.1 calls its 1.26 µin. sag about 0.06 wave at 633 nm; it is 0.050 wave.
  - V2 Eq. 1.34 is ambiguous as printed; the form with P/π reproduces DE 1.7 and is used.
  - DE 8.1 prints a wrong coefficient in its intermediate CCM value; its pad diameter (0.94 in.) is right and is reproduced.
  - DE 8.3 (straddling spring) is internally inconsistent: its stress uses t = 0.1 in. With its stated inputs the equations give about 0.49 in. deflection and 347 ksi.
  - DE 10.3 and 10.4 approximate the stepped-strut bending with a (7/6)³ factor, and 10.4 has a typo in h; the strut calculator integrates the sections exactly.
  - The ULE example of Sec. 11.3.2 needs a crack geometry factor Y = 1.12; Eq. 11.12b as printed corresponds to Y = √π. Y is an input.
  - In the concave case of DE 11.3 the pad is flatter than the surface, so the contact is conformal and Hertz theory is only approximate; the calculator warns.
  - DE 6.2 uses P_ST (1.475 MPa) where Eq. 6.4 gives ΔP = 1.405 MPa, and subtracts cos θ instead of 1 in Eq. 6.3. With both slips it gives 5.475 mm; the equations as printed give 5.16 mm. The tests reproduce both.
  - DE 9.1 prints δ2 = 64.764°; Eq. 9.5 gives −64.764°.
  - DE 9.3(b) gives 0.017 for MgF₂ on N-BK7 by putting 1.380 against air in Eq. 9.15; Eq. 9.18 gives 0.0126.
  - Table 11.16 prints wrong I0 coefficients d0 and f0, and DE 11.13 adds C1 as 33.672 instead of 33.769 (book 8479 psi; exact Bessel functions give 8120 psi). DE 11.14(a) has β = 1.018/in (the equation gives 1.065) and C2 = 1.310 (1.350); part (b) drops the factor x from the I1 series, so its 548 psi should be about 220 psi.
  - Eq. 11.32 writes K_IC^(2−n) because the book defines v = A·K_I^n; the calculator writes it with the crack velocity v0 at K_IC, which gives K_IC².
  - V2 Sec. 3.2 calls δrms of Eq. 3.1 a wavefront error with 2δrms reflected, but its Pyrex limits (56.7 in. flat, 34.6 in. at K = 0.3) match δrms = 0.071 wave from Eq. 3.1 itself. In V2 Table 3.2 the strap (0.0340) and ±30° (0.6348) values at K = 0.2 do not follow from their own constants (0.0233, 0.281).
  - Fig. 3.22 (hardness) is an approximate chart; the calculator reads it from ticks digitized off the page, so expect 10 to 20 % scatter. Sec. 7.7 (anamorphic prisms) and V2 Sec. 7.8 (counterweights) give no equations; those calculators use standard refraction and beam formulas.
  - V2 Eq. 1.24 (rocking frequency of a mirror on its flexures) is 4 times the rigid-disc value 2N·kA/m, which the calculator uses. V1 DE 7.16 prints tA = 162.918 mm where its own 4.801A gives 182.918 mm; DE 7.19 says A = 20 mm but lists values for 38.1 mm.
  - V2 DE 5.3 uses d = 8 m for the 8.2 m VLT mirror (15.8 MPa; 16.6 MPa with 8.2 m).
- IR crystal properties are typical published values; their fracture strengths come from the book's Table 6.1. Check vendor datasheets before relying on any material value.
- These are preliminary-design estimates, not a substitute for detailed analysis or testing.

## License

[MIT](LICENSE) © 2026 E. Tozlu. More engineering tools at [tools.ehcrea.com](https://tools.ehcrea.com).
