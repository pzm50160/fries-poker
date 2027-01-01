// 玩家的存檔：金幣（虛擬的，沒有任何真錢）、等級、戰績、任務、簽到、設定。只存在這支手機裡
import { CAPS } from './rules.js';
export const KEY = 'paizhuo-save', RELIEF = { to: 3000, times: 3 }, SIGN = [500, 800, 1200, 1600, 2000, 3000, 6000];
export const TASKS = [
  { id: 'play', n: '玩 5 局', ev: 'play', goal: 5, coin: 800 }, { id: 'win', n: '贏 2 局', ev: 'win', goal: 2, coin: 1000 }, { id: 'five', n: '出 3 次五張牌型', ev: 'five', goal: 3, coin: 800 }, { id: 'bomb', n: '出一次鐵支或同花順', ev: 'bomb', goal: 1, coin: 1500 }, { id: 'chain', n: '接成 2 條龍', ev: 'chain', goal: 2, coin: 1000 }, { id: 'off', n: '接龍脫手一次', ev: 'off', goal: 1, coin: 1500 }, { id: 'toss', n: '牌桌上送 2 次東西', ev: 'toss', goal: 2, coin: 400 }, { id: 'serve', n: '薯條店出餐給 5 位客人', ev: 'serve', goal: 5, coin: 500 }, { id: 'push', n: '推幣機投 20 枚', ev: 'push', goal: 20, coin: 600 },
  { id: 'god', n: '薯條財神轉 20 次', ev: 'god', goal: 20, coin: 300 }, { id: 'tile', n: '薯條麻將玩 15 局', ev: 'tile', goal: 15, coin: 300 }, { id: 'mary', n: '小瑪莉轉 15 次', ev: 'mary', goal: 15, coin: 300 }
];
const TITLES = [[1, '練習生'], [3, '牌桌新秀'], [5, '人氣牌友'], [8, '接牌高手'], [11, '牌壇主角'], [15, '金牌大咖'], [20, '一代牌王'], [26, '傳奇巨星']];
export const level = xp => { const n = Math.floor(Math.sqrt(xp / 20)) + 1, a = 20 * (n - 1) ** 2, b = 20 * n ** 2; return { n, at: (xp - a) / (b - a), left: b - xp, t: TITLES.findLast(x => x[0] <= n)[1] }; };
const stat = () => ({ n: 0, w: 0, run: 0, best: 0, max: 0 });
export const fresh = () => ({ v: 1, name: '', star: 'xiaomi', coins: 10000, xp: 0, st: { big2: stat(), sev: stat() }, day: { d: '', c: {}, got: [], help: 0 }, sign: { d: '', n: 0 }, own: { back: ['red'], scene: ['auto'], wear: ['none'], frame: ['none'] }, use: { back: 'red', scene: 'auto', wear: 'none', frame: 'none' }, stall: { up: { fry: 1, sign: 0, seat: 0, crew: 0, van: 0, ice: 0 }, at: 0, sum: 0, hour: 0, met: 0, day: 1, star: '', x2: { from: 0, to: 0 }, bag: { wait: 0, flash: 0, rich: 0, mate: 0, buzz: 0, ship: 0, feast: 0, night: 0 } }, week: { d: '', won: 0, n: 0 }, toys: { got: {}, paid: 0 }, push: { n: 0, card: {}, album: 0, kit: { guard: 0, push: 0, twice: 0 } }, mall: { lv: { shop: 1, tea: 0, toy: 0, dine: 0, film: 0, wear: 0, game: 0, cake: 0, fish: 0, view: 0 }, at: { shop: 0, tea: 0, toy: 0, dine: 0, film: 0, wear: 0, game: 0, cake: 0, fish: 0, view: 0 }, sum: 0, sale: 0, met: {}, paid: 0 }, set: { voice: .9, sfx: .8, music: .45, secs: 20, speed: 1, auto: 1, memo: 1, news: 1 }, last: { k: 'big2', room: 0, rule: 'home', swap: 0, cap: CAPS[0], again: 0 }, seen: {} });
const fill = (a, b) => { for (const k in a) { if (b?.[k] === undefined || b[k] === null) continue; if (Array.isArray(a[k])) { if (Array.isArray(b[k])) a[k] = b[k]; } else if (typeof a[k] === 'object') { if (typeof b[k] === 'object') Object.keys(a[k]).length ? fill(a[k], b[k]) : a[k] = b[k]; } else if (typeof b[k] === typeof a[k] && (typeof b[k] !== 'number' || Number.isFinite(b[k]))) a[k] = b[k]; } return a; };
export const revive = t => { try { const s = fill(fresh(), JSON.parse(t)); if (!CAPS.includes(s.last.cap)) s.last.cap = CAPS[0]; return s; } catch { return fresh(); } };
export const load = () => { try { return revive(localStorage.getItem(KEY)); } catch { return fresh(); } };
export const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 不能存就只玩這一次 */ } };
// 打到一半的牌局：關掉再打開可以接著打。存壞了就當作沒有
const GAME = KEY + '-game';
export const reviveGame = t => { try { const g = JSON.parse(t), s = g.s, all = [...s.hands.flat(), ...s.log.flatMap(x => x.c)]; return ['big2', 'sev'].includes(s.k) && s.hands.length === 4 && g.seats.length === 4 && all.length === 52 && new Set(all).size === 52 && all.every(c => c >= 0 && c < 52) ? g : null; } catch { return null; } };
export const loadGame = () => { try { return reviveGame(localStorage.getItem(GAME)); } catch { return null; } };
export const keepGame = g => { try { g ? localStorage.setItem(GAME, JSON.stringify(g)) : localStorage.removeItem(GAME); } catch { /* 不能存就只玩這一次 */ } };
// 連線用：這支手機的代號（隨機的，認得出是同一個人回來），和剛才坐在哪個房間（六小時內）
const pocket = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* 不能存就算了 */ } } }; let mineId = '';
export const myId = () => { if (!mineId) { mineId = pocket.get(KEY + '-id') || [...crypto.getRandomValues(new Uint8Array(12))].map(x => (x % 36).toString(36)).join(''); pocket.set(KEY + '-id', mineId); } return mineId; };
export const keepSeat = code => pocket.set(KEY + '-seat', code && { code, t: Date.now() }), loadSeat = () => { const s = pocket.get(KEY + '-seat'); return s && Date.now() - s.t < 6 * 3600e3 ? s.code : null; };
export const date = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const next = d => { const [y, m, x] = d.split('-').map(Number); return date(new Date(y, m - 1, x + 1)); };
export const today = (s, d = date()) => { if (s.day.d !== d) s.day = { d, c: {}, got: [], help: 0 }; return s; };
export const count = (s, ev, n = 1) => { s.day.c[ev] = (s.day.c[ev] || 0) + n; };
export const taskAt = (s, t) => Math.min(t.goal, s.day.c[t.ev] || 0), ready = s => TASKS.filter(t => taskAt(s, t) >= t.goal && !s.day.got.includes(t.id));
export const claim = (s, id) => { const t = ready(s).find(x => x.id === id); if (!t) return 0; s.day.got.push(id); s.coins += t.coin; return t.coin; };
export const canSign = s => s.sign.d !== s.day.d, signDay = s => s.sign.d && (s.sign.d === s.day.d || next(s.sign.d) === s.day.d) ? s.sign.n % SIGN.length : 0;
export const sign = s => { if (!canSign(s)) return 0; const i = signDay(s), c = SIGN[i]; s.sign = { d: s.day.d, n: i + 1 }; s.coins += c; return c; };
export const relief = s => { if (s.coins >= RELIEF.to || s.day.help >= RELIEF.times) return 0; const c = RELIEF.to - s.coins; s.coins = RELIEF.to; s.day.help++; return c; };
// 這週贏的金幣，好友排行榜用。大家都用台灣時間的週一重新算，跟 db/pot.sql 一樣
export const monday = (t = Date.now()) => { const d = new Date(t + 8 * 3600e3); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };
export const record = (s, k, d, now) => { const m = monday(now); if (s.week.d !== m) s.week = { d: m, won: 0, n: 0 }; s.week.n++; if (d > 0) s.week.won += d; const t = s.st[k]; t.n++; if (d > 0) { t.w++; t.run++; t.best = Math.max(t.best, t.run); t.max = Math.max(t.max, d); } else t.run = 0; };
export const buy = (s, kind, x) => { if (!s.own[kind].includes(x.id)) { if (s.coins < x.p) return false; s.coins -= x.p; s.own[kind].push(x.id); } s.use[kind] = x.id; return true; };
// 把輸贏換成金幣：輸家最多賠光
export const pay = (tot, coins, base) => { const d = tot.map((t, i) => t < 0 ? -Math.min(-t * base, coins[i]) || 0 : 0), w = tot.findIndex(t => t > 0); if (w >= 0) d[w] = -d.reduce((a, b) => a + b, 0) || 0; return { d, broke: d.map((x, i) => x < 0 && coins[i] + x <= 0) }; };
