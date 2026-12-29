// Opis map i zapis wsadu do pliku binarnego (słowa 16-bitowe, młodszy bajt pierwszy).
import { RPM, IQ, PED, AIR } from './model.js';
export const META = {
  wish: { n: 'Życzenie kierowcy', g: 'Dawka', ax: PED, u: '%', y: 'Pedał', v: 'mg/suw', max: 95, d: 1, t: 'Ile paliwa kierowca dostaje za wciśnięcie pedału.' },
  tl: { n: 'Limiter momentu', g: 'Dawka', ax: [0], v: 'mg/suw', max: 95, d: 1, t: 'Górna granica dawki przy danych obrotach.' },
  smoke: { n: 'Limiter dymu', g: 'Dawka', ax: AIR, u: 'mg', y: 'Powietrze', v: 'mg/suw', max: 95, d: 1, t: 'Dawka dozwolona przy zmierzonej ilości powietrza.' },
  boost: { n: 'Doładowanie zadane', g: 'Doładowanie', ax: IQ, u: 'mg', y: 'Dawka', v: 'mbar', max: 4200, d: 0, t: 'Ciśnienie bezwzględne, 1000 mbar to brak doładowania.' },
  svbl: { n: 'Limit doładowania SVBL', g: 'Doładowanie', ax: [0], v: 'mbar', max: 4300, d: 0, one: true, t: 'Doładowanie nigdy nie przekroczy tej wartości.' },
  soi: { n: 'Początek wtrysku', g: 'Wtrysk', ax: IQ, u: 'mg', y: 'Dawka', v: '° przed GMP', max: 32, min: -6, d: 1, t: 'Wcześniej to chłodniejsze spaliny i wyższe ciśnienie w cylindrze.' },
  dur: { n: 'Czas wtrysku', g: 'Wtrysk', ax: IQ, u: 'mg', y: 'Dawka', v: '° wału', max: 70, d: 1, t: 'Zamienia dawkę na kąt otwarcia wtryskiwacza.' },
  rail: { n: 'Ciśnienie w szynie', g: 'Wtrysk', ax: IQ, u: 'mg', y: 'Dawka', v: 'bar', max: 2000, d: 0, t: 'Pompa daje najwyżej o 12% więcej niż w serii.' },
};
export const WORDS = 0x8000, CS = WORDS - 2;
const scale = k => META[k].d ? 100 : 1, KEYS = Object.keys(META);
const rng = s => () => { s = Math.imul(s ^ s >>> 15, 1 | s); s = s + Math.imul(s ^ s >>> 7, 61 | s) ^ s; return ((s ^ s >>> 14) >>> 0) / 2 ** 32; };
const seed = id => [...id].reduce((a, c) => Math.imul(a, 31) + c.charCodeAt(0) | 0, 7);

/** Położenie map we wsadzie: [{ key, head, at, rows, cols, end }], w słowach. */
export function layout(id, maps) {
  const r = rng(seed(id)); let p = 0x2a00 + Math.floor(r() * 200);
  return KEYS.filter(k => maps[k]).map(key => {
    const rows = maps[key].length, cols = maps[key][0].length, head = p, at = p + 2 + (cols > 1 ? cols : 0) + (rows > 1 ? rows : 0), end = at + rows * cols;
    p = end + 60 + Math.floor(r() * 700); return { key, head, at, rows, cols, end };
  });
}
const put = (w, k, v) => { w[k] = v & 0xffff; };
export function patch(w, maps, lay) { for (const l of lay) { let p = l.at; for (const row of maps[l.key]) for (const v of row) put(w, p++, Math.round(v * scale(l.key))); } }
export function sum(w) { let s = 0; for (let i = 0; i < CS; i++) s = s + w[i] >>> 0; return s; }
export const fixSum = w => { const s = sum(w); w[CS] = s & 0xffff; w[CS + 1] = s >>> 16; };
export const sumOk = w => (w[CS] | w[CS + 1] << 16) >>> 0 === sum(w);
/** Cały wsad. Poza mapami jest wypełniacz, nie prawdziwy program sterownika. */
export function image(id, maps) {
  const w = new Uint16Array(WORDS), r = rng(seed(id) ^ 0x5bd1), lay = layout(id, maps); let i = 0, v = 2000;
  while (i < WORDS) {
    const kind = i < 0x2400 ? 0 : i > 0x6a00 ? 3 : 1 + Math.floor(r() * 2.4), n = 30 + Math.floor(r() * 260);
    for (let k = 0; k < n && i < WORDS; k++, i++) { v = Math.min(9000, Math.max(100, v + (r() - .5) * 700)); w[i] = kind === 0 ? r() * 65536 : kind === 1 ? v : kind === 2 ? (k % 16) * 500 + v / 4 : 0xffff; }
  }
  const tag = ('WTRYSK SYMULATOR ' + id).padEnd(32, ' '); for (let k = 0; k < 16; k++) w[k] = tag.charCodeAt(k * 2) | tag.charCodeAt(k * 2 + 1) << 8;
  for (const l of lay) { let p = l.head; w[p++] = l.cols; w[p++] = l.rows; if (l.cols > 1) for (const x of RPM) w[p++] = x; if (l.rows > 1) for (const y of META[l.key].ax) w[p++] = y; }
  patch(w, maps, lay); fixSum(w); return { w, lay };
}
export const toBytes = w => { const b = new Uint8Array(w.length * 2); w.forEach((v, i) => { b[i * 2] = v & 255; b[i * 2 + 1] = v >> 8; }); return b; };
/** Identyfikator silnika zapisany na początku pliku albo null. */
export function idOf(b) { if (b.length !== WORDS * 2) return null; const t = String.fromCharCode(...b.slice(0, 32)); return t.startsWith('WTRYSK SYMULATOR ') ? t.slice(17).trim() : null; }
export function readMaps(b, id, like) {
  const at = i => { const v = b[i * 2] | b[i * 2 + 1] << 8; return v > 0x7fff ? v - 0x10000 : v; }, out = {};
  for (const l of layout(id, like)) out[l.key] = Array.from({ length: l.rows }, (_, r) => Array.from({ length: l.cols }, (_, c) => Math.min(META[l.key].max, Math.max(META[l.key].min ?? 0, at(l.at + r * l.cols + c) / scale(l.key)))));
  return out;
}
