// 打牌的裁判和電腦對手：大老二、排七。只有規則，不碰畫面與網路；手機和伺服器用同一份。
// 一張牌是 0–51 的數字：除以 4 是大小（0 是 3，12 是 2），餘數是花色（梅花、方塊、紅心、黑桃，後面的大）
export const SUITS = ['c', 'd', 'h', 's'], RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
export const id = t => RANKS.indexOf(t.slice(1)) * 4 + SUITS.indexOf(t[0]), rk = c => c >> 2, su = c => c & 3, val = c => (rk(c) + 2) % 13 + 1;   // val：排七的點數，A 是 1、K 是 13
const C3 = id('c3'), by = (a, b) => a - b; export const without = (h, c) => h.filter(x => !c.includes(x));
export const name = c => ['梅花', '方塊', '紅心', '黑桃'][su(c)] + ' ' + RANKS[rk(c)];
// 接龍的手牌：黑桃、紅心、梅花、方塊，黑紅錯開才不會看亂；每種花色由小到大
export const LANES = ['s', 'h', 'c', 'd'], lane = c => LANES.indexOf(SUITS[su(c)]);
export const sort = (k, h) => [...h].sort(k === 'sev' ? (a, b) => lane(a) - lane(b) || val(a) - val(b) : by);
// 接龍的備用區：玩家自己把牌移過去放，兩邊的排法一樣。沒有移就只有一區
export const split = (h, side) => { const b = h.filter(c => side.has(c)); return b.length ? [sort('sev', h.filter(c => !side.has(c))), sort('sev', b)] : [sort('sev', h)]; };

// ── 大老二的牌型 ─────────────────────────
// 沒有同花。順子比最後一張，所以 A2345 最小（比 5）；只有 23456 比第一張的 2，最大（使用者 2026-12-27 指定）
// RUNS 的順序跟語音檔編號綁在一起，不能動；大小看 lift
const RUNS = [...Array.from({ length: 8 }, (_, i) => [0, 1, 2, 3, 4].map(j => i + j)), [11, 12, 0, 1, 2], [12, 0, 1, 2, 3]];
const runOf = c => RUNS.findIndex(r => r.every(x => c.some(y => rk(y) === x))), lift = r => r === 8 ? 0 : r === 9 ? 9 : r + 1, topOf = (r, c) => su(c.find(x => rk(x) === (r === 8 ? 2 : r === 9 ? 12 : r + 4)));
export function type(c) {
  const n = c.length; if (new Set(c).size !== n) return null; if (n === 1) return { t: 'one', v: c[0] }; const g = Object.values(c.reduce((o, x) => { (o[rk(x)] ??= []).push(x); return o; }, {})).sort((a, b) => b.length - a.length);
  if (n === 2) return g.length === 1 ? { t: 'two', v: Math.max(...c) } : null; if (n === 3) return g.length === 1 ? { t: 'three', v: rk(c[0]) } : null; if (n !== 5) return null;
  if (g[0].length === 4) return { t: 'four', v: rk(g[0][0]) }; if (g[0].length === 3) return g[1].length === 2 ? { t: 'full', v: rk(g[0][0]) } : null;
  const r = g.length === 5 ? runOf(c) : -1; return r < 0 ? null : { t: c.every(x => su(x) === su(c[0])) ? 'flush' : 'run', v: lift(r) * 4 + topOf(r, c), r };
}
const BIG = { four: 1, flush: 2 };   // 什麼都能壓的
export const beats = (a, b) => !!a && !!b && ((BIG[a.t] || 0) !== (BIG[b.t] || 0) ? (BIG[b.t] || 0) > (BIG[a.t] || 0) : a.t === b.t && b.v > a.v);
export const TYPE = { one: '單張', two: '一對', three: '三條', run: '順子', full: '葫蘆', four: '鐵支', flush: '同花順' };
const trios = l => l.length === 3 ? [l] : l.length === 4 ? l.map(x => without(l, [x])) : [], pairs = l => l.flatMap((a, i) => l.slice(i + 1).map(b => [a, b])), cross = l => l.reduce((o, g) => o.flatMap(x => g.map(y => [...x, y])), [[]]);
// 手上湊得出來的每一種牌
export function combos(h, five = true) {
  const g = Array.from({ length: 13 }, (_, r) => h.filter(c => rk(c) === r)), out = [...h.map(c => [c]), ...g.flatMap(pairs), ...g.flatMap(trios)]; if (!five || h.length < 5) return out;
  for (const r of RUNS) if (r.every(x => g[x].length)) out.push(...cross(r.map(x => g[x])));
  for (const a of g) { for (const t of trios(a)) for (const b of g) if (b !== a) out.push(...pairs(b).map(p => [...t, ...p])); if (a.length === 4) for (const x of h) if (!a.includes(x)) out.push([...a, x]); }
  return out;
}

// ── 一局的進行 ─────────────────────────
const deck = rnd => { const d = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };
// cap：大老二有人「拉」（剩一張）時的規矩，每一家都算，不只他的上家（使用者 2026-12-27 指定）。free 不管（預設）、pay 可以不出最大，但他贏了要一個人賠三家。以前還有「必須頂大」，使用者同一天拿掉了；舊存檔留著的一律當作不管
export const CAPS = ['free', 'pay'];
// 現在有沒有別人拉了，而且這一輪他還能出
const pulled = v => v.left.some((n, p) => n === 1 && p !== v.me && !(v.again ? passed(v, p) : v.out?.[p]));
// PASS 後還能再出時：這一家這一輪是不是已經 PASS 了。只剩一張還 PASS，就是壓不過，桌上的牌又只會越來越大
const passed = (v, p) => { let n = 0, y = false; for (const x of v.log) { if (x.c.length) { n = 0; if (x.p === p) y = false; } else { n++; if (x.p === p) y = true; if (n === v.n - 1) y = false; } } return y; };
// again（大老二）：0 PASS 了這一輪就不能再出；1 有人再出牌，PASS 過的輪到時還能出
export function start(k, rnd = Math.random, cap = CAPS[0], again = 0) {
  const d = deck(rnd), n = 4, hands = Array.from({ length: n }, (_, i) => sort(k, d.slice(i * 13, i * 13 + 13))), lead = k === 'sev' ? id(SUITS[Math.floor(rnd() * 4)] + '7') : C3, turn = hands.findIndex(h => h.includes(lead));   // lead：這一局一定要先出的牌。排七每局抽一張 7
  return { k, n, lead, hands, turn, first: turn, log: [], end: 0, ...(k === 'sev' ? { row: [null, null, null, null], cov: hands.map(() => []) } : { cap, again: again ? 1 : 0, top: null, out: hands.map(() => false) }) };
}
const fits = (row, c) => { const r = row[su(c)], v = val(c); return v === 7 || !!r && (v === r[0] - 1 || v === r[1] + 1); };
const nextOf = s => { let q = s.turn; do q = (q + 1) % s.n; while (s.out?.[q]); return q; };
// 這一手為什麼不能出。空字串是可以。v 是 view()，所以手機在送出去之前也能先判斷
export function why(v, c) {
  if (v.end) return '這一局已經結束了'; if (v.turn !== v.me) return '還沒輪到你'; if (c.some(x => !v.hand.includes(x))) return '你沒有這張牌';
  if (v.k === 'sev') { if (c.length !== 1) return '一次出一張'; if (!v.log.length) return c[0] === v.lead ? '' : `第一張要出${name(v.lead)}`; return fits(v.row, c[0]) || !v.hand.some(x => fits(v.row, x)) ? '' : '還有牌可以出，不能蓋牌'; }
  if (!c.length) return v.top ? '' : '輪到你先出，不能過'; const t = type(c); if (!t) return '這樣湊不成牌型'; if (!v.log.length && !c.includes(v.lead)) return `第一手要有${name(v.lead)}`; if (v.top && !beats(type(v.top.c), t)) return BIG[t.t] || t.t === type(v.top.c).t ? '比桌上的小' : `桌上是${TYPE[type(v.top.c).t]}，牌型不一樣`;
  return '';
}
// 每個人只拿得到自己的牌；別人蓋了什麼也看不到，打完才全部攤開
export function view(s, me) {
  const v = { k: s.k, n: s.n, lead: s.lead, me, turn: s.turn, first: s.first, end: s.end, hand: s.hands[me], left: s.hands.map(h => h.length), log: s.log.map(x => x.cover && x.p !== me && !s.end ? { p: x.p, cover: 1 } : x), next: nextOf(s) };
  if (s.k === 'sev') Object.assign(v, { row: s.row, mine: s.cov[me], covs: s.cov.map(c => c.length), must: !!s.log.length && !s.end && !s.hands[me].some(c => fits(s.row, c)) }); else Object.assign(v, { cap: CAPS.includes(s.cap) ? s.cap : CAPS[0], again: s.again ? 1 : 0, top: s.top, out: s.out });
  if (s.end) Object.assign(v, { hands: s.hands, cov: s.cov }); return v;
}
// 能出的每一手。大老二沒得壓、排七沒得接，都是空的
export function moves(v) { if (v.k === 'sev') return v.hand.map(c => [c]).filter(c => v.log.length ? fits(v.row, c[0]) : c[0] === v.lead); return combos(v.hand).filter(c => !why(v, c)); }
// 出牌。c 是空的代表過；排七沒牌可接時，出的那張就是蓋掉。回傳新的狀態，或 { err }
export function play(s, p, c) {
  const e = s.turn !== p && !s.end ? '還沒輪到你' : why(view(s, p), c); return e ? { err: e } : apply(s, p, c);
}
// 把一手放上桌，不檢查合不合規則（裁判已經檢查過的，手機照著擺）。cover：這張是蓋的
export function apply(s, p, c, cover) {
  const n = { ...s, hands: s.hands.map((h, i) => i === p ? without(h, c) : h), log: [...s.log] }, x = { p, c: [...c].sort(by) };
  if (s.k === 'sev') {
    if (!cover && (!s.log.length || fits(s.row, c[0]))) { const u = su(c[0]), v = val(c[0]), r = s.row[u]; n.row = s.row.map((y, i) => i === u ? (r ? [Math.min(r[0], v), Math.max(r[1], v)] : [7, 7]) : y); if (n.row[u][0] === 1 && n.row[u][1] === 13) x.run = 1; } else { x.cover = 1; n.cov = s.cov.map((y, i) => i === p ? [...y, c[0]] : y); }
    n.log.push(x); n.end = n.hands.every(h => !h.length) ? 1 : 0; let q = p; if (!n.end) do q = (q + 1) % n.n; while (!n.hands[q].length); n.turn = q; return n;
  }
  n.log.push(x); if (!c.length) n.out = s.out.map((o, i) => o || i === p); else { n.top = x; if (s.again) n.out = s.out.map(() => false); if (!n.hands[p].length) { n.end = 1; return n; } }
  n.turn = nextOf(n); if (n.top.p === n.turn) { n.top = null; n.out = s.out.map(() => false); } return n;
}
// 包賠的規則下，現在是不是非出最大的單張不可（不出，拉的人贏了就要賠三家）
export const tight = v => v.k === 'big2' && v.cap === 'pay' && !v.end && pulled(v) && (!v.top || v.top.c.length === 1 && Math.max(...v.hand) > v.top.c[0]);
// 打完了，看有沒有人要包賠：贏家剩一張之後、贏的那一輪，誰單張沒出最大（或壓得過卻喊過）。好幾家都沒頂，算最後那個。沒有就是 -1
export function blame(s) {
  const end = s.log.at(-1); if (s.k !== 'big2' || s.cap !== 'pay' || !s.end || end.c.length !== 1) return -1;
  let top = null, out = new Set(), who = -1; const last = s.log.slice(0, -1).findLastIndex(x => x.p === end.p);   // last：贏家上一次出手，從那之後他就只剩一張
  s.log.slice(0, -1).forEach((x, i) => {
    if (!top && x.p !== end.p) who = -1; if (x.c.length) { top = x; if (s.again) out = new Set(); } else out.add(x.p);   // 別人領出新的一輪，前一輪的不算
    if (i > last && top?.c.length === 1 && Math.max(...s.hands[x.p]) > top.c[0]) who = x.p;
    if (out.size === s.n - 1) { top = null; out = new Set(); }
  }); return who;
}
// 接龍：從第一手開始連蓋了幾張（出過牌就不算了）。一路蓋到底是全蓋，別人要賠五倍，所以要提醒大家
export const streak = (s, p) => { const l = s.log.filter(x => x.p === p); return l.every(x => x.cover) ? l.length : 0; };
// 大老二桌上現在攤著的：每家這一輪最後出的那手（過了就沒有）。接續牌局時照這個擺回去
export const shown = s => Array.from({ length: s.n }, (_, p) => { const x = s.top && s.log.findLast(x => x.p === p); return x?.c.length ? x.c : null; });
// 換三張（大老二）：每人交出 0 到 3 張，混在一起再分回去，拿到的張數跟交出的一樣，盡量不拿回自己的
export function exchange(s, give, rnd = Math.random) {
  const mix = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }, who = mix(s.hands.map((_, p) => p)), pool = who.flatMap(p => mix(give[p])), top = Math.max(...give.map(g => g.length)), t = pool.length, k = t ? top + Math.floor(rnd() * Math.max(1, t - 2 * top + 1)) : 0, got = s.hands.map(() => []); let i = 0;
  for (const p of who) got[p] = give[p].map(() => pool[(i++ + k) % t]); const hands = s.hands.map((h, p) => sort(s.k, [...without(h, give[p]), ...got[p]])), turn = hands.findIndex(h => h.includes(s.lead)); return { ...s, hands, got, turn, first: turn };
}

// ── 電腦對手 ─────────────────────────
// 只看得到 view()，跟真人一樣，不會偷看
const weak = c => { const t = type(c); return BIG[t.t] ? .1 : t.t === 'one' ? 1.75 - rk(c[0]) / 13 : t.t === 'two' ? 1.45 - rk(c[0]) / 20 : t.t === 'three' ? 1.3 - t.v / 24 : 1.15 - (t.t === 'run' ? t.v / 4 : t.v) / 40; };   // 這一組要花多少力氣才出得掉
function rest(h) { const g = Array.from({ length: 13 }, (_, r) => h.filter(c => rk(c) === r)); let n = 0; for (const x of g) if (x.length === 2 || x.length === 3) n += weak(x); else if (x.length === 4) n += .6; else if (x.length) n += weak(x); return n; }
function need(h, deep = 2) {
  if (!h.length) return 0; let best = rest(h); if (h.length < 5 || !deep) return best; const g = Array.from({ length: 13 }, (_, r) => h.filter(c => rk(c) === r)), seen = [];
  for (const r of RUNS) if (r.every(x => g[x].length)) seen.push(r.map(x => g[x][0]));
  const two = g.filter(x => x.length === 2), low = two[0] || g.find(x => x.length === 3); for (const a of g) { if (a.length === 3) { const b = two[0] || g.find(x => x !== a && x.length === 3); if (b) seen.push([...a, ...b.slice(0, 2)]); } if (a.length === 4) { const x = g.find(y => y.length === 1) || low; if (x) seen.push([...a, x[0]]); } }
  for (const c of seen) best = Math.min(best, weak(c) + need(without(h, c), deep - 1)); return best;
}
// 還沒看過的牌：不在自己手上、也還沒打出來。人也記得住老二出了幾張
const unseen = v => { const o = new Set(v.hand); for (const x of v.log) for (const c of x.c) o.add(c); return Array.from({ length: 52 }, (_, i) => i).filter(c => !o.has(c)); };
// 猜剩一兩張的那家拿什麼：把可能的牌全列出來，照他從那時起對什麼喊過 PASS 調整可能性。
// 剩兩張的人大約一半是對子（電腦對打幾千局數出來的）；對子的人遇到單張多半捨不得拆，兩張單的人壓得過就會出
function guess(v, p, pool) {
  const no = []; let top = null; for (const x of v.log) { if (x.c.length) { top = type(x.c); if (x.p === p) no.length = 0; } else if (x.p === p && top) no.push(top); }
  if (v.left[p] === 1) return pool.map(c => ({ h: [c], w: no.some(t => t.t === 'one' && c > t.v) ? .03 : 1 }));
  const l = pool.flatMap((a, i) => pool.slice(i + 1).map(b => ({ h: [a, b], two: rk(a) === rk(b), w: 1 }))), n = l.filter(x => x.two).length; if (n && n < l.length) for (const x of l) if (x.two) x.w = (l.length - n) / n;
  for (const x of l) for (const t of no) if (t.t === 'one' ? x.h[1] > t.v : t.t === 'two' && x.two && x.h[1] > t.v) x.w *= t.t === 'one' && x.two ? .6 : .06; return l;
}
// 桌上是這一手的話，剩一兩張的人剛好可以出完的機會有多大
const slip = (v, g, c) => { const t = type(c); let ok = 1; for (const { p, l, sum } of g) if (c.length === v.left[p]) ok *= 1 - l.reduce((a, x) => a + (type(x.h)?.t === t.t && x.h.at(-1) > t.v ? x.w : 0), 0) / sum; return 1 - ok; };
// 這一手別人壓不壓得過。鐵支、同花順很少見，不算進去
function boss(v, c, pool) { const t = type(c), most = Math.max(...v.left.filter((_, i) => i !== v.me)); if (most < c.length) return true; if (t.t === 'one') return !pool.some(x => x > t.v); if (t.t === 'two') return !pool.some((x, i) => x > t.v && i && rk(pool[i - 1]) === rk(x)); return false; }
// 拿著牌權能不能一路出完：除了最後一手，其他都沒人壓得過。回傳第一手要出什麼
function sweep(v, h, pool, seen = new Set()) { const k = h.join(); if (type(h)) return h; if (seen.has(k)) return null; seen.add(k); return combos(h).find(c => boss(v, c, pool) && sweep(v, without(h, c), pool, seen)) || null; }
// lv：0 新手（不猜牌、不記牌，會挑到次好的）、1 普通（會猜牌，偶爾挑到次好的）、2 高手。不管哪一種，有落單的小牌壓得過都會出，不會亂喊 PASS
// pass：多花多少力氣還願意出；大家都剩超過 till 張時，老二要留（keep），之後就積極用（two），免得沒出到加倍；risk：怕剩一兩張的人順勢出完；own：怕他拿到牌權。數字是電腦對打幾萬局比出來的
const MIND = { pass: 1, two: .7, keep: 2, till: 8, ace: .35, risk: 6, own: 2, slack: [3, 1.2] };
function big2(v, lv = 2, rnd = Math.random) {
  let all = moves(v); if (!all.length) return []; const win = all.find(c => c.length === v.hand.length); if (win) return win; const M = MIND, now = v.top, max = Math.max(...v.hand), pool = lv ? unseen(v) : [];
  if (v.left[v.next] === 1 || tight(v)) { if (now?.c.length === 1) return max > now.c[0] ? [max] : []; if (!now) { const l = all.filter(c => c.length > 1 || c[0] === max); if (l.length) all = l; } }   // 下家剩一張，或沒頂要包賠：單張只出最大的
  if (lv && v.hand.length <= (lv > 1 ? 9 : 5)) { if (!now) { const c = sweep(v, v.hand, pool); if (c && all.some(x => x.join() === c.join())) return c; } else { const c = all.find(c => boss(v, c, pool) && sweep(v, without(v.hand, c), pool)); if (c) return c; } }
  const foe = v.left.map((n, p) => p).filter(p => p !== v.me), few = Math.min(...foe.map(p => v.left[p])), hot = few <= 3, base = need(v.hand), can = p => !now || p !== now.p && !(v.again ? passed(v, p) : v.out[p]);
  const g = lv ? foe.filter(p => v.left[p] <= 2 && (can(p) || p === now?.p)).map(p => { const l = guess(v, p, pool); return { p, l, sum: l.reduce((a, x) => a + x.w, 0) || 1 }; }) : [], live = g.filter(x => can(x.p)), danger = c => live.length ? M.risk * slip(v, live, c) : 0;
  const list = all.map(c => { const t = type(c), top = c.filter(x => rk(x) === 12).length, a = c.filter(x => rk(x) === 11).length, five = c.length === 5; let s = need(without(v.hand, c)) + danger(c);
    if (now) s += hot ? 0 : BIG[t.t] ? .9 : five ? 0 : top * (few > M.till ? M.keep : M.two) + a * M.ace; else { s += hot ? -(t.v / 400) : top * .5; if (v.left[v.next] === 1 && t.t === 'one') s += 2; else if (!lv && few <= 2 && c.length <= few) s += .5; } return { c, s, q: s + (lv > 1 ? 0 : rnd() * M.slack[lv]) }; }), best = Math.min(...list.map(x => x.s)); list.sort((a, b) => a.q - b.q || Math.max(...a.c) - Math.max(...b.c));
  if (!now) return list[0].c; const o = g.find(x => x.p === now.p), lead = !o ? 0 : v.left[now.p] === 1 ? 1 : o.l.reduce((a, x) => a + (x.two ? x.w : 0), 0) / o.sum;   // 放給剩一兩張的人拿牌權，他多半就出完了
  return best > base + M.pass + danger(now.c) + M.own * lead ? [] : list[0].c;
}
// 衝全蓋：從頭到尾一張都沒出過才有機會。每種花色的兩邊，只要先蓋掉離桌上最近的那張，後面的別人也接不過來，就永遠安全了；所以先蓋快要接得上的。
// pace：別人每一輪大約讓一邊往前走幾張；go：算起來成功的機會超過這麼多才衝。數字是電腦對打幾萬局比出來的
export const BOLD = { pace: .3, go: .2 };
function bold(v) {
  if (v.log.some(x => x.p === v.me && !x.cover)) return null; const gates = [];
  for (let u = 0; u < 4; u++) for (const d of [-1, 1]) { const r = v.row[u]; for (let w = (r ? r[d > 0 ? 1 : 0] : 7) + d, far = r ? 0 : 1; w > 0 && w < 14; w += d, far++) { const c = (w + 10) % 13 * 4 + u; if (v.mine.includes(c)) break; if (v.hand.includes(c)) { gates.push({ c, far }); break; } } }
  gates.sort((a, b) => a.far - b.far || val(b.c) - val(a.c)); let p = 1; gates.forEach((g, i) => { let q = Math.exp(-BOLD.pace * i), s = 0; for (let k = 0; k < g.far; k++) { s += q; q *= BOLD.pace * i / (k + 1); } if (i) p *= s; }); return gates.length && p > BOLD.go ? gates[0].c : null;   // p：每一道關都撐到輪到自己蓋掉它的機會
}
// 擋全蓋：別人從頭連蓋，就先出他可能接得上的路，他有牌出就全蓋不成。一路擋到底，擋永遠比顧自己重要，一樣有用才挑對自己好的；他一出牌就恢復正常（使用者 2027-01-03 定的）。
// from：連蓋幾張開始擋；far：中間每隔一張，有用的程度打幾折。數字是電腦對打幾萬局比出來的：第 2 張就要擋，等到第 5 張，他已經把快接得上的都蓋掉，幾乎擋不住了
export const STOP = { from: 2, far: .5 };
function jam(v, c) {
  const foes = v.left.map((_, p) => p).filter(p => p !== v.me && v.left[p] && streak(v, p) >= STOP.from), dark = v.left.reduce((a, n, p) => p === v.me ? a : a + n + v.covs[p], 0); let s = 0;   // dark：我看不到的牌有幾張
  for (const p of foes) { let miss = 1; for (const d of val(c) === 7 ? [-1, 1] : [val(c) > 7 ? 1 : -1]) for (let w = val(c) + d, f = 1; w > 0 && w < 14; w += d, f *= STOP.far) { const x = (w + 10) % 13 * 4 + su(c); if (v.mine.includes(x)) break; if (!v.hand.includes(x)) miss *= 1 - f * v.left[p] / dark; } s += 1 - miss; }   // 我自己蓋掉的，後面就永遠接不過去
  return s;
}
function sev(v, lv) {
  const l = moves(v), same = (c, dir) => v.hand.filter(x => su(x) === su(c) && x !== c && (dir > 0 ? val(x) > val(c) : val(x) < val(c)));
  const go = !l.length && lv > 1 ? bold(v) : null; if (go !== null) return [go];
  if (!l.length) return [[...v.hand].map(c => { const w = val(c); return { c, s: w + (w > 7 ? same(c, 1) : same(c, -1)).reduce((a, x) => a + val(x), 0) }; }).sort((a, b) => a.s - b.s)[0].c];   // 蓋掉一張，外面的自己也出不去了，要一起算
  const good = c => { const w = val(c), side = d => { const mine = same(c, d), out = d > 0 ? 13 - w : w - 1; return mine.reduce((a, x) => a + 4 + val(x), 0) - (out - mine.length) * 2.2; }; return w === 7 ? side(1) + side(-1) : side(w > 7 ? 1 : -1) + (w === 1 || w === 13 ? -1 : 0); };
  const stop = c => lv ? jam(v, c) : 0; return l.sort((a, b) => stop(b[0]) - stop(a[0]) || good(b[0]) - good(a[0]))[0];
}
export const bot = (v, lv = 2, rnd = Math.random) => v.k === 'sev' ? sev(v, lv) : big2(v, lv, rnd);
// 給真人的提示：能出就一定給一手，喊過要自己決定
export function hint(v) { const l = moves(v); if (!l.length) return []; const b = bot(v); if (b.length) return b; return l.map(c => ({ c, s: need(without(v.hand, c)) })).sort((a, b) => a.s - b.s)[0].c; }
// 牌型按鈕：每一種牌型有哪幾手。輪到我時只留能出的；同樣大小只留一手（留最不拆牌的），拆得最少的排前面
export function groups(v) { const o = {}; for (const c of v.turn === v.me && !v.end ? moves(v) : combos(v.hand)) if (c.length > 1) (o[type(c).t] ??= []).push({ c, s: need(without(v.hand, c)) }); for (const t in o) { const seen = new Set(); o[t] = o[t].sort((a, b) => a.s - b.s).map(x => x.c).filter(c => { const k = c.map(rk).sort(by).join(); return !seen.has(k) && seen.add(k); }); } return o; }
// 電腦換三張：丟掉湊不進牌型的小牌，留著老二和 A
export function botSwap(h) { const out = []; while (out.length < 3) { const left = without(h, out), now = need(left), l = left.filter(c => rk(c) < 8).map(c => ({ c, s: now - need(without(left, [c])) })).sort((a, b) => b.s - a.s || a.c - b.c)[0]; if (!l || l.s < 1.05) break; out.push(l.c); } return out; }
