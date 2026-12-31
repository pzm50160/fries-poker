// 薯條店「開店」闖關的規則：炸、加醬、倒可樂、出餐。不碰畫面。時間都是秒，亂數由外面給。離線收入和設備價錢在 stall.js
import { income } from './stall.js';
// day：第幾天開始賣；pay：一份多少錢；t：炸多久
export const FRY = [{ id: 'thin', n: '經典薯條', day: 1, pay: 10, t: 4.2 }, { id: 'wave', n: '波浪薯條', day: 3, pay: 13, t: 5 }, { id: 'sweet', n: '地瓜薯條', day: 6, pay: 16, t: 5.8 }];
export const TOP = [{ id: 'ketchup', n: '番茄醬', day: 1, pay: 3 }, { id: 'cheese', n: '起司', day: 2, pay: 4 }, { id: 'nori', n: '海苔粉', day: 4, pay: 4 }, { id: 'chili', n: '辣椒粉', day: 8, pay: 5 }], COLA = { id: 'cola', n: '可樂', day: 5, pay: 8 };
export const DAYS = 30, LEN = 75, LATE = 15, HOT = 5, FEVER = 8, BOX = 4, STAR = [.28, .66, 1];   // 30 天、一天 75 秒、打烊後再等 15 秒；連續 5 位進入狂熱 8 秒；STAR：幾成拿一、二、三顆星
export const menu = d => [...FRY, ...TOP, COLA].filter(x => x.day <= d), news = d => menu(d).find(x => x.day === d && d > 1);
// 特別的日子：第五天的倍數有美食家（點得多、錢也多）、下班人潮、下雨天
export const theme = d => d % 5 === 0 ? 'vip' : d > 6 && d % 5 === 2 ? 'rush' : d > 6 && d % 5 === 4 ? 'rain' : ''; export const THEME = { vip: ['美食家來了', '戴皇冠的付 2.5 倍'], rush: ['下班人潮', '中間那段客人會一直來'], rain: ['下雨天', '客人少，小費加倍'] };
const by = (l, id) => l.find(x => x.id === id), up = (k, id) => k.up[id] || 0;
export const cook = (k, f) => by(FRY, f).t, gold = k => 3.4 + .3 * up(k, 'fry') - Math.min(1.2, k.d * .04), DARK = 2.4, pour = k => 2.6 - .13 * up(k, 'ice'), patience = k => (25 + .8 * up(k, 'seat')) * Math.max(.8, 1 - k.d * .008) * (k.theme === 'rain' ? 1.3 : 1), rest = k => 26 - 1.8 * up(k, 'crew');
export const goal = d => { const g = d < 6 ? [0, 380, 410, 500, 520, 600][d] : 600 + (d - 5) * 7; return STAR.map(s => Math.round(g * s / 5) * 5); };
export function day(d, ups, rnd) { const n = Math.min(DAYS, d), k = { d: n, up: ups, rnd, t: 0, over: false, theme: theme(n), pan: Array(2 + (ups.fry >= 4) + (ups.fry >= 8)).fill(null), box: Array(BOX).fill(null), sel: 0, cup: 0, cups: 2 + (ups.ice >= 3) + (ups.ice >= 7), pouring: 0, guest: Array(3 + (ups.seat >= 5)).fill(null), next: .8, van: ups.van > 0, vip: 0, crew: 0, combo: 0, best: 0, heat: 0, fever: 0, pts: 0, served: 0, lost: 0, perfect: 0, burnt: 0 }; return k; }
const pickOne = (k, l) => l[Math.floor(k.rnd() * l.length)];
function order(k, n) { const F = FRY.filter(x => x.day <= k.d), t = TOP.filter(x => x.day <= k.d), l = Array.from({ length: n }, () => ({ f: pickOne(k, F).id, t: k.rnd() < (k.d < 3 ? .34 : .15) ? '' : pickOne(k, t).id, ok: false })); if (k.d === COLA.day && !k.served && !k.lost || k.d >= COLA.day && k.rnd() < .4) l.push({ d: 1, ok: false }); return l; }
function come(k, ids) {
  const free = k.guest.findIndex(g => !g); if (free < 0) return null; let n = 1 + (k.d > 2 && k.rnd() < Math.min(.4, (k.d - 2) * .035)), x = 1, all = patience(k), big = false, vip = false;
  if (k.van && k.t > LEN * .35) { k.van = false; big = true; n = 3; x = 2; all *= 1.7; } else if (k.theme === 'vip' && k.vip < 2 && k.t > LEN * (.2 + k.vip * .4)) { k.vip++; vip = true; n = 2 + (k.d > 9); x = 2.5; all *= 1.25; }
  const used = k.guest.filter(Boolean).map(g => g.id), l = ids.filter(i => !used.includes(i)), g = { id: pickOne(k, l.length ? l : ids), order: order(k, n), left: all, all, x, big, vip }; k.guest[free] = g; return { e: 'come', i: free, g };
}
// 時間往前：油鍋、飲料、客人的耐心。ids 是會來的客人
export function step(k, dt, ids = ['jing', 'fubo', 'lian', 'fengjie', 'weiwei', 'xiaomi', 'dabing', 'laoke', 'aluo', 'tai']) {
  const out = []; if (k.over) return out; k.t += dt; if (k.fever > 0) { k.fever -= dt; if (k.fever <= 0) { k.fever = 0; out.push({ e: 'cool' }); } } const hot = k.fever > 0 ? 1.8 : 1; if (k.crew > 0) k.crew -= dt;
  k.pan.forEach((p, i) => { if (!p) return; const c = cook(k, p.f), g = c + gold(k), was = p.t; p.t += dt * (p.t < c ? hot : k.fever > 0 ? .5 : 1); if (was < c && p.t >= c) out.push({ e: 'gold', i }); if (was < g && p.t >= g) { out.push({ e: 'dark', i }); } if (up(k, 'crew') && k.crew <= 0 && p.t > g - .5 && p.t < g) { const b = k.box.indexOf(null); if (b >= 0) { k.box[b] = { f: p.f, t: '', q: 2 }; k.pan[i] = null; k.crew = rest(k); out.push({ e: 'help', i, b, f: p.f }); return; } } if (was < g + DARK && p.t >= g + DARK) { k.burnt++; out.push({ e: 'smoke', i }); } });
  if (k.pouring > 0) { k.pouring -= dt; if (k.pouring <= 0) { k.pouring = 0; k.cup++; out.push({ e: 'full' }); } }
  k.guest.forEach((g, i) => { if (!g || k.fever > 0) return; g.left -= dt; if (g.left <= 0) { k.guest[i] = null; k.combo = 0; k.heat = 0; k.lost++; out.push({ e: 'angry', i, g }); } });
  const none = k.guest.every(g => !g); if (k.t < LEN) { k.next -= dt; if (none) k.next = Math.min(k.next, 1.6); if (k.next <= 0) { const e = come(k, ids); if (e) { out.push(e); const mid = k.t > LEN / 3 && k.t < LEN * 2 / 3; k.next = Math.max(3.8, 5.3 - k.d * .05) * (1 - up(k, 'sign') * .025) * (k.theme === 'rush' && mid ? .5 : k.theme === 'rain' ? 1.2 : 1) * (.8 + k.rnd() * .4); } else k.next = .3; } } else if (none || k.t >= LEN + LATE) { k.over = true; out.push({ e: 'over' }); }
  return out;
}
const no = why => [{ e: 'no', why }];
export function act(k, a) {
  if (k.over) return [];
  if (a.k === 'raw') { const i = k.pan.indexOf(null), f = by(FRY, a.f); if (!f || f.day > k.d) return no(''); if (i < 0) return no('炸鍋滿了'); k.pan[i] = { f: a.f, t: 0 }; return [{ e: 'drop', i, f: a.f }]; }
  if (a.k === 'lift') { const p = k.pan[a.i]; if (!p) return no(''); const c = cook(k, p.f), g = c + gold(k); if (p.t < c) return [{ e: 'raw', i: a.i }]; if (p.t >= g + DARK) { k.pan[a.i] = null; return [{ e: 'burnt', i: a.i }]; } const b = k.box.indexOf(null); if (b < 0) return no('盒子滿了'); const q = p.t < g ? 2 : 1; k.pan[a.i] = null; k.box[b] = { f: p.f, t: '', q }; if (q === 2) k.perfect++; if (!k.box[k.sel] || k.box[k.sel].t) k.sel = b; return [{ e: 'lift', i: a.i, b, q, f: p.f }]; }
  if (a.k === 'pick') { if (!k.box[a.i]) return no(''); k.sel = a.i; return [{ e: 'pick', i: a.i }]; }
  if (a.k === 'top') { const t = by(TOP, a.t); if (!t || t.day > k.d) return no(''); let i = k.sel; if (!k.box[i] || k.box[i].t) i = k.box.findIndex(b => b && !b.t); if (i < 0) return no(k.box.some(Boolean) ? '都加過醬了' : '先炸薯條'); k.box[i].t = a.t; k.sel = Math.max(0, k.box.findIndex(b => b && !b.t)); return [{ e: 'top', i, t: a.t }]; }
  if (a.k === 'trash') { const i = k.sel; if (!k.box[i]) return no('先點一盒再丟'); k.box[i] = null; k.sel = Math.max(0, k.box.findIndex(b => b && !b.t)); return [{ e: 'trash', i }]; }
  if (a.k === 'pour') { if (k.d < COLA.day) return no(''); if (k.pouring > 0) return no(''); if (k.cup >= k.cups) return no('可樂放滿了'); k.pouring = pour(k); return [{ e: 'pour' }]; }
  if (a.k !== 'give') return []; const g = k.guest[a.i]; if (!g) return no(''); const got = []; let pay = 0;
  for (const o of g.order) { if (o.ok) continue; if (o.d) { if (k.cup > 0) { k.cup--; o.ok = true; o.v = COLA.pay; got.push({ d: 1 }); } continue; } let b = -1; k.box.forEach((x, i) => { if (x && x.f === o.f && x.t === o.t && (b < 0 || x.q > k.box[b].q)) b = i; }); if (b < 0) continue; o.ok = true; o.v = (by(FRY, o.f).pay + (o.t ? by(TOP, o.t).pay : 0)) * (k.box[b].q === 2 ? 1.3 : .8); got.push({ b, f: o.f, t: o.t }); k.box[b] = null; }
  if (!got.length) { g.left = Math.max(.5, g.left - 1.5); return [{ e: 'no', why: '他要的不是這個', i: a.i }]; } if (!k.box[k.sel]) k.sel = Math.max(0, k.box.findIndex(b => b && !b.t));
  const out = [{ e: 'give', i: a.i, got }]; if (!g.order.every(o => o.ok)) return out;
  k.combo++; k.best = Math.max(k.best, k.combo); k.served++; pay = g.order.reduce((s, o) => s + o.v, 0) * g.x; const tip = pay * .5 * (g.left / g.all) * (k.theme === 'rain' ? 2 : 1), v = Math.round((pay + tip) * (1 + Math.min(.5, (k.combo - 1) * .05)) * (k.fever > 0 ? 1.5 : 1)); k.pts += v; k.guest[a.i] = null; out.push({ e: 'paid', i: a.i, v, g, fast: g.left / g.all > .6 }); if (!(k.fever > 0) && ++k.heat >= HOT) { k.heat = 0; k.fever = FEVER; out.push({ e: 'fever' }); } return out;
}
// 下一步做什麼最好：第一天教學的手指、測試裡的店員都用它
export function advise(k) {
  const need = k.guest.map((g, i) => ({ g, i })).filter(x => x.g).sort((a, b) => a.g.left - b.g.left), box = k.box.map((b, i) => b && { ...b, i }).filter(Boolean), pans = k.pan.map((p, i) => p && { ...p, i }).filter(Boolean); let cups = k.cup, wantCup = 0; const use = [], act = [], raw = [];
  for (const { g, i } of need) for (const o of g.order) { if (o.ok) continue; if (o.d) { if (cups > 0) { cups--; act.push([0, { k: 'give', i }]); } else wantCup++; continue; } const full = box.find(b => !b.used && b.f === o.f && b.t === o.t); if (full) { full.used = 1; act.push([0, { k: 'give', i }]); continue; } const bare = box.find(b => !b.used && b.f === o.f && !b.t); if (bare) { bare.used = 1; act.push([2, k.sel === bare.i ? { k: 'top', t: o.t } : { k: 'pick', i: bare.i }]); continue; } const p = pans.find(p => !p.used && p.f === o.f && p.t < cook(k, p.f) + gold(k) + DARK); if (p) { p.used = 1; continue; } raw.push({ k: 'raw', f: o.f }); }
  for (const p of pans) if (p.t >= cook(k, p.f)) act.push([p.t >= cook(k, p.f) + gold(k) + DARK || k.box.includes(null) ? 1 : 9, { k: 'lift', i: p.i }]); const junk = box.find(b => !b.used); if (!k.box.includes(null) && junk) act.push([3, k.sel === junk.i ? { k: 'trash' } : { k: 'pick', i: junk.i }]);
  if (wantCup > (k.pouring > 0 ? 1 : 0) && !k.pouring && k.cup < k.cups) act.push([4, { k: 'pour' }]); if (raw.length && k.pan.includes(null)) act.push([5, raw[0]]); act.sort((a, b) => a[0] - b[0]); return act[0] && act[0][0] < 9 ? act[0][1] : null;
}
export const stars = k => goal(k.d).filter(g => k.pts >= g).length, prize = d => 60 + 40 * Math.min(20, d), rate = s => 1 + income(s) / 20000;   // prize：第一次拿到的每顆星送多少金幣
// 打烊結帳：工錢＋星星獎，有星星才能去下一天
export function finish(s, k) { const n = stars(k), l = s.stall, i = k.d - 1, was = +(l.star[i] || 0), coins = Math.round(k.pts * rate(s)), bonus = Math.max(0, n - was) * prize(k.d); if (n > was) l.star = l.star.padEnd(i, '0').slice(0, i) + n + l.star.slice(i + 1); if (n && l.day === k.d) l.day = Math.min(DAYS, k.d + 1); s.coins += coins + bonus; return { stars: n, was, coins, bonus, next: n > 0 }; }
