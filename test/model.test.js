import test from 'node:test';
import assert from 'node:assert/strict';
import { ENGINES } from '../js/silniki.js';
import * as M from '../js/model.js';

const top = (r, k) => Math.max(...r.map(p => p[k])), all = ENGINES.map(d => ({ d, ...M.stock(d) }));
const copy = m => structuredClone(m);
/** Tuner: podnosi dawkę, doładowanie i limity razem, z poprawionym czasem wtrysku. */
function tune({ e, maps }, fuel, boost, hw = M.HW0, afr = 17.4, soi = 0) {
  const m = copy(maps), sc = (t, f) => t.forEach((r, y) => r.forEach((v, c) => { r[c] = f(v, c, y); }));
  sc(m.tl, v => v * fuel); sc(m.wish, v => v * fuel); sc(m.smoke, (v, c, y) => M.AIR[y] / afr);
  sc(m.boost, (v, c, y) => 1000 + (M.look(maps.boost, M.IQ, M.RPM[c], M.IQ[y] / fuel) - 1000) * boost); m.svbl[0][0] *= boost; sc(m.soi, v => v + soi);
  sc(m.dur, (v, c, y) => { const known = Math.min(M.IQ[y], 25); return M.look(maps.dur, M.IQ, M.RPM[c], known) * M.IQ[y] / known / (1 + hw.nozzle * .2); });
  if (m.rail) { sc(m.dur, (v, c, y) => { const r = M.RPM[c]; return M.IQ[y] / (e.q0 * Math.sqrt(M.look(m.rail, M.IQ, r, M.IQ[y]) / 1500) * (1 + hw.nozzle * .2)) * 6 * r / 1e3; }); }
  return m;
}
test('pojemność skokowa jak w dowodzie', () => {
  for (const [id, cc] of [['asz', 1896], ['m47', 1951], ['m47n', 1995], ['m57', 2926], ['m57n', 2993], ['jtd', 1910], ['jtd24', 2387]]) assert.ok(Math.abs(M.litres(ENGINES.find(e => e.id === id)) * 1e3 - cc) < 3, id);
});
test('seria: moc i moment w granicach 4% danych fabrycznych, bez ostrzeżeń', () => {
  for (const { d, e, maps } of all) {
    const r = M.pull(e, maps); assert.ok(Math.abs(top(r, 'hp') / d.hp - 1) < .04, `${d.id} ${top(r, 'hp')}`); assert.ok(Math.abs(top(r, 'nm') / d.nm - 1) < .04, `${d.id} ${top(r, 'nm')}`);
    assert.deepEqual([...new Set(r.flatMap(p => p.warn))], [], d.id);
  }
});
test('samo podniesienie limitera momentu nic nie da: zatrzyma je następna mapa', () => {
  const { e, maps } = all[1], m = copy(maps); m.tl[0] = m.tl[0].map(v => v * 1.4);
  const a = top(M.pull(e, maps), 'nm'), r = M.pull(e, m); assert.ok(top(r, 'nm') < a * 1.12); assert.ok(r.every(p => p.by !== 'tl'));
});
test('mapa czasu wtrysku nie zna większych dawek, dopóki jej nie rozszerzysz', () => {
  const { e, maps } = all[1], m = tune({ e, maps }, 1.3, 1.15); m.dur = copy(maps.dur); assert.ok(M.pull(e, m).some(p => p.by === 'dur'));
});
test('SVBL ucina doładowanie, a seryjne sprzęgło ślizga', () => {
  const { e, maps } = all[1], m = tune({ e, maps }, 1.35, 1.25); assert.ok(M.pull({ ...e, clutch: 330 }, m).some(p => p.slip));
  m.svbl[0][0] = 1800; assert.ok(M.pull(e, m).every(p => p.boost <= 1801));
});
test('kierunki zmian: więcej paliwa to niższa lambda i gorętsze spaliny, wcześniejszy wtrysk to wyższe ciśnienie', () => {
  const { e, maps } = all[3], p = M.point(e, maps, M.HW0, 2500), a = [2500, p, 45], f = (q, s) => M.burn(e, 2500, p, q, s, 18);
  assert.ok(f(50, 10).lambda < f(40, 10).lambda && f(50, 10).egt > f(40, 10).egt); assert.ok(f(40, 16).pmax > f(40, 8).pmax && f(40, 16).egt < f(40, 4).egt); assert.ok(a);
});
test('każde zadanie da się wykonać na każdym silniku', () => {
  const miss = [];
  for (const { d, e, maps } of all) {
    const s1 = [], s2 = []; const clean = M.TASKS[2], done = [0, 0, 0];
    for (const fuel of [1.15, 1.2, 1.26, 1.32]) for (const b of [1.06, 1.14, 1.22]) for (const soi of [-1.5, 0, 1.5]) for (const afr of [17.4, 18.4]) { const m = tune({ e, maps }, fuel, b, M.HW0, afr, soi), r = M.pull(e, m); s1.push(r); if (M.TASKS[1].ok(r, e, M.HW0)) done[0] = 1; if (clean.ok(r, e, M.HW0)) done[1] = 1; if (done[0] && done[1]) break; }
    const hw = { turbo: 2, nozzle: 1, ic: 1, clutch: 1 };
    for (const fuel of [1.4, 1.5, 1.6]) for (const b of [1.2, 1.3, 1.4]) for (const soi of [-3, -1, 1]) { if (done[2]) break; const r = M.pull(e, tune({ e, maps }, fuel, b, hw, 17.4, soi), hw); s2.push(r); if (M.TASKS[3].ok(r, e, hw)) done[2] = 1; }
    if (done.includes(0)) { const x = s1[10], y = s2[4] || x; miss.push(`${d.id} ${done} | ${(top(x, 'hp') / e.hp).toFixed(2)} ${(top(x, 'nm') / e.nm).toFixed(2)} ${[...new Set(x.flatMap(p => p.warn))]} | ${(top(y, 'hp') / e.hp).toFixed(2)} ${[...new Set(y.flatMap(p => p.warn))]}`); }
  }
  assert.deepEqual(miss, []);
});
