# Opto-Mechanical Calculators

Browser-based design calculators for opto-mechanical engineering: lens mounting, interface stress, windows, prisms, adhesive bonds and random vibration, with a built-in materials library. The equations follow P. R. Yoder Jr. and D. Vukobratovich, *Opto-Mechanical Systems Design*, 4th ed., Vol. 1 (CRC Press, 2015). Each calculator cites the equation numbers it uses.

**Live page:** https://ehcrea.github.io/opto-mechanical-calculators/

## Calculators (Phase 1)

| Group | Calculator | Book reference |
|---|---|---|
| Materials | Materials library and figures of merit (E/ρ, α/k) | Tables 3.2, 3.12, 3.17, 6.1 |
| Environment | Random vibration response (Miles equation) | Sec. 2.2.4, Eqs. 2.1–2.2 |
| Lens mounting | Lens weight and centre of gravity | Sec. 4.3, Eqs. 4.1–4.9 |
| | Axial preload to hold a lens | Sec. 4.6.1, Eqs. 4.10–4.12 |
| | Threaded retaining ring: torque and finest thread | Sec. 4.6.2, Eqs. 4.13–4.18 |
| | Elastomeric ring mount: athermal thickness, decentration | Sec. 4.8, Eqs. 4.27–4.32 |
| Interface stress | Contact stress at sharp-corner, tangent and toroidal seats | Sec. 11.4.6, Eqs. 11.32–11.53 |
| | Radial thermal stress and hoop stress | Sec. 11.7.1–11.7.2, Eqs. 11.59–11.65 |
| | Preload vs temperature (K3) | Sec. 11.7.3, Eqs. 11.66, 11.72–11.74 |
| | Glass strength (Weibull) | Sec. 11.3.3, Eq. 11.14 |
| Windows and prisms | Window under pressure: thickness, stress, deflection, OPD | Sec. 6.5, Eqs. 6.2, 6.7, 6.9–6.11 |
| | Prism sizer (right-angle, cube, rhomboid, Porro, penta, Dove) | Sec. 7.3, 7.5 |
| | Plate image shift | Sec. 7.2.2, Eqs. 7.3–7.4 |
| | Adhesive bond size | Sec. 8.4.1, Eq. 8.8 |

## Validation

`validate.js` reproduces the book's worked design examples with the calculation core:

```bash
node validate.js
```

48 checks pass, with a largest difference of 2.5% (the book's own rounding). Every calculator in the page also has a button that loads its book example.

## Files

- `index.html`: page and styles
- `app.js`: user interface, units, charts
- `calc.js`: calculation functions in SI units (also usable from Node)
- `data.js`: materials, adhesives, elastomers and Weibull parameters
- `validate.js`: checks against the book's design examples

## Caveats

- The window OPD formula (Eq. 6.7) does not reproduce the book's Design Example 6.4; treat that output as an estimate.
- IR crystal properties are typical published values; their fracture strengths come from the book's Table 6.1. Check vendor datasheets before relying on any material value.
- These are preliminary-design estimates, not a substitute for detailed analysis or testing.
