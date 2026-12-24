/* Connected design paths: what each step hands to a later one, and the resolver that fills it in.
   Row: [to step, input, from step, (v, r) => SI value of the source step, note when an assumption is made].
   A value of null means "nothing to carry in this case". All values are SI, as in calc.js. */
const CARRY = (() => {
  const g = 9.80665, v_ = k => v => v[k], r_ = k => (v, r) => r[k];
  const same = (to, from, keys) => keys.map(k => Array.isArray(k) ? [to, k[0], from, v_(k[1]), k[2]] : [to, k, from, v_(k)]);
  const seat = to => [                                                       // retainer side of the lens: surface 2
    [to, 'R', 'preload', v => v.R2 ? Math.abs(v.R2) : 1000, 'surface 2, the retainer side; a flat is entered as a 1 km radius'],
    [to, 'convex', 'preload', v => v.R2 <= 0 ? '1' : '0'],
    [to, 'yC', 'preload', v => Math.abs(v.y2) || null]];
  return {
    lens: [
      ['preload', 'm', 'lens-weight', r_('m')], ...same('preload', 'lens-weight', ['R1', 'R2']),
      ...['y1', 'y2'].map(k => ['preload', k, 'lens-weight', v => -0.45 * v.D, 'assumes contact at 90 % of the lens radius']),
      ['retainer', 'P', 'preload', r_('P')],
      ['retainer', 'DT', 'lens-weight', v => 1.1 * v.D, 'assumes a thread 10 % larger than the lens'],
      ['retainer', 'Pmax', 'preload', r_('P'), 'no cold case yet: Preload vs temperature gives the real maximum'],
      ['contact', 'P', 'retainer', v => Math.max(v.P, v.Pmax), 'the highest preload'], ...seat('contact'),
      ['weibull', 's', 'contact', r_('st')]
    ],
    temp: [
      ...same('radial', 'k3', ['DG', 'tC', 'EG', 'aG', 'EM', 'aM', 'TA', 'Tmin', 'Tmax', ['tA', 'tE', 'thickness at the contact']]),
      ['radial', 'dr', 'k3', v => (v.DM - v.DG) / 2],
      ...same('elastomer', 'k3', ['DG', 'aG', 'aM', 'm', ['tE', 'tE', 'thickness at the contact'], ['aDec', 'aReq']]),
      ...same('stack', 'k3', [['aC', 'aM'], 'TA', 'Tmin', 'Tmax']), ['stack', 'rC', 'k3', v => v.DM / 2],
      ...[0, 1, 2, 3, 4].map(i => ['stack', 'r' + i, 'k3', v => v.DG / 2, 'assumes every part is as wide as the lens']),
      ...same('athermal', 'k3', ['aM']), ['athermal', 'dT', 'k3', v => Math.max(Math.abs(v.Tmax - v.TA), Math.abs(v.TA - v.Tmin)), 'the larger swing from assembly']
    ],
    window: [
      ['window', 'SF', 'weibull', r_('sT'), 'stress at your target failure probability; the safety factor still comes on top'],
      ...same('fatigue', 'weibull', ['s0', 'm', 'A0']), ['fatigue', 'sA', 'window', r_('stress')],
      ['fatigue', 'A', 'window', v => Math.PI / 4 * v.AW * v.AW, 'the whole unsupported area'],
      ...same('plate', 'window', ['t', 'n'])
    ],
    prism: [
      ['bond', 'm', 'prism', r_('m')], ['bond', 'face', 'prism', v_('A'), 'the aperture width'],
      ['bondstress', 'R', 'bond', (v, r) => r.dn / 2, 'one bond spot'],
      ['clamp', 'm', 'prism', r_('m')], ...same('clamp', 'bond', ['aG', 'fs']),
      ['pads', 'P', 'clamp', (v, r) => v.type === 'pad' ? null : r.P], ['pads', 'N', 'clamp', v => v.type === 'pad' ? null : v.N, 'one pad under each spring']
    ],
    vib: [
      ['vibration', 'm', 'mfreq', r_('m')], ['vibration', 'k', 'mfreq', (v, r) => r.m * (2 * Math.PI * r.lowest) ** 2, 'stiffness that gives the lowest frequency found'],
      ['shock', 'fn', 'vibration', r_('fn')], ['shock', 'Q', 'vibration', r_('Q')], ...same('shock', 'vibration', ['psd']),
      ['preload', 'm', 'vibration', v_('m')], ...['aAx', 'aRad'].map(k => ['preload', k, 'vibration', r_('s3'), 'the 3σ level']),
      ['contact', 'P', 'preload', r_('P')], ...seat('contact')
    ],
    mirror: [
      ['msag', 'D', 'dlsize', v_('Dact')], ['msag', 'h', 'dlsize', v => v.Dact / v.zeta], ...same('msag', 'dlsize', ['E', 'nu', 'rho', 'lam']),
      ['msag', 'allow', 'dlsize', r_('dPV'), 'half the wavefront allowance'],
      ...same('ring', 'msag', ['D', 'h', 'E', 'nu', 'rho', 'lam']), ...same('nsup', 'msag', ['D', 'h', 'E', 'nu', 'rho', ['delta', 'allow']]),
      ...same('hindle', 'msag', ['D', 'h', 'rho']), ...same('mtherm', 'msag', ['D', ['h0', 'h'], 'rho', 'lam'])
    ],
    flex: [
      ...same('leaf', 'strut', ['E']), ...same('hinge', 'leaf', ['E', 'Sy']), ...same('mfreq', 'leaf', ['E', 'b', 't', 'L'])
    ],
    tube: [
      ['serrurier', 'PB', 'barrel', v => v.m * g, 'the load at the end of the barrel'], ...same('serrurier', 'barrel', [['LB', 'L']]),
      ...same('cweight', 'barrel', ['L', 'R', 't', 'E', 'rho', ['mTip', 'm']]), ['cweight', 'a', 'barrel', v => 0.8 * v.L, 'assumes the lever acts at 80 % of the length'],
      ...same('spider', 'barrel', ['E', 'rho', ['m', 'm', 'the load at the end of the barrel']])
    ]
  };
})();

/* Starting examples that suit each other, where the calculators' own examples come from different designs. */
const START = {
  prism: { bond: { aG: 20, fs: 2 } },
  vib: { vibration: { psd: 0.02 } },
  tube: { barrel: { m: 15, L: 1.5, R: 0.1, t: 0.003 }, serrurier: { PA: 600, LA: 0.75, b: 0.4, aA: 1e-4, aB: 1e-4 }, spider: { L: 0.1, r: 0.05 } }
};
const exampleValue = (pid, step, i) => { const s = (START[pid] || {})[step]; return s && i.id in s ? s[i.id] : i.def; };

/* Works through a path in order. own[step][input] holds only what the user typed; it wins over a carried value, which wins over the example value.
   Returns { step: { v, r, held, link: { input: { from, note, value, wait } } } }. */
function resolveDesign(path, own, byId) {
  const out = {};
  for (const id of path.steps) {
    const c = byId(id), mine = own[id] || {}, v = {}, link = {};
    for (const i of c.inputs) if (i.id) v[i.id] = exampleValue(path.id, id, i);
    for (const [to, key, from, get, note] of CARRY[path.id] || []) {
      if (to !== id) continue;
      const s = out[from]; let x = null, wait = !!s.r.error;
      if (!wait) { x = get(s.v, s.r); if (x === null) continue; if (typeof x === 'number' && !isFinite(x) || x === undefined) wait = true; }
      link[key] = { from, note, value: wait ? null : x, wait };
      if (!wait) v[key] = x;
    }
    for (const i of c.inputs) if (i.id && i.id in mine) v[i.id] = mine[i.id];
    let r; try { r = c.compute(v); } catch (e) { r = { error: 'Check the inputs: ' + e.message }; }
    // held = some input that should be carried rests, directly or further back, on a step that has no valid result
    const held = Object.entries(link).some(([k, l]) => !(k in mine) && (l.wait || out[l.from].held));
    out[id] = { v, r, link, held };
  }
  return out;
}
/* where the value of an input comes from: 'own' | 'link' | 'wait' | 'example' */
const originOf = (step, mine, key) => mine && key in mine ? 'own' : step.link[key] ? (step.link[key].wait ? 'wait' : 'link') : 'example';
if (typeof module !== 'undefined') module.exports = { CARRY, START, exampleValue, resolveDesign, originOf };
