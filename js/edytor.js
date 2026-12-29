// Edytor wsadów: drzewo map, okna z widokami Tekst, 2D i 3D, hexdump, menu i skróty.
import { ENGINES, INJ } from './silniki.js';
import { RPM, TASKS, litres } from './model.js';
import { META, WORDS, CS, toBytes, idOf, readMaps } from './mapy.js';
import { st, on, edit, setMaps, undo, redo, copy, clamp, pl, same, equal, openProject, pending, checksum, repair, flash, version, store, recall } from './stan.js';
import { heat, span, surface, flat, fit } from './rysuj.js';
import { $, wins, initWins, active, focus, close, open, cascade, tile, dialog, small } from './okna.js';

let mode = 'val', showOri = false, entry = '', word = 0, range = false, ready = false, show = () => {};
const hex = (n, k = 4) => n.toString(16).toUpperCase().padStart(k, '0'), region = i => st.lay.find(l => i >= l.head && i < l.end), src = () => showOri ? st.ori : st.s.maps, words = () => showOri ? st.w0 : st.w;
const hint = () => say(matchMedia('(pointer:coarse)').matches || small() ? 'Listę map otwiera pierwsza ikona. Stuknij pole i użyj ołówka, żeby zmienić wartość.' : 'Przeciągnij po polach, żeby zaznaczyć. Wpisz liczbę i wciśnij Enter.');
const say = t => { $('#msg').textContent = t; };

// ---------- wspólne: zakładki Tekst / 2D / 3D ----------
function views(w, list) {
  const b = document.createElement('div'); b.className = 'vt'; b.innerHTML = list.map(([k, t]) => `<button data-v="${k}">${t}</button>`).join(''); w.el.querySelector('.body').after(b);
  w.setView = v => { w.view = v; for (const x of b.children) x.setAttribute('aria-pressed', x.dataset.v === v); for (const x of w.body.children) x.hidden = x.dataset.for !== v; w.paint(); };
  b.onclick = e => { if (e.target.dataset.v) { w.setView(e.target.dataset.v); saveLayout(); } };
}
const spin = (cv, w) => { let p = null; w.rot ??= { a: .62, t: .75 }; cv.onpointerdown = e => { p = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = e => { if (p) { w.rot.a += (e.clientX - p[0]) * .01; w.rot.t = clamp(w.rot.t + (e.clientY - p[1]) * .006, .15, 1.45); p = [e.clientX, e.clientY]; w.paint(); } }; cv.onpointerup = cv.onpointercancel = () => { p = null; }; };

// ---------- okno mapy ----------
export function openMap(key, view = 'text', pos = {}) {
  const was = wins.find(w => w.key === key && (!pos.view2 || w.view === view)); if (was) { focus(was); if (view !== 'text') was.setView(view); return was; }
  const M = META[key], n = st.lay.find(l => l.key === key); if (!n) return null;
  const w = { key, title: M.n, x: 30 + wins.length % 6 * 26, y: 20 + wins.length % 6 * 26, w: M.one ? 330 : 740, h: M.one ? 170 : n.rows > 1 ? 320 : 190, view, ...pos, sel: { r0: 0, c0: 0, r1: 0, c1: 0 }, cells: [], bars: [] };
  w.inSel = (r, c) => r >= Math.min(w.sel.r0, w.sel.r1) && r <= Math.max(w.sel.r0, w.sel.r1) && c >= Math.min(w.sel.c0, w.sel.c1) && c <= Math.max(w.sel.c0, w.sel.c1);
  w.pick = (r, c, more) => { r = clamp(r, 0, n.rows - 1); c = clamp(c, 0, n.cols - 1); w.sel = more ? { ...w.sel, r1: r, c1: c } : { r0: r, c0: c, r1: r, c1: c }; entry = ''; word = n.at + r * n.cols + c; w.paint(); wins.forEach(o => o.key === 'hex' && o.paint()); w.cells[r][c].scrollIntoView({ block: 'nearest', inline: 'nearest' }); status(); };
  w.build = () => {
    w.body.innerHTML = `<div class="mt" data-for="text" tabindex="0" role="grid" aria-label="${M.n}"></div><canvas data-for="2d" aria-label="${M.n}, wykres 2D"></canvas>${n.rows > 1 ? `<canvas data-for="3d" class="spin" aria-label="${M.n}, widok 3D"></canvas>` : ''}`;
    const g = w.body.firstChild; g.classList.toggle('one', !!M.one); let h = `<div class="ax co">${M.one ? '' : n.rows > 1 ? `${M.u === '%' ? 'Pedał %' : M.y + ' mg'}` : ''}</div>`; for (let c = 0; c < n.cols; c++) h += `<div class="ax">${M.one ? '' : RPM[c]}</div>`; h += `<div class="ax un">${M.v}</div>`;
    for (let r = 0; r < n.rows; r++) { h += `<div class="ax ro">${n.rows > 1 ? M.ax[r] : M.one ? 'Limit' : 'Dawka'}</div>`; for (let c = 0; c < n.cols; c++) h += `<div class="ce" role="gridcell" data-r="${r}" data-c="${c}"></div>`; h += `<div class="ba"><i></i></div>`; }
    g.innerHTML = h; const all = [...g.querySelectorAll('.ce')]; for (let r = 0; r < n.rows; r++) w.cells.push(all.slice(r * n.cols, (r + 1) * n.cols)); w.bars = [...g.querySelectorAll('.ba')].map(b => { b.innerHTML = '<i></i>'.repeat(n.cols); return [...b.children]; });
    let drag = false; const at = e => e?.closest?.('.ce');
    g.onpointerdown = e => { const c = at(e.target); if (c && e.pointerType !== 'touch') { drag = true; w.pick(+c.dataset.r, +c.dataset.c, e.shiftKey || range); } };
    g.onpointermove = e => { const c = drag && at(document.elementFromPoint(e.clientX, e.clientY)); if (c && g.contains(c) && (+c.dataset.r !== w.sel.r1 || +c.dataset.c !== w.sel.c1)) w.pick(+c.dataset.r, +c.dataset.c, true); };
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { drag = false; });
    g.onclick = e => { const c = e.pointerType === 'touch' && at(e.target); if (c) w.pick(+c.dataset.r, +c.dataset.c, range); };
    if (n.rows > 1) spin(w.body.querySelector('.spin'), w); views(w, [['text', 'Tekst'], ['2d', '2D'], ...(n.rows > 1 ? [['3d', '3D']] : [])]); w.setView(n.rows < 2 && w.view === '3d' ? 'text' : w.view);
  };
  w.paint = () => {
    const t = src()[key], o = st.ori[key]; if (!t) return;
    if (w.view === '2d') return flat(w.body.querySelector('[data-for="2d"]'), t, o, w.inSel, M.v);
    if (w.view === '3d') return surface(w.body.querySelector('.spin'), t, o, w.rot, w.inSel, { x: RPM, y: M.ax });
    const [lo, hi] = span(st.s.maps[key], o);
    t.forEach((row, r) => row.forEach((v, c) => {
      const e = w.cells[r][c], q = v - o[r][c], s = w.inSel(r, c), d = M.d, x = entry && s && w === active() ? entry : mode === 'val' ? pl(v, d) : mode === 'diff' ? (q > 0 ? '+' : '') + pl(q, d) : (q > 0 ? '+' : '') + pl(o[r][c] ? q / Math.abs(o[r][c]) * 100 : 0, 1);
      if (e.textContent !== x) e.textContent = x; const k = 'ce' + (s ? ' s' : '') + (q > .001 ? ' up' : q < -.001 ? ' dn' : ''); if (e.className !== k) e.className = k;
      const b = w.bars[r][c], z = Math.round(6 + (v - lo) / (hi - lo) * 94) + '%'; if (b.style.height !== z) b.style.height = z;
    }));
  };
  open(w); if (!pos.quiet) w.pick(0, 0); return w;
}

// ---------- hexdump ----------
export function openHex(pos = {}) {
  const was = wins.find(w => w.key === 'hex'); if (was) { focus(was); return was; }
  const w = { key: 'hex', title: 'Hexdump', x: 0, y: 0, w: 700, h: 360, view: 'text', ...pos }, H = 17; let cols = 16;
  w.go = i => { const s = w.body.querySelector('.hs'); s.scrollTop = Math.max(0, Math.floor(i / cols) * H - s.clientHeight / 3); const f = w.body.querySelector('.fs'); f.scrollLeft = Math.max(0, i * 2 - f.clientWidth / 3); w.paint(); };
  w.build = () => {
    w.body.innerHTML = '<div class="hs" data-for="text" tabindex="0" aria-label="Hexdump"><div class="hi"><div class="hv"></div></div></div><div class="fs" data-for="2d" tabindex="0" aria-label="Wsad jako wykres"><div class="fi"><canvas></canvas></div></div><canvas data-for="3d" class="spin" aria-label="Fragment wsadu w 3D"></canvas>';
    const s = w.body.querySelector('.hs'), f = w.body.querySelector('.fs'), hit = i => { word = clamp(i, 0, WORDS - 1); const l = region(word), m = l && wins.find(x => x.key === l.key); if (m && word >= l.at) { const k = word - l.at; m.sel = { r0: k / l.cols | 0, r1: k / l.cols | 0, c0: k % l.cols, c1: k % l.cols }; m.paint(); } w.paint(); status(); say(l ? `${META[l.key].n}: kliknij dwa razy, żeby otworzyć mapę.` : 'Ten fragment nie należy do żadnej mapy.'); };
    s.onscroll = f.onscroll = () => w.paint(); s.onclick = e => { const i = e.target.dataset.i; if (i) hit(+i); }; const go = () => { const l = region(word); if (l) openMap(l.key); }; s.ondblclick = go; f.ondblclick = go; f.onclick = e => hit(Math.round((f.scrollLeft + e.clientX - f.getBoundingClientRect().left) / 2));
    f.addEventListener('wheel', e => { if (!e.deltaX) { f.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    spin(w.body.querySelector('.spin'), w); views(w, [['text', 'Tekst'], ['2d', '2D'], ['3d', '3D']]); w.setView(w.view);
  };
  w.paint = () => {
    const d = words(), s = w.body.querySelector('.hs'), f = w.body.querySelector('.fs');
    if (w.view === 'text') {
      if (!s.clientHeight) return; const k = s.clientWidth > 640 ? 16 : s.clientWidth > 350 ? 8 : 6; if (k !== cols) { const top = Math.round(s.scrollTop / H) * cols; cols = k; s.scrollTop = Math.floor(top / k) * H; }
      s.firstChild.style.height = Math.ceil(WORDS / cols) * H + 'px'; const a = Math.floor(s.scrollTop / H), n = Math.ceil(s.clientHeight / H) + 1; let h = '';
      for (let r = a; r < Math.min(a + n, Math.ceil(WORDS / cols)); r++) { let line = `<b>${hex(r * cols * 2, 5)}</b>`, name = ''; for (let c = 0; c < cols && r * cols + c < WORDS; c++) { const i = r * cols + c, l = region(i), m = l && META[l.key].n; if (l && l.head >= r * cols && l.head < (r + 1) * cols) name = m; line += `<span data-i="${i}" class="${l ? i < l.at ? 'h' : 'm' : ''}${d[i] !== st.w0[i] ? ' e' : ''}${i === word ? ' s' : ''}">${hex(d[i])}</span>`; } h += `<div>${line}${name ? `<em>${name}</em>` : ''}</div>`; }
      const v = w.body.querySelector('.hv'); v.style.transform = `translateY(${a * H}px)`; v.innerHTML = h;
    } else if (w.view === '2d') {
      const g = fit(w.body.querySelector('.fi canvas')); if (!g) return; const { x, w: W, h: Hh } = g, a = Math.floor(f.scrollLeft / 2), Y = v => Hh - 6 - Math.min(v, 10000) / 10000 * (Hh - 30);
      for (const l of st.lay) if (l.end > a && l.head < a + W / 2) { x.fillStyle = '#2020b8'; x.fillRect((l.head - a) * 2, 0, (l.end - l.head) * 2, Hh); x.fillStyle = '#40ffff'; x.font = '11px Tahoma,Verdana,sans-serif'; x.fillText(META[l.key].n, (l.head - a) * 2 + 3, 12); }
      for (const [m, col] of [[st.w0, '#ff5a5a'], [d, '#e8e8ff']]) { x.strokeStyle = col; x.beginPath(); for (let i = 0; i <= W / 2; i++) x[i ? 'lineTo' : 'moveTo'](i * 2, Y(m[a + i] ?? 0)); x.stroke(); }
      x.fillStyle = '#ffff40'; x.fillRect((word - a) * 2, 16, 2, Hh);
    } else { const a = clamp(word - word % 16 - 160, 0, WORDS - 384), m = Array.from({ length: 24 }, (_, r) => Array.from(d.slice(a + r * 16, a + r * 16 + 16), v => Math.min(v, 12000))); surface(w.body.querySelector('.spin'), m, m, w.rot); }
  };
  open(w); return w;
}
function guide(pos = {}) {
  const was = wins.find(w => w.key === 'help'); if (was) return focus(was);
  open({ key: 'help', title: 'Obsługa i skróty', x: 60, y: 40, w: 460, h: 420, ...pos, paint() {}, build() { this.body.innerHTML = `<div class="help"><h4>Kolejność pracy</h4><ol><li>Zmierz serię w Hamowni i sprawdź w Logu, co ogranicza dawkę.</li><li>Zmień mapy, zapisz je do sterownika i zmierz jeszcze raz.</li><li>Masz ostrzeżenie o ciśnieniu w cylindrze? Cofnij początek wtrysku. O dymie? Dodaj doładowania albo obniż limiter dymu.</li></ol><h4>Skróty</h4><dl>${[['Przeciąganie, Shift+strzałki', 'zaznacz pola'], ['Ctrl+A', 'zaznacz całą mapę'], ['Liczba i Enter', 'wpisz wartość'], ['+ i −', 'krok w górę i w dół'], ['Z', 'zmień o procent albo wartość'], ['I', 'interpoluj między rogami'], ['T', 'przedłuż trend'], ['Del', 'oryginał w zaznaczeniu'], ['O', 'podgląd oryginału'], ['N', 'następne zmienione pole'], ['Ctrl+Z, Ctrl+Y', 'cofnij, ponów'], ['F9', 'zapisz do sterownika'], ['F8', 'przełącz program'], ['F5', 'start pomiaru w hamowni']].map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl><p>Czerwone pola są podniesione względem oryginału, błękitne obniżone. Widok 3D obracasz myszką albo palcem.</p></div>`; } });
}

// ---------- działania na zaznaczeniu ----------
const cur = () => { const w = active(); return w && META[w.key] ? w : null; };
const need = () => { const w = cur(); if (!w) say('Najpierw otwórz mapę z listy po lewej.'); else if (showOri) { say('Oglądasz oryginał. Wróć do projektu klawiszem O.'); return null; } return w; };
const apply = f => { const w = need(); if (w) edit(w.key, (v, r, c) => w.inSel(r, c) ? f(v, r, c, w) : undefined); };
export const pct = p => apply((v, r, c, w) => w.key === 'boost' || w.key === 'svbl' ? 1000 + (v - 1000) * (1 + p / 100) : v * (1 + p / 100));
const step = s => apply((v, r, c, w) => v + s * (META[w.key].d ? .5 : 10));
const box = w => [Math.min(w.sel.r0, w.sel.r1), Math.max(w.sel.r0, w.sel.r1), Math.min(w.sel.c0, w.sel.c1), Math.max(w.sel.c0, w.sel.c1)];
const choose = (r0, c0, r1, c1) => { const w = cur(); if (w) { w.sel = { r0, c0, r1, c1 }; entry = ''; w.paint(); status(); } };
/** Wartość podpowiadana przez samouczek w oknie „Zmień wartości”. */
export const suggest = { v: null };
const A = {
  tutorial: () => $('#t-tut').click(),
  open: async () => { const [v, f] = await dialog('Otwórz projekt', `<div class="list" role="radiogroup" aria-label="Silnik">${ENGINES.map(e => `<label><input type="radio" name="id" value="${e.id}"${e.id === st.id ? ' checked' : ''}><span>${e.name}</span><span>${e.car}</span><span>${e.hp} KM, ${e.nm} Nm</span></label>`).join('')}</div>`, [['ok', 'Otwórz'], ['', 'Anuluj']], d => d.querySelector(':checked').focus()); if (v === 'ok' && f.id !== st.id) openProject(f.id); },
  import: () => $('#file').click(),
  export: () => { repair(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([toBytes(st.w)])); a.download = `${st.id}_${pending() ? 'mod' : version().toLowerCase().replace(/ /g, '')}.bin`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); say('Zapisano plik. Suma kontrolna poprawiona.'); },
  stock: () => { setMaps(st.ori); say('Przywrócono oryginał. Cofnij, żeby wrócić do zmian.'); },
  undo: () => { entry = ''; undo(); }, redo: () => { entry = ''; redo(); },
  change: async () => { const w = need(); if (!w) return; const M = META[w.key], [a, b, c, d] = box(w), n = (b - a + 1) * (d - c + 1); const [v, f] = await dialog('Zmień wartości', `<p>${M.n}, zaznaczone pola: ${n}</p><fieldset><legend>Sposób</legend><label><input type="radio" name="how" value="pct" checked>Zmień o procent</label><label><input type="radio" name="how" value="add">Dodaj [${M.v}]</label><label><input type="radio" name="how" value="set">Ustaw wartość [${M.v}]</label></fieldset><label class="val">Wartość<input name="v" inputmode="text" autocomplete="off" value="${suggest.v ?? 10}"></label><p class="note">Ciśnienie doładowania liczy procent od nadwyżki ponad 1000 mbar.</p>`, [['ok', 'OK'], ['', 'Anuluj']], x => x.querySelector('[name=v]').select()); const q = parseFloat(String(f.v).replace(',', '.').replace('−', '-')); if (v !== 'ok') return; if (!Number.isFinite(q)) return say('To nie jest liczba. Nic nie zmieniono.'); focus(w); f.how === 'pct' ? pct(q) : apply(x => f.how === 'add' ? x + q : q); },
  m3: () => pct(-3), p3: () => pct(3), less: () => step(-1), more: () => step(1),
  interp: () => { const w = need(); if (!w) return; const t = copy(st.s.maps[w.key]), [a, b, c, d] = box(w); if (a === b && c === d) return say('Zaznacz obszar. Interpolacja prowadzi wartości między jego rogami.'); apply((_, r, x) => { const u = d > c ? (x - c) / (d - c) : 0, q = b > a ? (r - a) / (b - a) : 0; return (t[a][c] * (1 - u) + t[a][d] * u) * (1 - q) + (t[b][c] * (1 - u) + t[b][d] * u) * q; }); },
  trend: () => { const w = need(); if (!w) return; const t = copy(st.s.maps[w.key]), ax = META[w.key].ax, a = box(w)[0]; if (a < 2) return say('Zaznacz wiersze od trzeciego w dół. Wartości powstaną z dwóch wierszy nad zaznaczeniem.'); apply((_, r, c) => t[a - 1][c] + (t[a - 1][c] - t[a - 2][c]) / (ax[a - 1] - ax[a - 2]) * (ax[r] - ax[a - 1])); },
  orig: () => apply((_, r, c, w) => st.ori[w.key][r][c]),
  flash: () => flashDialog(), read: async () => { const [v] = await dialog('Odczytaj ze sterownika', `<p>W sterowniku jest: ${version()}.</p><p>Odczyt zastąpi mapy w projekcie. Możesz go potem cofnąć.</p>`, [['ok', 'Odczytaj'], ['', 'Anuluj']]); if (v === 'ok') { setMaps(st.s.ecu); say('Odczytano wsad ze sterownika.'); } },
  dyno: () => show('dyno'), val: () => setMode('val'), diff: () => setMode('diff'), pctv: () => setMode('pct'), ori: () => { showOri = !showOri; entry = ''; refresh(); say(showOri ? 'Oglądasz oryginał.' : 'Oglądasz projekt.'); },
  tree: () => $('#ed').classList.toggle(small() ? 'showtree' : 'notree'),
  all: () => { const w = cur(); if (w) choose(0, 0, w.cells.length - 1, w.cells[0].length - 1); }, row: () => { const w = cur(); if (w) { const b = box(w); choose(b[0], 0, b[1], w.cells[0].length - 1); } }, col: () => { const w = cur(); if (w) { const b = box(w); choose(0, b[2], w.cells.length - 1, b[3]); } },
  range: () => { range = !range; refresh(); },
  next: () => { for (let k = 1; k <= WORDS; k++) { const i = (word + k) % CS, l = region(i); if (st.w[i] !== st.w0[i] && l) { const w = openMap(l.key), q = i - l.at; w.setView('text'); w.pick(q / l.cols | 0, q % l.cols); return say(`Zmienione pole: ${META[l.key].n}.`); } } say('Projekt nie różni się od oryginału.'); },
  goto: async () => { const [v, f] = await dialog('Idź do adresu', `<label class="val">Adres szesnastkowo<input name="a" value="${hex(word * 2, 5)}" autocomplete="off"></label>`, [['ok', 'OK'], ['', 'Anuluj']], d => d.querySelector('[name=a]').select()); if (v !== 'ok') return; const a = parseInt(f.a, 16); if (!(a >= 0 && a < WORDS * 2)) return say(`Adres musi być między 0 a ${hex(WORDS * 2 - 1, 5)}.`); word = a >> 1; openHex().go(word); status(); },
  hexw: () => openHex().go(word || st.lay[0].head), cascade, tile, closeall: () => { while (wins.length) close(wins[0]); }, guide: () => guide(),
  tasks: () => dialog('Zadania', `<ol class="tasks">${TASKS.map((t, i) => `<li class="${st.s.done.includes(i) ? 'done' : ''}"><b>${t.name}</b> ${t.text}</li>`).join('')}</ol>`, [['', 'Zamknij']]),
  about: () => dialog('O programie', '<p><b>Wtrysk</b>, symulator robienia map do diesli.</p><p>Układ map i zależności są prawdziwe, ale wartości wylicza uproszczony model silnika. Plik .bin otwiera się tylko w tym programie.</p><p>To nie są wsady z prawdziwych sterowników. Nie przenoś tych liczb do samochodu.</p><p><a href="https://github.com/kubabgt/wtrysk" target="_blank" rel="noopener">Kod źródłowy</a></p>', [['', 'Zamknij']]),
};
export { A as act };
export async function flashDialog() {
  const nm = pending() ? `Wersja ${st.s.ver + 1}` : version(); let go = true;
  const p = dialog('Zapis do sterownika', `<p>${st.e.name}, ${nm}</p><div class="prog"><i></i></div><p id="fl" role="status">Kasowanie pamięci…</p>`, [['dyno', 'Do hamowni'], ['', 'Zamknij']], async d => {
    const bb = d.querySelector('.bb'), bar = d.querySelector('.prog i'), t = d.querySelector('#fl'), wait = ms => new Promise(r => setTimeout(r, ms)); bb.style.visibility = 'hidden'; d.querySelector('.x').disabled = true; d.oncancel = e => { if (go) e.preventDefault(); };
    const fast = matchMedia('(prefers-reduced-motion:reduce)').matches; if (!fast) { await wait(250); for (let i = 0; i <= 16; i++) { bar.style.width = i / 16 * 100 + '%'; t.textContent = `Zapis 0x${hex(Math.min(i * 0x1000, 0xffff), 5)}`; await wait(55); } t.textContent = 'Weryfikacja…'; await wait(250); }
    bar.style.width = '100%'; flash(); go = false; t.textContent = 'Zapisano. Suma kontrolna poprawiona.'; bb.style.visibility = ''; d.querySelector('.x').disabled = false; d.querySelector('.def').focus(); });
  const [v] = await p; if (v === 'dyno') show('dyno');
}
const setMode = m => { mode = m; refresh(); };

// ---------- menu i pasek narzędzi ----------
const MENU = [['Projekt', [['open', 'Otwórz projekt…', 'Ctrl+O'], ['import', 'Importuj plik…'], ['export', 'Eksportuj plik .bin', 'Ctrl+S'], 0, ['stock', 'Przywróć oryginał']]],
  ['Edycja', [['undo', 'Cofnij', 'Ctrl+Z'], ['redo', 'Ponów', 'Ctrl+Y'], 0, ['change', 'Zmień wartości…', 'Z'], ['more', 'Krok w górę', '+'], ['less', 'Krok w dół', '−'], 0, ['interp', 'Interpoluj zaznaczenie', 'I'], ['trend', 'Przedłuż trend', 'T'], ['orig', 'Oryginał w zaznaczeniu', 'Del']]],
  ['Sprzęt', [['flash', 'Zapisz do sterownika…', 'F9'], ['read', 'Odczytaj ze sterownika…'], 0, ['dyno', 'Hamownia', 'F8']]],
  ['Widok', [['val', 'Wartości'], ['diff', 'Różnica'], ['pctv', 'Różnica w procentach'], 0, ['ori', 'Pokaż oryginał', 'O'], ['tree', 'Lista map']]],
  ['Zaznaczenie', [['all', 'Cała mapa', 'Ctrl+A'], ['row', 'Wiersz'], ['col', 'Kolumna']]],
  ['Szukaj', [['next', 'Następne zmienione pole', 'N'], ['goto', 'Idź do adresu…', 'G']]],
  ['Okno', [['hexw', 'Hexdump'], ['cascade', 'Kaskada'], ['tile', 'Obok siebie'], ['closeall', 'Zamknij wszystkie']]],
  ['?', [['tutorial', 'Samouczek'], ['guide', 'Obsługa i skróty'], ['tasks', 'Zadania'], ['about', 'O programie']]]];
const I = { // ikony 16 × 16
  open: '<path d="M1 13V3h5l1 2h7v2H4z" fill="#ffd75e"/><path d="M1 13l3-6h12l-3 6z" fill="#ffe9a0"/>', import: '<path d="M2 2h8l4 4v8H2z" fill="#fff"/><path d="M8 5v6M5.500 8.500L8 11l2.500-2.500" stroke="#0a7a1c" stroke-width="2"/>', export: '<path d="M2 2h10l2 2v10H2z" fill="#4a68d8"/><path d="M5 2h6v4H5zM4 9h8v5H4z" fill="#fff"/>',
  undo: '<path d="M4 7h6a3 3 0 010 6H7" stroke="#1c3fb8" stroke-width="2"/><path d="M7 3L3 7l4 4z" fill="#1c3fb8"/>', redo: '<path d="M12 7H6a3 3 0 000 6h3" stroke="#1c3fb8" stroke-width="2"/><path d="M9 3l4 4-4 4z" fill="#1c3fb8"/>', change: '<path d="M2 13l1-4 8-7 3 3-8 7z" fill="#ffd75e"/><path d="M2 13l1-3 2 2z" fill="#333"/>',
  interp: '<path d="M2 13L14 3" stroke="#c22" stroke-width="2"/><path d="M1 11h4v4H1zM11 1h4v4h-4z" fill="#1c3fb8"/>', trend: '<path d="M1 14l5-5" stroke="#1c3fb8" stroke-width="2"/><path d="M6 9l5-5" stroke="#c22" stroke-width="2" stroke-dasharray="2 1.500"/><path d="M9 2h5v5z" fill="#c22"/>', orig: '<path d="M2 2h12v12H2z" fill="#fff"/><path d="M5 5h6v6H5z" fill="#1c3fb8"/>',
  flash: '<path d="M4 6h8v8H4z" fill="#222"/><path d="M1 8h3M1 12h3M12 8h3M12 12h3" stroke="#777" stroke-width="1.500"/><path d="M8 0v6M5.500 3.500L8 6l2.500-2.500" stroke="#c22" stroke-width="2"/>', read: '<path d="M4 6h8v8H4z" fill="#222"/><path d="M1 8h3M1 12h3M12 8h3M12 12h3" stroke="#777" stroke-width="1.500"/><path d="M8 7V1M5.500 3.500L8 1l2.500 2.500" stroke="#0a7a1c" stroke-width="2"/>', dyno: '<path d="M2 13a6 6 0 1112 0z" fill="#fff"/><path d="M8 12l3-5" stroke="#c22" stroke-width="2"/>',
  tree: '<path d="M2 2h12v12H2z" fill="#fff"/><path d="M2 2h5v12H2z" fill="#000080"/>', range: '<path d="M2 2h12v12H2z" stroke-dasharray="2 2"/><path d="M5 5h6v6H5z" fill="#ffe000"/>', next: '<path d="M7 7m-4.500 0a4.500 4.500 0 109 0 4.500 4.500 0 10-9 0" fill="#fff"/><path d="M10.500 10.500L15 15" stroke-width="2"/>' };
const BAR = ['tree', 'open', 'import', 'export', 0, 'undo', 'redo', 0, 'change', 'm3', 'less', 'more', 'p3', 'interp', 'trend', 'orig', 'range', 0, 'val', 'diff', 'pctv', 'ori', 0, 'next', 0, 'flash', 'read', 'dyno'];
const TXT = { m3: '−3%', p3: '+3%', less: '−', more: '+', val: '123', diff: '±', pctv: '%', ori: 'Org' }, name = Object.fromEntries(MENU.flatMap(m => m[1]).filter(Boolean).map(m => [m[0], m[1].replace('…', '') + (m[2] ? ` (${m[2]})` : '')])); Object.assign(name, { m3: 'Zmniejsz o 3%', p3: 'Zwiększ o 3%', range: 'Zaznacz zakres dwoma stuknięciami' });
const shut = () => document.querySelectorAll('.mi[aria-expanded=true]').forEach(b => { b.setAttribute('aria-expanded', false); b.nextSibling.hidden = true; });
function refresh() { wins.forEach(w => w.paint()); const on = { val: mode === 'val', diff: mode === 'diff', pctv: mode === 'pct', ori: showOri, range }; for (const k in on) document.querySelectorAll(`[data-a=${k}]`).forEach(b => b.setAttribute('aria-pressed', on[k])); document.querySelectorAll('#tools [data-a=undo]').forEach(b => { b.disabled = !st.undo.length; }); document.querySelectorAll('#tools [data-a=redo]').forEach(b => { b.disabled = !st.redo.length; }); titles(); tree(); status(); }
function titles() { $('#edt').textContent = `Wtrysk - ${st.e.name} (${equal(st.s.maps, st.ori) ? 'Oryginał' : pending() ? 'Zmieniony *' : version()})${active() ? ', ' + active().title : ''}`; }
function tree() { document.querySelectorAll('#tree [data-k]').forEach(b => { const k = b.dataset.k; b.classList.toggle('mod', !!st.ori[k] && !equal(st.ori[k], st.s.maps[k])); b.setAttribute('aria-current', active()?.key === k); }); }
function status() {
  const w = cur(), n = st.lay.reduce((a, l) => { for (let i = l.at; i < l.end; i++) a += st.w[i] !== st.w0[i]; return a; }, 0); if (w) { const l = st.lay.find(x => x.key === w.key); word = l.at + w.sel.r1 * l.cols + w.sel.c1; } $('#s-adr').textContent = `Adres ${hex(word * 2, 5)}`;
  if (w) { const { r1: r, c1: c } = w.sel, M = META[w.key], v = st.s.maps[w.key][r][c], o = st.ori[w.key][r][c]; $('#s-val').textContent = `${pl(v, M.d)} ${M.v}, oryginał ${pl(o, M.d)} (${v >= o ? '+' : ''}${pl(o ? (v - o) / Math.abs(o) * 100 : 0, 1)}%)`; } else $('#s-val').textContent = `Słowo ${st.w[word]}`;
  $('#s-mod').textContent = `Zmienione pola: ${n}`; const ok = checksum(); $('#s-cs').textContent = ok ? 'Suma kontrolna OK' : 'Suma kontrolna do poprawy'; $('#s-cs').classList.toggle('bad', !ok); $('#s-ecu').textContent = pending() ? 'Niezapisane w sterowniku' : 'Sterownik zgodny z projektem';
}
function buildTree() {
  const groups = [...new Set(st.lay.map(l => META[l.key].g))], dir = '<svg viewBox="0 0 16 16"><path d="M1 13V3h5l1 2h8v8z" fill="#ffd75e"/></svg>', row = (k, a, n, s) => `<button data-k="${k}"><span>${a}</span><span>${n}</span><span>${s}</span></button>`;
  $('#tree').innerHTML = `<h3>${dir}Hexdump</h3>${row('hex', '00000', 'Hexdump', '64 KB')}` + groups.map(g => { const l = st.lay.filter(x => META[x.key].g === g); return `<h3>${dir}${g} (${l.length})</h3>` + l.map(x => row(x.key, hex(x.at * 2, 5), META[x.key].n, `${x.cols}x${x.rows}`)).join(''); }).join('');
  $('#pinfo').innerHTML = `<b>${st.e.name}</b><br>${st.e.car}<br>${pl(litres(st.e), 1)} l, ${INJ[st.e.inj]}<br>Fabrycznie ${st.e.hp} KM i ${st.e.nm} Nm`;
}
const saveLayout = () => { if (ready && !small()) store('okna', wins.map(({ key, view, x, y, w, h, max, z }) => ({ key, view, x, y, w, h, max, z })).sort((a, b) => a.z - b.z)); };
function startLayout() {
  const old = recall('okna'); if (small()) { openHex({ view: '2d' }).go(st.lay[0].head); openMap('tl'); return; }
  if (Array.isArray(old) && old.length && old.every(o => ['x', 'y', 'w', 'h'].every(k => Number.isFinite(o[k])))) { for (const { key, z, ...o } of old) if (key === 'hex') openHex(o).go(st.lay[0].head); else if (key === 'help') guide(o); else if (st.s.maps[key]) openMap(key, ['text', '2d', '3d'].includes(o.view) ? o.view : 'text', { ...o, quiet: true }); return; }
  const W = $('#mdi').clientWidth, H = $('#mdi').clientHeight, a = Math.round(H * .5);
  openHex({ x: 0, y: 0, w: W, h: a }).go(st.lay[0].head); openMap('smoke', '3d', { x: Math.round(W * .6), y: a, w: W - Math.round(W * .6), h: H - a, quiet: true }); openMap('boost', 'text', { x: 0, y: a, w: Math.round(W * .6), h: H - a });
}

export function initEditor(toggle) {
  show = toggle; initWins($('#mdi'), () => { if (!ready) return; titles(); tree(); status(); saveLayout(); });
  $('#menu').innerHTML = MENU.map(([t, items]) => `<div><button class="mi" aria-haspopup="true" aria-expanded="false">${t}</button><div class="dd" hidden>${items.map(i => i ? `<button data-a="${i[0]}"><span>${i[1]}</span><kbd>${i[2] || ''}</kbd></button>` : '<hr>').join('')}</div></div>`).join('');
  $('#tools').innerHTML = BAR.map(k => k ? `<button data-a="${k}" title="${name[k]}" aria-label="${name[k]}">${I[k] ? `<svg viewBox="0 0 16 16">${I[k]}</svg>` : TXT[k]}</button>` : '<i></i>').join('');
  const toggleMenu = b => { const was = b.getAttribute('aria-expanded') === 'true'; shut(); if (!was) { b.setAttribute('aria-expanded', true); const d = b.nextSibling, r = b.getBoundingClientRect(); d.hidden = false; d.style.left = Math.min(r.left, innerWidth - d.offsetWidth - 4) + 'px'; d.style.top = r.bottom + 'px'; } };
  $('#menu').onclick = e => { const b = e.target.closest('.mi'); if (b) toggleMenu(b); }; $('#menu').onpointerover = e => { const b = e.target.closest('.mi'); if (b && e.pointerType === 'mouse' && $('.mi[aria-expanded=true]') && b.getAttribute('aria-expanded') !== 'true') toggleMenu(b); };
  addEventListener('pointerdown', e => { if (!e.target.closest?.('#menu')) shut(); });
  $('#ed').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { shut(); A[b.dataset.a](); } });
  $('#tree').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; $('#ed').classList.remove('showtree'); if (k === 'hex') A.hexw(); else { openMap(k); say(META[k].t); const l = st.lay.find(x => x.key === k); wins.forEach(w => w.key === 'hex' && w.go(l.head)); } };
  $('#file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const b = new Uint8Array(await f.arrayBuffer()), cur0 = st.id; let id = idOf(b), maps = null; if (id && ENGINES.some(x => x.id === id)) { if (id !== cur0) openProject(id); maps = readMaps(b, id, st.ori); } else try { const j = JSON.parse(new TextDecoder().decode(b)); if (ENGINES.some(x => x.id === j.id)) { if (j.id !== cur0) openProject(j.id); if (same(j.maps, st.ori)) maps = j.maps; } } catch { /* nie nasz plik */ } if (maps) { setMaps(maps); say(`Wczytano plik ${f.name}.`); } else say('To nie jest plik zapisany w tym programie.'); };
  addEventListener('keydown', e => {
    if ($('dialog[open]') || $('#ed').hidden || /INPUT|SELECT/.test(e.target.tagName)) return; const w = cur(), c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), run = a => { e.preventDefault(); shut(); A[a](); };
    if (c) { const a = { z: e.shiftKey ? 'redo' : 'undo', y: 'redo', s: 'export', o: 'open', a: 'all' }[k]; if (a) run(a); return; } if (e.altKey) return;
    if (k === 'escape') { if ($('.mi[aria-expanded=true]')) return shut(); entry = ''; w?.paint(); return; } const f = { f8: 'dyno', f9: 'flash', o: 'ori', n: 'next', g: 'goto' }[k]; if (f) return run(f); if (!w) return;
    const m = { arrowup: [-1, 0], arrowdown: [1, 0], arrowleft: [0, -1], arrowright: [0, 1] }[k]; if (m) { if (e.target.closest('#menu,#tools,#tree')) return; e.preventDefault(); return w.pick(w.sel.r1 + m[0], w.sel.c1 + m[1], e.shiftKey); }
    const a = { z: 'change', i: 'interp', t: 'trend', delete: 'orig', '+': 'more', '=': 'more', '-': 'less' }[k]; if (a) return run(a);
    if (/^[\d.,]$/.test(k) && entry.length < 6 && !showOri) { entry += k.replace('.', ','); w.paint(); } else if (k === 'backspace' && entry) { entry = entry.slice(0, -1); w.paint(); } else if (k === 'enter' && entry) { e.preventDefault(); const v = parseFloat(entry.replace(',', '.')); entry = ''; Number.isFinite(v) ? apply(() => v) : w.paint(); }
  });
  on(what => { if (what === 'project') { buildTree(); if (ready) { const list = wins.map(({ key, view, x, y, w, h, max }) => ({ key, view, x, y, w, h, max })); const s = ready; ready = false; while (wins.length) close(wins[0]); for (const { key, ...o } of list) if (key === 'hex') openHex(o).go(st.lay[0].head); else if (key === 'help') guide(o); else if (st.s.maps[key]) openMap(key, o.view, { ...o, quiet: true }); ready = s; hint(); } } if (ready) refresh(); });
}
export function startEditor() { startLayout(); ready = true; refresh(); hint(); }
