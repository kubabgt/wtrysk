// Model wysokoprężnego silnika z turbiną. Dawki w mg na suw jednego cylindra, ciśnienia map w mbar bezwzględnych.
export const RPM = [1000, 1250, 1500, 1750, 2000, 2500, 3000, 3500, 4000, 4500];
export const IQ = [5, 15, 25, 35, 45, 55, 65, 75, 85], PED = [10, 25, 40, 60, 80, 100], AIR = [300, 400, 500, 600, 700, 800, 900, 1000, 1200, 1400];
const RAD = Math.PI / 180, R = 287, LHV = 42.8e6, STOICH = 14.5, AMB = 1000, T0 = 295;
export const EVO = 130, IVC = -140;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sig = (x, c, w) => 1 / (1 + Math.exp(-(x - c) / w));
export const HW0 = { turbo: 0, nozzle: 0, ic: 0, clutch: 0 };
export const HW = { turbo: ['Seryjna', 'Hybryda +25%', 'Duża +50%'], nozzle: ['Seryjne', '+20%', '+40%'], ic: ['Seryjny', 'Duży czołowy'], clutch: ['Seryjne', 'Wzmocnione +50%'] };

function find(ax, v) { v = clamp(v, ax[0], ax[ax.length - 1]); let i = 0; while (i < ax.length - 2 && v > ax[i + 1]) i++; return [i, (v - ax[i]) / (ax[i + 1] - ax[i])]; }
export function look(t, ax, rpm, y) { const [c, u] = find(RPM, rpm), [r, v] = find(ax, y), a = t[r], b = t[r + 1]; return (a[c] * (1 - u) + a[c + 1] * u) * (1 - v) + (b[c] * (1 - u) + b[c + 1] * u) * v; }
export const look1 = (t, rpm) => { const [c, u] = find(RPM, rpm); return t[0][c] * (1 - u) + t[0][c + 1] * u; };

const area = e => Math.PI * e.bore ** 2 / 4, disp = e => area(e) * e.stroke;
export const litres = e => disp(e) * e.cyl * 1e3;
export function volume(e, deg) { const r = e.stroke / 2, L = e.stroke * 1.55, a = deg * RAD; return disp(e) / (e.cr - 1) + area(e) * (r * (1 - Math.cos(a)) + L - Math.sqrt(L * L - (r * Math.sin(a)) ** 2)); }
// Moment z danych fabrycznych, punkt po punkcie.
export function factory(e, rpm) {
  const rated = 7023.5 * e.hp / e.hpRpm, pts = [[1000, e.nm * .46], [1250, e.nm * .6], [e.nmRpm - 250, e.nm * .9], [e.nmRpm, e.nm], [e.nmEnd, e.nm], [e.hpRpm, rated], [4600, rated * (e.hpRpm > 4200 ? .92 : .8)]];
  let i = 0; while (i < pts.length - 2 && rpm > pts[i + 1][0]) i++;
  const [a, b] = [pts[i], pts[i + 1]]; return a[1] + (b[1] - a[1]) * clamp((rpm - a[0]) / (b[0] - a[0]), 0, 1);
}
const ve = rpm => .89 - .1 * ((rpm - 2200) / 2300) ** 2;
const press = (e, rpm, rail) => e.inj === 'cr' ? rail : e.inj === 'pd' ? 800 + rpm * .3 : 350 + rpm * .15; // bar na dyszy

/** Powietrze: turbina ogranicza ciśnienie przy małej energii spalin i przy zbyt dużym przepływie. */
function breathe(e, hw, rpm, want, iq, iqRef) {
  const size = 1 + hw.turbo * .25, x = rpm / (e.spool * (1 + hw.turbo * .13)) * clamp(iq / iqRef, .15, 1.6) ** .45;
  const reach = AMB + (e.boost * (1 + hw.turbo * .1) * 1.16 - AMB) * (1 - Math.exp(-1.9 * x ** 3.2));
  let p = Math.min(want, reach), air, tin, flow, load;
  for (let k = 0; k < 6; k++) {
    const pr = p / AMB; flow = 0;
    load = 0; tin = tin ?? 320; air = ve(rpm) * disp(e) * p * 100 / (R * tin) * 1e6;
    flow = air * e.cyl * rpm / 2 * 60 / 1e6; load = flow / (e.flow * size * .87);
    const eta = .75 - .16 * Math.max(0, load - .8) ** 1.5 * 6, t2 = T0 * (1 + (pr ** .286 - 1) / Math.max(.45, eta));
    tin = t2 - (hw.ic ? .84 : .72 - .1 * load) * (t2 - T0);
    if (load > 1.12) p -= (load - 1.12) * p * .6;
  }
  return { boost: p, air, tin, flow, load: Math.max(load, (p - AMB) / ((e.boost * (1 + hw.turbo * .1) * 1.17) - AMB) * 1) };
}

/** Jeden cykl, stopień po stopniu. */
export function burn(e, rpm, a, fuel, soi, dur) {
  const V0 = volume(e, IVC), vd = disp(e), Pi = a.boost * 100, m0 = a.air * 1e-6 * 1.03, dt = 1 / (6 * rpm), T1 = Pi * V0 / (m0 * R);
  const lambda = fuel > .5 ? a.air / (fuel * STOICH) : 99, eta = lambda > 1.35 ? 1 : 1 - .34 * (1.35 - lambda) - 1.1 * Math.max(0, 1.12 - lambda) ** 1.2;
  const Q = fuel * 1e-6 * LHV * .93 * clamp(eta, .3, 1), mix = (23 + rpm / 260) * clamp(1.35 / lambda, .55, 1.5) ** .8;
  let P = Pi, W = 0, xb = 0, soc = null, id = 0, pmax = 0, pAt = 0; const p = new Float64Array(EVO - IVC + 1); p[0] = P;
  for (let d = IVC; d < EVO; d++) {
    const V = volume(e, d), V2 = volume(e, d + 1), m = m0 + (d > -soi ? fuel * 1e-6 : 0), t = P * V / (m * R), g = clamp(1.385 - 7e-5 * t, 1.25, 1.38);
    if (soc === null && d >= -soi) { id += dt * 1e3 / (3.45 * (P / 101325) ** -1.02 * Math.exp(2100 / t)); if (id >= 1) soc = d; }
    const f = soc === null ? 0 : 1 - Math.exp(-6.9 * ((d + 1 - soc) / (dur + mix)) ** 1.75), dq = Q * (f - xb); xb = f;
    const vp = 2 * e.stroke * rpm / 60, h = 3.26 * e.bore ** -.2 * (P / 1e3) ** .8 * t ** -.55 * (2.28 * vp + (soc !== null ? 6 : 0)) ** .8;
    const dV = V2 - V, loss = h * (2.2 * area(e) + 4 * V / e.bore) * (t - 450) * dt, P2 = Math.max(3e4, (P * V + (g - 1) * (dq - loss) - (g - 1) / 2 * P * dV) / (V2 + (g - 1) / 2 * dV));
    W += (P + P2) / 2 * dV; P = P2; p[d + 1 - IVC] = P; if (P > pmax) { pmax = P; pAt = d + 1; }
  }
  const pex = Pi * 1.1 + (a.load ** 2) * 35e3 + 5e3, Tevo = P * volume(e, EVO) / ((m0 + fuel * 1e-6) * R);
  W += (P * .5 + pex * .5) * (volume(e, 180) - volume(e, EVO)) - Pi * (volume(e, 180) - V0) + (Pi - pex) * vd;
  const fmep = 75e3 + .0042 * pmax + rpm * 17, nm = (W / vd - fmep) * vd * e.cyl / (4 * Math.PI);
  const late = xb < 1 ? 1 - xb : 0, egt = 60 + (Tevo * clamp(pex / P, .2, 1) ** .2 - 333) * (.9 - .22 * Math.exp(-a.flow / 160)) + late * 300;
  return { nm, lambda, egt, pmax: pmax / 1e5, pAt, soc, p };
}

/** Sterownik + silnik w jednym punkcie. Zwraca także, która mapa ograniczyła dawkę. */
export function point(e, maps, hw, rpm, pedal = 100, prev = null) {
  const wish = look(maps.wish, PED, rpm, pedal), tl = look1(maps.tl, rpm); let req = Math.min(wish, tl), by = tl < wish ? 'tl' : 'wish', a, act, dur, want, rail = 0, limit, spoolIq = req, fl;
  for (let k = 0; k < 14; k++) {
    want = look(maps.boost, IQ, rpm, req); limit = want > maps.svbl[0][0]; want = Math.min(want, maps.svbl[0][0]);
    a = breathe(e, hw, rpm, want, spoolIq, e.iqRef);
    if (prev) { const p = Math.min(a.boost, prev + 190); if (p < a.boost) a = breathe(e, hw, rpm, p, spoolIq, e.iqRef); }
    const sm = look(maps.smoke, AIR, rpm, a.air), base = Math.min(wish, tl), next = Math.min(base, sm); by = sm < base - .05 ? 'smoke' : tl < wish ? 'tl' : 'wish';
    req += (next - req) * .6; rail = e.inj === 'cr' ? Math.min(look(maps.rail, IQ, rpm, req), e.rail * 1.12) : 0;
    dur = look(maps.dur, IQ, rpm, req); fl = e.q0 * Math.sqrt(press(e, rpm, rail) / 1500) * (1 + hw.nozzle * .2);
    act = dur / (6 * rpm) * 1e3 * fl; spoolIq += (act - spoolIq) * .6;
  }
  const soi = look(maps.soi, IQ, rpm, req), c = burn(e, rpm, a, act, soi, dur), hold = e.clutch * (1 + hw.clutch * .5), slip = c.nm > hold;
  return { rpm, req, act, by: act < req - 2.5 ? 'dur' : by, svbl: limit, want, ...a, rail, soi, dur, eoi: dur - soi, ...c, nm: Math.min(c.nm, hold), slip, hp: Math.min(c.nm, hold) * rpm / 7023.5 };
}
export function warn(e, p) {
  const w = []; if (p.slip) w.push('clutch'); if (p.lambda < 1.16) w.push('smoke'); if (p.egt > 830) w.push('egt'); if (p.pmax > e.pmax) w.push('pmax'); if (p.load > 1.08) w.push('turbo'); if (p.eoi > 24) w.push('eoi'); return w;
}
export function pull(e, maps, hw = HW0) { const out = []; let prev = null; for (let r = 1200; r <= 4500; r += 75) { const p = point(e, maps, hw, r, 100, prev); prev = p.boost; p.warn = warn(e, p); out.push(p); } return out; }

const grid = (rows, f, dec = 1) => rows.map(y => RPM.map(r => +f(y, r).toFixed(dec)));
/** Seryjny wsad: limiter momentu dobierany tak, żeby silnik dał moment z danych fabrycznych. */
export function stock(def) {
  const e = { ...def, q0: 1, iqRef: 50 }, soiF = (q, r) => clamp(-4.5 + r * .0043 + q * .085 - (e.inj === 'vp' ? .5 : 0), 0, 26), kp = r => clamp((r - 700) / (e.nmRpm - 700), 0, 1) * (1 - .09 * clamp((r - 3400) / 1100, 0, 1));
  const railF = (q, r) => clamp(e.rail * (.34 + .3 * r / 4000 + .36 * Math.min(1, q / e.iqRef)), 300, e.rail);
  const flowAt = (q, r) => e.q0 * Math.sqrt(press(e, r, e.inj === 'cr' ? railF(q, r) : 0) / 1500), need = (q, r) => q / flowAt(q, r) * 6 * r / 1e3;
  let tl = RPM.map(() => 45);
  for (let pass = 0; pass < 3; pass++) {
    const at = RPM.indexOf(4000); e.iqRef = Math.max(...tl); e.q0 = 1; e.q0 = need(tl[at], 4000) / 26.5;
    tl = RPM.map(r => { // najmniejsza dawka, która daje moment z danych; przy zbyt małej ilości powietrza kończy na granicy dymu
      for (let q = 4; ; q += .2) { const a = breathe(e, HW0, r, AMB + (e.boost - AMB) * kp(r), q, e.iqRef), c = burn(e, r, a, q, soiF(q, r), need(q, r)); if (c.nm >= factory(e, r) || c.lambda < 1.27) return +q.toFixed(1); } });
  }
  const top = Math.max(...tl), air = r => breathe(e, HW0, r, AMB + (e.boost - AMB) * kp(r), tl[RPM.indexOf(r)], e.iqRef).air, afr = Math.min(...RPM.slice(2).map((r, i) => air(r) / tl[i + 2])) * .95;
  e.iqTop = top;
  const maps = {
    wish: grid(PED, (p, r) => (top + 3) * (p / 100) ** 1.15 * (p === 100 ? 1 : clamp(1.12 - r / 9000, .5, 1.1))), tl: [tl],
    smoke: grid(AIR, (a, r) => Math.min(a / (r < 1400 ? Math.min(afr, air(r < 1100 ? 1000 : 1250) / tl[r < 1100 ? 0 : 1] * .97) : afr), top + 2)), soi: grid(IQ, soiF),
    dur: grid(IQ, (q, r) => need(Math.min(q, top + 4), r)), boost: grid(IQ, (q, r) => AMB + (e.boost - AMB) * kp(r) * clamp(.1 + .9 * (q / tl[RPM.indexOf(r)]), 0, 1), 0), svbl: [[e.boost + 60]],
  };
  if (e.inj === 'cr') maps.rail = grid(IQ, (q, r) => railF(q, r), 0);
  // Wał i panewki znoszą trochę więcej niż seria.
  e.pmax = Math.round(Math.max(...pull({ ...e, pmax: 999 }, maps).map(p => p.pmax)) * 1.13);
  return { e, maps };
}
// Zadania, sprawdzane na wyniku pełnego przebiegu.
export const TASKS = [
  { name: 'Pomiar serii', text: 'Zmierz silnik przed zmianami.', ok: () => true },
  { name: 'Etap 1', text: 'Moc +15% i moment +10% na seryjnym osprzęcie, bez ostrzeżeń.' },
  { name: 'Bez dymu', text: 'Moc +10%, a lambda od 1500 obr./min nie spada poniżej 1,25.' },
  { name: 'Etap 2', text: 'Moc +35% z dowolnym osprzętem, bez ostrzeżeń.' },
];
const top = (r, k) => Math.max(...r.map(p => p[k])), calm = r => r.every(p => !p.warn.length), more = (r, e, a, b) => top(r, 'hp') >= e.hp * a && top(r, 'nm') >= e.nm * b;
TASKS[1].ok = (r, e, hw) => more(r, e, 1.15, 1.1) && calm(r) && !Object.values(hw).some(Boolean);
TASKS[2].ok = (r, e) => more(r, e, 1.1, 0) && calm(r) && r.every(p => p.rpm < 1500 || p.lambda >= 1.25);
TASKS[3].ok = (r, e) => more(r, e, 1.35, 0) && calm(r);
