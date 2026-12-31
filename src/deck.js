// 薯條店的卡片：道具卡（開店中用）、活動卡（開店前選一張）、通宵營業（平常用）。不碰畫面。張數存在 s.stall.bag；效果在 kitchen.js 和 stall.js
import { act, rate } from './kitchen.js'; import { income, boost, left, NIGHT, FULL } from './stall.js';
// p：基本價錢，店越大越貴（跟工錢一起漲）
export const TOOL = [{ id: 'wait', n: '請稍等', s: '客人 10 秒內不會不耐煩', p: 80 }, { id: 'flash', n: '大火快炸', s: '8 秒內下鍋就好，也不會焦', p: 80 }, { id: 'rich', n: '雙倍工錢', s: '15 秒內出餐，工錢兩倍', p: 120 }, { id: 'mate', n: '幫我出餐', s: '最急的那位，馬上整份做好', p: 100 }];
export const PLAN = [{ id: 'buzz', n: '網紅打卡', s: '客人一直來，工錢 1.5 倍', p: 300 }, { id: 'ship', n: '外送日', s: '多三張外送大單，工錢三倍', p: 300 }, { id: 'feast', n: '美食家之夜', s: '多四位美食家，付 2.5 倍', p: 300 }], LATE = { id: 'night', n: '通宵營業', s: '自動收入兩倍，4 小時' };
export const ALL = [...TOOL, ...PLAN, LATE], has = (s, id) => s.stall.bag[id] || 0;
// 通宵營業賣 2.5 小時的收入，能多賺 4 小時，一定賺得回來
export const cost = (s, id) => Math.max(10, Math.round((id === 'night' ? income(s) * 2.5 : ALL.find(c => c.id === id).p * rate(s)) / 10) * 10);
const gain = (s, id) => { s.stall.bag[id] = has(s, id) + 1; }, spend = (s, id) => { if (!has(s, id)) return false; s.stall.bag[id]--; return true; };
export function buy(s, id) { if (!ALL.some(c => c.id === id)) return false; const p = cost(s, id); if (s.coins < p) return false; s.coins -= p; gain(s, id); return true; }
// 開店中用一張道具卡；沒作用（沒有客人、今天用過）就不會少
export function play(s, k, id) { if (!has(s, id)) return [{ e: 'no', why: '沒有這張卡' }]; const r = act(k, { k: 'card', id }); if (r[0]?.e === 'card') spend(s, id); return r; }
export const start = (s, id) => PLAN.some(c => c.id === id) && spend(s, id) ? id : '';   // 開店時收走活動卡，回傳今天的活動
export const canNight = (s, now) => left(s, now) <= FULL - NIGHT;   // 剩超過 4 小時就先不讓用，免得浪費
export function night(s, now) { if (!canNight(s, now) || !spend(s, 'night')) return false; return { took: boost(s, now, NIGHT, FULL) }; }
// 過關送卡：新拿到的星星一顆一張，第三顆送活動卡；重玩有過關送一張道具卡。r 是 kitchen.js 的 finish 回傳的
export function reward(s, k, r) { const one = l => l[Math.floor(k.rnd() * l.length)].id, out = []; for (let i = r.was + 1; i <= r.stars; i++) out.push(one(i === 3 ? [...PLAN, LATE] : TOOL)); if (!out.length && r.stars && k.over) out.push(one(TOOL)); out.forEach(id => gain(s, id)); return out; }
