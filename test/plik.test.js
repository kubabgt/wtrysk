import test from 'node:test';
import assert from 'node:assert/strict';
import { ENGINES } from '../js/silniki.js';
import { stock, pull } from '../js/model.js';
import { image, toBytes, idOf, readMaps, sumOk, WORDS } from '../js/mapy.js';
import { equal } from '../js/stan.js';
import { measure, summary, loss, puff } from '../js/pomiar.js';
const all = ENGINES.map(d => ({ d, ...stock(d) }));
test('wsad po zapisie i odczycie ma te same mapy, a mapy nie nachodzą na siebie', () => {
  for (const { d, maps } of all) {
    const { w, lay } = image(d.id, maps), b = toBytes(w); assert.equal(b.length, WORDS * 2); assert.equal(idOf(b), d.id); assert.ok(sumOk(w)); assert.deepEqual(readMaps(b, d.id, maps), maps);
    lay.forEach((l, i) => assert.ok(i === lay.length - 1 ? l.end < WORDS - 2 : l.end < lay[i + 1].head));
  }
});
test('porównanie wsadów nie zależy od kolejności map', () => { const a = all[5].maps, b = Object.fromEntries(Object.entries(structuredClone(a)).reverse()); assert.ok(equal(a, b)); b.soi[2][3] += .1; assert.ok(!equal(a, b)); });
test('zmiana jednego słowa psuje sumę kontrolną, obcy plik jest odrzucany', () => { const { w } = image('asz', all[1].maps); w[0x3000] ^= 1; assert.ok(!sumOk(w)); assert.equal(idOf(new Uint8Array(100)), null); assert.equal(idOf(new Uint8Array(WORDS * 2)), null); });
test('hamownia: moc na kołach plus straty daje moc silnika, mocniejszy silnik rozpędza się szybciej', () => {
  for (const { e, maps } of all) {
    const p = pull(e, maps), m = measure(e, p), s = summary(m); for (const q of m) assert.ok(Math.abs(q.wheel + q.loss - q.hp) < 1e-9 || q.wheel === 0); assert.ok(s.time > 5.5 && s.time < 7.5, `${e.id} ${s.time}`);
    assert.ok(loss(e, 4000) / e.hp > .08 && loss(e, 4000) / e.hp < .25, `${e.id} ${loss(e, 4000)}`); assert.ok(summary(measure(e, p.map(q => ({ ...q, nm: q.nm * 1.2, hp: q.hp * 1.2 })))).time < s.time);
  }
});
test('puff po wciśnięciu gazu jest krótki, a większa turbina i bogatsza dawka go wzmacniają', () => {
  const sum = (l, h) => { let s = 0; for (let t = 0; t < 3; t += .01) { const v = puff(t, l, h); assert.ok(v >= 0 && v <= 1); s += v; } return s; };
  assert.equal(puff(0, 1.44), 0); assert.ok(puff(.2, 1.44) > .2); assert.equal(puff(1, 1.44), 0); assert.ok(sum(1.44, 2) > sum(1.44, 0)); assert.ok(sum(1.25, 0) > sum(1.44, 0));
});
