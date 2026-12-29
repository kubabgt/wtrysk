// Samouczek: podświetla kolejne miejsca i czeka, aż zrobisz krok sam albo poprosisz o wyręczenie.
import { HW0 } from './model.js';
import { META } from './mapy.js';
import { st, on, copy, equal, keep, openProject, pending, store, recall, pl } from './stan.js';
import { $, active, dialog, small } from './okna.js';
import { act, pct, openMap, suggest, flashDialog } from './edytor.js';
import { start, lastTest } from './hamownia.js';

let show, i = -1, tests = 0, timer = 0, aim = null, shown = '';
const seen = e => !!e && e.getClientRects().length > 0 && e.getBoundingClientRect().width > 0, tool = k => $(`#tools [data-a=${k}]`), up = (k, p) => { const a = st.s.maps[k], o = st.ori[k], f = v => k === 'boost' || k === 'svbl' ? v - 1000 : v; return f(a.at(-1).at(-1)) >= f(o.at(-1).at(-1)) * (1 + p / 125) && f(a[0][0]) > f(o[0][0]); };
const list = k => { const t = $(`#tree [data-k=${k}]`); return seen(t) ? [t, `Kliknij mapę <b>${META[k].n}</b> na liście.`] : [tool('tree'), 'Otwórz listę map tą ikoną.']; };
const whole = w => { const s = w.sel, n = w.cells.length - 1, m = w.cells[0].length - 1; return Math.abs(s.r1 - s.r0) === n && Math.abs(s.c1 - s.c0) === m; };
/** Krok „podnieś całą mapę o p procent”: otwórz, zaznacz, zmień. */
const bump = (k, p, why) => ({ app: 'ed', done: () => up(k, p), at: () => { const w = active(); suggest.v = p; if (w?.key !== k) { const [e, t] = list(k); return [e, `${why} ${t}`]; } if (!whole(w)) return [[...document.querySelectorAll('.mi')].find(b => b.textContent === 'Zaznaczenie'), 'Zaznacz wszystkie pola: menu <b>Zaznaczenie</b>, potem <b>Cała mapa</b>. Na klawiaturze Ctrl+A.']; return [tool('change'), `Kliknij ołówek. W oknie jest już wpisane <b>${p}%</b>, wystarczy OK.`]; }, run: () => { openMap(k); act.all(); pct(p); } });
const STEPS = [
  { app: 'dyno', at: () => [$('#start'), 'Zaczynamy od zmierzenia serii, żeby było z czym porównać. Wciśnij <b>Start</b> i patrz na auto oraz wyświetlacze.'], done: () => tests > 0, run: start },
  { app: 'dyno', at: () => [$('[data-tab=log]'), 'To jest seria: moment, moc i straty. Teraz sprawdź, co ją ogranicza. Otwórz <b>Log</b>.'], done: () => !$('#log').hidden, run: () => $('[data-tab=log]').click() },
  { app: 'dyno', at: () => [$('.tabs2'), 'Spójrz na kolumnę <b>Ogranicza</b>. Wszędzie jest limiter momentu, więc od niego zaczniesz. Lambda poniżej 1,16 oznaczałaby dym.'], next: 'Dalej' },
  bump('tl', 20, 'Limiter momentu trzyma dawkę.'), bump('wish', 20, 'Kierowca musi też móc poprosić o więcej.'), bump('boost', 20, 'Więcej paliwa potrzebuje więcej powietrza.'), bump('svbl', 20, 'SVBL ucina doładowanie, więc podnieś go tak samo.'), bump('smoke', 10, 'Powietrza przybyło, można trochę odpuścić limiter dymu.'),
  { app: 'ed', done: () => st.s.maps.dur[8][8] > st.ori.dur[8][8] * 1.2, at: () => { const w = active(); if (w?.key !== 'dur') { const [e, t] = list('dur'); return [e, `Seria nie zna większych dawek i trzyma stały czas wtrysku. ${t}`]; } const b = w.sel, r = Math.min(b.r0, b.r1), n = Math.abs(b.r1 - b.r0), c = Math.abs(b.c1 - b.c0); if (w.view !== 'text') return [w.el.querySelector('[data-v=text]'), 'Przełącz mapę na widok <b>Tekst</b>.']; if (r !== 5 || n !== 3 || c !== 9) return [w.cells[5][0], small() ? 'Stuknij pole w wierszu <b>55</b>, włącz ikonę <b>Zaznacz zakres</b> i stuknij ostatnie pole w wierszu 85.' : 'Przeciągnij od tego pola do prawego dolnego rogu, żeby zaznaczyć wiersze <b>55, 65, 75 i 85</b>.']; return [tool('trend'), 'Kliknij <b>Przedłuż trend</b>. Program dociągnie wartości z wierszy powyżej.']; }, run: () => { const w = openMap('dur'); w.setView('text'); w.pick(5, 0); w.pick(8, 9, true); act.trend(); } },
  { app: 'ed', at: () => [tool('flash'), 'Mapy są gotowe, ale auto jeszcze o nich nie wie. <b>Zapisz do sterownika</b>.'], done: () => !pending(), run: flashDialog },
  { app: 'dyno', at: () => [$('#start'), 'Czas na pomiar po zmianach. Wciśnij <b>Start</b>.'], done: () => tests > 1, run: start },
  { app: 'dyno', at: () => { const t = lastTest(); return [$('.tabs2'), t ? `Wyszło <b>${pl(t.s.hp.hp)} KM i ${pl(t.s.nm.nm)} Nm</b>, seria miała ${st.e.hp} KM i ${st.e.nm} Nm. Kolejne wyzwania są w zakładce <b>Zadania</b>. Auto możesz obracać myszką albo palcem.` : '']; }, next: 'Zakończ' },
];
const bubble = (html, btn) => { const k = html + btn; if (k === shown) return; shown = k; $('#ctext').innerHTML = html; $('#cbtn').innerHTML = btn; };
function place(e) {
  const c = $('#coach'), h = $('#halo'), W = innerWidth, H = innerHeight; if (!e) { h.hidden = true; c.style.left = Math.max(8, (W - c.offsetWidth) / 2) + 'px'; c.style.top = Math.max(8, (H - c.offsetHeight) / 2) + 'px'; return; }
  if (e !== aim) { aim = e; e.scrollIntoView({ block: 'nearest', inline: 'center' }); } const r = e.getBoundingClientRect(), w = c.offsetWidth, t = c.offsetHeight; h.hidden = false; Object.assign(h.style, { left: r.left - 5 + 'px', top: r.top - 5 + 'px', width: r.width + 10 + 'px', height: r.height + 10 + 'px' });
  const x = Math.min(W - w - 8, Math.max(8, r.left + r.width / 2 - w / 2)), y = r.bottom + 14 + t < H && !(e.matches('.tabs2') && r.top - 14 - t > 0) ? r.bottom + 14 : r.top - 14 - t; Object.assign(c.style, { left: x + 'px', top: Math.max(8, y) + 'px' });
}
function tick() {
  if (i < 0) return; const s = STEPS[i]; if (s.done?.()) { i++; aim = null; suggest.v = null; if (i >= STEPS.length) return stop(); return tick(); }
  const hide = !!$('dialog') || $('#start').disabled || !!$('.mi[aria-expanded=true]'); $('#coach').hidden = hide; if (hide) { $('#halo').hidden = true; return; }
  const here = $('#dy').hidden ? 'ed' : 'dyno', [e, t] = here === s.app ? s.at() : [$(s.app === 'ed' ? '#t-ed' : '#t-dy'), `Przejdź do programu <b>${s.app === 'ed' ? 'Edytor map' : 'Hamownia'}</b>.`];
  bubble(`<small>Krok ${i + 1} z ${STEPS.length}</small><p>${t}</p>`, `${here === s.app && s.next ? `<button class="btn def" data-c="next">${s.next}</button>` : '<button class="btn" data-c="run">Zrób to za mnie</button>'}${s.next === 'Zakończ' ? '' : '<button class="btn" data-c="stop">Przerwij</button>'}`); place(e);
}
function stop() { i = -1; suggest.v = null; clearInterval(timer); $('#coach').hidden = $('#halo').hidden = true; shown = ''; aim = null; }
export async function tutorial() {
  if ($('#start').disabled) return; stop(); store('samouczek', 1); const old = recall('asz'), o = st.id === 'asz' ? st.ori : null, touched = old && (o ? !equal(old.maps, o) || !equal(old.ecu, o) : !!old.ver);
  if (touched) { const [v] = await dialog('Samouczek', '<p>Samouczek pracuje na 1.9 TDI 130 i zaczyna od oryginalnych map.</p><p>Masz już swoje zmiany w tym silniku. Zostaną zastąpione. Jeśli chcesz je zachować, najpierw wyeksportuj plik .bin.</p>', [['ok', 'Zacznij'], ['', 'Anuluj']]); if (v !== 'ok') return; }
  if (st.id !== 'asz') openProject('asz'); st.s.maps = copy(st.ori); st.s.ecu = copy(st.ori); st.s.hw = { ...HW0 }; keep(); openProject('asz'); $('[data-tab=res]').click(); tests = 0; i = 0; timer = setInterval(tick, 200); tick();
}
export function initTutorial(f) {
  show = f; on(w => { if (w === 'test') tests++; else if (w === 'project' && i > 0 && st.id !== 'asz') stop(); });
  $('#coach').onclick = e => { const k = e.target.dataset.c; if (k === 'start') tutorial(); else if (k === 'stop') { store('samouczek', 1); stop(); } else if (k === 'next') { i++; aim = null; i >= STEPS.length ? stop() : tick(); } else if (k === 'run') { const s = STEPS[i]; if (($('#dy').hidden ? 'ed' : 'dyno') !== s.app) show(s.app); else s.run(); tick(); } };
  $('#t-tut').onclick = tutorial; addEventListener('resize', () => i >= 0 && tick());
  if (!recall('samouczek')) { $('#coach').hidden = false; bubble('<p><b>Pierwszy raz?</b> Samouczek przeprowadzi Cię przez całą robotę: pomiar serii, zmianę map, zapis do sterownika i drugi pomiar.</p>', '<button class="btn def" data-c="start">Zacznij samouczek</button><button class="btn" data-c="stop">Nie teraz</button>'); place(null); }
}
