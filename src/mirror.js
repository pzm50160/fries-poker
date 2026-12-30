// 連線時客人那支手機用的牌桌。裁判只給自己該看的，別人的牌先拿「還沒看過的」墊著，畫面才有東西可以擺
import { without } from './rules.js';
const turn = (a, g) => a && a.map((_, i) => a[(i + g) % a.length]);
// 把裁判的座位轉成「我坐 0 號」。g：我在裁判那邊坐幾號
export function turned(v, g) {
  const r = p => (p - g + v.n) % v.n, o = { ...v, me: 0, turn: r(v.turn), first: r(v.first), next: r(v.next), left: turn(v.left, g), log: v.log.map(x => ({ ...x, p: r(x.p) })) };
  if (v.top) o.top = { ...v.top, p: r(v.top.p) }; for (const k of ['out', 'covs', 'hands', 'cov']) if (v[k]) o[k] = turn(v[k], g); return o;
}
// 從轉好的內容擺出一整桌（可以是打到一半）
export function mirror(v) {
  const s = { k: v.k, n: v.n, lead: v.lead, turn: v.turn, first: v.first, end: v.end, log: v.log, ...(v.k === 'sev' ? { row: v.row } : { cap: v.cap, again: v.again, top: v.top, out: v.out }) }; if (v.end) return { ...s, hands: v.hands, ...(v.k === 'sev' ? { cov: v.cov } : {}) };
  const seen = new Set([...v.hand, ...v.log.flatMap(x => x.c || [])]), pool = Array.from({ length: 52 }, (_, i) => i).filter(c => !seen.has(c)), take = n => pool.splice(0, n);
  s.hands = v.left.map((n, p) => p ? take(n) : v.hand); if (v.k !== 'sev') return s;
  s.cov = v.covs.map((n, p) => p ? take(n) : v.mine); const at = [0, 0, 0, 0]; s.log = v.log.map(x => x.cover && !x.c ? { ...x, c: [s.cov[x.p][at[x.p]++]] } : x); return s;
}
// 別人要出某張牌了：那張可能墊在另一個人那裡，先換到他手上再出
export function own(s, x) {
  const p = x.p; if (!x.c) return { s, x: { ...x, c: [s.hands[p][0]] } };
  const lack = x.c.filter(c => !s.hands[p].includes(c)); if (!lack.length) return { s, x };
  const spare = without(s.hands[p], x.c), to = new Map(); lack.forEach((c, i) => { to.set(c, spare[i]); to.set(spare[i], c); }); const f = l => l.map(c => to.get(c) ?? c);
  return { s: { ...s, hands: s.hands.map((h, q) => q ? f(h) : h), ...(s.cov ? { cov: s.cov.map((h, q) => q ? f(h) : h), log: s.log.map(y => y.cover ? { ...y, c: f(y.c) } : y) } : {}) }, x };
}
