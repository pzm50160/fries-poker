// 薯條麻將（消消樂）的規則：四輪四排、消掉往下補、連莊、三個胡送八局、骰子當倍數。只算不畫；亂數一律用外面給的 rnd
// 盤面的格子編號：第幾排 × 4 ＋ 第幾輪，第 0 排在最上面（牌往下掉）
export const COLS = 4, ROWS = 4, MOST = 20, NEED = 3, GAMES = 8;   // MOST：一局最多連莊幾次；NEED：幾個胡送免費遊戲；GAMES：送幾局
export const BETS = [20, 100, 200, 500, 1000, 2000, 5000, 10000];
// F 發、Z 中、B 白、M 八萬、D 五筒、S 五索、d 二筒、s 二索、W 元寶（百搭）、H 胡。賠付是連 3、4 輪，押 100 時的金幣
export const PAY = { W: [35, 70], F: [25, 50], Z: [25, 50], B: [25, 50], M: [20, 40], D: [15, 30], S: [15, 30], d: [10, 20], s: [10, 20] };
export const LEVEL = [[2, 'B'], [5, 'Z'], [10, 'F']], GOLD = { B: 'b', Z: 'z', F: 'f' };   // 連莊幾次以後，哪一種牌變成百搭（變了以後用小寫）
// 每一輪每一種牌出現的比重。每一輪偏愛的牌不一樣，不然幾乎每次都中。外面和免費遊戲各一組；免費遊戲沒有胡，百搭多一點
const ALL = 'FZBMDSdsWH', DECK = {
  base: [[14.1, 3.9, 4.3, 18.8, 20.4, 5.6, 6.5, 23.5, 0.5, 2.5], [3.9, 14.1, 4.3, 5.2, 5.6, 20.4, 23.5, 23.5, 1.2, 2.5], [14.1, 3.9, 15.7, 18.8, 5.6, 20.4, 6.5, 6.5, 1.2, 2.5], [3.9, 14.1, 15.7, 5.2, 20.4, 5.6, 23.5, 6.5, 1.2, 2.5]],
  free: [[14.6, 3.4, 3.8, 19.4, 21.1, 4.9, 5.7, 24.3, 1.2, 0], [3.4, 14.6, 3.8, 4.6, 4.9, 21.1, 24.3, 24.3, 1.5, 0], [14.6, 3.4, 16.2, 19.4, 4.9, 21.1, 5.7, 5.7, 1.5, 0], [3.4, 14.6, 16.2, 4.6, 21.1, 4.9, 24.3, 5.7, 1.5, 0]]
};
export const DICE = [[2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [10, 1]];   // 骰子六面：莊那一面乘 10 再多一局
const draw = (l, rnd) => { let r = rnd() * l.reduce((a, x) => a + x[1], 0); for (const x of l) if ((r -= x[1]) < 0) return x[0]; return l.at(-1)[0]; };
const shoe = (k, rnd) => { const L = DECK[k].map(w => w.map((v, i) => [ALL[i], v])); return c => draw(L[c], rnd); };
export const wild = k => 'Wfzb'.includes(k), gold = (k, n) => LEVEL.some(([at, q]) => q === k && n >= at) ? GOLD[k] : k;
export const fresh = () => ({ F: null });

// 256 種連法：從最左邊一輪一輪往右，每一輪有幾個就乘幾。整條都是百搭的另外用元寶的價錢付一次，不會每一種牌都再付一遍
export function wins(g, bet) {
  const out = [], col = (c, f) => { const l = []; for (let r = 0; r < ROWS; r++) if (f(g[r * COLS + c])) l.push(r * COLS + c); return l; };
  const W = []; for (let c = 0; c < COLS; c++) { const l = col(c, wild); if (!l.length) break; W.push(l); } const pure = n => W.length < n ? 0 : W.slice(0, n).reduce((a, l) => a * l.length, 1);
  for (const k in PAY) {
    const L = k === 'W' ? W : []; if (k !== 'W') for (let c = 0; c < COLS; c++) { const l = col(c, x => x === k || wild(x)); if (!l.length) break; L.push(l); }
    const n = L.length; if (n < 3) continue; const ways = L.reduce((a, l) => a * l.length, 1) - (k === 'W' ? 0 : pure(n)); if (ways) out.push({ k, n, ways, cells: L.flat(), pay: PAY[k][n - 3] * ways * bet / 100 });
  }
  return out;
}
// 消掉 gone 這幾格：上面的掉下來，空位補新的。from：每一格原本在哪一格（-1 是新來的）
export function fall(g, gone, pick) {
  const grid = [], from = [];
  for (let c = 0; c < COLS; c++) { const stay = []; for (let r = 0; r < ROWS; r++) if (!gone.includes(r * COLS + c)) stay.push(r * COLS + c); const n = ROWS - stay.length; for (let r = 0; r < ROWS; r++) { const i = r * COLS + c; from[i] = r < n ? -1 : stay[r - n]; grid[i] = r < n ? pick(c) : g[stay[r - n]]; } }
  return { grid, from };
}
// 玩一局。steps 每一次連莊：n 連幾、wins、gone 消掉哪幾格、pay（已經乘好倍數）、next 補好以後的盤面、from 每一格從哪裡掉下來
export function play(bet, pick, mult) {
  const grid = Array.from({ length: ROWS * COLS }, (_, i) => pick(i % COLS)), steps = []; let g = grid;
  while (steps.length < MOST) { const w = wins(g, bet); if (!w.length) break; const n = steps.length + 1, gone = [...new Set(w.flatMap(x => x.cells))], o = fall(g.map(k => gold(k, n)), gone, c => gold(pick(c), n)); steps.push({ n, wins: w, gone, pay: w.reduce((a, x) => a + x.pay, 0) * mult, next: o.grid, from: o.from }); g = o.grid; }
  return { grid, steps, pay: steps.reduce((a, s) => a + s.pay, 0), free: g.filter(k => k === 'H').length >= NEED };
}
export function spin(S, bet, rnd) { const o = play(bet, shoe('base', rnd), 1); if (o.free) S.F = { left: GAMES, won: 0, bet }; return o; }
// 免費遊戲一局：先擲骰子，這一局贏的都乘上去
export function free(S, rnd) {
  const F = S.F, dice = draw(DICE, rnd), o = play(F.bet, shoe('free', rnd), dice); F.left += dice === 10 ? 0 : -1; F.won += o.pay; const end = F.left <= 0; if (end) S.F = null;
  return { ...o, dice, left: F.left, won: F.won, end };
}
export function revive(d) { const F = d?.F; return F && Number.isInteger(F.left) && F.left > 0 && F.left < 200 && F.won >= 0 && BETS.includes(F.bet) ? { F: { left: F.left, won: F.won, bet: F.bet } } : fresh(); }
// 給玩家看的機會。改了比重要重算，tests/tiles.test.mjs 會核對
export const ABOUT = { hit: 3, free: 74, back: 99 };
