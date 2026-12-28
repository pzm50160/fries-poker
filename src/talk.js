// 閒聊要看牌局情況講。只有規則，不碰畫面和聲音；只用講話的人自己看得到的東西（桌上的牌、大家剩幾張、自己的手牌），不偷看
import { type, rk } from './rules.js';
import { star } from './cast.js';
const TEN = 7, J = 8, K = 10, ACE = 11, TWO = 12, FEW = 3, MANY = 8;   // 點數的位置（見 rules.js 的 RANKS）；剩 FEW 張以下算快出完、MANY 張以上算還很多
// 大老二每一手壓掉了誰的哪一手：跟 log 一樣長，沒壓到人是 null
function beaten(log, n) { let top = null, out = new Set(); return log.map(x => { if (!x.c.length) { out.add(x.p); if (out.size === n - 1) { top = null; out = new Set(); } return null; } const was = top; top = x; return was; }); }
const weak = (c, max) => c.length < 4 && rk(c[0]) <= max, strong = c => { const t = type(c); return c.length === 5 || (t.t === 'one' ? rk(c[0]) === TWO : t.t === 'two' ? rk(c[0]) >= ACE : rk(c[0]) >= J); };
// 現在對 v.me 來說是哪些場景。known：看不看得到他的手牌（連線時客人的手機看不到電腦對手的牌）
// press 剛被壓（接龍是連蓋兩張）、press2 一直被壓、wow 別人出好牌、pity 別人的好牌被壓掉、taunt 我壓了人家的小牌、odd 別人拿大牌壓很小的牌、self 我剛出牌
// pass 桌上很小還有人過、repass 同一個人又過、wait 等別人（大老二是過、接龍是連蓋）、turn 輪到我想、close 有人快出完、duel 兩家以上快出完、behind 我落後很多、small 手上都是小牌、bad 牌很爛、deuce 老二還在別人手上、end 打完了
export function scene(v, known = true) {
  const on = new Set(), is = (k, ok) => ok && on.add(k), x = v.log.at(-1), me = v.me, my = v.log.filter(y => y.p === me), his = x && v.log.filter(y => y.p === x.p); if (v.end) return on.add('end'); if (!x) return on; const mine = x.p === me;
  if (v.k === 'sev') {
    const covs = l => { const i = l.findLastIndex(y => !y.cover); return l.length - 1 - i; }, all = my.filter(y => y.cover).length;
    is('press', mine && covs(my) > 1); is('press2', mine && covs(my) > 2); is('self', mine && !x.cover); is('wow', !mine && x.run); is('wait', !mine && covs(his) > 1); is('behind', mine && x.cover && all > 3); is('bad', on.has('behind')); is('turn', known && v.turn === me && !v.must); return on;
  }
  const hit = beaten(v.log, v.n), was = hit.at(-1), low = v.left.filter((n, p) => p !== me && n > 1 && n <= FEW).length, top = x.c.length ? null : v.log.findLast(y => y.c.length), lost = y => hit.some(h => h === y), plays = my.filter(y => y.c.length);
  if (x.c.length) {
    is('press', !mine && was?.p === me); is('press2', on.has('press') && plays.length > 1 && lost(plays.at(-2))); is('self', mine); is('taunt', mine && was && was.p !== me && weak(was.c, J));
    if (!mine) { is('wow', strong(x.c)); is('pity', was && was.p !== me && was.p !== x.p && strong(was.c)); is('odd', x.c.length === 1 && was && rk(x.c[0]) >= ACE && weak(was.c, TEN)); is('close', v.left[x.p] > 1 && v.left[x.p] <= FEW); is('duel', low > 1); }
    is('turn', !mine && v.turn === me);
  } else {
    is('pass', !mine && weak(top.c, TEN)); is('wait', on.has('pass')); is('repass', !mine && his.length > 1 && !his.at(-2).c.length);
    is('behind', mine && v.left[me] >= MANY && v.left.some((n, p) => p !== me && n <= v.left[me] - 5)); is('small', known && mine && v.hand.length > 4 && v.hand.filter(c => rk(c) >= K).length < 2); is('bad', on.has('small'));
    is('deuce', known && !mine && new Set([...v.hand, ...v.log.flatMap(y => y.c)].filter(c => rk(c) === TWO)).size < 4);
  }
  return on;
}
// 這個人現在適合講的閒聊
export const quips = (who, v, known) => { const on = scene(v, known); return who.at.flatMap((k, i) => on.has(k) ? ['chat' + i] : []); };
// 從同桌的電腦對手裡挑一個人講一句。told：這一局講過的，不重複。沒有合適的就不說
export function chatter(l, told, rnd = Math.random) { const c = l.flatMap(({ p, star: id, v, known }) => quips(star(id), v, known).filter(q => !told.has(id + ' ' + q)).map(key => ({ p, key }))); return c[Math.floor(rnd() * c.length)] || null; }
// 出大牌時可以喊哪幾句。有的人有一句是快出完才喊的（fin）
export const hits = (who, left) => who.hit.map((_, i) => i).filter(i => i !== who.fin || left <= FEW);
