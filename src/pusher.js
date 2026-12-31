// 推幣機的規則：金幣穿過釘子板、被推、掉下來、拉霸、開獎。不碰畫面，亂數由外面給，所以可以用電腦投幾萬枚量回收率
// 座標：x 左右（0～W）、y 前後（0 是最裡面、E 是前緣）、h 離推板多高。l（層）：2 還在推板上、1 疊在別的金幣上、0 貼著台面
export const W = 560, E = 392, BACK = 22, NEAR = 14, FAR = 122, WALL = 178, PERIOD = 3.2, DT = 1 / 60;   // BACK：釘子板的正面，金幣貼著它掉下來。推盤最裡面縮到 NEAR，比釘子板還後面，所以縮回去時上面的東西會被板子擋住、全部掉到下一層。WALL：每台的兩側擋板至少到這裡，再往前（side）兩邊是空的，從旁邊掉出去就沒收；前面掉下去的全部算分
export const COIN = 10, LAMPS = 7, FULL = 210;   // 一枚 10 金幣；推下 7 顆薯球開一次獎；台面最多幾枚
// c 金幣、b 大金幣（抵 10 枚）、d 鑽石（抵 50 枚）、g 扭蛋（抵 2 枚，再抽一隻公仔）、s 薯球（亮一盞燈）、m 神秘寶箱（三選一）、r 骰子（擲幾點給幾份）、k 字卡（n 是第幾張）、w 閃電劈出來的銀星幣（抵 3 枚）、h 金幣塔（n 是幾枚；base 是還在蓋）。特殊幣落到台面就發動：x 炸彈、t 颱風、z 閃電。只有金幣會被沒收，獎品掉到旁邊會再掉一次
export const KIND = { c: { r: 19, kg: 1, v: 1, n: '金幣' }, b: { r: 29, kg: 3, v: 10, n: '大金幣' }, d: { r: 24, kg: 1.6, v: 50, n: '鑽石' }, g: { r: 27, kg: 1.2, v: 2, n: '扭蛋' }, s: { r: 24, kg: 1, v: 0, n: '薯球' }, m: { r: 28, kg: 7, v: 0, n: '神秘寶箱' }, r: { r: 25, kg: 2.2, v: 0, n: '骰子' }, k: { r: 27, kg: 0.6, v: 0, n: '字卡' }, w: { r: 21, kg: 1.2, v: 3, n: '銀星幣' }, x: { r: 24, kg: 4, v: 0, n: '炸彈' }, t: { r: 24, kg: 1.6, v: 0, n: '颱風' }, z: { r: 24, kg: 1.6, v: 0, n: '閃電' }, h: { r: 64, kg: 1, v: 0, n: '金幣塔' } }, SAFE = { m: 1, r: 1, k: 1, g: 1, s: 1, h: 1 }, WILD = { x: 1, t: 1, z: 1 };
// 重量（kg，一枚金幣是 1）：互相推擠時，輕的讓開、重的走得慢；金幣塔越高越重。HEAVY 以上的掉下來會把旁邊震開；RUB 是摩擦力（每重一點就難推一點）；ROLL 是會滾的球
export const mass = c => c.k === 'h' ? 1 + Math.min(20, c.n * .13) : KIND[c.k].kg, HEAVY = 3, RUB = .4, ROLL = { g: 1, s: 1 };
// 金幣塔：照大型機台的蓋法，ring 枚圍成一圈當一層，下一層錯開半枚往上疊，中間是空的。只蓋在台面正中間（y）；從推盤中間（左右 reach 以內）掉下來的金幣會疊上去。蓋好之前（base）固定在底座上，不會被推走。滿 full 枚送 gift 枚、放開讓金幣往前推；往前讓出 gap 才蓋下一座。val：這個東西推下去抵幾枚
export const STACK = { y: 234, reach: 64, ring: 6, full: 90, gift: 10, gap: 134 }, NUM = { k: 1, h: 1 }, val = c => c.k === 'h' ? c.n : KIND[c.k].v;
// 拉霸：三個一樣的獎在 REEL、兩個一樣是小一號的同一種獎在 TWO（轉到什麼就真的有什麼）。rain 倒幾枚、add 掉一個東西、s 護欄幾秒、x 強力推幾次、d 加倍幾秒、cash 直接給幾枚的錢
// 三台機台都是一枚 10 金幣，差在玩法。side：兩側開口從哪裡開始；odds：每投一枚，多掉一個東西的機會；reel：拉霸各種結果（千分之幾，剩下的是沒中）
export const REEL = { coin: { n: '金幣雨', rain: 5 }, box: { n: '寶箱', add: 'm' }, big: { n: '大金幣', add: 'b' }, egg: { n: '扭蛋', add: 'g' }, ball: { n: '薯球', add: 's' }, guard: { n: '護欄', s: 20 }, push: { n: '強力推', x: 4 }, twice: { n: '金幣加倍', d: 6 }, seven: { n: '七七七', jack: 1 } };
export const TWO = { coin: { n: '+1 枚', rain: 1, w: 2 }, box: { n: '+1 枚', rain: 1, w: 2 }, big: { n: '+2 枚', rain: 2, w: 1 }, egg: { n: '+1 枚', rain: 1, w: 2 }, ball: { n: '+1 枚', rain: 1, w: 2 }, guard: { n: '小護欄 5 秒', s: 5, w: 2 }, push: { n: '用力推一次', x: 1, w: 11 }, twice: { n: '加倍 2 秒', d: 2, w: .3 }, seven: { n: '+5 枚', rain: 5, w: .7 } };   // w：兩個一樣的時候，哪種圖案比較常出現
export const MACHINES = [
  { id: 'fries', n: '薯條嘉年華', s: '颱風特別多，金幣滿天飛', side: 210, odds: { b: 1 / 900, g: 1 / 300, s: 1 / 165, r: 1 / 400, k: 1 / 75, t: 1 / 90, x: 1 / 280, z: 1 / 500 }, reel: { pair: 310, coin: 6, box: 4, big: 2, egg: 4, ball: 8, guard: 10, push: 40, twice: 1, seven: 2 } },
  { id: 'toy', n: '公仔扭蛋屋', s: '扭蛋和炸彈特別多', side: 200, odds: { b: 1 / 1200, g: 1 / 110, s: 1 / 165, r: 1 / 400, k: 1 / 85, x: 1 / 90, t: 1 / 280, z: 1 / 600 }, reel: { pair: 302, coin: 6, box: 4, big: 2, egg: 9, ball: 8, guard: 10, push: 40, twice: 1, seven: 2 } },
  { id: 'gem', n: '鑽石礦坑', s: '閃電特別多，還有鑽石', side: 184, odds: { b: 1 / 1200, g: 1 / 500, s: 1 / 165, r: 1 / 400, k: 1 / 90, z: 1 / 560, t: 1 / 280, x: 1 / 280, d: 1 / 3200 }, reel: { pair: 325, coin: 6, box: 4, big: 2, egg: 3, ball: 8, guard: 13, push: 40, twice: 1, seven: 2 } }
];
export const machine = id => MACHINES.find(m => m.id === id) || MACHINES[0];
// 轉盤：小獎、大獎是機台倒金幣，中獎替正中間的金幣塔加高 30 枚；薯王戰要登入才有，轉到了再抽八分之一，中了拿走大家共用的彩池（資料庫抽，db/pot.sql，機率一樣）
export const PRIZE = { small: { n: '小獎', rain: 10, odds: .56 }, mid: { n: '中獎', add: 'h30', tall: 30, odds: .31 }, big: { n: '特獎', rain: 120, odds: .1 }, jack: { n: '薯王巨獎' } }, FINAL = { n: '薯王戰', one: 8, per: .0004, max: .5, rain: 60 };   // per：上次開獎後每投一枚，轉到薯王戰的機會加多少
export const POOL = { coin: 1, hour: 100 };   // 薯王巨獎（大家共用）：每投一枚漲多少、放著每小時漲多少金幣（要跟 db/pot.sql 一樣，測試會對）
export const PAIL = { full: 50, gifts: [[20, 78], [30, 16], [50, 6]] }, CHAIN = { 24: 2, 36: 4, 50: 8 };   // 被收走的存進薯條桶，滿 50 枚就大放送：倒回 20、30 或整桶 50 枚（後面的數字是多常出現）；推板來回一次掉幾枚就多送幾枚
// 不會一直摃龜：拉霸連摃 DRY 次，下一次一定中
export const DRY = 3;
// 集字：這五根釘子上有字，照順序打中發亮的那個；五個都亮就進入狂熱時間（拉霸口兩倍寬、沒有紅邊、每次都中）
export const WORD = [['薯', 20], ['條', 15], ['三', 16], ['缺', 17], ['一', 25]].map(([t, p]) => ({ t, p })), FEVER = 12;
// 任務：隨時有一個，做到就掉一個寶箱。n 是要做幾次；see 說哪一種事算一次
export const JOBS = { win: { t: '推下 350 枚', n: 350, see: o => o.e === 'win' }, gate: { t: '投進拉霸口 30 次', n: 30, see: o => o.e === 'gate' }, word: { t: '打亮 30 個字', n: 30, see: o => o.e === 'lit' }, stack: { t: '疊上金幣塔 40 枚', n: 40, see: o => o.e === 'stack' }, peg: { t: '打中釘子 950 次', n: 950, see: o => o.e === 'peg' }, boss: { t: '打跑薯條怪', n: 20, see: o => o.e === 'hit' } };
// 薯條怪：任務輪到牠才出來，在釘子板上左右跑，用金幣打牠。一枚只算打中一次
export const BOSS = { h: 116, r: 30 }, boss = M => M.job.id === 'boss' ? W / 2 + 205 * Math.sin(M.g * .75) : null;
const job = (rnd, not) => { const l = Object.keys(JOBS).filter(k => k !== not); return { id: l[Math.floor(rnd() * l.length)], n: 0 }; };
// 機台彩金：每台自己的，每投一枚就多一點，轉到七七七整筆拿走，再從 base 開始
export const JACK = { base: 40, per: .015 };
// 道具：寶箱會送，存起來想用的時候再按。拍機台不用錢，把台面往前震一下，COOL 秒後才能再拍
export const KIT = { guard: { n: '護欄', s: 15 }, push: { n: '強力推', x: 4 }, twice: { n: '加倍', d: 5 } }, COOL = 45;
export const shake = M => { if (M.cool > 0) return false; M.cool = COOL; M.jolt = 14; M.power = Math.max(M.power, 1); return true; };
// 等級：一共投過 n 枚算出現在幾級。越高級要投越多，最多 LV.max 枚一級；升一級掉一個寶箱
export const LV = { from: 40, step: 30, max: 500 }, level = n => { let lv = 1, need = LV.from; while (n >= need) { n -= need; lv++; need = Math.min(LV.max, need + LV.step); } return { lv, at: Math.floor(n), need }; };
// 寶箱裡有什麼（w：多常出現）。一次擺三個、內容都不一樣，選一個；打開一定有東西。cash 是直接進口袋的（一份 10 金幣）、kit 是送一個道具；GOLD：有些是金寶箱，錢三倍
export const CHEST = [{ cash: 10, w: 40 }, { cash: 12, w: 26 }, { cash: 15, w: 12 }, { cash: 20, w: 6 }, { cash: 50, w: 1.2 }, { cash: 120, w: .2 }, { n: '護欄', kit: 'guard', w: 9 }, { n: '強力推', kit: 'push', w: 10 }, { n: '加倍', kit: 'twice', w: 5 }, { n: '扭蛋', add: 'g', k: 'egg', w: 5 }, { n: '薯球', add: 's', k: 'ball', w: 5 }], GOLD = { odds: .06, x: 3 };
export const chests = rnd => { const l = [...CHEST], out = [], x = rnd() < GOLD.odds ? GOLD.x : 1; while (out.length < 3) { let q = rnd() * l.reduce((a, o) => a + o.w, 0), i = l.findIndex(o => (q -= o.w) < 0); const o = l.splice(Math.max(0, i), 1)[0]; out.push(o.cash ? { ...o, cash: o.cash * x, n: `${(o.cash * x * COIN).toLocaleString('en-US')}`, gold: x > 1 } : { ...o, gold: x > 1 }); } for (let i = 2; i; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };
// 骰子：推下去就擲一次，一點 DICE 枚的錢
export const DICE = 2, dice = rnd => { const d = 1 + Math.floor(rnd() * 6); return { d, cash: d * DICE }; };
// 字卡：四句話、一句四個字，後面兩個字比較少見。集成一句給 row 枚的錢，四句都集滿給 all 枚再加名牌，然後重新開始。new 新的、old 重複的
export const WORDS = ['恭喜發財', '心想事成', '金玉滿堂', '招財進寶'], RANK = [{ n: '普通', w: 8.5 }, { n: '普通', w: 8.5 }, { n: '稀有', w: 4.75 }, { n: '超稀有', w: 3.25 }], CARD = { new: 2, old: 1, row: 20, all: 80 };
export const word = n => WORDS[n >> 2][n & 3], rank = n => RANK[n & 3], odds = n => rank(n).w / (WORDS.length * RANK.reduce((a, o) => a + o.w, 0));
export const card = rnd => { let q = rnd(); for (let n = 0; n < 16; n++) { if (q < odds(n)) return n; q -= odds(n); } return 0; };
// 拿到一張字卡：card 是每張有幾張、album 是集滿過幾次。回傳是不是新的、有沒有集成一句、有沒有全滿、給幾枚的錢
export function collect(p, n) { const had = p.card[n] > 0; p.card[n] = (p.card[n] || 0) + 1; const row = !had && [0, 1, 2, 3].every(i => p.card[(n & 12) + i] > 0), all = row && Array.from({ length: 16 }, (_, i) => p.card[i] > 0).every(Boolean); if (all) { p.album++; p.card = {}; } return { had, row, all, cash: (had ? CARD.old : CARD.new) + (row ? CARD.row : 0) + (all ? CARD.all : 0) }; }
export const local = rnd => { const r = rnd() * (PRIZE.small.odds + PRIZE.mid.odds + PRIZE.big.odds); return r < PRIZE.big.odds ? 'big' : r < PRIZE.big.odds + PRIZE.mid.odds ? 'mid' : 'small'; };
export const far = M => FAR + (M.wide ? 30 : 0), front = M => NEAR + (far(M) - NEAR) * (1 - Math.cos(M.t / PERIOD * 2 * Math.PI)) / 2;
// 釘子板：四排釘子，最下面有一個左右移動的入口，掉進去就轉一次拉霸；掉在入口兩邊的紅邊（rim）就被收走
export const TOP = 214, PEG = 5, PEGS = [172, 134, 96, 58].flatMap((h, j) => Array.from({ length: j % 2 ? 6 : 7 }, (_, i) => ({ x: 40 + (j % 2 ? 40 : 0) + i * 80, h }))), GATE = { h: 18, w: 22, rim: 13 }, SPINS = 5;
export const gate = M => W / 2 + 190 * Math.sin(M.g * .9), mouth = M => M.fever > 0 ? { w: GATE.w * 2, rim: 0 } : M.guard > 0 ? { w: GATE.w, rim: 0 } : GATE;   // 護欄打開時紅邊也關掉，一枚都不會被收走
const put = (M, x, y, l, k = 'c', n) => { const r = KIND[k].r, c = { x: Math.max(r, Math.min(W - r, x)), y, l, k, r, ...(NUM[k] ? { n } : {}) }; M.c.push(c); return c; };
// add 裡的字卡寫成「k＋第幾張」、金幣塔寫成「h＋幾枚」
const toss = (M, x, s) => { const k = s[0], c = { ...(NUM[k] ? { n: +s.slice(1) } : {}), x: Math.max(24, Math.min(W - 24, x)), h: TOP + (k === 'c' ? 0 : 26), vx: 0, vh: -40, k, r: KIND[k].r }; M.f.push(c); return c; };
// 多掉的東西：字卡先抽好是哪一張
const more = (k, rnd) => k === 'k' ? k + card(rnd) : k;
export const room = M => M.c.length + M.f.length < FULL;
// 投一枚：從 x 的位置掉進釘子板。太滿就不收，機台自己用力推一次。有機會多掉一個大金幣、鑽石、扭蛋或薯球
export function drop(M, x, rnd) { if (!room(M)) { M.power = Math.max(M.power, 1); return false; } toss(M, x + (rnd() - .5) * 16, 'c'); M.n++; M.jack += JACK.per; let q = rnd(); for (const [k, p] of Object.entries(machine(M.id).odds)) { if (q < p) { M.add.push(more(k, rnd)); break; } q -= p; } return true; }
export const spin = (M, rnd) => { const l = Object.entries(machine(M.id).reel); let q = rnd() * (M.dry >= DRY || M.fever > 0 ? l.reduce((a, x) => a + x[1], 0) : 1000); for (const [k, p] of l) { if (q < p) { M.dry = 0; if (k !== 'pair') return k; const two = Object.entries(TWO); let u = rnd() * two.reduce((a, x) => a + x[1].w, 0); return '2' + (two.find(x => (u -= x[1].w) < 0) || two[0])[0]; } q -= p; } M.dry++; return ''; };
// 拉霸、開獎或寶箱的結果套用到台面上；回傳直接進口袋的有幾枚的錢
export function apply(M, k) { const o = REEL[k] || PRIZE[k] || TWO[String(k).slice(1)] || k; if (!o) return 0; if (o.rain) M.rain += o.rain; if (o.add) M.add.push(o.add); if (o.s) M.guard = Math.max(M.guard, 0) + o.s; if (o.x) M.power += o.x; if (o.d) M.twice = Math.max(M.twice, 0) + o.d; if (o.jack) { const n = Math.floor(M.jack); M.jack = JACK.base; return n; } return o.cash || 0; }
// 互相推擠：先找出哪些靠得夠近，再一對一對推開。用固定的陣列算，手機才跟得上。輕的讓得多、重的讓得少；前後方向再加一點偏心，力量才會往前傳
const AX = new Float64Array(600), AY = new Float64Array(600), AI = new Float64Array(600), PA = new Int16Array(9000), PB = new Int16Array(9000), PD = new Float64Array(9000);
function squeeze(all, f, wall) {
  const n = Math.min(600, all.length); let m = 0; for (let i = 0; i < n; i++) { const c = all[i]; AX[i] = c.x; AY[i] = c.y; AI[i] = c.base ? 1e-6 : 1 / mass(c); }
  for (let i = 0; i < n; i++) { const a = all[i], up = a.l === 2, tall = TALL[a.k]; for (let j = i + 1; j < n; j++) { const b = all[j], dy = AY[j] - AY[i]; if (dy > 106) break; if (a.l !== b.l && (up || b.l === 2 || !tall && !TALL[b.k])) continue; const d = a.r + b.r, dx = AX[j] - AX[i], q = d + 12; if (dx * dx + dy * dy < q * q && m < 9000) { PA[m] = i; PB[m] = j; PD[m++] = d; } } }
  for (let it = 0; it < 5; it++) {
    for (let i = 0; i < n; i++) { const c = all[i], q = c.r; if (c.l < 2 && AY[i] < f + q) AY[i] = f + q; if (AY[i] < wall || c.l === 2) AX[i] = AX[i] < q ? q : AX[i] > W - q ? W - q : AX[i]; }
    for (let k = 0; k < m; k++) { const i = PA[k], j = PB[k], d = PD[k], dx = AX[j] - AX[i], dy = AY[j] - AY[i], q = dx * dx + dy * dy; if (q >= d * d) continue; const s = Math.sqrt(q) || .01, u = (d - s) / s, ux = (dx || (i % 2 ? .5 : -.5)) * u, uy = dy * u, p = AI[i], o = AI[j], x = o / (p + o), g = dy > 0 ? .7 * o / (.7 * o + .3 * p) : o / (p + o); AX[i] -= ux * (1 - x); AX[j] += ux * x; AY[i] -= uy * (1 - g); AY[j] += uy * g; }
  }
  for (let i = 0; i < n; i++) { all[i].x = AX[i]; all[i].y = AY[i]; }
}
// 重的東西掉到下一層：旁邊的往外震開，越重震得越遠
const drag = c => 1 / (1 + Math.max(0, mass(c) - 1) * RUB), climb = .62; const thud = (c, all, out) => { const w = mass(c); for (const o of all) { if (o === c || o.l === 2 || o.gone) continue; const dx = o.x - c.x, dy = o.y - c.y, d = Math.sqrt(dx * dx + dy * dy) || 1, q = 1 - (d - o.r - c.r) / 40; if (q > 0) { const v = Math.min(1.2, q) * Math.min(9, w * 1.5) / Math.max(1, mass(o)); o.x += dx / d * v; o.y += dy / d * v; } } out.push({ e: 'thud', c }); };
const close = (a, b, k) => { const dx = a.x - b.x, dy = a.y - b.y, r = (a.r + b.r) * k; return dx * dx + dy * dy < r * r; }, TALL = { g: 1, s: 1, m: 1, r: 1, x: 1, h: 1 }, LOW = [0, 1], keep = (M, v, out, rnd) => { M.pail += v; if (M.pail < PAIL.full) return; M.pail -= PAIL.full; let q = rnd() * PAIL.gifts.reduce((a, x) => a + x[1], 0); const n = (PAIL.gifts.find(x => (q -= x[1]) < 0) || PAIL.gifts[0])[0]; M.rain += n; out.push({ e: 'pail', n }); };
// 塔加高 n 枚（x 是疊上去的那枚金幣，轉盤送的沒有）。正在蓋的優先，沒有就加在剛放開的那一座
function raise(M, n, x, out) { const o = M.c.find(c => c.base) || M.c.find(c => c.k === 'h'); if (!o) { M.add.push('h' + n); return; } const full = o.base && o.n + n >= STACK.full, more = full ? STACK.gift : 0; o.n += n + more; if (full) o.base = 0; out.push({ e: 'stack', c: o, x, n: o.n, up: n, more }); }
export function step(M, rnd) {
  const out = [], was = front(M); M.g += DT; M.t += DT; if (M.t >= PERIOD) { M.t -= PERIOD; M.chain = 0; M.wide = M.power > 0; if (M.wide) M.power--; } if (M.guard > 0) { M.guard -= DT; if (M.guard <= 0) { M.guard = 0; out.push({ e: 'open' }); } } if (M.cool > 0) M.cool = Math.max(0, M.cool - DT); if (M.twice > 0) M.twice = Math.max(0, M.twice - DT); if (M.fever > 0) { M.fever -= DT; if (M.fever <= 0) { M.fever = 0; out.push({ e: 'cool' }); } }
  // 還在天上的：金幣雨直接落在台面後半，大獎品從最上面掉
  if (M.rain > 0 && M.c.length + M.f.length < FULL + 20 && ++M.tick % 4 === 0) { M.rain--; let x = 34 + rnd() * (W - 68); const y = Math.max(48, front(M)) + 30 + rnd() * 120, h = M.c.find(o => o.k === 'h' && Math.hypot(o.x - x, o.y - y) < o.r + 22); if (h) x = h.x + (x < h.x ? -1 : 1) * (h.r + 24); const c = put(M, x, y, 1); c.sky = true; out.push({ e: 'rain', c }); }
  if (M.add.length && ++M.tick % 20 === 0) { const s = M.add.shift(); if (s[0] === 'h') raise(M, +s.slice(1), null, out); else toss(M, 80 + rnd() * (W - 160), s); }
  const old = M.c.find(c => c.k === 'h'); if (!old || !old.base && Math.hypot(old.x - W / 2, old.y - STACK.y) > STACK.gap && !M.c.some(c => c.base)) M.c.push({ x: W / 2, y: STACK.y, l: 0, k: 'h', n: 0, r: 8, base: 1 }); else if (old.r < KIND.h.r) old.r = Math.min(KIND.h.r, old.r + .8);
  // 釘子板
  const gx = gate(M), mo = mouth(M), bx = boss(M); for (const c of M.f) {
    const h0 = c.h; c.vh -= 900 * DT; c.x += c.vx * DT; c.h += c.vh * DT; if (c.x < c.r) { c.x = c.r; c.vx = Math.abs(c.vx) * .6; } if (c.x > W - c.r) { c.x = W - c.r; c.vx = -Math.abs(c.vx) * .6; }
    if (c.k === 'c') for (const [i, p] of PEGS.entries()) { const dx = c.x - p.x, dh = c.h - p.h, d = Math.hypot(dx, dh), m = 13 + PEG; if (d >= m) continue; const nx = d ? dx / d : 1, nh = d ? dh / d : 0, v = c.vx * nx + c.vh * nh; c.x = p.x + nx * m; c.h = p.h + nh * m; if (v < 0) { c.vx -= v * nx * 1.42; c.vh -= v * nh * 1.42; } c.vx += (rnd() - .5) * 150; out.push({ e: 'peg', c, i }); if (i === WORD[M.word].p && !M.fever) { out.push({ e: 'lit', c, i: M.word }); if (++M.word === WORD.length) { M.word = 0; M.fever = FEVER; out.push({ e: 'fever' }); } } }
    if (bx !== null && c.k === 'c' && !c.hit) { const dx = c.x - bx, dh = c.h - BOSS.h, d = Math.hypot(dx, dh) || 1; if (d < BOSS.r + 13) { c.hit = true; c.vx = dx / d * 190; c.vh = Math.max(60, dh / d * 190); out.push({ e: 'hit', c }); } }
    if (c.k === 'c' && h0 > GATE.h && c.h <= GATE.h && Math.abs(c.x - gx) < mo.w + mo.rim) { if (Math.abs(c.x - gx) >= mo.w) { c.eaten = true; out.push({ e: 'bite', c }); keep(M, 1, out, rnd); } else if (M.spins < SPINS) { M.spins++; c.eaten = true; out.push({ e: 'gate', c }); } }
  }
  M.f = M.f.filter(c => { if (c.eaten) return false; if (c.h > 0) return true; const n = put(M, c.x, BACK + c.r + rnd() * 4, 2, c.k, c.n); n.fall = -c.vh; out.push({ e: 'land', c: n }); return false; });
  // 推板和金幣互推（薯球、扭蛋很高，疊在上面那層的金幣也會碰到它）。推盤往回縮時，上面的東西被釘子板擋住，就從前緣掉下來。球有一點速度（vy），掉下來會自己滾一段
  const f = front(M), df = f - was, all = M.c.sort((a, b) => a.y - b.y), wall = M.guard > 0 ? 1e9 : machine(M.id).side; const jolt = M.jolt > 0 ? M.jolt-- && 1.3 : 0; for (const c of all) { c.px = c.x; c.py = c.y; if (c.l < 2) c.y += jolt * drag(c); if (c.l === 2) c.y = Math.max(BACK + c.r, c.y + df); else if (c.vy > 0) { c.y += c.vy; c.vy = c.vy > .08 ? c.vy * .93 : 0; } }
  squeeze(all, f, wall);
  // 摩擦力：重的被推一下只滑一點點，除非推盤直接頂到它。後面的金幣推不動、擠得太近，就會爬到別的金幣上面
  for (const c of all) if (c.base) { c.x = W / 2; c.y = STACK.y; } else if (c.l < 2 && c.slow !== 1) { const k = c.slow = drag(c); if (k < 1) { c.x = c.px + (c.x - c.px) * k; c.y = Math.max(f + c.r, c.py + (c.y - c.py) * k); } }
  const low = all.filter(c => c.l === 0); for (let i = low.length - 1; i > 0; i--) { const c = low[i]; if (c.k !== 'c') continue; for (let j = i + 1; j < low.length && low[j].y - c.y < 40; j++) if (!TALL[low[j].k] && close(low[j], c, climb)) { c.l = 1; low.splice(i, 1); break; } }
  const tower = all.find(c => c.base); for (const c of all) {
    if (c.l === 2 && c.y > f) {
      c.y = Math.max(c.y, f + c.r * .7); if (c.k === 'c' && tower && Math.abs(c.x - W / 2) < STACK.reach && tower.base) { c.gone = true; raise(M, 1, c, out); continue; }
      c.l = low.some(o => close(o, c, .55)) ? 1 : 0; if (!c.l) low.push(c); if (ROLL[c.k]) c.vy = 1.5; if (mass(c) >= HEAVY) thud(c, all, out); out.push({ e: 'slip', c });
    } else if (c.l === 1) { let n = 0, sx = 0, sy = 0, near = false; for (const o of low) { const dy = o.y - c.y; if (dy > 60 || dy < -60) continue; const dx = o.x - c.x, r = o.r + c.r, q = (dx * dx + dy * dy) / (r * r); if (q < .64) { n++; sx += o.x - o.px; sy += o.y - o.py; } if (q <= .5476) near = true; } if (n) { c.x += sx / n; c.y += sy / n; } if (!near) { c.l = 0; low.push(c); } }
  }
  // 特殊幣：從推板掉到台面後過一下就發動。炸彈把旁邊的往前轟、颱風捲著金幣轉兩秒多往前走、閃電把最近的五枚變成銀星幣
  if (M.wind) { const w = M.wind; w.t -= DT; w.y = Math.min(E - 90, w.y + .35); for (const c of all) { if (c.l === 2) continue; const dx = c.x - w.x, dy = c.y - w.y, d = Math.hypot(dx, dy) || 1; if (d < 125) { const w = drag(c), q = (1 - d / 125) * 2.2 * w; c.x += -dy / d * q - dx / d * .3 * w; c.y += dx / d * q + .35 * w; } } if (w.t <= 0) M.wind = null; }
  for (const c of all) if (WILD[c.k] && c.l < 2 && (c.fuse = (c.fuse ?? 40) - 1) <= 0) { c.gone = true; if (c.k === 'x') for (const o of all) { const dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy) || 1; if (o !== c && o.l < 2 && d < 160) { const q = (1 - d / 160) * 70 * drag(o); o.x += dx / d * q * .35; o.y += Math.max(dy / d, .25) * q; } } let more = 0; if (c.k === 't') M.wind = { x: c.x, y: c.y, t: 2.4 }; const hit = c.k === 'z' ? all.filter(o => o.k === 'c' && o.l < 2).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)).slice(0, 5) : []; for (const o of hit) { o.k = 'w'; o.r = KIND.w.r; more += KIND.w.v - 1; } out.push({ e: 'wild', c, hit, more }); }
  if (tower?.base) { tower.x = W / 2; tower.y = STACK.y; } M.c = all.filter(c => {
    if (c.gone) return false; if (c.y > E) { const plus = M.twice > 0 ? val(c) : 0, v = val(c) + plus; out.push({ e: 'win', c, v, plus }); const add = CHAIN[++M.chain]; if (add) { M.rain += add; out.push({ e: 'chain', n: M.chain, more: add }); } if (c.k === 's') M.lamps++; return false; }
    if (c.y >= wall && (c.x < -2 || c.x > W + 2)) { if (SAFE[c.k]) { M.add.push(NUM[c.k] ? c.k + c.n : c.k); out.push({ e: 'back', c }); return false; } const v = val(c); out.push({ e: 'lost', c, v }); keep(M, v, out, rnd); return false; } return true;
  });
  for (const o of [...out]) if (JOBS[M.job.id].see(o) && ++M.job.n >= JOBS[M.job.id].n) { const id = M.job.id; M.job = job(rnd, id); M.add.push('m'); out.push({ e: 'job', id }); }
  return out;
}
export const blank = id => ({ id, t: 0, g: 0, c: [], f: [], add: [], rain: 0, tick: 0, lamps: 0, spins: 0, guard: 0, power: 0, wide: false, pail: 0, chain: 0, n: 0, dry: 0, word: 0, fever: 0, twice: 0, jack: JACK.base, cool: 0, jolt: 0, wind: null, job: job(Math.random) });
// 新台面：先自己投到滿，再把推下去的不算。這樣一開始就跟玩到一半的一樣滿。had：上一次的塔疊到幾枚，接著疊
export const tower = M => M.c.reduce((a, c) => a + (c.k === 'h' ? c.n : 0), 0) + M.add.reduce((a, k) => a + (k[0] === 'h' ? +k.slice(1) : 0), 0);   // 塔上一共幾枚
export function fresh(id, rnd, had) { const M = Object.assign(blank(id), { job: job(rnd) }), o = machine(id).odds; M.c.push({ x: W / 2, y: STACK.y, l: 0, k: 'h', n: 0, r: KIND.h.r, base: 1 }); for (let y = 134; y < E - 20; y += 37) for (let x = 24 + (y % 74 ? 18 : 0); x < W - 18; x += 40) put(M, x + rnd() * 3, y + rnd() * 3, 0); for (let i = 0; i < 60 * 46; i++) { if (i % 26 === 0 && M.c.length < FULL - 6) { let q = rnd(), k = 'c'; for (const [a, p] of Object.entries(o)) { if (q < p) { k = a; break; } q -= p; } put(M, 30 + rnd() * (W - 60), BACK + 20, 2, k, +more(k, rnd).slice(1) || 0); } step(M, rnd); } const h = M.c.find(c => c.k === 'h'), n = had ?? h.n + Math.floor(rnd() * 40); Object.assign(h, { x: W / 2, y: STACK.y, base: 1, n: Math.min(STACK.full - 1, n) }); M.c = M.c.filter(c => c.k !== 'h' || c === h); return Object.assign(M, { f: [], add: [], rain: had ? had - h.n : 0, lamps: 0, spins: 0, pail: 0, chain: 0, n: 0, dry: 0, word: 0, fever: 0, twice: 0, jack: JACK.base, cool: 0, jolt: 0, wind: null, job: job(rnd) }); }
const r1 = x => Math.round(x * 10) / 10;
export const pack = M => ({ id: M.id, t: +M.t.toFixed(3), c: [...M.c.map(c => [r1(c.x), r1(c.y), c.l, c.k, c.n, c.base || undefined]), ...M.f.map(c => [r1(c.x), BACK + 24, 2, c.k, c.n]), ...M.add.map(k => [W / 2, BACK + 24, 2, k[0], NUM[k[0]] ? +k.slice(1) : undefined])], job: M.job, ...Object.fromEntries(['lamps', 'spins', 'guard', 'power', 'pail', 'rain', 'dry', 'word', 'fever', 'twice', 'jack', 'cool'].map(k => [k, k === 'jack' ? r1(M[k]) : Math.round(M[k])])) });
export function unpack(p) { try { const c = p.c.map(([x, y, l, k, n, b]) => ({ x, y, l, k, r: KIND[k].r, ...(k === 'k' ? { n: Number.isInteger(n) && n >= 0 && n < 16 ? n : 0 } : k === 'h' ? { n: Number.isInteger(n) && n >= (b ? 0 : 1) ? Math.min(n, 900) : 2, ...(b ? { base: 1 } : {}) } : {}) })), add = [];
  for (let i = c.length - 1; i >= 0; i--) if (c[i].k === 'h') { if (c[i].base) Object.assign(c[i], { x: W / 2, y: STACK.y }); else if (c[i].n < STACK.full) add.push('h' + c.splice(i, 1)[0].n); }   // 舊版散在各處的小塔，併到中間這座
  const n = (k, max) => Number.isFinite(p[k]) ? Math.max(0, Math.min(max, p[k])) : 0; return MACHINES.some(m => m.id === p.id) && c.length && c.length <= FULL + 40 && c.every(o => Number.isFinite(o.x) && Number.isFinite(o.y) && [...LOW, 2].includes(o.l)) ? Object.assign(blank(p.id), { t: n('t', PERIOD - .01), c, add, lamps: n('lamps', 99), spins: n('spins', SPINS), guard: n('guard', 120), power: n('power', 40), pail: n('pail', PAIL.full - 1), rain: n('rain', 400), dry: n('dry', DRY), word: n('word', WORD.length - 1), fever: n('fever', FEVER), twice: n('twice', 60), jack: Math.max(JACK.base, n('jack', 1e5)), cool: n('cool', COOL), ...(JOBS[p.job?.id] && p.job.n >= 0 && p.job.n < JOBS[p.job.id].n ? { job: { id: p.job.id, n: p.job.n } } : {}) }) : null; } catch { return null; } }
// 扭蛋：一半的機會一定是還沒有的，不會最後一隻永遠抽不到。got 是每隻有幾個、paid 是集滿過幾套
export const TOYS = 10; export function toy(got, paid, ids, rnd) { const lack = ids.filter(i => !(got[i] > paid)), l = lack.length && rnd() < .5 ? lack : ids; return l[Math.floor(rnd() * l.length)]; }
