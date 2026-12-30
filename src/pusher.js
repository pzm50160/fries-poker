// 推幣機的規則：台面上的金幣怎麼被推、怎麼掉。不碰畫面，亂數由外面給，所以可以用電腦投幾萬枚量回收率
// 座標：x 左右（0～W）、y 前後（0 是最裡面、E 是前緣）。layer：2 還在推板上、1 疊在別的金幣上、0 貼著台面
export const W = 520, E = 372, BACK = 34, NEAR = 46, FAR = 118, WALL = 175, PERIOD = 3.4, DT = 1 / 60;   // WALL：兩側擋板到這裡為止，再往前的兩側是空的，掉下去就沒收
export const COIN = 10, LAMPS = 7;   // 一枚 10 金幣；推下 7 顆薯球開一次獎
// c 金幣、b 大金幣（抵 10 枚）、s 薯球（亮一盞燈）
export const KIND = { c: { r: 21, v: 1 }, b: { r: 31, v: 10 }, s: { r: 25, v: 0 } }, ODDS = { b: 1 / 200, s: 1 / 40 }, FULL = 150;
export const front = t => NEAR + (FAR - NEAR) * (1 - Math.cos(t / PERIOD * 2 * Math.PI)) / 2;
const put = (M, x, y, layer, k = 'c') => { const r = KIND[k].r, c = { x: Math.max(r, Math.min(W - r, x)), y, l: layer, k, r }; M.c.push(c); return c; };
// 投幣口自己左右擺，按下去的時候在哪就投哪。s 是秒
export const chute = s => W / 2 + 205 * Math.sin(s * 1.5);
// 開獎：小獎、中獎是幾枚金幣倒在台面上，大獎是彩池。沒登入的人只有小獎和中獎；登入的由資料庫抽（db/pot.sql），機率一樣
export const PRIZE = { small: { n: '小獎', rain: 10 }, mid: { n: '中獎', rain: 40, odds: .22 }, jack: { n: '共用大獎', odds: .015 } };
export const local = rnd => rnd() < PRIZE.mid.odds ? 'mid' : 'small';
// 投一枚：落在推板上。每投一枚，有機會多掉一枚大金幣或薯球
export function drop(M, x, rnd) { if (M.c.length >= FULL) return null; const out = [put(M, x + (rnd() - .5) * 110, BACK + KIND.c.r + rnd() * 6, 2)], q = rnd(); const k = q < ODDS.b ? 'b' : q < ODDS.b + ODDS.s ? 's' : ''; if (k) out.push(put(M, 60 + rnd() * (W - 120), BACK + KIND[k].r + 6, 2, k)); return out; }
// 開獎的金幣雨：直接落在台面後半
export const rain = (M, rnd) => put(M, 40 + rnd() * (W - 80), front(M.t) + 24 + rnd() * 110, 1);
export function step(M) {
  const was = front(M.t); M.t = (M.t + DT) % PERIOD; const f = front(M.t), df = f - was, all = M.c.sort((a, b) => a.y - b.y), out = []; for (const c of all) { c.px = c.x; c.py = c.y; }
  for (const c of all) if (c.l === 2) { c.y += df; if (c.y < BACK + c.r * .4) c.y = BACK + c.r * .4; }
  for (let it = 0; it < 4; it++) {
    for (const c of all) { if (c.l < 2 && c.y < f + c.r) c.y = f + c.r; if (c.y < WALL || c.l === 2) c.x = Math.max(c.r, Math.min(W - c.r, c.x)); }
    for (let i = 0; i < all.length; i++) { const a = all[i]; for (let j = i + 1; j < all.length; j++) { const b = all[j], dy = b.y - a.y; if (dy > 64) break; if (a.l !== b.l) continue; const d = a.r + b.r, dx = b.x - a.x, q = dx * dx + dy * dy; if (q >= d * d) continue; const s = Math.sqrt(q) || .01, m = (d - s) / s, ux = (dx || (i % 2 ? .5 : -.5)) * m, uy = dy * m, k = dy > 0 ? .3 : .5; a.x -= ux * .5; b.x += ux * .5; a.y -= uy * k; b.y += uy * (1 - k); } }
  }
  const low = all.filter(c => c.l === 0);
  for (const c of all) {
    if (c.l === 2 && c.y > f) { c.y = f + c.r * .7; c.l = low.some(o => Math.hypot(o.x - c.x, o.y - c.y) < (o.r + c.r) * .55) ? 1 : 0; if (!c.l) low.push(c); out.push({ e: 'land', c }); }
    else if (c.l === 1) { let n = 0, sx = 0, sy = 0, near = 9; for (const o of low) { const d = Math.hypot(o.x - c.x, o.y - c.y) / (o.r + c.r); if (d < .8) { n++; sx += o.x - o.px; sy += o.y - o.py; } if (d < near) near = d; } if (n) { c.x += sx / n; c.y += sy / n; } if (near > .74) { c.l = 0; low.push(c); out.push({ e: 'settle', c }); } }
  }
  M.c = all.filter(c => { const e = c.y > E ? 'win' : c.y >= WALL && (c.x < -2 || c.x > W + 2) ? 'lost' : ''; if (e) out.push({ e, c }); return !e; }); return out;
}
// 新台面：先自己投到滿，再把推下去的不算。這樣一開始就跟玩到一半的一樣滿
export function fresh(rnd) { const M = { t: 0, c: [], lamps: 0 }; for (let y = 130; y < E - 20; y += 40) for (let x = 24 + (y % 80 ? 20 : 0); x < W - 20; x += 44) put(M, x + rnd() * 3, y + rnd() * 3, 0); for (let i = 0; i < 60 * 50; i++) { if (i % 34 === 0 && M.c.length < FULL - 4) put(M, 30 + rnd() * (W - 60), BACK + 24, 2, rnd() < ODDS.b ? 'b' : rnd() < ODDS.s ? 's' : 'c'); step(M); } return M; }
export const pack = M => ({ t: +M.t.toFixed(3), c: M.c.map(c => [Math.round(c.x * 10) / 10, Math.round(c.y * 10) / 10, c.l, c.k]) });
export function unpack(p) { try { const c = p.c.map(([x, y, l, k]) => ({ x, y, l, k, r: KIND[k].r })); return c.length && c.length <= FULL + 10 && c.every(o => Number.isFinite(o.x) && Number.isFinite(o.y) && [0, 1, 2].includes(o.l)) ? { t: Number.isFinite(p.t) ? p.t % PERIOD : 0, c, lamps: 0 } : null; } catch { return null; } }
