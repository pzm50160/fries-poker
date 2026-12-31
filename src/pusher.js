// 推幣機的規則：金幣穿過釘子板、被推、掉下來、拉霸、開獎。不碰畫面，亂數由外面給，所以可以用電腦投幾萬枚量回收率
// 座標：x 左右（0～W）、y 前後（0 是最裡面、E 是前緣）、h 離推板多高。l（層）：2 還在推板上、1 疊在別的金幣上、0 貼著台面
export const W = 560, E = 392, BACK = 30, NEAR = 48, FAR = 122, WALL = 178, PERIOD = 2.9, DT = 1 / 60;   // WALL：兩側擋板到這裡為止，再往前兩邊是空的，掉下去就沒收
export const COIN = 10, LAMPS = 7, FULL = 210;   // 一枚 10 金幣；推下 7 顆薯球開一次獎；台面最多幾枚
// c 金幣、b 大金幣（抵 10 枚）、d 鑽石（抵 50 枚）、g 扭蛋（抵 5 枚，再抽一隻公仔）、s 薯球（亮一盞燈）
export const KIND = { c: { r: 19, v: 1, n: '金幣' }, b: { r: 29, v: 10, n: '大金幣' }, d: { r: 24, v: 50, n: '鑽石' }, g: { r: 27, v: 5, n: '扭蛋' }, s: { r: 24, v: 0, n: '薯球' } };
// 三台機台都是一枚 10 金幣，差在玩法。side：兩側開口從哪裡開始；well：前緣左右兩個沒收洞多寬；odds：每投一枚，多掉一個東西的機會；reel：拉霸各種結果（千分之幾，剩下的是沒中）
export const REEL = { coin: { n: '金幣雨', rain: 5 }, big: { n: '大金幣', add: 'b' }, egg: { n: '扭蛋', add: 'g' }, ball: { n: '薯球', add: 's' }, guard: { n: '護欄', s: 20 }, push: { n: '強力推', x: 4 }, seven: { n: '七七七', rain: 60 } };
export const MACHINES = [
  { id: 'fries', n: '薯條嘉年華', s: '最穩，常常小贏', side: 210, well: 72, odds: { b: 1 / 400, g: 1 / 300, s: 1 / 66, d: 0 }, reel: { coin: 120, big: 12, egg: 20, ball: 24, guard: 40, push: 50, seven: 2 } },
  { id: 'toy', n: '公仔扭蛋屋', s: '扭蛋特別多，快點集滿十隻', side: 200, well: 84, odds: { b: 1 / 800, g: 1 / 110, s: 1 / 66, d: 0 }, reel: { coin: 60, big: 6, egg: 80, ball: 24, guard: 40, push: 40, seven: 1 } },
  { id: 'gem', n: '鑽石礦坑', s: '兩邊容易掉，但是有鑽石', side: 184, well: 104, odds: { b: 1 / 800, g: 1 / 500, s: 1 / 66, d: 1 / 1200 }, reel: { coin: 60, big: 20, egg: 8, ball: 24, guard: 60, push: 50, seven: 4 } }
];
export const machine = id => MACHINES.find(m => m.id === id) || MACHINES[0];
// 轉盤：小獎、中獎、大獎是機台倒金幣；決勝要登入才有，轉到了再抽八分之一，中了拿走大家共用的彩池（資料庫抽，db/pot.sql，機率一樣）
export const PRIZE = { small: { n: '小獎', rain: 10, odds: .56 }, mid: { n: '中獎', rain: 30, odds: .31 }, big: { n: '特獎', rain: 120, odds: .1 }, jack: { n: '共用大獎' } }, FINAL = { one: 8, per: .00008, max: .2, rain: 60 };   // per：上次開獎後每投一枚，轉到決勝的機會加多少
export const PAIL = { full: 50, rain: 6 }, CHAIN = { 20: 2, 32: 5, 48: 10 };   // 被收走的存進薯條桶，滿 50 枚倒 6 枚還你；推板來回一次掉幾枚就多送幾枚
export const local = rnd => { const r = rnd() * (PRIZE.small.odds + PRIZE.mid.odds + PRIZE.big.odds); return r < PRIZE.big.odds ? 'big' : r < PRIZE.big.odds + PRIZE.mid.odds ? 'mid' : 'small'; };
export const far = M => FAR + (M.wide ? 30 : 0), front = M => NEAR + (far(M) - NEAR) * (1 - Math.cos(M.t / PERIOD * 2 * Math.PI)) / 2;
// 釘子板：四排釘子，最下面有一個左右移動的入口，掉進去就轉一次拉霸；掉在入口兩邊的紅邊（rim）就被收走
export const TOP = 214, PEG = 5, PEGS = [172, 134, 96, 58].flatMap((h, j) => Array.from({ length: j % 2 ? 6 : 7 }, (_, i) => ({ x: 40 + (j % 2 ? 40 : 0) + i * 80, h }))), GATE = { h: 18, w: 22, rim: 13 }, SPINS = 5;
export const gate = M => W / 2 + 190 * Math.sin(M.g * .9);
const put = (M, x, y, l, k = 'c') => { const r = KIND[k].r, c = { x: Math.max(r, Math.min(W - r, x)), y, l, k, r }; M.c.push(c); return c; };
const toss = (M, x, k) => { const c = { x: Math.max(24, Math.min(W - 24, x)), h: TOP + (k === 'c' ? 0 : 26), vx: 0, vh: -40, k, r: KIND[k].r }; M.f.push(c); return c; };
export const room = M => M.c.length + M.f.length < FULL;
// 投一枚：從 x 的位置掉進釘子板。太滿就不收，機台自己用力推一次。有機會多掉一個大金幣、鑽石、扭蛋或薯球
export function drop(M, x, rnd) { if (!room(M)) { M.power = Math.max(M.power, 1); return false; } toss(M, x + (rnd() - .5) * 16, 'c'); M.n++; let q = rnd(); for (const [k, p] of Object.entries(machine(M.id).odds)) { if (q < p) { M.add.push(k); break; } q -= p; } return true; }
export const spin = (M, rnd) => { let q = rnd() * 1000; for (const [k, p] of Object.entries(machine(M.id).reel)) { if (q < p) return k; q -= p; } return ''; };
// 拉霸或開獎的結果套用到台面上
export function apply(M, k) { const o = REEL[k] || PRIZE[k]; if (!o) return; if (o.rain) M.rain += o.rain; if (o.add) M.add.push(o.add); if (o.s) M.guard = Math.max(M.guard, 0) + o.s; if (o.x) M.power += o.x; }
const TALL = { g: 1, s: 1 }, LOW = [0, 1], keep = (M, v, out) => { M.pail += v; if (M.pail >= PAIL.full) { M.pail -= PAIL.full; M.rain += PAIL.rain; out.push({ e: 'pail' }); } };
export function step(M, rnd) {
  const out = [], was = front(M); M.g += DT; M.t += DT; if (M.t >= PERIOD) { M.t -= PERIOD; M.chain = 0; M.wide = M.power > 0; if (M.wide) M.power--; } if (M.guard > 0) { M.guard -= DT; if (M.guard <= 0) { M.guard = 0; out.push({ e: 'open' }); } }
  // 還在天上的：金幣雨直接落在台面後半，大獎品從最上面掉
  if (M.rain > 0 && M.c.length + M.f.length < FULL + 20 && ++M.tick % 4 === 0) { M.rain--; const x = 34 + rnd() * (W - 68), c = put(M, x, front(M) + 30 + rnd() * 120, 1); out.push({ e: 'rain', c }); }
  if (M.add.length && ++M.tick % 20 === 0) toss(M, 80 + rnd() * (W - 160), M.add.shift());
  // 釘子板
  const gx = gate(M); for (const c of M.f) {
    const h0 = c.h; c.vh -= 900 * DT; c.x += c.vx * DT; c.h += c.vh * DT; if (c.x < c.r) { c.x = c.r; c.vx = Math.abs(c.vx) * .6; } if (c.x > W - c.r) { c.x = W - c.r; c.vx = -Math.abs(c.vx) * .6; }
    if (c.k === 'c') for (const p of PEGS) { const dx = c.x - p.x, dh = c.h - p.h, d = Math.hypot(dx, dh), m = 13 + PEG; if (d >= m) continue; const nx = d ? dx / d : 1, nh = d ? dh / d : 0, v = c.vx * nx + c.vh * nh; c.x = p.x + nx * m; c.h = p.h + nh * m; if (v < 0) { c.vx -= v * nx * 1.42; c.vh -= v * nh * 1.42; } c.vx += (rnd() - .5) * 150; out.push({ e: 'peg', c }); }
    if (c.k === 'c' && h0 > GATE.h && c.h <= GATE.h && Math.abs(c.x - gx) < GATE.w + GATE.rim) { if (Math.abs(c.x - gx) >= GATE.w) { c.eaten = true; out.push({ e: 'bite', c }); keep(M, 1, out); } else if (M.spins < SPINS) { M.spins++; c.eaten = true; out.push({ e: 'gate', c }); } }
  }
  M.f = M.f.filter(c => { if (c.eaten) return false; if (c.h > 0) return true; const n = put(M, c.x, BACK + c.r + rnd() * 8, 2, c.k); out.push({ e: 'land', c: n }); return false; });
  // 推板和金幣互推（薯球、扭蛋很高，疊在上面那層的金幣也會碰到它）。推板往前時，後牆擋著推板上的金幣；推板往回時，它們就從前面掉下來
  const f = front(M), df = f - was, all = M.c.sort((a, b) => a.y - b.y), wall = M.guard > 0 ? 1e9 : machine(M.id).side; for (const c of all) { c.px = c.x; c.py = c.y; if (c.l === 2) c.y = Math.max(BACK + c.r * .4, c.y + df); }
  for (let it = 0; it < 4; it++) {
    for (const c of all) { if (c.l < 2 && c.y < f + c.r) c.y = f + c.r; if (c.y < wall || c.l === 2) c.x = Math.max(c.r, Math.min(W - c.r, c.x)); }
    for (let i = 0; i < all.length; i++) { const a = all[i]; for (let j = i + 1; j < all.length; j++) { const b = all[j], dy = b.y - a.y; if (dy > 60) break; if (a.l !== b.l && (a.l === 2 || b.l === 2 || !TALL[a.k] && !TALL[b.k])) continue; const d = a.r + b.r, dx = b.x - a.x, q = dx * dx + dy * dy; if (q >= d * d) continue; const s = Math.sqrt(q) || .01, m = (d - s) / s, ux = (dx || (i % 2 ? .5 : -.5)) * m, uy = dy * m, k = dy > 0 ? .3 : .5; a.x -= ux * .5; b.x += ux * .5; a.y -= uy * k; b.y += uy * (1 - k); } }
  }
  const low = all.filter(c => c.l === 0);
  for (const c of all) {
    if (c.l === 2 && c.y > f) { c.y = f + c.r * .7; c.l = low.some(o => Math.hypot(o.x - c.x, o.y - c.y) < (o.r + c.r) * .55) ? 1 : 0; if (!c.l) low.push(c); out.push({ e: 'slip', c }); }
    else if (c.l === 1) { let n = 0, sx = 0, sy = 0, near = 9; for (const o of low) { const d = Math.hypot(o.x - c.x, o.y - c.y) / (o.r + c.r); if (d < .8) { n++; sx += o.x - o.px; sy += o.y - o.py; } if (d < near) near = d; } if (n) { c.x += sx / n; c.y += sy / n; } if (near > .74) { c.l = 0; low.push(c); } }
  }
  const well = M.guard > 0 ? 0 : machine(M.id).well; M.c = all.filter(c => {
    if (c.y > E && c.x >= well && c.x <= W - well) { const v = KIND[c.k].v; out.push({ e: 'win', c, v }); const more = CHAIN[++M.chain]; if (more) { M.rain += more; out.push({ e: 'chain', n: M.chain, more }); } if (c.k === 's') M.lamps++; return false; }
    if (c.y > E || c.y >= wall && (c.x < -2 || c.x > W + 2)) { const v = KIND[c.k].v; out.push({ e: 'lost', c, v }); keep(M, v, out); return false; } return true;
  }); return out;
}
const blank = id => ({ id, t: 0, g: 0, c: [], f: [], add: [], rain: 0, tick: 0, lamps: 0, spins: 0, guard: 0, power: 0, wide: false, pail: 0, chain: 0, n: 0 });
// 新台面：先自己投到滿，再把推下去的不算。這樣一開始就跟玩到一半的一樣滿
export function fresh(id, rnd) { const M = blank(id), o = machine(id).odds; for (let y = 134; y < E - 20; y += 37) for (let x = 24 + (y % 74 ? 18 : 0); x < W - 18; x += 40) put(M, x + rnd() * 3, y + rnd() * 3, 0); for (let i = 0; i < 60 * 46; i++) { if (i % 26 === 0 && M.c.length < FULL - 6) { let q = rnd(), k = 'c'; for (const [a, p] of Object.entries(o)) { if (q < p) { k = a; break; } q -= p; } put(M, 30 + rnd() * (W - 60), BACK + 24, 2, k); } step(M, rnd); } return Object.assign(M, { f: [], add: [], rain: 0, lamps: 0, spins: 0, pail: 0, chain: 0, n: 0 }); }
const r1 = x => Math.round(x * 10) / 10;
export const pack = M => ({ id: M.id, t: +M.t.toFixed(3), c: [...M.c.map(c => [r1(c.x), r1(c.y), c.l, c.k]), ...M.f.map(c => [r1(c.x), BACK + 24, 2, c.k]), ...M.add.map(k => [W / 2, BACK + 24, 2, k])], ...Object.fromEntries(['lamps', 'spins', 'guard', 'power', 'pail', 'rain'].map(k => [k, Math.round(M[k])])) });
export function unpack(p) { try { const c = p.c.map(([x, y, l, k]) => ({ x, y, l, k, r: KIND[k].r })), n = (k, max) => Number.isFinite(p[k]) ? Math.max(0, Math.min(max, p[k])) : 0; return MACHINES.some(m => m.id === p.id) && c.length && c.length <= FULL + 40 && c.every(o => Number.isFinite(o.x) && Number.isFinite(o.y) && [...LOW, 2].includes(o.l)) ? Object.assign(blank(p.id), { t: n('t', PERIOD - .01), c, lamps: n('lamps', 99), spins: n('spins', SPINS), guard: n('guard', 120), power: n('power', 40), pail: n('pail', PAIL.full - 1), rain: n('rain', 400) }) : null; } catch { return null; } }
// 扭蛋：一半的機會一定是還沒有的，不會最後一隻永遠抽不到。got 是每隻有幾個、paid 是集滿過幾套
export const TOYS = 10; export function toy(got, paid, ids, rnd) { const lack = ids.filter(i => !(got[i] > paid)), l = lack.length && rnd() < .5 ? lack : ids; return l[Math.floor(rnd() * l.length)]; }
