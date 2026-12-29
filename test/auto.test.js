import test from 'node:test';
import assert from 'node:assert/strict';
import { BODY, CAR, mesh } from '../js/karoseria.js';
import { ENGINES } from '../js/silniki.js';
test('każdy silnik ma auto, a bryła trzyma wymiary z danych', () => {
  for (const e of ENGINES) assert.ok(BODY[CAR[e.id][0]], e.id);
  for (const [k, b] of Object.entries(BODY)) { const { pos, nor } = mesh(b); let lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < pos.length; i++) { assert.ok(Number.isFinite(pos[i]) && Number.isFinite(nor[i]), k); lo[i % 3] = Math.min(lo[i % 3], pos[i]); hi[i % 3] = Math.max(hi[i % 3], pos[i]); }
    assert.ok(Math.abs(hi[0] - lo[0] - b.L) < .01, k + ' długość'); assert.ok(Math.abs(hi[1] - b.H) < .01, `${k} wysokość ${hi[1]}`); assert.ok(Math.abs(hi[2] - lo[2] - b.W) < .06, `${k} szerokość ${hi[2] - lo[2]}`); }
});
