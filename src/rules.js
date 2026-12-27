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
// cap：大老二有人「拉」（剩一張）時的規矩，每一家都算，不只他的上家（使用者 2026-12-27 指定）。must 單張一定要出最大、pay 可以不出最大但他贏了要一個人賠三家、free 不管
export const CAPS = ['must', 'pay', 'free'];
// 現在有沒有別人拉了，而且這一輪他還能出
const pulled = v => v.left.some((n, p) => n === 1 && p !== v.me && !v.out?.[p]);
export function start(k, rnd = Math.random, cap = 'must') {
  const d = deck(rnd), n = 4, hands = Array.from({ length: n }, (_, i) => sort(k, d.slice(i * 13, i * 13 + 13))), lead = k === 'sev' ? id(SUITS[Math.floor(rnd() * 4)] + '7') : C3, turn = hands.findIndex(h => h.includes(lead));   // lead：這一局一定要先出的牌。排七每局抽一張 7
  return { k, n, lead, hands, turn, first: turn, log: [], end: 0, ...(k === 'sev' ? { row: [null, null, null, null], cov: hands.map(() => []) } : { cap, top: null, out: hands.map(() => false) }) };
}
const fits = (row, c) => { const r = row[su(c)], v = val(c); return v === 7 || !!r && (v === r[0] - 1 || v === r[1] + 1); };
const nextOf = s => { let q = s.turn; do q = (q + 1) % s.n; while (s.out?.[q]); return q; };
// 這一手為什麼不能出。空字串是可以。v 是 view()，所以手機在送出去之前也能先判斷
export function why(v, c) {
  if (v.end) return '這一局已經結束了'; if (v.turn !== v.me) return '還沒輪到你'; if (c.some(x => !v.hand.includes(x))) return '你沒有這張牌';
  if (v.k === 'sev') { if (c.length !== 1) return '一次出一張'; if (!v.log.length) return c[0] === v.lead ? '' : `第一張要出${name(v.lead)}`; return fits(v.row, c[0]) || !v.hand.some(x => fits(v.row, x)) ? '' : '還有牌可以出，不能蓋牌'; }
  if (!c.length) return v.top ? '' : '輪到你先出，不能過'; const t = type(c); if (!t) return '這樣湊不成牌型'; if (!v.log.length && !c.includes(v.lead)) return `第一手要有${name(v.lead)}`; if (v.top && !beats(type(v.top.c), t)) return BIG[t.t] || t.t === type(v.top.c).t ? '比桌上的小' : `桌上是${TYPE[type(v.top.c).t]}，牌型不一樣`;
  return (v.cap || 'must') === 'must' && t.t === 'one' && pulled(v) && c[0] !== Math.max(...v.hand) ? '有人只剩一張，單張要出最大的' : '';
}
// 每個人只拿得到自己的牌；別人蓋了什麼也看不到，打完才全部攤開
export function view(s, me) {
  const v = { k: s.k, n: s.n, lead: s.lead, me, turn: s.turn, first: s.first, end: s.end, hand: s.hands[me], left: s.hands.map(h => h.length), log: s.log.map(x => x.cover && x.p !== me && !s.end ? { p: x.p, cover: 1 } : x), next: nextOf(s) };
  if (s.k === 'sev') Object.assign(v, { row: s.row, mine: s.cov[me], covs: s.cov.map(c => c.length), must: !!s.log.length && !s.end && !s.hands[me].some(c => fits(s.row, c)) }); else Object.assign(v, { cap: s.cap || 'must', top: s.top, out: s.out });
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
  n.log.push(x); if (!c.length) n.out = s.out.map((o, i) => o || i === p); else { n.top = x; if (!n.hands[p].length) { n.end = 1; return n; } }
  n.turn = nextOf(n); if (n.top.p === n.turn) { n.top = null; n.out = s.out.map(() => false); } return n;
}
// 包賠的規則下，現在是不是非出最大的單張不可（不出，拉的人贏了就要賠三家）
export const tight = v => v.k === 'big2' && v.cap === 'pay' && !v.end && pulled(v) && (!v.top || v.top.c.length === 1 && Math.max(...v.hand) > v.top.c[0]);
// 打完了，看有沒有人要包賠：贏家剩一張之後、贏的那一輪，誰單張沒出最大（或壓得過卻喊過）。好幾家都沒頂，算最後那個。沒有就是 -1
export function blame(s) {
  const end = s.log.at(-1); if (s.k !== 'big2' || s.cap !== 'pay' || !s.end || end.c.length !== 1) return -1;
  let top = null, out = new Set(), who = -1; const last = s.log.slice(0, -1).findLastIndex(x => x.p === end.p);   // last：贏家上一次出手，從那之後他就只剩一張
  s.log.slice(0, -1).forEach((x, i) => {
    if (!top && x.p !== end.p) who = -1; if (x.c.length) top = x; else out.add(x.p);   // 別人領出新的一輪，前一輪的不算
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
function big2(v) {
  let all = moves(v); if (!all.length) return []; const win = all.find(c => c.length === v.hand.length); if (win) return win;
  if (v.left[v.next] === 1 || tight(v)) { const max = Math.max(...v.hand); if (tight(v) && v.top) return [max]; all = all.filter(c => c.length > 1 || c[0] === max); if (!all.length) return []; }   // 下家剩一張，或沒頂要包賠：單張只出最大的
  const few = Math.min(...v.left.filter((_, i) => i !== v.me)), base = need(v.hand), hot = few <= 3 ? 1 : 0, now = v.top;
  const list = all.map(c => { const t = type(c), top = c.filter(x => rk(x) === 12).length, a = c.filter(x => rk(x) === 11).length, five = c.length === 5; let s = need(without(v.hand, c)); if (now) s += hot ? 0 : BIG[t.t] ? .9 : five ? 0 : top * .75 + a * .2; else { s += hot ? -(t.v / 400) : top * .5; if (v.left[v.next] === 1 && t.t === 'one') s += 2; else if (few <= 2 && c.length <= few) s += .5; } return { c, s }; }).sort((a, b) => a.s - b.s || Math.max(...a.c) - Math.max(...b.c));
  return now && list[0].s > base - (hot ? -.6 : .15) ? [] : list[0].c;
}
function sev(v) {
  const l = moves(v), same = (c, dir) => v.hand.filter(x => su(x) === su(c) && x !== c && (dir > 0 ? val(x) > val(c) : val(x) < val(c)));
  if (!l.length) return [[...v.hand].map(c => { const w = val(c); return { c, s: w + (w > 7 ? same(c, 1) : same(c, -1)).reduce((a, x) => a + val(x), 0) }; }).sort((a, b) => a.s - b.s)[0].c];   // 蓋掉一張，外面的自己也出不去了，要一起算
  const good = c => { const w = val(c), side = d => { const mine = same(c, d), out = d > 0 ? 13 - w : w - 1; return mine.reduce((a, x) => a + 4 + val(x), 0) - (out - mine.length) * 2.2; }; return w === 7 ? side(1) + side(-1) : side(w > 7 ? 1 : -1) + (w === 1 || w === 13 ? -1 : 0); };
  return l.sort((a, b) => good(b[0]) - good(a[0]))[0];
}
export const bot = v => v.k === 'sev' ? sev(v) : big2(v);
// 給真人的提示：能出就一定給一手，喊過要自己決定
export function hint(v) { const l = moves(v); if (!l.length) return []; const b = bot(v); if (b.length) return b; return l.map(c => ({ c, s: need(without(v.hand, c)) })).sort((a, b) => a.s - b.s)[0].c; }
// 牌型按鈕：每一種牌型有哪幾手。輪到我時只留能出的；同樣大小只留一手（留最不拆牌的），拆得最少的排前面
export function groups(v) { const o = {}; for (const c of v.turn === v.me && !v.end ? moves(v) : combos(v.hand)) if (c.length > 1) (o[type(c).t] ??= []).push({ c, s: need(without(v.hand, c)) }); for (const t in o) { const seen = new Set(); o[t] = o[t].sort((a, b) => a.s - b.s).map(x => x.c).filter(c => { const k = c.map(rk).sort(by).join(); return !seen.has(k) && seen.add(k); }); } return o; }
// 電腦換三張：丟掉湊不進牌型的小牌，留著老二和 A
export function botSwap(h) { const out = []; while (out.length < 3) { const left = without(h, out), now = need(left), l = left.filter(c => rk(c) < 8).map(c => ({ c, s: now - need(without(left, [c])) })).sort((a, b) => b.s - a.s || a.c - b.c)[0]; if (!l || l.s < 1.05) break; out.push(l.c); } return out; }
