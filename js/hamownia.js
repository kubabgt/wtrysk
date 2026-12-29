// Program hamowni: wyświetlacze, pomiar na żywo, wykres z krzywą strat, tabela testów i wydruk.
import { ENGINES } from './silniki.js';
import { HW, HW0, TASKS, pull } from './model.js';
import { st, on, tell, keep, pl, clamp, copy, openProject, pending, version } from './stan.js';
import { measure, summary, puff, KMH } from './pomiar.js';
import { $ } from './okna.js';
import { flashDialog } from './edytor.js';
import { carView } from './auto3d.js';

const COL = ['#d01818', '#1432d2', '#0a8a22', '#111111'], WHY = { smoke: 'dym, lambda poniżej 1,16', egt: 'spaliny powyżej 830 °C', pmax: 'za wysokie ciśnienie w cylindrze', turbo: 'przeciążona turbina', eoi: 'wtrysk kończy się za późno', clutch: 'sprzęgło ślizga' };
const BY = { wish: ['Życzenie kierowcy', '#7d8a94'], tl: ['Limiter momentu', '#c79a00'], smoke: ['Limiter dymu', '#d2601a'], dur: ['Czas wtrysku', '#a83a8e'] };
let runs = [], hide = new Set(), tab = 'res', live = null, busy = false, stop = false, hover = null, geo = null, auto = null;
export const lastTest = () => runs.at(-1);
/** Co widać na aucie: prędkość kół, drgania, przysiad i dym przy zbyt bogatej dawce. */
const drive = p => auto?.set(p ? { kmh: p.kmh, rpm: p.rpm, load: clamp((p.boost - 1000) / 1500, 0, 1), smoke: Math.max(p.puff || 0, clamp((1.24 - p.lambda) / .2, 0, 1)) } : { kmh: 0, rpm: 0, load: 0, smoke: 0 });
const say = (t, bad) => { $('#dmsg').textContent = t; $('#dmsg').classList.toggle('bad', !!bad); };
const calc = t => { const p = measure(st.e, pull(st.e, t.maps, t.hw)); return { ...t, p, s: summary(p) }; };

// ---------- wyświetlacze ----------
const led = (id, v) => { const e = $('#' + id); if (e.textContent !== v) e.textContent = v; };
const GA = [['egt', 'Spaliny [°C]', 0, 1000, 0], ['bst', 'Doładowanie [bar]', 0, 3, 2], ['lam', 'Lambda', 0, 3, 2]];
function dials(p) { // p = null: postój
  led('l-kmh', pl(p?.kmh ?? 0, 1)); led('l-rpm', pl(p?.rpm ?? 0)); led('l-hp', pl(p?.show ?? p?.wheel ?? 0, 1)); led('l-nm', pl(p?.nm ?? 0));
  const v = { egt: p?.egt ?? 80, bst: ((p?.boost ?? 1000) - 1000) / 1000, lam: p ? Math.min(p.lambda, 3) : 0 }; for (const [k, , a, b, d] of GA) { $('#g-' + k).style.height = clamp((v[k] - a) / (b - a), 0, 1) * 100 + '%'; led('v-' + k, k === 'lam' && !p ? '-' : pl(v[k], d)); }
}

// ---------- wykres ----------
function axes() {
  const box = $('#chart'), W = box.clientWidth, H = box.clientHeight; if (!W || !H) return; const shown = runs.filter((_, i) => !hide.has(i)), big = Math.max(st.e.nm, st.e.hp, ...shown.flatMap(r => [r.s.nm.nm, r.s.hp.hp]), live ? Math.max(...live.full.map(p => p.nm)) : 0) * 1.08, step = [20, 25, 50, 100, 200].find(s => big / s <= (H < 330 ? 6 : 11)), top = Math.ceil(big / step) * step;
  const L = 52, T = 14, R = W - 12, B = H - 52, X = r => L + (r - 1000) / 3600 * (R - L), Y = v => B - v / top * (B - T); geo = { X, Y, L, R, T, B, W, H }; let g = `<text x="${(L + R) / 2}" y="${(T + B) / 2}" class="wm" style="font-size:${Math.min((R - L) / 4.6, 150)}px">WTRYSK</text>`;
  for (let v = 0; v <= top; v += step) g += `<path d="M${L} ${Y(v)}H${R}" class="gr"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`; const rs = W < 560 ? 1000 : 500; for (let r = 1000; r <= 4500; r += rs) g += `<path d="M${X(r)} ${T}V${B}" class="gr"/><text x="${X(r)}" y="${B + 16}" text-anchor="middle">${r.toLocaleString('pl').replace(/\s/, ' ')}</text>`;
  g += `<path d="M${L} ${T}V${B}H${R}" class="fr"/><text x="${(L + R) / 2}" y="${B + 32}" text-anchor="middle">Obroty silnika [1/min]</text><text transform="translate(13 ${(T + B) / 2}) rotate(-90)" text-anchor="middle">Moc [KM] / Moment [Nm]</text><g id="curves"></g><g id="cross"></g>`;
  $('#chart').innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Wykres mocy, momentu i strat">${g}</svg>`; curves(); cross();
}
const path = (p, k) => p.map((q, i) => (i ? 'L' : 'M') + geo.X(q.rpm).toFixed(1) + ' ' + geo.Y(q[k]).toFixed(1)).join('');
function curves() {
  if (!geo) return; let g = '', lg = ''; const { R, B } = geo;
  runs.forEach((r, i) => { if (hide.has(i)) return; g += `<path d="${path(r.p, 'nm')}" stroke="${COL[i]}" class="cv"/><path d="${path(r.p, 'hp')}" stroke="${COL[i]}" class="cv"/><path d="${path(r.p, 'loss')}" stroke="${COL[i]}" class="cv thin"/>`; const e = r.p[Math.floor(r.p.length * .72)]; if (i === runs.length - 1 && !live) for (const [k, t] of [['nm', 'Moment'], ['hp', 'Moc'], ['loss', 'Straty']]) g += `<text x="${geo.X(e.rpm)}" y="${geo.Y(e[k]) - 7}" class="nm" style="fill:${COL[i]}">${t}</text>`; lg += `<tspan style="fill:${COL[i]}" dx="${lg ? 14 : 0}">— Test ${i + 1}</tspan>`; });
  if (live) g += `<path d="${path(live.p, 'wheel')}" class="cv lv"/>${live.p.length ? `<circle cx="${geo.X(live.p.at(-1).rpm)}" cy="${geo.Y(live.p.at(-1).wheel)}" r="4" fill="#e08a00"/>` : ''}<text x="${geo.L + 10}" y="${geo.T + 18}" class="nm" style="fill:#a86400">Moc na kołach, pomiar w toku</text>` + (live.coast.length > 1 ? `<path d="${path(live.coast, 'loss')}" class="cv lv"/>` : '');
  $('#curves').innerHTML = g + `<text x="${(geo.L + R) / 2}" y="${B + 47}" text-anchor="middle" class="lg">${lg}</text>`;
}
function cross() {
  const g = $('#cross'); if (!g || !geo) return; const r = runs.filter((_, i) => !hide.has(i)).at(-1); if (hover === null || !r || live) { g.innerHTML = ''; if (!live && !busy) dials(null); return; }
  const p = r.p.reduce((a, q) => Math.abs(q.rpm - hover) < Math.abs(a.rpm - hover) ? q : a); g.innerHTML = `<path d="M${geo.X(p.rpm)} ${geo.T}V${geo.B}" class="cr"/>`; dials({ ...p, show: p.hp });
}

// ---------- tabela, log, zadania ----------
const fmt = d => new Date(d).toLocaleString('pl', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
function table() {
  const row = (t, f) => `<tr><th>${t}</th>${[0, 1, 2, 3].map(i => `<td>${runs[i] ? f(runs[i], i) : ''}</td>`).join('')}</tr>`, hw = r => Object.keys(HW).filter(h => r.hw[h]).map(h => HN[h] + ' ' + HW[h][r.hw[h]].toLowerCase()).join(', ') || 'seryjny';
  $('#res').innerHTML = `<table><thead><tr><td></td>${[0, 1, 2, 3].map(i => `<th style="color:${COL[i]}">${runs[i] ? `<label><input type="checkbox" data-show="${i}"${hide.has(i) ? '' : ' checked'}>Test ${i + 1}</label><button class="del" data-del="${i}" aria-label="Usuń test ${i + 1}">×</button>` : `Test ${i + 1}`}</th>`).join('')}</tr></thead><tbody>` +
    row('Nazwa', r => r.name) + row('Maks. moc [KM/kW]', r => `<b>${pl(r.s.hp.hp, 1)} / ${pl(r.s.hp.hp * .7355, 1)}</b><br>przy ${r.s.hp.rpm} obr./min`) + row('Maks. moment [Nm]', r => `<b>${pl(r.s.nm.nm)}</b><br>przy ${r.s.nm.rpm} obr./min`) + row('Moc na kołach [KM]', r => pl(r.s.wheel.wheel, 1)) + row('Maks. obr. [1/min]', r => r.s.rpm) + row('Śr. moc [KM]', r => pl(r.s.avgHp, 1)) + row('Śr. moment [Nm]', r => pl(r.s.avgNm)) + row('Czas pomiaru [s]', r => pl(r.s.time, 2)) + row('Osprzęt', hw) + row('Temperatura [°C]', () => '22,0') + row('Ciśnienie [hPa]', () => '1000') + row('Korekcja', () => 'bez korekcji') + row('Data/Czas', r => fmt(r.time)) + '</tbody></table>';
  const r = runs.at(-1); $('#log').innerHTML = r ? `<table><thead><tr>${['Obroty 1/min', 'Dawka zadana mg', 'Dawka podana mg', 'Ogranicza', 'Doład. zadane mbar', 'Doład. zmierzone mbar', 'Powietrze mg', 'Początek °', 'Czas °', 'Lambda', 'Spaliny °C', 'Cylinder bar', 'Ostrzeżenie'].map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody>` + r.p.filter((_, i) => i % 3 === 0).map(p => `<tr class="${p.warn.length ? 'w' : ''}"><th>${p.rpm}</th><td>${pl(p.req, 1)}</td><td>${pl(p.act, 1)}</td><td class="l"><i style="background:${BY[p.by][1]}"></i>${BY[p.by][0]}</td><td>${pl(p.want)}</td><td>${pl(p.boost)}</td><td>${pl(p.air)}</td><td>${pl(p.soi, 1)}</td><td>${pl(p.dur, 1)}</td><td>${pl(p.lambda, 2)}</td><td>${pl(p.egt)}</td><td>${pl(p.pmax)}</td><td class="l">${p.warn.map(k => WHY[k]).join(', ')}</td></tr>`).join('') + '</tbody></table>' : '<p>Log pojawi się po pomiarze.</p>';
  $('#tsk').innerHTML = `<ol class="tasks">${TASKS.map((t, i) => `<li class="${st.s.done.includes(i) ? 'done' : ''}"><b>${t.name}</b> ${t.text}</li>`).join('')}</ol>`;
}
function setTab(k) { tab = k; for (const [t, e] of [['res', '#res'], ['log', '#log'], ['tsk', '#tsk']]) { $(e).hidden = t !== k; $(`[data-tab=${t}]`).setAttribute('aria-pressed', t === k); } }
const HN = { turbo: 'Turbina', nozzle: 'Dysze', ic: 'Chłodnica powietrza', clutch: 'Sprzęgło' };
function state() { const p = pending(); $('#ecu').textContent = `W sterowniku: ${version()}`; $('#need').hidden = !p; $('#dyt').textContent = `Hamownia - ${st.e.name}, ${version()}`; $('#start').disabled = busy; $('#stop').disabled = !busy; $('#print').disabled = busy || !runs.length; $('#deng').disabled = busy; $('#flashd').disabled = busy; for (const h in HW) $('#hw-' + h).disabled = busy; }
const persist = () => { st.s.tests = runs.map(({ maps, hw, name, time }) => ({ maps, hw, name, time })); keep(); };

// ---------- przebieg ----------
export async function start() {
  if (busy) return; busy = true; stop = false; hover = null; const test = calc({ maps: copy(st.s.ecu), hw: { ...st.s.hw }, name: version(), time: Date.now() }), P = test.p, calm = matchMedia('(prefers-reduced-motion:reduce)').matches; state();
  if (runs.length === 4) { runs.shift(); hide = new Set([...hide].filter(i => i).map(i => i - 1)); } live = { p: [], coast: [], full: P }; axes(); table(); const run = p => { dials(p); drive(p); }, wait = ms => new Promise(r => setTimeout(r, ms)), ease = (a, b, u) => a + (b - a) * u;
  const mix = (a, b, u) => { const o = {}; for (const k of ['rpm', 'kmh', 'wheel', 'loss', 'nm', 'egt', 'boost', 'lambda']) o[k] = ease(a[k], b[k], u); return o; };
  if (!calm) {
    let t0 = performance.now(); say('Rozpędzanie do czwartego biegu…'); for (let u = 0; u < 1 && !stop;) { u = Math.min(1, (performance.now() - t0) / 1600); const g = Math.min(3, Math.floor(u * 4)), f = u * 4 - g, k = u * 1200 * KMH; run({ rpm: Math.round(g < 3 ? 1300 + f * 1300 : ease(900, 1200, f)), kmh: k, wheel: 6 * u, nm: 40, egt: 120 + 90 * u, boost: 1040, lambda: 3 }); await wait(33); }
    say('Pełny gaz, pomiar mocy na kołach…'); t0 = performance.now(); let i = 0; const T = P.at(-1).t; while (!stop) { const t = (performance.now() - t0) / 1000; while (i < P.length - 1 && P[i + 1].t <= t) i++; live.p = P.slice(0, i + 1); if (i < P.length - 1) { const m = mix(P[i], P[i + 1], (t - P[i].t) / (P[i + 1].t - P[i].t)); live.p.push(m); run({ ...m, rpm: Math.round(m.rpm), puff: puff(t, P[0].lambda, test.hw.turbo) }); } curves(); if (t >= T) break; await wait(33); }
    if (!stop) say('Sprzęgło wciśnięte, wybieg: pomiar strat…'); t0 = performance.now(); while (!stop) { const u = Math.min(1, (performance.now() - t0) / 2400), n = Math.round(u * (P.length - 1)), q = P[P.length - 1 - n]; live.coast = P.slice(P.length - 1 - n); run({ rpm: Math.max(850, Math.round(4500 - u * 9000)), kmh: q.kmh, wheel: -q.loss, nm: 0, egt: q.egt * (1 - .5 * u), boost: 1000, lambda: 3 }); curves(); if (u >= 1) break; await wait(33); }
  }
  live = null; busy = false; drive(null); if (stop) { say('Pomiar przerwany, wynik nie został zapisany.'); axes(); table(); state(); return; }
  runs.push(test); const w = [...new Set(P.flatMap(p => p.warn))], range = k => { const a = P.filter(p => p.warn.includes(k)).map(p => p.rpm); return a.length > 1 ? `${a[0]}–${a.at(-1)}` : a[0]; }, fresh = TASKS.map((t, i) => !st.s.done.includes(i) && t.ok(P, st.e, test.hw) ? i : -1).filter(i => i >= 0);
  st.s.done.push(...fresh); persist(); axes(); table(); state(); dials(null); tell('test');
  say(`${pl(test.s.hp.hp)} KM i ${pl(test.s.nm.nm)} Nm. ` + (w.length ? `Uwaga: ${w.map(k => `${WHY[k]} (${range(k)} obr./min)`).join(', ')}.` : 'Bez ostrzeżeń.') + (P.some(p => p.svbl) ? ' SVBL ucina doładowanie.' : '') + (fresh.length ? ` Zaliczone zadania: ${fresh.map(i => TASKS[i].name).join(', ')}.` : ''), w.length);
}
export const dynoShown = () => { axes(); state(); auto?.set({}); };
export function initDyno() {
  $('#gauges').innerHTML = GA.map(([k, t, a, b, d]) => `<div class="ga"><span>${t}</span><div class="th"><div class="sc">${[b, (a + b) / 2, a].map(v => `<i>${pl(v, d ? 1 : 0)}</i>`).join('')}</div><div class="tu"><b id="g-${k}"></b></div></div><output id="v-${k}"></output></div>`).join('');
  $('#deng').innerHTML = ENGINES.map(e => `<option value="${e.id}">${e.name}</option>`).join(''); $('#deng').onchange = e => openProject(e.target.value);
  $('#dhw').innerHTML = Object.keys(HW).map(h => `<label>${HN[h]}<select id="hw-${h}">${HW[h].map((t, i) => `<option value="${i}">${t}</option>`).join('')}</select></label>`).join(''); for (const h in HW) $('#hw-' + h).onchange = e => { st.s.hw[h] = +e.target.value; keep(); };
  try { auto = carView($('#auto')); } catch (e) { console.warn('Widok auta wyłączony:', e.message); } if (!auto) $('#car').hidden = true;
  for (const b of document.querySelectorAll('[data-look]')) b.onclick = () => auto.look(...b.dataset.look.split(',').map(Number)); $('#grow').onclick = () => { const on = $('#row').classList.toggle('big'); $('#grow').setAttribute('aria-pressed', on); $('#grow').textContent = on ? 'Pomniejsz' : 'Powiększ'; };
  $('#start').onclick = start; $('#stop').onclick = () => { stop = true; }; $('#flashd').onclick = flashDialog; $('#print').onclick = () => { setTab('res'); $('#rephead').textContent = `${st.e.name}, ${st.e.car}. Dane fabryczne: ${st.e.hp} KM, ${st.e.nm} Nm.`; print(); };
  document.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => setTab(b.dataset.tab); });
  $('#res').onchange = e => { const i = e.target.dataset.show; if (i !== undefined) { e.target.checked ? hide.delete(+i) : hide.add(+i); axes(); } }; $('#res').onclick = e => { const i = e.target.dataset.del; if (i !== undefined && !busy) { runs.splice(+i, 1); hide = new Set([...hide].filter(k => k !== +i).map(k => k > +i ? k - 1 : k)); persist(); axes(); table(); state(); } };
  const c = $('#chart'); c.onpointermove = e => { if (geo && !live) { const x = e.clientX - c.getBoundingClientRect().left; hover = x < geo.L || x > geo.R ? null : 1000 + (x - geo.L) / (geo.R - geo.L) * 3600; cross(); } }; c.onpointerleave = () => { hover = null; cross(); };
  addEventListener('keydown', e => { if ($('#dy').hidden || $('dialog[open]')) return; if (e.key === 'F5' && !e.ctrlKey) { e.preventDefault(); start(); } else if (e.key === 'Escape') stop = true; });
  new ResizeObserver(axes).observe(c); setTab('res');
  on(w => { if (w === 'project') { runs = st.s.tests.map(calc); hide.clear(); hover = null; $('#deng').value = st.id; auto?.car(st.id); for (const h in HW) $('#hw-' + h).value = st.s.hw[h] ?? HW0[h]; $('#dcar').textContent = st.e.car; $('#dfab').textContent = `${st.e.hp} KM, ${st.e.nm} Nm`; axes(); table(); dials(null); say('Gotowe do pomiaru.'); } state(); });
}
