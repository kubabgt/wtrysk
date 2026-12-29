// Wspólny stan edytora i hamowni. Edytor zmienia projekt, hamownia mierzy to, co wgrano do sterownika.
import { ENGINES } from './silniki.js';
import { HW0, stock } from './model.js';
import { META, image, patch, fixSum, sumOk } from './mapy.js';
const read = k => { try { return JSON.parse(localStorage.getItem('wtrysk.' + k)); } catch { return null; } };
export const store = (k, v) => { try { localStorage.setItem('wtrysk.' + k, JSON.stringify(v)); } catch { /* tryb prywatny */ } }, recall = read;
export const copy = x => structuredClone(x), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const pl = (x, d = 0) => x.toLocaleString('pl', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: false });
export const same = (a, b) => !!a && Object.keys(b).every(k => a[k]?.length === b[k].length && a[k].every((r, i) => r.length === b[k][i].length && r.every(Number.isFinite)));
/** Porównuje mapę z mapą albo cały wsad z wsadem, bez względu na kolejność map. */
export const equal = (a, b) => Array.isArray(a) ? a.every((r, i) => r.every((v, c) => v === b[i][c])) : Object.keys(a).every(k => equal(a[k], b[k]));
export const st = { id: 'asz', e: null, ori: null, s: null, w: null, w0: null, lay: [], undo: [], redo: [] };
const subs = []; export const on = f => subs.push(f), tell = what => subs.forEach(f => f(what));
export const keep = () => store(st.id, st.s);
export function openProject(id) {
  const d = ENGINES.find(e => e.id === id) || ENGINES[1], k = stock(d); st.id = d.id; st.e = k.e; st.ori = k.maps; store('silnik', d.id);
  const old = read(d.id), ok = old && same(old.maps, k.maps);
  st.s = { maps: ok ? old.maps : copy(k.maps), hw: { ...HW0, ...(ok && old.hw) }, done: (ok && old.done) || [], ecu: ok && same(old.ecu, k.maps) ? old.ecu : copy(k.maps), ver: (ok && old.ver) || 0, tests: ((ok && old.tests) || []).filter(t => same(t.maps, k.maps)) };
  st.undo = []; st.redo = []; const im = image(d.id, k.maps); st.w0 = im.w; st.lay = im.lay; st.w = im.w.slice(); patch(st.w, st.s.ecu, st.lay); fixSum(st.w); patch(st.w, st.s.maps, st.lay); tell('project');
}
const after = () => { patch(st.w, st.s.maps, st.lay); keep(); tell('maps'); };
export function mark() { st.undo.push(copy(st.s.maps)); if (st.undo.length > 100) st.undo.shift(); st.redo = []; }
export function edit(key, f) { // f(wartość, wiersz, kolumna) albo undefined, gdy pole ma zostać
  const M = META[key]; mark(); st.s.maps[key].forEach((row, r) => row.forEach((v, c) => { const n = f(v, r, c); if (n !== undefined) row[c] = +clamp(n, M.min ?? 0, M.max).toFixed(M.d); }));
  if (equal(st.undo.at(-1), st.s.maps)) st.undo.pop(); after();
}
export function setMaps(m) { mark(); st.s.maps = copy(m); after(); }
export function undo() { if (st.undo.length) { st.redo.push(st.s.maps); st.s.maps = st.undo.pop(); after(); } }
export function redo() { if (st.redo.length) { st.undo.push(st.s.maps); st.s.maps = st.redo.pop(); after(); } }
export const pending = () => !equal(st.s.maps, st.s.ecu), checksum = () => sumOk(st.w);
export function repair() { fixSum(st.w); tell('sum'); }
export function flash() { if (pending()) { st.s.ecu = copy(st.s.maps); st.s.ver++; } fixSum(st.w); keep(); tell('ecu'); }
export const version = () => equal(st.s.ecu, st.ori) ? 'Oryginał' : `Wersja ${st.s.ver}`;
