// 「幾張以上、幾分以上」都是超過才算，剛好那個數不加倍（影片裡剩 9 張沒加倍、10 張才加倍）。
// 算分。HOME＝我家的規則，STAR＝照明星三缺一影片裡的結算畫面推出來的。倍數設成 1 就是不算；都符合就一直乘
import { id, rk, val, type, combos, blame } from './rules.js';
export const HOME = { big2: { over: 8, overX: 2, twoX: 2, allX: 2, lastX: 2, c3X: 1 }, sev: { diff: 0, offWin: 1, chain: 5, offPt: 0, allPt: 0, bust: 50, bustX: 2, offX: 2, off7X: 4, allX: 5 } };
export const STAR = { big2: { over: 9, overX: 2, twoX: 2, allX: 2, lastX: 2, c3X: 2 }, sev: { diff: 1, offWin: 0, chain: 5, offPt: 10, allPt: 15, bust: 50, bustX: 2, offX: 2, off7X: 4, allX: 4 } };
// offWin：有人脫手（一張都沒蓋）就一定是脫手的人贏，接龍加再多分也超不過
const deuce = c => rk(c) === 12, sum = l => l.reduce((a, c) => a + val(c), 0);
// 接龍打到一半，自己目前幾分
export const live = (v, R) => R.chain * v.log.filter(x => x.p === v.me && x.run).length - sum(v.mine) || 0;
// 回傳 { win 贏家座位, tie 同分的人, rows: [{ pts 分數, parts 分數怎麼來, mult 被加了哪些倍, total 輸贏 }] }
export function settle(s, R) {
  const seats = s.hands.map((_, p) => p), rows = seats.map(() => ({ pts: 0, parts: [], mult: [], total: 0 })); let win, tie = [], base;
  if (s.k === 'big2') {
    const end = s.log.at(-1); win = end.p; const last = end.c.some(deuce), c3 = end.c.includes(id('c3'));
    base = p => { const h = s.hands[p], add = (t, v, ok) => ok && v > 1 && rows[p].mult.push({ t, v }); add(`${R.over + 1} 張以上`, R.overX, h.length > R.over); add('老二未打', R.twoX, h.some(deuce)); add('13 張未出', R.allX, h.length === 13); add('老二脫手', R.lastX, last); add('梅花三脫手', R.c3X, c3); return h.length; };
    seats.forEach(p => { rows[p].pts = -s.hands[p].length || 0; });
  } else {
    const at = f => p => s.log.findLastIndex(x => x.p === p && f(x)), done = at(x => x.cover), all = seats.filter(p => s.cov[p].length === 13).sort((a, b) => done(a) - done(b)), moved = at(x => x.cover || x.run && R.chain > 0);
    seats.forEach(p => { const n = s.log.filter(x => x.p === p && x.run).length, c = sum(s.cov[p]), o = rows[p], add = (t, v) => { if (v) { o.parts.push({ t, v }); o.pts += v; } }; if (all.includes(p)) add('全蓋', R.allPt); else { add('蓋牌', -c); add(`接龍${n > 1 ? ` ${n} 條` : ''}`, n * R.chain); if (!c) add('脫手', R.offPt); } o.bust = all.includes(p) ? 0 : c - n * R.chain; });
    const outs = R.offWin ? seats.filter(p => !s.cov[p].length) : [], able = outs.length ? outs : seats, when = outs.length ? at(() => true) : moved, hi = Math.max(...able.map(p => rows[p].pts)); tie = all.length ? all : able.filter(p => rows[p].pts === hi); win = all.length ? all[0] : [...tie].sort((a, b) => when(a) - when(b) || (a - s.first + s.n) % s.n - (b - s.first + s.n) % s.n)[0]; if (tie.length < 2) tie = [];
    const off = !all.length && !s.cov[win].length, off7 = off && val(s.log.findLast(x => x.p === win).c[0]) === 7;
    base = p => { if (all.includes(p)) return 0; const o = rows[p], add = (t, v, ok) => ok && v > 1 && o.mult.push({ t, v }); add('爆點', R.bustX, o.bust > R.bust); add('全蓋', R.allX, all.length); if (off7 && R.off7X > 1) add('7 脫手', R.off7X, 1); else add('脫手', R.offX, off); return Math.max(0, R.diff ? rows[win].pts - o.pts : o.bust); };
    rows.off7 = off7; rows.off = off;
  }
  for (const p of seats) if (p !== win) { const o = rows[p]; o.total = -o.mult.reduce((a, m) => a * m.v, 0 + base(p)) || 0; if (!o.total) o.mult = []; rows[win].total -= o.total; }
  // 有人拉了卻沒出最大：三家的都算他的。saved 是別人本來要付多少
  const bao = blame(s); if (bao >= 0) for (const p of seats) if (p !== win && p !== bao) { rows[p].saved = -rows[p].total; rows[bao].total += rows[p].total; rows[p].total = 0; }
  return { win, tie, rows, bao, off: !!rows.off, off7: !!rows.off7 };
}
export const hasBomb = h => combos(h).some(c => ['four', 'flush'].includes(type(c)?.t));
