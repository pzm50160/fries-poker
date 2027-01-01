// 薯條店的規則：花金幣升級設備，店會自己賺錢，要回來收。不碰畫面。時間都由外面給（毫秒）
const HOUR = 3600e3; export const MAX = 10, OPEN = 4;   // 每樣最多 10 級；冰箱沒升級可以放 4 小時的收入
// c0：第一次升級多少錢，每升一級變 1.7 倍；inc：每一級每小時多賺多少；冰箱不賺錢，每級多放 1 小時
export const FAC = [
  { id: 'fry', n: '炸鍋', c0: 500, inc: 24, s: '更多炸籃，不容易焦' }, { id: 'sign', n: '招牌', c0: 1500, inc: 55, s: '客人來得更快' }, { id: 'seat', n: '座位', c0: 4000, inc: 120, s: '客人有耐心，多一位' },
  { id: 'crew', n: '店員', c0: 12000, inc: 320, s: '快焦時幫你撈起來' }, { id: 'van', n: '外送車', c0: 40000, inc: 900, s: '每天多一張外送大單' }, { id: 'ice', n: '冰箱', c0: 1000, inc: 0, s: '錢放更久，飲料更快' }
];
export const STAGES = [{ at: 0, x: 1, n: '路邊攤' }, { at: 8, x: 1.2, n: '街角小店' }, { at: 18, x: 1.5, n: '旗艦餐廳' }, { at: 32, x: 2, n: '薯條城堡' }, { at: 48, x: 3, n: '薯條太空站' }];
const fac = id => FAC.find(f => f.id === id); export const lv = (s, id) => Math.min(MAX, s.stall.up[id] || 0), total = s => FAC.reduce((a, f) => a + lv(s, f.id), 0);
export const stage = s => { const t = total(s), i = STAGES.findLastIndex(x => t >= x.at); return { ...STAGES[i], i, next: STAGES[i + 1] || null, t }; };
// 闖關拿到的星星讓自動收益永久變高：一顆多 1%（使用者 2027-01-01 選的），最多 90 顆（三十天全滿）。base 是沒算星星的，開店的工錢和道具卡的價錢看這個，不跟著星星變
export const STARUP = .01, STARMAX = 90, stars = s => Math.min(STARMAX, [...String(s.stall.star ?? '')].reduce((a, x) => a + Math.min(3, +x || 0), 0));
// 裝潢：星星湊到幾顆，店裡就多一樣東西。只是好看，不影響收入；怎麼畫在 diner.js
export const DECOR = [[5, '彩色三角旗'], [15, '門口花籃'], [25, '招財薯條'], [40, '氣球'], [55, '霓虹星星'], [70, '金獎盃'], [85, '貴賓紅毯']], decor = s => DECOR.filter(([n]) => stars(s) >= n).length;
export const base = s => Math.round(FAC.reduce((a, f) => a + f.inc * lv(s, f.id), 0) * stage(s).x), income = s => Math.round(base(s) * (1 + STARUP * stars(s))), hours = s => OPEN + lv(s, 'ice');
export const price = (s, id) => { const n = lv(s, id), f = fac(id); return !f || n >= MAX ? 0 : Math.round(f.c0 * 1.7 ** (n - (id === 'fry' ? 1 : 0)) / 10) * 10; };
export const open = (s, now) => { if (!s.stall.at) s.stall.at = now; };
// 收益加倍：x2 是一段時間（從 from 到 to），收錢時只有重疊到的那一段算兩倍。星星加的最多疊到 4 小時，通宵營業卡可以疊到 8 小時
export const STARX2 = 20 * 60e3, NIGHT = 4 * HOUR, FULL = 2 * NIGHT, left = (s, now) => s.stall.x2.from > now ? 0 : Math.min(FULL, Math.max(0, s.stall.x2.to - now));
const past = (s, now) => Math.min(hours(s) * HOUR, Math.max(0, now - s.stall.at)); export const filled = (s, now) => s.stall.at ? past(s, now) / hours(s) / HOUR : 0;   // filled：錢桶滿了幾成
export const waiting = (s, now) => { if (!s.stall.at) return 0; const { at, x2 } = s.stall, t = past(s, now), two = Math.max(0, Math.min(at + t, x2.to) - Math.max(at, x2.from)); return Math.floor(income(s) * ((t + two) / HOUR)); };
// 上一段已經結束、錢還沒收：先幫忙收好再開始新的一段（回傳順便收了多少）
export function boost(s, now, ms, cap = NIGHT) { const x = s.stall.x2; let got = 0; if (x.to <= now || x.from > now) { if (x.to <= now && x.to > s.stall.at) got = collect(s, now); x.from = x.to = now; } x.to = Math.max(x.to, Math.min(x.to + ms, now + cap)); return got; }
export function collect(s, now) { const n = waiting(s, now); s.stall.at = now; s.stall.sum += n; s.coins += n; return n; }
// 先收再升，舊的時間照舊的價錢算
export function upgrade(s, id, now) { const p = price(s, id); if (!p || s.coins < p) return false; collect(s, now); s.coins -= p; s.stall.up[id] = lv(s, id) + 1; return true; }
