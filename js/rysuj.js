// Wykresy na płótnie: powierzchnia 3D i wykres 2D.
export const heat = t => `hsl(${Math.round(232 * (1 - t))} 100% ${Math.round(46 + 8 * Math.sin(t * Math.PI))}%)`;
export function fit(cv) { const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w || !h) return null; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.fillStyle = '#000080'; x.fillRect(0, 0, w, h); return { x, w, h }; }
export const span = (...ts) => { let lo = Infinity, hi = -Infinity; for (const t of ts) for (const r of t) for (const v of r) { if (v < lo) lo = v; if (v > hi) hi = v; } return hi > lo ? [lo, hi] : [lo - 1, hi + 1]; };
export function surface(cv, t, o, view, inSel, axes) {
  const g = fit(cv); if (!g) return; const { x, w, h } = g, R = t.length - 1, C = t[0].length - 1, [lo, hi] = span(t, o), ca = Math.cos(view.a), sa = Math.sin(view.a), st = Math.sin(view.t), ct = Math.cos(view.t), k = Math.min(w / 3.1, h / 2.25);
  const P = (c, r, z) => { const X = c / C * 2 - 1, Y = r / R * 2 - 1, u = X * ca - Y * sa, v = X * sa + Y * ca; return [w / 2 + u * k, h / 2 - k * .04 + v * k * -.62 * st - (z - .5) * k * 1.02 * ct]; }, Z = v => (v - lo) / (hi - lo);
  const line = (a, b) => { x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); };
  x.lineWidth = 1; x.strokeStyle = '#4a4ac8'; const bc = sa > 0 ? C : 0, br = ca > 0 ? R : 0; // siatka podłogi i dwóch tylnych ścian
  for (let c = 0; c <= C; c++) { line(P(c, 0, 0), P(c, R, 0)); line(P(c, br, 0), P(c, br, 1)); } for (let r = 0; r <= R; r++) { line(P(0, r, 0), P(C, r, 0)); line(P(bc, r, 0), P(bc, r, 1)); }
  for (let z = 0; z <= 4; z++) { line(P(0, br, z / 4), P(C, br, z / 4)); line(P(bc, 0, z / 4), P(bc, R, z / 4)); }
  if (axes) { x.fillStyle = '#c9c9ff'; x.font = '11px Tahoma,Verdana,sans-serif'; x.textAlign = 'center'; const fr = R - br, fc = C - bc, dy = 13; axes.x.forEach((v, c) => { if (c % 2 === 0 || c === C) { const p = P(c, fr, 0); x.fillText(v, p[0], p[1] + dy); } }); axes.y.forEach((v, r) => { if (r % 2 === 0 || r === R) { const p = P(fc, r, 0); x.fillText(v, p[0] + (fc ? 14 : -14), p[1] + 9); } }); }
  const q = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) q.push([r, c, ((c + .5) / C * 2 - 1) * sa + ((r + .5) / R * 2 - 1) * ca]); q.sort((a, b) => b[2] - a[2]);
  const quad = (m, r, c) => { x.beginPath(); [[c, r], [c + 1, r], [c + 1, r + 1], [c, r + 1]].forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](...P(a, b, Z(m[b][a])))); x.closePath(); };
  for (const [r, c] of q) { quad(t, r, c); x.fillStyle = heat((Z(t[r][c]) + Z(t[r + 1][c]) + Z(t[r][c + 1]) + Z(t[r + 1][c + 1])) / 4); x.fill(); const s = inSel && inSel(r, c) && inSel(r + 1, c + 1); x.strokeStyle = s ? '#fff' : '#101040'; x.lineWidth = s ? 2 : .8; x.stroke(); }
  if (o !== t) { x.setLineDash([2, 3]); x.lineWidth = 1; x.strokeStyle = '#fff'; for (const [r, c] of q) if ([[r, c], [r + 1, c], [r, c + 1], [r + 1, c + 1]].some(([a, b]) => t[a][b] !== o[a][b])) { quad(o, r, c); x.stroke(); } x.setLineDash([]); }
}
export function flat(cv, t, o, inSel, unit) {
  const g = fit(cv); if (!g) return; const { x, w, h } = g, [lo, hi] = span(t, o), n = t.length * t[0].length, C = t[0].length, X = i => 46 + (i + .5) / n * (w - 56), Y = v => h - 22 - (v - lo) / (hi - lo) * (h - 40);
  x.font = '11px Tahoma,Verdana,sans-serif'; x.textAlign = 'right';
  for (let z = 0; z <= 4; z++) { const v = lo + (hi - lo) * z / 4; x.strokeStyle = '#3434a8'; x.beginPath(); x.moveTo(46, Y(v)); x.lineTo(w - 8, Y(v)); x.stroke(); x.fillStyle = '#c9c9ff'; x.fillText(hi - lo > 40 ? Math.round(v) : v.toFixed(1).replace('.', ','), 42, Y(v) + 4); }
  t.forEach((row, r) => { x.strokeStyle = '#6a6ad8'; x.beginPath(); x.moveTo(X(r * C - .5), 14); x.lineTo(X(r * C - .5), h - 20); x.stroke(); row.forEach((_, c) => { if (inSel(r, c)) { x.fillStyle = 'rgb(255 255 0 / .32)'; x.fillRect(X(r * C + c - .5), 14, X(1) - X(0), h - 34); } }); });
  for (const [m, col, lw] of [[o, '#9a9aff', 1.2], [t, '#ffff40', 2]]) { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); m.flat().forEach((v, i) => { if (i % C) x.lineTo(X(i), Y(v)); else x.moveTo(X(i), Y(v)); }); x.stroke(); m.flat().forEach((v, i) => { if (m === t) { x.fillStyle = v === o.flat()[i] ? col : '#ff5a5a'; x.fillRect(X(i) - 2, Y(v) - 2, 4, 4); } }); } x.lineWidth = 1;
  x.textAlign = 'left'; x.fillStyle = '#fff'; x.fillText(`Projekt (żółta), oryginał (fioletowa), ${unit}`, 50, 11);
}
