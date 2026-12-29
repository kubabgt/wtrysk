// Pomiar na rolkach: czas rozpędzania, moc na kołach i straty z wybiegu.
import { factory } from './model.js';
export const KMH = .037; // km/h na 1 obr./min na czwartym biegu
/** Moc strat w układzie napędowym i na rolkach [KM]. */
export const loss = (e, rpm) => { const v = rpm * KMH; return (.06 * v + 4e-6 * v ** 3) * (.75 + e.nm / 1250); };
/** Dokłada do punktów czas, prędkość, straty i moc na kołach. Seria rozpędza się w 6,5 s. */
export function measure(e, pts) {
  const net = (nm, rpm) => Math.max(5, nm - loss(e, rpm) * 7023.5 / rpm); let base = 0; for (let r = 1200; r < 4500; r += 75) base += 75 / net(factory(e, r), r);
  let t = 0; return pts.map((p, i) => { if (i) t += (p.rpm - pts[i - 1].rpm) / net((p.nm + pts[i - 1].nm) / 2, p.rpm) * 6.5 / base; const l = loss(e, p.rpm); return { ...p, t, kmh: p.rpm * KMH, loss: l, wheel: Math.max(0, p.hp - l) }; });
}
export function summary(pts) {
  const best = k => pts.reduce((a, p) => p[k] > a[k] ? p : a), avg = k => pts.reduce((a, p) => a + p[k], 0) / pts.length;
  return { hp: best('hp'), nm: best('nm'), wheel: best('wheel'), rpm: pts.at(-1).rpm, avgHp: avg('hp'), avgNm: avg('nm'), time: pts.at(-1).t };
}
