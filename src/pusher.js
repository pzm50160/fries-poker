// 推幣機的規則：金幣穿過釘子板、被推、掉下來、拉霸、開獎。不碰畫面，亂數由外面給，所以可以用電腦投幾萬枚量回收率
// 座標：x 左右（0～W）、y 前後（0 是最裡面、E 是前緣）、h 離推板多高。l（層）：2 還在推板上、0 貼著台面、1 3 4 疊在別的上面第二三四層。力、摩擦、碰撞、疊放都在 physics.js 算，這裡沒有「多好推」的數字
import { move, land, speed, G } from './physics.js';
export { G as GRAVITY };
export const W = 560, E = 392, BACK = 22, NEAR = 14, FAR = 122, WALL = 178, PERIOD = 3.2, DT = 1 / 60;   // BACK：釘子板的正面，金幣貼著它掉下來。推盤最裡面縮到 NEAR，比釘子板還後面，所以縮回去時上面的東西會被板子擋住、全部掉到下一層。WALL：每台的兩側擋板至少到這裡，再往前（side）兩邊是空的，從旁邊掉出去就沒收；前面掉下去的全部算分
export const COIN = 10, LAMPS = 7, FULL = 260;   // 一枚 10 金幣；推下 7 顆薯球開一次獎；台面最多幾枚
// c 金幣、b 大金幣（抵 10 枚）、d 鑽石（抵 50 枚）、g 扭蛋（抵 2 枚，再抽一隻公仔）、s 薯球（亮一盞燈）、m 神秘寶箱（三選一）、r 骰子（擲幾點給幾份）、k 字卡（n 是第幾張）、w 閃電劈出來的銀星幣（抵 3 枚）、h 金幣塔（n 是幾枚、goal 要疊到幾枚；base 是還在蓋）。特殊幣落到台面就發動：x 炸彈、t 颱風、z 閃電。只有金幣會被沒收，獎品掉到旁邊會再掉一次
export const KIND = { c: { r: 19, kg: 1, v: 1, n: '金幣' }, b: { r: 29, kg: 3, v: 10, n: '大金幣' }, d: { r: 24, kg: 1.6, v: 50, n: '鑽石' }, g: { r: 27, kg: 1.2, v: 2, n: '扭蛋' }, s: { r: 24, kg: 1, v: 0, n: '薯球' }, m: { r: 28, kg: 7, v: 0, n: '神秘寶箱' }, r: { r: 25, kg: 2.2, v: 0, n: '骰子' }, k: { r: 27, kg: 0.6, v: 0, n: '字卡' }, w: { r: 21, kg: 1.2, v: 3, n: '銀星幣' }, x: { r: 24, kg: 4, v: 0, n: '炸彈' }, t: { r: 24, kg: 1.6, v: 0, n: '颱風' }, z: { r: 24, kg: 1.6, v: 0, n: '閃電' }, h: { r: 64, kg: 1, v: 0, n: '金幣塔' } }, SAFE = { m: 1, r: 1, k: 1, g: 1, s: 1, h: 1 }, WILD = { x: 1, t: 1, z: 1 };
// 重量（kg，一枚金幣是 1）：金幣塔就是上面有幾枚就多重。HEAVY 以上的掉下來會把旁邊震開；ROLL 是會滾的球
export const mass = c => c.k === 'h' ? Math.max(1, c.n) : KIND[c.k].kg, HEAVY = 3, ROLL = { g: 1, s: 1 };
// 金幣塔：平常沒有，每投一枚有 odds 的機會在台面正中間（y）冒出底座，最晚投 late 枚一定出現；要疊多高也是隨機（sizes：n 枚、蓋滿送 gift 枚、w 出現的比重）。照大型機台的蓋法，ring 枚圍成一圈當一層，下一層錯開半枚往上疊，中間是空的；從推盤中間（左右 reach 以內）掉下來的金幣會疊上去。蓋好之前（base）固定在底座上，蓋滿就放開讓金幣往前推，倒了就沒有了，等下一次。max：最高疊到幾枚，再多的就倒在台面上。val：這個東西推下去抵幾枚
// rr：每一枚的中心離塔中心多遠
export const STACK = { y: 254, reach: 84, ring: 6, rr: 48, odds: 1 / 300, late: 700, sizes: [{ n: 36, gift: 4, w: 30 }, { n: 48, gift: 6, w: 35 }, { n: 60, gift: 8, w: 25 }, { n: 72, gift: 10, w: 10 }], max: 84 }, NUM = { k: 1, h: 1 }, val = c => c.k === 'h' ? c.n : KIND[c.k].v;
// 拉霸：三個一樣的獎在 REEL、兩個一樣是小一號的同一種獎在 TWO（轉到什麼就真的有什麼）。rain 倒幾枚、add 掉一個東西、s 護欄幾秒、x 強力推幾次、d 加倍幾秒、cash 直接給幾枚的錢
// 三台機台都是一枚 10 金幣，差在玩法。side：兩側開口從哪裡開始；odds：每投一枚，多掉一個東西的機會；reel：拉霸各種結果（千分之幾，剩下的是沒中）
export const REEL = { coin: { n: '金幣雨', rain: 5 }, box: { n: '寶箱', add: 'm' }, big: { n: '大金幣', add: 'b' }, egg: { n: '扭蛋', add: 'g' }, ball: { n: '薯球', add: 's' }, guard: { n: '護欄', s: 20 }, push: { n: '強力推', x: 4 }, twice: { n: '金幣加倍', d: 6 }, seven: { n: '七七七', jack: 1 } };
export const TWO = { coin: { n: '+1 枚', rain: 1, w: 2 }, box: { n: '+1 枚', rain: 1, w: 2 }, big: { n: '+2 枚', rain: 2, w: 1 }, egg: { n: '+1 枚', rain: 1, w: 2 }, ball: { n: '+1 枚', rain: 1, w: 2 }, guard: { n: '小護欄 5 秒', s: 5, w: 2 }, push: { n: '用力推一次', x: 1, w: 11 }, twice: { n: '加倍 2 秒', d: 2, w: .3 }, seven: { n: '+5 枚', rain: 5, w: .7 } };   // w：兩個一樣的時候，哪種圖案比較常出現
export const MACHINES = [
  { id: 'fries', n: '薯條嘉年華', s: '颱風特別多，金幣滿天飛', side: 268, odds: { b: 1 / 900, g: 1 / 300, s: 1 / 165, r: 1 / 400, k: 1 / 75, t: 1 / 150, x: 1 / 280, z: 1 / 500 }, reel: { pair: 318, coin: 6, box: 4, big: 2, egg: 4, ball: 8, guard: 10, push: 40, twice: 1, seven: 2 } },
  { id: 'toy', n: '公仔扭蛋屋', s: '扭蛋和炸彈特別多', side: 270, odds: { b: 1 / 1200, g: 1 / 110, s: 1 / 165, r: 1 / 400, k: 1 / 85, x: 1 / 150, t: 1 / 280, z: 1 / 600 }, reel: { pair: 308, coin: 6, box: 4, big: 2, egg: 9, ball: 8, guard: 10, push: 40, twice: 1, seven: 2 } },
  { id: 'gem', n: '鑽石礦坑', s: '閃電特別多，還有鑽石', side: 240, odds: { b: 1 / 1200, g: 1 / 500, s: 1 / 165, r: 1 / 400, k: 1 / 90, z: 1 / 560, t: 1 / 280, x: 1 / 280, d: 1 / 3200 }, reel: { pair: 318, coin: 6, box: 4, big: 2, egg: 3, ball: 8, guard: 10, push: 40, twice: 1, seven: 2 } }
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
export const KIT = { guard: { n: '護欄', s: 20 }, push: { n: '強力推', x: 4 }, twice: { n: '加倍', d: 8 } }, COOL = 45;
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
export function drop(M, x, rnd) { if (!room(M)) { M.power = Math.max(M.power, 1); return false; } toss(M, x + (rnd() - .5) * 16, 'c'); M.n++; if (!M.c.some(c => c.k === 'h') && (++M.calm >= STACK.late || rnd() < STACK.odds) && !M.add.some(k => k[0] === 'h')) M.add.push('h0'); M.jack += JACK.per; let q = rnd(); for (const [k, p] of Object.entries(machine(M.id).odds)) { if (q < p) { M.add.push(more(k, rnd)); break; } q -= p; } return true; }
export const spin = (M, rnd) => { const l = Object.entries(machine(M.id).reel); let q = rnd() * (M.dry >= DRY || M.fever > 0 ? l.reduce((a, x) => a + x[1], 0) : 1000); for (const [k, p] of l) { if (q < p) { M.dry = 0; if (k !== 'pair') return k; const two = Object.entries(TWO); let u = rnd() * two.reduce((a, x) => a + x[1].w, 0); return '2' + (two.find(x => (u -= x[1].w) < 0) || two[0])[0]; } q -= p; } M.dry++; return ''; };
// 拉霸、開獎或寶箱的結果套用到台面上；回傳直接進口袋的有幾枚的錢
export function apply(M, k) { const o = REEL[k] || PRIZE[k] || TWO[String(k).slice(1)] || k; if (!o) return 0; if (o.rain) M.rain += o.rain; if (o.add) M.add.push(o.add); if (o.s) M.guard = Math.max(M.guard, 0) + o.s; if (o.x) M.power += o.x; if (o.d) M.twice = Math.max(M.twice, 0) + o.d; if (o.jack) { const n = Math.floor(M.jack); M.jack = JACK.base; return n; } return o.cash || 0; }
// 重的東西掉到下一層：旁邊的被震開，越近、越輕飛得越遠
const thud = (c, all, out) => { const w = mass(c); for (const o of all) { if (o === c || o.l === 2 || o.gone || o.base) continue; const dx = o.x - c.x, dy = o.y - c.y, d = Math.sqrt(dx * dx + dy * dy) || 1, q = 1 - (d - o.r - c.r) / 40; if (q > 0) { const v = speed(Math.min(1.2, q) * Math.min(9, w * 1.5)) / Math.max(1, mass(o)); o.vx = (o.vx || 0) + dx / d * v; o.vy = (o.vy || 0) + dy / d * v; } } out.push({ e: 'thud', c }); };
// 炸彈和颱風（使用者 2027-01-02：「好像都沒效果」）。平推的力量會被前面整片金幣吸掉，所以照真的來：上面沒有東西壓著的會飛起來（c.air：離台面多高、往上多快），越過別人再落下；被壓住的只會被推開。
// BLAST：爆炸傳多遠、正中間的金幣被炸多高。GALE：颱風多寬、吹幾秒、一次最多捲起幾枚、捲多高、在天上一秒轉幾圈（弧度）、吹台面上的多快、多重以上吹不動
export const BOLT = 7, BLAST = { r: 400, up: 200 }, GALE = { r: 115, s: 2.6, most: 16, up: 210, turn: 6.5, spin: 240, kg: 1.6 };
const free = c => !c.air && c.l !== 2 && !c.base && !c.gone && (c.load ?? 0) <= mass(c) * 1.01, lift = (c, vh) => { c.air = { h: .1, vh }; c.x = Math.max(c.r, Math.min(W - c.r, c.x)); c.l = 4; c.lean = false; c.hop = 0; };
const boom = (M, c, all) => { for (const o of all) { const dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy) || 1; if (o === c || o.l === 2 || o.base || d >= BLAST.r) continue; const v = Math.sqrt(2 * G * BLAST.up) * (1 - d / BLAST.r) / Math.max(mass(o), o.load ?? 1), fore = Math.max(dy / d, .35); if (free(o) && v * v / 2 / G > 4) lift(o, v); o.vx = (o.vx || 0) + dx / d * v * .45; o.vy = (o.vy || 0) + fore * v * .55; } };   // 推盤在後面擋著，爆炸的力會彈回來往前
// 在天上的：只受重力（和颱風），碰到玻璃、推盤、金幣塔會彈開，落下來疊在誰上面就是哪一層
const soar = (M, f) => { const w = M.wind, h = M.c.find(c => c.k === 'h'), all = M.c; for (const c of all) { const a = c.air; if (!a) continue; a.vh -= G * DT;
    if (w) { const dx = c.x - w.x, dy = c.y - w.y, d = Math.hypot(dx, dy) || 1; if (d < GALE.r * 1.3) { a.n ??= w.n = (w.n || 0) + 1; const u = (a.n * 5 % 11) / 10, q = GALE.turn * (.8 + .4 * (a.n % 7) / 6) * d, k = Math.min(1, DT * 9), to = GALE.up * (.35 + .65 * u), wide = (GALE.r * (.3 + .6 * u) - d) * 4; c.vx += (-dy / d * q + dx / d * wide - c.vx) * k; c.vy += (dx / d * q + dy / d * wide + w.v - c.vy) * k; a.vh = (to - a.h) * 7; } }
    a.h += a.vh * DT; c.x += c.vx * DT; c.y += c.vy * DT; if (c.x < c.r) { c.x = c.r; c.vx = Math.abs(c.vx) * .5; } if (c.x > W - c.r) { c.x = W - c.r; c.vx = -Math.abs(c.vx) * .5; } if (c.y < f + c.r) { c.y = f + c.r; c.vy = Math.abs(c.vy) * .5; }
    if (h) { const dx = c.x - h.x, dy = c.y - h.y, d = Math.hypot(dx, dy) || 1, m = h.r + c.r; if (d < m) { c.x = Math.max(c.r, Math.min(W - c.r, h.x + dx / d * m)); c.y = Math.max(f + c.r, h.y + dy / d * m); } }
    if (a.h <= 0) { c.air = null; c.l = land(all, c); c.fell = a.vh; } } };
const LAYERS = [0, 1, 2, 3, 4], keep = (M, v, out, rnd) => { M.pail += v; if (M.pail < PAIL.full) return; M.pail -= PAIL.full; let q = rnd() * PAIL.gifts.reduce((a, x) => a + x[1], 0); const n = (PAIL.gifts.find(x => (q -= x[1]) < 0) || PAIL.gifts[0])[0]; M.rain += n; out.push({ e: 'pail', n }); };
// 塔加高 n 枚（x 是疊上去的那枚金幣，轉盤送的沒有）。沒有塔就先冒出一座；已經放開的也可以再加高，但太高（max）或正在邊緣垮下來的就不疊了，直接倒在台面上
const goal = (n, rnd) => { const l = STACK.sizes.filter(o => o.n > n); if (!l.length) return STACK.sizes.at(-1).n; let q = rnd() * l.reduce((a, o) => a + o.w, 0); return (l.find(o => (q -= o.w) < 0) || l[0]).n; };
function raise(M, n, x, out, rnd) { let o = M.c.find(c => c.k === 'h'); if (!o) { o = { x: W / 2, y: STACK.y, l: 0, k: 'h', n: 0, r: 8, base: 1, goal: goal(n, rnd) }; M.c.push(o); M.calm = 0; out.push({ e: 'rise', c: o }); } if (!n) return; const most = o.base ? 1e9 : o.y + STACK.rr > E ? 0 : Math.max(0, STACK.max - o.n), over = Math.max(0, n - most); M.rain += over; n -= over; if (!n) return; const full = o.base && o.n + n >= o.goal, more = full ? STACK.sizes.find(z => z.n === o.goal).gift : 0; o.n += n + more; o.s = 0; if (full) o.base = 0; out.push({ e: 'stack', c: o, x, n: o.n, up: n, more }); }
// 塔的第 i 枚在哪裡（離塔中心左右、前後多少）、第幾層
export const slot = i => { const l = Math.floor(i / STACK.ring), a = (i % STACK.ring + l % 2 / 2) * 2 * Math.PI / STACK.ring; return { l, a, x: Math.cos(a) * STACK.rr, y: Math.sin(a) * STACK.rr }; };
// 推到邊緣的塔：重心已經在外面的那幾枚先掉。s 是塔還完整時有幾枚；out 是第 i 枚已經掉了沒
export const out = (o, i) => !o.base && o.y + slot(i).y > E; const whole = o => { let n = 0, i = 0; while (n < o.n && i < 4000) if (!out(o, i++)) n++; return i; };
export function step(M, rnd) {
  const out_ = [], was = front(M); M.g += DT; M.t += DT; if (M.t >= PERIOD) { M.t -= PERIOD; M.chain = 0; M.wide = M.power > 0; if (M.wide) M.power--; } if (M.guard > 0) { M.guard -= DT; if (M.guard <= 0) { M.guard = 0; out_.push({ e: 'open' }); } } if (M.cool > 0) M.cool = Math.max(0, M.cool - DT); if (M.twice > 0) M.twice = Math.max(0, M.twice - DT); if (M.fever > 0) { M.fever -= DT; if (M.fever <= 0) { M.fever = 0; out_.push({ e: 'cool' }); } }
  // 還在天上的：金幣雨直接落在台面後半，大獎品從最上面掉
  if (M.rain > 0 && M.c.length + M.f.length < FULL + 20 && ++M.tick % 4 === 0) { M.rain--; let x = 34 + rnd() * (W - 68); const y = Math.max(48, front(M)) + 30 + rnd() * 120, h = M.c.find(o => o.k === 'h' && Math.hypot(o.x - x, o.y - y) < o.r + 22); if (h) x = h.x + (x < h.x ? -1 : 1) * (h.r + 24); const c = put(M, x, y, 0); c.l = land(M.c, c); c.sky = true; out_.push({ e: 'rain', c }); }
  if (M.add.length && ++M.tick % 20 === 0) { const s = M.add.shift(); if (s[0] === 'h') raise(M, +s.slice(1), null, out_, rnd); else toss(M, 80 + rnd() * (W - 160), s); }
  { const o = M.c.find(c => c.k === 'h'); if (!o) { if (M.job.id === 'stack' && !M.add.some(k => k[0] === 'h')) M.add.push('h0'); } else { if (o.r < KIND.h.r) o.r = Math.min(KIND.h.r, o.r + .8); if (o.n > STACK.max) { M.rain += o.n - STACK.max; o.n = STACK.max; o.s = 0; } } }   // 輪到疊塔的任務時一定會有塔；底座慢慢張開，把金幣推到旁邊。上一版存的塔太高，多的倒在台面上
  // 釘子板
  const gx = gate(M), mo = mouth(M), bx = boss(M); for (const c of M.f) {
    const h0 = c.h; c.vh -= 900 * DT; c.x += c.vx * DT; c.h += c.vh * DT; if (c.x < c.r) { c.x = c.r; c.vx = Math.abs(c.vx) * .6; } if (c.x > W - c.r) { c.x = W - c.r; c.vx = -Math.abs(c.vx) * .6; }
    if (c.k === 'c') for (const [i, p] of PEGS.entries()) { const dx = c.x - p.x, dh = c.h - p.h, d = Math.hypot(dx, dh), m = 13 + PEG; if (d >= m) continue; const nx = d ? dx / d : 1, nh = d ? dh / d : 0, v = c.vx * nx + c.vh * nh; c.x = p.x + nx * m; c.h = p.h + nh * m; if (v < 0) { c.vx -= v * nx * 1.42; c.vh -= v * nh * 1.42; } c.vx += (rnd() - .5) * 150; out_.push({ e: 'peg', c, i }); if (i === WORD[M.word].p && !M.fever) { out_.push({ e: 'lit', c, i: M.word }); if (++M.word === WORD.length) { M.word = 0; M.fever = FEVER; out_.push({ e: 'fever' }); } } }
    if (bx !== null && c.k === 'c' && !c.hit) { const dx = c.x - bx, dh = c.h - BOSS.h, d = Math.hypot(dx, dh) || 1; if (d < BOSS.r + 13) { c.hit = true; c.vx = dx / d * 190; c.vh = Math.max(60, dh / d * 190); out_.push({ e: 'hit', c }); } }
    if (c.k === 'c' && h0 > GATE.h && c.h <= GATE.h && Math.abs(c.x - gx) < mo.w + mo.rim) { if (Math.abs(c.x - gx) >= mo.w) { c.eaten = true; out_.push({ e: 'bite', c }); keep(M, 1, out_, rnd); } else if (M.spins < SPINS) { M.spins++; c.eaten = true; out_.push({ e: 'gate', c }); } }
  }
  M.f = M.f.filter(c => { if (c.eaten) return false; if (c.h > 0) return true; const n = put(M, c.x, BACK + c.r + rnd() * 4, 2, c.k, c.n); n.fall = -c.vh; out_.push({ e: 'land', c: n }); return false; });
  // 推盤推、金幣互相擠、摩擦、疊放：全部交給 physics.js 算力。拍機台是整個台面往前震，上面的東西靠摩擦力被帶著走
  const f = front(M); soar(M, f); const sky = M.c.filter(c => c.air), all = M.c.filter(c => !c.air).sort((a, b) => a.y - b.y), wall = M.guard > 0 ? 1e9 : machine(M.id).side, jerk = M.jolt > 0 ? M.jolt-- && 78 : 0; for (const c of all) { if (c.base) { c.x = W / 2; c.y = STACK.y; } c.py = c.y; }
  const over = move(all, { f, was, back: BACK, width: W, wall, edge: E, mass, jerk, dt: DT }), tower = all.find(c => c.k === 'h');
  if (tower && !tower.base) { if (tower.y - tower.py < .02) tower.rest = (tower.rest || 0) + 1; else { if (tower.rest > 25) out_.push({ e: 'budge', c: tower }); tower.rest = 0; } }   // 塔停了一陣子，終於被頂動的那一下
  for (const c of all) if (c.l === 2 && c.y > f) {   // 重心過了推盤前緣就掉到下一層，球落地後會往前滾
    c.y = f + c.r; if (c.k === 'c' && tower?.base && Math.abs(c.x - W / 2) < STACK.reach) { c.gone = true; raise(M, 1, c, out_, rnd); continue; }
    c.l = land(all, c); c.vx = 0; c.vy = ROLL[c.k] ? 90 : 0; if (mass(c) >= HEAVY) thud(c, all, out_); out_.push({ e: 'slip', c });
  }
  // 特殊幣：從推板掉到台面後過一下就發動。炸彈把旁邊的往前轟、颱風一邊往前走一邊把金幣捲上天，太重的吹不動、閃電把最近的幾枚（BOLT）變成銀星幣
  if (M.wind) { const w = M.wind; w.t -= DT; w.y += w.v * DT; let n = sky.length; for (const c of all) { if (c.l === 2 || c.base) continue; const dx = c.x - w.x, dy = c.y - w.y, d = Math.hypot(dx, dy) || 1; if (d > GALE.r) continue; if (n < GALE.most && M.c.length && mass(c) <= GALE.kg && free(c) && !WILD[c.k]) { n++; lift(c, 200); continue; } c.lift = .9; const q = (1 - d / GALE.r) * GALE.spin * .5, tx = -dy / d * q - dx / d * 18 - (c.vx || 0), ty = dx / d * q + w.v * .3 - (c.vy || 0), a = 1.5 * G * DT / mass(c), k = Math.min(1, a / (Math.hypot(tx, ty) || 1)); c.vx = (c.vx || 0) + tx * k; c.vy = (c.vy || 0) + ty * k; } if (w.t <= 0) M.wind = null; }
  for (const c of all) if (WILD[c.k] && c.l !== 2 && (c.fuse = (c.fuse ?? 40) - 1) <= 0) { c.gone = true; if (c.k === 'x') boom(M, c, all); let more = 0; if (c.k === 't') M.wind = { x: c.x, y: c.y, t: GALE.s, v: Math.max(0, E - 60 - c.y) / GALE.s }; const hit = c.k === 'z' ? all.filter(o => o.k === 'c' && o.l !== 2).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)).slice(0, BOLT) : []; for (const o of hit) { o.k = 'w'; o.r = KIND.w.r; more += KIND.w.v - 1; } out_.push({ e: 'wild', c, hit, more }); }
  const win = c => { const plus = M.twice > 0 ? val(c) : 0, v = val(c) + plus; out_.push({ e: 'win', c, v, plus }); const add = CHAIN[++M.chain]; if (add) { M.rain += add; out_.push({ e: 'chain', n: M.chain, more: add }); } if (c.k === 's') M.lamps++; };
  if (tower && !tower.base && tower.y + STACK.rr > E && !over.has(tower)) { tower.s ||= whole(tower); const l = []; for (let i = 0; i < tower.s; i++) if (out(tower, i)) l.push(i); for (const i of l.slice(0, Math.max(0, l.length - (tower.s - tower.n)))) { const q = slot(i); tower.n--; win({ x: tower.x + q.x, y: tower.y + q.y, k: 'c', r: KIND.c.r, l: 0, bit: q.l }); } if (!tower.n) tower.gone = true; }
  M.c = sky.concat(all.filter(c => {
    if (c.gone) return false; if (over.has(c)) { win(c); return false; }
    if (c.y >= wall && (c.x < -2 || c.x > W + 2)) { if (SAFE[c.k]) { M.add.push(NUM[c.k] ? c.k + c.n : c.k); out_.push({ e: 'back', c }); return false; } const v = val(c); out_.push({ e: 'lost', c, v }); keep(M, v, out_, rnd); return false; } return true;
  }));
  for (const o of [...out_]) if (JOBS[M.job.id].see(o) && ++M.job.n >= JOBS[M.job.id].n) { const id = M.job.id; M.job = job(rnd, id); M.add.push('m'); out_.push({ e: 'job', id }); }
  return out_;
}
export const blank = id => ({ id, t: 0, g: 0, c: [], f: [], add: [], rain: 0, tick: 0, lamps: 0, spins: 0, guard: 0, power: 0, wide: false, pail: 0, chain: 0, n: 0, dry: 0, word: 0, fever: 0, twice: 0, jack: JACK.base, cool: 0, calm: 0, jolt: 0, wind: null, job: job(Math.random) });
// 新台面：先自己投到滿，再把推下去的不算。這樣一開始就跟玩到一半的一樣滿。had：上一次的塔疊到幾枚，接著疊；沒有就等它隨機出現
export const tower = M => M.c.reduce((a, c) => a + (c.k === 'h' ? c.n : 0), 0) + M.add.reduce((a, k) => a + (k[0] === 'h' ? +k.slice(1) : 0), 0);   // 塔上一共幾枚
export function fresh(id, rnd, had) { const M = Object.assign(blank(id), { job: job(rnd) }), o = machine(id).odds; M.job = { id: 'win', n: 0 }; for (let y = 134; y < E - 20; y += 37) for (let x = 24 + (y % 74 ? 18 : 0); x < W - 18; x += 40) { put(M, x + rnd() * 3, y + rnd() * 3, 0); if (rnd() < .75) put(M, x + 18 + rnd() * 4, y + 16 + rnd() * 4, 1); } for (let i = 0; i < 60 * 20; i++) { if (i % 14 === 0 && M.c.length < FULL - 6) { let q = rnd(), k = 'c'; for (const [a, p] of Object.entries(o)) { if (q < p) { k = a; break; } q -= p; } put(M, 30 + rnd() * (W - 60), BACK + 20, 2, k, +more(k, rnd).slice(1) || 0); } step(M, rnd); } M.c = M.c.filter(c => c.k !== 'h'); const n = Math.min(STACK.sizes.at(-1).n - 1, had || 0); if (n) M.c.push({ x: W / 2, y: STACK.y, l: 0, k: 'h', n, r: KIND.h.r, base: 1, goal: goal(n, rnd) }); return Object.assign(M, { f: [], add: [], rain: (had || 0) - n, calm: 0, lamps: 0, spins: 0, pail: 0, chain: 0, n: 0, dry: 0, word: 0, fever: 0, twice: 0, jack: JACK.base, cool: 0, jolt: 0, wind: null, job: job(rnd) }); }
const r1 = x => Math.round(x * 10) / 10;
export const pack = M => ({ id: M.id, t: +M.t.toFixed(3), c: [...M.c.map(c => [r1(c.x), r1(c.y), c.l, c.k, c.n, ...(c.k === 'h' ? [c.base ? 1 : 0, c.goal] : [])]), ...M.f.map(c => [r1(c.x), BACK + 24, 2, c.k, c.n]), ...M.add.map(k => [W / 2, BACK + 24, 2, k[0], NUM[k[0]] ? +k.slice(1) : undefined])], job: M.job, ...Object.fromEntries(['lamps', 'spins', 'guard', 'power', 'pail', 'rain', 'dry', 'word', 'fever', 'twice', 'jack', 'cool', 'calm'].map(k => [k, k === 'jack' ? r1(M[k]) : Math.round(M[k])])) });
export function unpack(p) { try { const c = p.c.map(([x, y, l, k, n, b, g]) => ({ x, y, l, k, r: KIND[k].r, ...(k === 'k' ? { n: Number.isInteger(n) && n >= 0 && n < 16 ? n : 0 } : k === 'h' ? { n: Number.isInteger(n) && n >= 0 ? Math.min(n, 900) : 0, ...(b ? { base: 1, goal: STACK.sizes.some(o => o.n === g) ? g : goal(n, Math.random) } : b === 0 ? {} : { old: 1 }) } : {}) })), add = [];
  for (let i = c.length - 1; i >= 0; i--) if (c[i].k === 'h') { if (c[i].base && c[i].n) Object.assign(c[i], { x: W / 2, y: STACK.y }); else if (c[i].base || c[i].old && c[i].n < STACK.sizes[0].n) { const [o] = c.splice(i, 1); if (o.n) add.push('h' + o.n); } }   // 舊版散在各處的小塔併到中間這座，舊版一直都在的空底座拿掉
  const n = (k, max) => Number.isFinite(p[k]) ? Math.max(0, Math.min(max, p[k])) : 0; return MACHINES.some(m => m.id === p.id) && c.length && c.length <= FULL + 40 && c.every(o => Number.isFinite(o.x) && Number.isFinite(o.y) && LAYERS.includes(o.l)) ? Object.assign(blank(p.id), { t: n('t', PERIOD - .01), c, add, lamps: n('lamps', 99), spins: n('spins', SPINS), guard: n('guard', 120), power: n('power', 40), pail: n('pail', PAIL.full - 1), rain: n('rain', 400), dry: n('dry', DRY), word: n('word', WORD.length - 1), fever: n('fever', FEVER), twice: n('twice', 60), jack: Math.max(JACK.base, n('jack', 1e5)), cool: n('cool', COOL), calm: n('calm', STACK.late), ...(JOBS[p.job?.id] && p.job.n >= 0 && p.job.n < JOBS[p.job.id].n ? { job: { id: p.job.id, n: p.job.n } } : {}) }) : null; } catch { return null; } }
// 扭蛋：一半的機會一定是還沒有的，不會最後一隻永遠抽不到。got 是每隻有幾個、paid 是集滿過幾套
export const TOYS = 10; export function toy(got, paid, ids, rnd) { const lack = ids.filter(i => !(got[i] > paid)), l = lack.length && rnd() < .5 ? lack : ids; return l[Math.floor(rnd() * l.length)]; }
