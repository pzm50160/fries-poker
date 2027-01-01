// 薯條百貨的規則：一層一種店，放著會賺，貨賣完要回來補（收錢就是補貨）；蓋樓、升級、幫客人、限時特賣、客人圖鑑。不碰畫面。時間都由外面給（毫秒）
import { GUESTS } from './guests.js';
const HOUR = 3600e3; export const MAX = 10, GOODS = 8, NEED = 3, STEP = 1.45;   // 每層最多 10 級；補一次貨賣 8 小時；樓下要 3 級才能蓋上面；每升一級價錢變 1.45 倍
// cost 蓋店多少錢、inc 每一級每小時賺多少、up 第一次升級多少錢（使用者 2027-01-02 看過表同意的；蓋樓速度試算在 tests/mall.test.mjs）
export const FLOORS = [
  { id: 'shop', n: '薯利商店', s: '便利商店', cost: 0, inc: 50, up: 800 }, { id: 'tea', n: '搖一搖茶飲', s: '飲料店', cost: 5000, inc: 90, up: 2000 }, { id: 'toy', n: '玩具樂園', s: '玩具店', cost: 18000, inc: 160, up: 5000 },
  { id: 'dine', n: '夢幻西餐廳', s: '西餐廳', cost: 50000, inc: 280, up: 12000 }, { id: 'film', n: '電影院', s: '看電影', cost: 120000, inc: 450, up: 25000 }, { id: 'wear', n: '潮流服飾', s: '服飾店', cost: 250000, inc: 650, up: 45000 },
  { id: 'game', n: '電玩樓', s: '打電動', cost: 450000, inc: 900, up: 75000 }, { id: 'cake', n: '甜點店', s: '吃甜點', cost: 750000, inc: 1200, up: 120000 }, { id: 'fish', n: '水族館', s: '看魚', cost: 1200000, inc: 1600, up: 180000 }, { id: 'view', n: '觀景台', s: '看風景', cost: 1800000, inc: 2100, up: 260000 }
];
const at = id => FLOORS.findIndex(f => f.id === id), floor = id => FLOORS[at(id)]; export const level = (s, id) => Math.min(MAX, s.mall.lv[id] || 0), floors = s => { const i = FLOORS.findIndex(f => !level(s, f.id)); return i < 0 ? FLOORS.length : i; };
export const open = (s, now) => { for (const f of FLOORS) if (level(s, f.id) && !s.mall.at[f.id]) s.mall.at[f.id] = now; };
export const income = (s, id) => id ? level(s, id) * floor(id).inc : FLOORS.reduce((a, f) => a + income(s, f.id), 0);
const past = (s, id, now) => Math.min(GOODS * HOUR, Math.max(0, now - s.mall.at[id])); export const stock = (s, id, now) => s.mall.at[id] ? 1 - past(s, id, now) / GOODS / HOUR : 1;   // stock：架上的貨還剩幾成
export const waiting = (s, id, now) => level(s, id) && s.mall.at[id] ? Math.floor(income(s, id) * past(s, id, now) / HOUR) : 0;
// 收錢兼補貨。還不到一塊錢就先不收；零頭的時間留著，不會因為一直點就少賺
export function collect(s, id, now) { const n = waiting(s, id, now); if (!n) return 0; const t = past(s, id, now), rest = t >= GOODS * HOUR ? 0 : Math.max(0, t - n / income(s, id) * HOUR); s.mall.at[id] = now - Math.floor(rest); s.mall.sum += n; s.coins += n; return n; }
export const price = (s, id) => { const n = level(s, id), f = floor(id); return n >= MAX ? 0 : n ? Math.round(f.up * STEP ** (n - 1) / 10) * 10 : f.cost; };
export const locked = (s, id) => { const i = at(id); return !level(s, id) && i > 0 && level(s, FLOORS[i - 1].id) < NEED; };
// 蓋樓或升級。先收再升，舊的時間照舊的價錢算
export function raise(s, id, now) { const p = price(s, id); if (!p || locked(s, id) || s.coins < p) return false; collect(s, id, now); s.coins -= p; if (!level(s, id)) s.mall.at[id] = now; s.mall.lv[id] = level(s, id) + 1; return true; }
// 店面的樣子：1～3 級、4～6 級、7～9 級、滿級，一次比一次漂亮
export const look = n => n >= MAX ? 3 : Math.floor((Math.max(1, n) - 1) / 3);

// 幫客人的忙：一次拿一點小費，一天最多 30 次（記在當天的紀錄裡，隔天自動重來）
export const TIP = { most: 30, part: .05, least: 20 }, tipLeft = s => Math.max(0, TIP.most - (s.day.c.tip || 0));
export function tip(s) { if (!tipLeft(s)) return 0; const n = Math.max(TIP.least, Math.round(income(s) * TIP.part)); s.day.c.tip = (s.day.c.tip || 0) + 1; s.coins += n; s.mall.sum += n; return n; }
// 限時特賣：每 4 小時一場、一場 60 秒，點到 40 個就全部賣光（大約一小時的收入再多兩成）
export const SALE = { gap: 4 * HOUR, secs: 60, full: 40, extra: .2, least: 400 }, saleWait = (s, now) => s.mall.sale ? Math.min(SALE.gap, Math.max(0, s.mall.sale + SALE.gap - now)) : 0;
export const startSale = (s, now) => { if (saleWait(s, now)) return false; s.mall.sale = now; return true; };
const earned = (s, n) => Math.round(Math.max(SALE.least, income(s)) * (Math.min(n, SALE.full) / SALE.full + (n >= SALE.full ? SALE.extra : 0)));
export const saleTap = (s, n) => { const c = earned(s, n) - earned(s, n - 1); s.coins += c; s.mall.sum += c; return c; };   // 這一場點到第 n 個，這一下拿多少（馬上進口袋，中途關掉也不會不見）

// 客人圖鑑：喜歡的店開了、等級夠了才會來；第一次打招呼就登記
export const comers = s => GUESTS.filter(g => level(s, g.fav) >= g.need), met = s => GUESTS.filter(g => s.mall.met[g.id]).length;
export const meet = (s, id) => { if (s.mall.met[id] || !GUESTS.some(g => g.id === id)) return false; s.mall.met[id] = 1; return true; };
export const ALBUM = [[10, 1000], [20, 2000], [30, 3000], [40, 4000], [50, 5000], [60, 6000], [70, 8000], [80, 10000], [90, 15000], [100, 30000]];   // 認識幾位、送多少金幣
export const gift = s => { const a = ALBUM[s.mall.paid]; return a && met(s) >= a[0] ? a[1] : 0; }, claim = s => { const n = gift(s); if (n) { s.mall.paid++; s.coins += n; } return n; };
