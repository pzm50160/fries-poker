// 薯條店的規則：花金幣升級設備，店會自己賺錢，要回來收。不碰畫面。時間都由外面給（毫秒）
const HOUR = 3600e3; export const MAX = 10, GUESTS = 10, OPEN = 4;   // 每樣最多 10 級；一小時最多招呼 10 位；冰箱沒升級可以放 4 小時的收入
// c0：第一次升級多少錢，每升一級變 1.7 倍；inc：每一級每小時多賺多少；冰箱不賺錢，每級多放 1 小時
export const FAC = [
  { id: 'fry', n: '炸鍋', c0: 500, inc: 24, s: '炸得又快又脆' }, { id: 'sign', n: '招牌', c0: 1500, inc: 55, s: '路過的都看得到' }, { id: 'seat', n: '座位', c0: 4000, inc: 120, s: '客人坐下來慢慢吃' },
  { id: 'crew', n: '店員', c0: 12000, inc: 320, s: '薯條明星來幫忙' }, { id: 'van', n: '外送車', c0: 40000, inc: 900, s: '全城都送得到' }, { id: 'ice', n: '冰箱', c0: 1000, inc: 0, s: '離開更久也不會滿' }
];
export const STAGES = [{ at: 0, x: 1, n: '路邊攤' }, { at: 8, x: 1.2, n: '街角小店' }, { at: 18, x: 1.5, n: '旗艦餐廳' }, { at: 32, x: 2, n: '薯條城堡' }, { at: 48, x: 3, n: '薯條太空站' }];
const fac = id => FAC.find(f => f.id === id); export const lv = (s, id) => Math.min(MAX, s.stall.up[id] || 0), total = s => FAC.reduce((a, f) => a + lv(s, f.id), 0);
export const stage = s => { const t = total(s), i = STAGES.findLastIndex(x => t >= x.at); return { ...STAGES[i], i, next: STAGES[i + 1] || null, t }; };
export const income = s => Math.round(FAC.reduce((a, f) => a + f.inc * lv(s, f.id), 0) * stage(s).x), hours = s => OPEN + lv(s, 'ice');
export const price = (s, id) => { const n = lv(s, id), f = fac(id); return !f || n >= MAX ? 0 : Math.round(f.c0 * 1.7 ** (n - (id === 'fry' ? 1 : 0)) / 10) * 10; };
export const open = (s, now) => { if (!s.stall.at) s.stall.at = now; };
export const waiting = (s, now) => s.stall.at ? Math.floor(income(s) * Math.min(hours(s), Math.max(0, now - s.stall.at) / HOUR)) : 0;
export function collect(s, now) { const n = waiting(s, now); s.stall.at = now; s.stall.sum += n; s.coins += n; return n; }
// 先收再升，舊的時間照舊的價錢算
export function upgrade(s, id, now) { const p = price(s, id); if (!p || s.coins < p) return false; collect(s, now); s.coins -= p; s.stall.up[id] = lv(s, id) + 1; return true; }
// 招呼一位客人：小費是每小時收入的一小部分
export function tip(s, now) { const t = s.stall; if (now - t.hour >= HOUR || now < t.hour) { t.hour = now; t.met = 0; } if (t.met >= GUESTS) return 0; t.met++; const n = Math.max(5, Math.round(income(s) * .03)); s.coins += n; return n; }
export const left = (s, now) => now - s.stall.hour >= HOUR || now < s.stall.hour ? GUESTS : Math.max(0, GUESTS - s.stall.met);
