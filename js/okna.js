// Okna w obszarze roboczym i okna dialogowe.
import { clamp } from './stan.js';
export const $ = s => document.querySelector(s);
export const wins = []; let z = 1, area, changed = () => {};
export const initWins = (el, f) => { area = el; changed = f; new ResizeObserver(() => wins.forEach(place)).observe(el); };
export const small = () => matchMedia('(max-width:760px)').matches;
function place(w) {
  const W = area.clientWidth, H = area.clientHeight, max = w.max || small(); if (!W) return; w.el.classList.toggle('max', max);
  if (max) w.el.style.cssText = `z-index:${w.z}`; else { w.w = clamp(w.w, Math.min(260, W), W); w.h = clamp(w.h, Math.min(150, H), H); w.x = clamp(w.x, 60 - w.w, W - 60); w.y = clamp(w.y, 0, Math.max(0, H - 26)); w.el.style.cssText = `left:${w.x}px;top:${w.y}px;width:${w.w}px;height:${w.h}px;z-index:${w.z}`; }
}
export const active = () => wins.reduce((a, w) => !a || w.z > a.z ? w : a, null);
export function focus(w) { if (w && active() !== w) { w.z = ++z; place(w); } wins.forEach(o => o.el.classList.toggle('on', o === w)); changed(); }
export function close(w) { w.el.remove(); wins.splice(wins.indexOf(w), 1); w.ro.disconnect(); focus(active()); }
export function open(w) {
  const el = document.createElement('section'); el.className = 'win'; el.setAttribute('aria-label', w.title); Object.assign(w, { el, z: ++z });
  el.innerHTML = '<div class="tb"><span class="tt"></span><button class="wb" data-w="max" aria-label="Powiększ albo przywróć"><svg viewBox="0 0 10 10"><path d="M1 1h8v8H1zM1 2.5h8"/></svg></button><button class="wb x" data-w="x" aria-label="Zamknij okno"><svg viewBox="0 0 10 10"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7"/></svg></button></div><div class="body"></div><div class="grip"></div>';
  area.append(el); w.body = el.querySelector('.body'); el.querySelector('.tt').textContent = w.title; wins.push(w); place(w);
  el.addEventListener('pointerdown', () => focus(w), true); el.querySelector('[data-w=x]').onclick = () => close(w); const big = () => { w.max = !w.max; place(w); changed(); }; el.querySelector('[data-w=max]').onclick = big;
  const tb = el.querySelector('.tb'); tb.ondblclick = e => { if (!e.target.closest('button')) big(); };
  const drag = (h, f) => { let p = null; h.onpointerdown = e => { if (e.target.closest('button') || el.classList.contains('max')) return; p = { x: e.clientX, y: e.clientY, a: { ...w } }; h.setPointerCapture(e.pointerId); }; h.onpointermove = e => { if (p) { f(p.a, e.clientX - p.x, e.clientY - p.y); place(w); } }; h.onpointerup = h.onpointercancel = () => { if (p) { p = null; changed(); } }; };
  drag(tb, (a, dx, dy) => { w.x = a.x + dx; w.y = a.y + dy; }); drag(el.querySelector('.grip'), (a, dx, dy) => { w.w = a.w + dx; w.h = a.h + dy; });
  w.build(); w.ro = new ResizeObserver(() => w.paint()); w.ro.observe(w.body); focus(w); return w;
}
export function cascade() { wins.slice().sort((a, b) => a.z - b.z).forEach((w, i) => { w.max = false; w.x = 14 + i * 26; w.y = 10 + i * 26; w.w = Math.min(760, area.clientWidth * .75); w.h = Math.min(400, area.clientHeight * .7); place(w); }); changed(); }
export function tile() { const n = wins.length, c = Math.ceil(Math.sqrt(n)), r = Math.ceil(n / c), W = area.clientWidth, H = area.clientHeight; wins.forEach((w, i) => { const row = Math.floor(i / c), k = row === r - 1 ? n - c * (r - 1) : c; w.max = false; w.w = W / k; w.h = H / r; w.x = (i % c) * w.w; w.y = row * w.h; place(w); }); changed(); }
/** Okno dialogowe. Zwraca wartość wciśniętego przycisku albo ''. */
export function dialog(title, html, buttons, ready) {
  if ($('dialog')) return Promise.resolve(['', {}]);
  return new Promise(res => { const d = document.createElement('dialog'); d.innerHTML = `<form method="dialog"><div class="tb"><span class="tt">${title}</span><button class="wb x" value="" formnovalidate aria-label="Zamknij"><svg viewBox="0 0 10 10"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7"/></svg></button></div><div class="db">${html}</div><div class="bb">${buttons.map(([v, t], i) => `<button class="btn${i ? '' : ' def'}" value="${v}">${t}</button>`).join('')}</div></form>`;
    document.body.append(d); let end = false; const form = d.querySelector('form'), done = v => { if (end) return; end = true; const o = Object.fromEntries(new FormData(form)); d.close(); d.remove(); res([v, o]); };
    form.onsubmit = e => { e.preventDefault(); done(e.submitter?.value || ''); }; d.onclose = () => done('');
    d.querySelector('form').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); d.querySelector('.def').click(); } });
    d.showModal(); (d.querySelector('.db input:not([type=radio]),.db [autofocus]') || d.querySelector('.def'))?.focus(); ready?.(d); });
}
