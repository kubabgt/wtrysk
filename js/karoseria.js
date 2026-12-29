// Kształty aut. Wymiary w metrach, x liczone od przodu, y od podłogi. Bryła powstaje z przekrojów wzdłuż auta.
const V = (o) => o;
export const BODY = {
  golf: V({ L: 4.149, W: 1.735, H: 1.444, wb: 2.511, fo: .875, r: .316, drive: 'f', belt: .93, hood: [[0, .47], [.02, .60], [.07, .69], [.22, .765], [.6, .85], [1.0, .915]], tail: [[3.75, .95], [4.02, .93], [4.10, .80], [4.149, .60]], cab: [[1.02, .90], [1.27, 1.11], [1.60, 1.345], [1.92, 1.434], [2.4, 1.444], [3.1, 1.42], [3.62, 1.36], [3.82, 1.25], [4.06, .93]], glass: [1.20, 3.40], pil: [2.24, 3.06], doors: [1.42, 2.26, 3.10], light: 'golf', spokes: 5 }),
  e46: V({ L: 4.471, W: 1.739, H: 1.415, wb: 2.725, fo: .748, r: .318, drive: 'r', belt: .90, hood: [[0, .46], [.02, .60], [.06, .68], [.2, .75], [.7, .85], [1.32, .905]], tail: [[3.75, .955], [4.25, .965], [4.40, .93], [4.44, .78], [4.471, .60]], cab: [[1.28, .88], [1.60, 1.10], [1.98, 1.32], [2.3, 1.405], [2.7, 1.415], [3.1, 1.375], [3.45, 1.24], [3.95, .94]], glass: [1.54, 3.62], pil: [2.48, 3.26], doors: [1.60, 2.50, 3.36], light: 'bmw', spokes: 5 }),
  e60: V({ L: 4.841, W: 1.846, H: 1.468, wb: 2.888, fo: .82, r: .335, drive: 'r', belt: .95, hood: [[0, .48], [.02, .63], [.07, .71], [.22, .78], [.75, .90], [1.42, .955]], tail: [[4.05, 1.0], [4.58, 1.03], [4.74, .99], [4.80, .82], [4.841, .62]], cab: [[1.38, .93], [1.72, 1.15], [2.12, 1.37], [2.5, 1.458], [2.95, 1.468], [3.35, 1.43], [3.75, 1.28], [4.28, .99]], glass: [1.66, 3.92], pil: [2.68, 3.52], doors: [1.72, 2.70, 3.62], light: 'e60', spokes: 10 }),
  stilo: V({ L: 4.182, W: 1.784, H: 1.475, wb: 2.600, fo: .85, r: .316, drive: 'f', belt: .94, hood: [[0, .47], [.02, .60], [.08, .70], [.25, .79], [.6, .88], [.95, .935]], tail: [[3.75, .96], [4.04, .94], [4.12, .80], [4.182, .60]], cab: [[.90, .91], [1.2, 1.12], [1.62, 1.375], [2.0, 1.465], [2.45, 1.475], [3.1, 1.44], [3.6, 1.37], [3.80, 1.25], [4.07, .94]], glass: [1.14, 3.34], pil: [2.42, 9], doors: [1.36, 2.46], light: 'fiat', spokes: 6 }),
  a159: V({ L: 4.661, W: 1.828, H: 1.417, wb: 2.703, fo: .97, r: .335, drive: 'f', belt: .95, hood: [[0, .45], [.03, .60], [.10, .70], [.28, .78], [.8, .90], [1.45, .95]], tail: [[3.95, 1.0], [4.45, 1.03], [4.58, .99], [4.63, .82], [4.661, .62]], cab: [[1.40, .92], [1.74, 1.12], [2.14, 1.33], [2.5, 1.408], [2.85, 1.417], [3.25, 1.37], [3.62, 1.24], [4.12, .98]], glass: [1.70, 3.72], pil: [2.66, 3.40], doors: [1.76, 2.68, 3.52], light: 'alfa', spokes: 5 }),
};
/** Które auto i jaki lakier stoi na rolkach przy danym silniku. */
export const CAR = { ahf: ['golf', '#a9b0b6'], asz: ['golf', '#123f8f'], arl: ['golf', '#a3121a'], m47: ['e46', '#8f979e'], m47n: ['e46', '#1c2f52'], m57: ['e46', '#101214'], m57n: ['e60', '#6f7a84'], m57top: ['e60', '#16181b'], jtd: ['stilo', '#b01722'], jtd24: ['a159', '#7a0f18'] };

/** Gładka krzywa przez punkty, bez przeskoków (Fritsch-Carlson). */
export function curve(p) {
  const n = p.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => { if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (x > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, a = t * t, b = a * t; return (2 * b - 3 * a + 1) * p[i][1] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * p[i + 1][1] + (b - a) * h * m[i + 1]; };
}
const pow = (x, n) => Math.max(0, x) ** n, YB = .19;
export function shape(b) {
  const top = curve([...b.hood, ...b.tail]), roof = curve(b.cab), half = b.W / 2 * .985;
  const plan = x => half * (1 - .20 * pow(1 - x / .62, 2.6) - .13 * pow(1 - (b.L - x) / .6, 2.6)) * (1 - .035 * pow(Math.abs(x - b.L / 2) / (b.L / 2), 2));
  return { top, roof, plan, body: (x, t) => { // t: 0 próg, 1 środek góry
      const y1 = top(x), w = plan(x), ym = Math.min(.60, YB + (y1 - YB) * .62); if (t < .3) { const u = 1 - t / .3; return [YB + (ym - YB) * (1 - u), w * (1 - .075 * u * u)]; }
      const a = (t - .3) / .7 * Math.PI / 2; return [ym + (y1 - ym) * pow(Math.sin(a), .42), w * pow(Math.cos(a), .30) * (1 - .03 * Math.sin(a))]; },
    cabin: (x, t) => { const h = Math.max(.001, roof(x) - b.belt + .06), y0 = b.belt - .06, a = t * Math.PI / 2, s = pow(Math.sin(a), .5), wb = plan(x) * .925; return [y0 + h * s, (wb - .40 * h * s) * pow(Math.cos(a), .28)]; } };
}
/** Siatka: pozycja, normalna. Przód auta patrzy na +x, środek leży w zerze. */
export function mesh(b) {
  const s = shape(b), pos = [], nor = [], idx = [], mid = b.L / 2;
  const loft = (f, xs, M) => { // jedna połowa i jej lustro
    const N = xs.length, grid = xs.map(x => Array.from({ length: M + 1 }, (_, j) => { const [y, z] = f(x, j / M); return [mid - x, y, z]; }));
    const n = (i, j) => { const a = grid[Math.min(N - 1, i + 1)][j], c = grid[Math.max(0, i - 1)][j], d = grid[i][Math.min(M, j + 1)], e = grid[i][Math.max(0, j - 1)], u = [a[0] - c[0], a[1] - c[1], a[2] - c[2]], v = [d[0] - e[0], d[1] - e[1], d[2] - e[2]], k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...k) || 1; if (j === M) k[2] = 0; return k.map(q => q / l); };
    for (const m of [1, -1]) { const base = pos.length / 3; for (let i = 0; i < N; i++) for (let j = 0; j <= M; j++) { const g = grid[i][j]; let q = n(i, j); const c = [0, .5, 0], out = q[1] * (g[1] - c[1]) + q[2] * g[2] + q[0] * g[0] * .05; if (out < 0) q = q.map(v => -v); pos.push(g[0], g[1], g[2] * m); nor.push(q[0], q[1], q[2] * m); }
      for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const a = base + i * (M + 1) + j, c = a + M + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); } }
    return grid;
  };
  const xs = []; for (let i = 0; i <= 150; i++) { const u = i / 150; xs.push(b.L * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI) * .72)); }
  const g = loft(s.body, xs, 30); const c0 = b.cab[0][0], c1 = b.cab.at(-1)[0]; loft(s.cabin, Array.from({ length: 91 }, (_, i) => c0 + (c1 - c0) * i / 90), 26);
  for (const [row, nx] of [[g[0], 1], [g.at(-1), -1]]) { const base = pos.length / 3; for (const p of row) for (const m of [1, -1]) { pos.push(p[0], p[1], p[2] * m); nor.push(nx, 0, 0); } for (let j = 0; j < row.length - 1; j++) { const a = base + j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx), shape: s };
}

// ---------- rysunki szyb, lamp i szczelin nakładane na bryłę ----------
export const PX = 440, SIDE_H = 1.6; // piksele na metr
const DARK = '#0b0f13', LINE = '#05070a', LENS = '#dfe8ee', RED = '#a80f12', AMB = '#e07b12', CHR = '#cfd6da';
export function paint(b, make) {
  const s = shape(b), out = {}, sheet = (w, h, f) => { const c = make(Math.round(w * PX), Math.round(h * PX)), g = c.getContext('2d'); g.scale(PX, PX); g.lineJoin = 'round'; f(g); return c; };
  const poly = (g, p, fill, r = 0) => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.closePath(); g.fillStyle = fill; g.fill(); if (r) { g.strokeStyle = fill; g.lineWidth = r; g.stroke(); } }, box = (g, x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); }, disc = (g, x, y, r, f) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = f; g.fill(); };
  const Y = y => SIDE_H - y, fw = b.fo, rw = b.fo + b.wb;
  out.side = sheet(b.L, SIDE_H, g => {
    const line = (p, w = .008, c = LINE) => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], Y(q[1]))); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
    const [x0, x1] = b.glass, lo = b.belt + .025, hi = x => b.belt + (s.roof(x) - b.belt) * .865, win = (a, c) => { const p = []; for (let i = 0; i <= 24; i++) { const x = a + (c - a) * i / 24; if (hi(x) > lo + .015) p.push([x, Y(hi(x))]); } if (p.length < 2) return; p.push([p.at(-1)[0], Y(lo)], [p[0][0], Y(lo)]); poly(g, p, DARK, .018); };
    const cut = [x0, ...b.pil.filter(p => p < x1), x1]; for (let i = 0; i < cut.length - 1; i++) win(cut[i] + (i ? .035 : 0), cut[i + 1] - (i < cut.length - 2 ? .035 : 0));
    line([[x0 - .06, lo - .02], [x1 + .05, lo - .02]], .014, '#11151a');
    b.doors.forEach((x, i) => { const last = i === b.doors.length - 1, back = last && x > rw - .5; line([[x, b.belt + .01], [x + (last ? .02 : -.01), .62], ...(back ? [[x - .10, .50], [x - .2, .36]] : [[x, .30]])]); if (i) { box(g, x - .20, Y(.80), .15, .028, .012, '#1a1f24'); box(g, x - .197, Y(.797), .144, .010, .005, CHR); } }); line([[b.doors[0], .285], [b.doors.at(-1) - .18, .285]]);
    line([[fw + .42, .50], [rw - .42, .50]], .034, '#14181c'); line([[fw + .36, .215], [rw - .36, .215]], .05, '#0e1114'); line([[0, .455], [fw - .40, .455]], .02, '#14181c'); line([[rw + .40, .455], [b.L, .455]], .02, '#14181c');
    box(g, fw - .60 + (b.light === 'golf' ? .1 : 0), Y(.665), .15, .055, .012, b.light === 'golf' ? AMB : LENS); box(g, b.L - .16, Y(.86), .16, .19, .02, RED); box(g, rw + .10, Y(.80), .17, .15, .02, 'rgb(5 7 10/.35)'); // lampy i klapka paliwa
    for (const x of [fw, rw]) { g.beginPath(); g.arc(x, Y(b.r), b.r + .062, Math.PI, 2 * Math.PI); g.strokeStyle = 'rgb(4 6 8/.55)'; g.lineWidth = .018; g.stroke(); }
  });
  const W = 2; const face = f => sheet(W, SIDE_H, g => { g.translate(W / 2, 0); f(g); }), both = f => { for (const m of [1, -1]) f(m); }, plate = (g, y, t) => { box(g, -.26, Y(y), .52, .11, .008, '#f2f3f0'); box(g, -.26, Y(y), .045, .11, .008, '#1a3fb0'); g.save(); g.translate(.02, Y(y) + .087); g.scale(.001, .001); g.fillStyle = '#101010'; g.font = '700 92px Arial,sans-serif'; g.textAlign = 'center'; g.fillText(t, 0, 0, 430); g.restore(); };
  out.front = face(g => {
    box(g, -.62, Y(.36), 1.24, .11, .03, '#0c0f12'); box(g, -.95, Y(.455), 1.9, .018, 0, '#14181c');
    if (b.light === 'golf') { both(m => { poly(g, [[m * .40, Y(.70)], [m * .78, Y(.70)], [m * .82, Y(.55)], [m * .44, Y(.55)]], '#7d8990', .02); disc(g, m * .52, Y(.625), .066, LENS); disc(g, m * .68, Y(.625), .058, LENS); }); box(g, -.37, Y(.69), .74, .125, .02, '#0c0f12'); for (let i = 0; i < 3; i++) box(g, -.36, Y(.67 - i * .036), .72, .008, 0, '#3a4248'); disc(g, 0, Y(.627), .055, CHR); disc(g, 0, Y(.627), .043, '#20262b'); }
    else if (b.light === 'bmw' || b.light === 'e60') { const e = b.light === 'e60'; both(m => { poly(g, e ? [[m * .24, Y(.64)], [m * .50, Y(.70)], [m * .86, Y(.74)], [m * .84, Y(.63)], [m * .5, Y(.575)], [m * .27, Y(.575)]] : [[m * .25, Y(.69)], [m * .80, Y(.70)], [m * .82, Y(.585)], [m * .66, Y(.555)], [m * .56, Y(.575)], [m * .40, Y(.553)], [m * .27, Y(.575)]], '#6f7b83', .018); for (const x of [.37, .56]) { disc(g, m * x, Y(e ? .635 : .63), .052, CHR); disc(g, m * x, Y(e ? .635 : .63), .044, LENS); } if (!e) poly(g, [[m * .66, Y(.69)], [m * .80, Y(.70)], [m * .82, Y(.60)], [m * .67, Y(.60)]], '#cfd6d8'); box(g, m > 0 ? .02 : -.215, Y(e ? .69 : .70), .195, .125, .045, CHR); box(g, m > 0 ? .033 : -.202, Y(e ? .68 : .69), .169, .105, .036, '#0a0d10'); for (let i = 0; i < 5; i++) box(g, (m > 0 ? .055 : -.183) + i * .03, Y(e ? .68 : .69), .006, .105, 0, '#4d565c'); disc(g, m * .66, Y(.31), .05, LENS); }); }
    else if (b.light === 'fiat') { both(m => { poly(g, [[m * .42, Y(.67)], [m * .80, Y(.74)], [m * .84, Y(.60)], [m * .46, Y(.555)]], '#7d8990', .03); disc(g, m * .56, Y(.62), .054, LENS); disc(g, m * .71, Y(.65), .05, LENS); }); box(g, -.36, Y(.64), .72, .07, .03, '#0c0f12'); disc(g, 0, Y(.605), .05, CHR); disc(g, 0, Y(.605), .041, '#1b3f96'); }
    else { both(m => { box(g, m > 0 ? .33 : -.85, Y(.70), .52, .115, .04, '#252c31'); for (const x of [.41, .55, .69]) { disc(g, m * x, Y(.642), .049, CHR); disc(g, m * x, Y(.642), .041, LENS); } }); poly(g, [[-.17, Y(.71)], [.17, Y(.71)], [.13, Y(.50)], [0, Y(.33)], [-.13, Y(.50)]], CHR, .02); poly(g, [[-.15, Y(.695)], [.15, Y(.695)], [.115, Y(.50)], [0, Y(.35)], [-.115, Y(.50)]], '#0b0e11'); for (let i = 0; i < 6; i++) box(g, -.12 + i * .008, Y(.66 - i * .05), .24 - i * .016, .008, 0, '#5a6369'); disc(g, 0, Y(.725), .035, '#c8cfd4'); }
    g.save(); if (b.light === 'alfa') g.translate(.48, 0); plate(g, .52, 'WTR 4SK'); g.restore();
  });
  out.rear = face(g => {
    const hatch = b.light === 'golf' || b.light === 'fiat', wy = b.belt + .035; if (hatch) poly(g, [[-.60, Y(wy)], [.60, Y(wy)], [.50, Y(1.27)], [-.50, Y(1.27)]], DARK, .05);
    box(g, -.95, Y(.455), 1.9, .02, 0, '#14181c'); const h = hatch ? [.57, .82, .90, .60] : [.48, .86, .90, .70];
    both(m => { poly(g, [[m * h[0], Y(h[2])], [m * h[1], Y(h[2])], [m * h[1], Y(h[3])], [m * h[0], Y(h[3])]], RED, .025); poly(g, [[m * (h[0] + .03), Y(h[3] + .09)], [m * (h[1] - .05), Y(h[3] + .09)], [m * (h[1] - .05), Y(h[3] + .045)], [m * (h[0] + .03), Y(h[3] + .045)]], '#e9d9d4', .01); });
    g.strokeStyle = LINE; g.lineWidth = .009; g.beginPath(); g.moveTo(-.56, Y(.94)); g.lineTo(-.54, Y(.54)); g.lineTo(.54, Y(.54)); g.lineTo(.56, Y(.94)); g.stroke(); disc(g, 0, Y(.82), .045, CHR); plate(g, .72, 'WTR 4SK'); box(g, -.5, Y(.30), 1, .11, .02, '#0d1013');
  });
  out.top = sheet(b.L, W, g => {
    g.translate(0, W / 2); const r = b.cab, i0 = r[0][0], wz = x => (s.plan(x) * .925 - .40 * (s.roof(x) - b.belt)) * .90, y0 = r.findIndex(p => p[1] > b.H - .07), tf = r[y0][0] - .10, strip = (a, c) => { const p = []; for (let i = 0; i <= 12; i++) { const x = a + (c - a) * i / 12; p.push([x, wz(x)]); } poly(g, [...p, ...p.slice().reverse().map(q => [q[0], -q[1]])], DARK, .03); };
    strip(i0 + .06, tf); if (b.cab.at(-1)[0] < b.L - .3) { const k = b.cab.at(-3)[0]; strip(k + .08, b.cab.at(-1)[0] - .05); }
    g.strokeStyle = LINE; g.lineWidth = .009; for (const m of [1, -1]) { g.beginPath(); g.moveTo(.16, m * .50); g.quadraticCurveTo(.5, m * .70, i0 + .05, m * .74); g.stroke(); g.beginPath(); g.moveTo(i0 - .02, m * .10); g.lineTo(i0 + .16, m * .58); g.lineWidth = .014; g.stroke(); g.lineWidth = .009; } g.beginPath(); g.moveTo(i0 + .03, -.74); g.lineTo(i0 + .03, .74); g.stroke();
    if (b.cab.at(-1)[0] < b.L - .3) { const x = b.cab.at(-1)[0] + .04; g.beginPath(); g.moveTo(x, -.62); g.lineTo(x, .62); g.lineTo(b.L - .1, .58); g.moveTo(x, -.62); g.lineTo(b.L - .1, -.58); g.stroke(); } if (b.light[0] === 'b' || b.light === 'e60') { disc(g, .13, 0, .038, '#e6eaec'); disc(g, .13, 0, .030, '#1f62b8'); }
  });
  return out;
}
