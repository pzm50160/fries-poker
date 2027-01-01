// 薯條財神（拉霸機）的規則：滾筒、賠付、停住的金幣、財神遊戲。只算不畫；亂數一律用外面給的 rnd（0～1），才能測長期輸贏
// 盤面的格子編號：第幾排 × 5 ＋ 第幾輪，第 0 排在最下面（財神遊戲是往上多開三排）
export const COLS = 5, ROWS = 3, TALL = 6, STAY = 3, NEED = 6;   // STAY：金幣停幾轉；NEED：幾個開財神遊戲
export const BETS = [20, 100, 200, 500, 1000, 2000, 5000, 10000];
// 圖案：D 辣辣、L 梅梅、F 波波、T 苔主廚、A、K、Q、J、X＝10、N＝9、W 百搭、o 金幣。賠付是連 3、4、5 輪，押 100 時的金幣
export const PAY = { D: [60, 120, 250], L: [60, 120, 250], F: [20, 80, 150], T: [20, 80, 150], A: [5, 15, 50], K: [5, 15, 50], Q: [5, 10, 25], J: [5, 10, 25], X: [5, 10, 25], N: [5, 10, 25] };
export const STRIPS = ['FFAQNNQQQKoLoJJKQQJJFFKKKKAAADDDFKKXXAATTTNNXXXTTNJJXLLAAN', 'JJNXXKKWNJKQQJJANNNAXKJWNKTAAAAFFFDDDWFFXXTAKKNWWWQQDoWWAALLXWWTTTQQLWWL', 'DDKXXWXXAAAAQQQWNAANNATTFFWWKKKKWWXXJJJFWooLLQQKQAAWDDNNFWWNNJJTLLJTTKKFW', 'KLLNNWNKXXWTTAAAAXJJJWKXXLDDQQDAKKKWTTToANNKKFFAJJJWXQLDXQQQWWNNWAWFWFF', 'NNQQLLFFFoJJQDTXXXTTTKKKWQXLTKAXXWNJNQQWXoWWNNWAAAFADDDWLKNJJJKKAAAWKFWW'];
// 金幣上的數字（押 100 時）和出現的比重；福獎是押注的幾倍，from：押多少以上才有。滿堂紅只有全盤滿才拿得到
export const VALUES = [[25, 10], [50, 120], [75, 20], [100, 240], [125, 20], [150, 190], [200, 130], [250, 70], [500, 20]];
export const JACK = { mini: { n: '小福', x: 5, w: 26, from: 0 }, minor: { n: '中福', x: 10, w: 11, from: 0 }, major: { n: '大福', x: 30, w: 3.4, from: 0 }, mega: { n: '鴻福', x: 50, w: .7, from: 200 }, grand: { n: '滿堂紅', x: 1000, w: 0, from: 500 } };
// 財神遊戲：每一格每一次出現金幣、紅財神、金財神的機會（金幣的看開到第幾排，越多排越容易，全盤滿才不是永遠看不到）；open：幾個金幣開第 4、5、6 排；times：金財神收幾次的比重。還鎖著的排跟下面一樣轉、一樣停，只是還沒解鎖沒有獎勵：不算個數、不補次數；一解鎖金幣就算進去、停在上面的財神馬上收錢
export const FREE = { spins: 3, coin: { 3: .0382, 4: .0371, 5: .0296, 6: .0338 }, god: .00575, king: .00322, open: [8, 15, 21], times: [[3, 46], [4, 30], [5, 15], [6, 9]] };

// 福袋：新來的金幣有多少機會變成福袋（out 平常轉、free 財神遊戲）。一樣停住、一樣有獎金、算一個金幣；盤面上每多一個，停住的轉數和財神遊戲的次數就多一次（還鎖著的排不算）
export const BAG = { out: .05, free: .05 }, more = (kit, top = TALL * COLS) => Object.keys(kit).filter(i => i < top).length;

const draw = (l, rnd) => { let r = rnd() * l.reduce((a, x) => a + x[1], 0); for (const x of l) if ((r -= x[1]) < 0) return x[0]; return l.at(-1)[0]; };
export const has = (k, bet) => bet >= JACK[k].from;
export const value = (bet, rnd) => draw([...VALUES, ...Object.entries(JACK).filter(([k, j]) => j.w && has(k, bet)).map(([k, j]) => [k, j.w])], rnd);
export const worth = (v, bet) => JACK[v] ? JACK[v].x * bet : v * bet / 100, sum = (coins, bet) => Object.values(coins).reduce((a, v) => a + worth(v, bet), 0);
export const rows = n => ROWS + FREE.open.filter(x => n >= x).length, size = o => Object.keys(o).length;
export const fresh = () => ({ coins: {}, kit: {}, left: 0, F: null });   // kit：哪幾格是福袋

// 243 種連法：從最左邊一輪一輪往右，每一輪有幾個就乘幾；只付最長的
export function wins(see, bet) {
  const out = [];
  for (const k in PAY) {
    const cells = []; let ways = 1, n = 0;
    for (; n < COLS; n++) { const hit = []; for (let r = 0; r < ROWS; r++) { const i = r * COLS + n; if (see[i] === k || see[i] === 'W') hit.push(i); } if (!hit.length) break; ways *= hit.length; cells.push(...hit); }
    if (n >= 3) out.push({ k, n, ways, cells, pay: PAY[k][n - 3] * ways * bet / 100 });
  }
  return out;
}
// 轉一次。grid 是滾筒停下來的樣子，see 是停住的金幣蓋上去以後看到的樣子
export function spin(S, bet, rnd) {
  if (S.left > 0) S.left--; else { S.coins = {}; S.kit = {}; }
  const stops = STRIPS.map(s => Math.floor(rnd() * s.length)), grid = [], fresh = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) grid[r * COLS + c] = STRIPS[c][(stops[c] + ROWS - 1 - r) % STRIPS[c].length];
  const see = grid.map((k, i) => S.coins[i] ? 'o' : k), w = wins(see, bet);
  grid.forEach((k, i) => { if (k === 'o' && !S.coins[i]) { S.coins[i] = value(bet, rnd); if (rnd() < BAG.out) S.kit[i] = 1; fresh.push(i); } }); if (fresh.length) S.left = STAY + more(S.kit);
  const coins = { ...S.coins }, kit = { ...S.kit }, free = size(coins) >= NEED; if (free) { S.F = unlock({ left: FREE.spins + more(kit), open: ROWS, coins, kit: { ...kit }, wait: {}, won: 0 }); S.coins = {}; S.kit = {}; S.left = 0; }
  return { stops, grid, see, fresh, coins, kit, wins: w, pay: w.reduce((a, x) => a + x.pay, 0), free };
}
// 財神遊戲裡還空著的格子；已經解鎖、算得到錢的金幣；照解鎖的金幣個數看能開到第幾排（剛開的那一排上面的也算，可能接著開下一排）
export const empty = F => Array.from({ length: TALL * COLS }, (_, i) => i).filter(i => !F.coins[i] && !F.wait[i]), live = F => Object.fromEntries(Object.entries(F.coins).filter(([i]) => i < F.open * COLS));
const unlock = F => { for (let n; (n = rows(size(live(F)))) > F.open;) F.open = n; return F; };
// 財神遊戲轉一次。came：新到的金幣；stay：停在鎖著的排上等的財神；gods：收錢的財神和收了幾次；pay：這一次馬上給的錢
export function free(S, bet, rnd) {
  const F = S.F, was = F.open, lit = i => i < was * COLS, came = [], stay = {}, gods = [], { god, king } = FREE, coin = FREE.coin[was]; F.left--;
  for (const i of empty(F)) { const r = rnd(), k = r < coin ? 'o' : r < coin + god ? 'god' : r < coin + god + king ? 'king' : ''; if (k === 'o') came.push({ i }); else if (k && lit(i)) gods.push({ i, k }); else if (k) stay[i] = k; }
  for (const x of came) { F.coins[x.i] = x.v = value(bet, rnd); if (rnd() < BAG.free) F.kit[x.i] = x.bag = 1; }
  const hit = gods.length || came.some(x => lit(x.i)); Object.assign(F.wait, stay); unlock(F); if (hit) F.left = FREE.spins + more(F.kit, F.open * COLS); for (const i in F.wait) if (i < F.open * COLS) { gods.push({ i: +i, k: F.wait[i] }); delete F.wait[i]; }
  const all = sum(live(F), bet); let pay = 0; for (const g of gods) { g.times = g.k === 'king' ? draw(FREE.times, rnd) : 1; g.pay = all * g.times; pay += g.pay; } F.won += pay;
  const full = size(F.coins) === TALL * COLS && F.open === TALL, end = full || F.left <= 0, grand = full && has('grand', bet) ? worth('grand', bet) : 0;
  if (end) { pay += all + grand; F.won += all + grand; S.F = null; }
  return { came, stay, gods, opened: Array.from({ length: F.open - was }, (_, i) => was + i), pay, all, grand, full, end, left: F.left, open: F.open, won: F.won, coins: { ...F.coins }, kit: { ...F.kit }, wait: { ...F.wait } };
}
// 存檔讀回來：格子和金額不對就當新的
const fine = (o, top) => o && typeof o === 'object' && Object.entries(o).every(([i, v]) => +i >= 0 && +i < top && (Object.hasOwn(JACK, v) || VALUES.some(x => x[0] === v)));
export function revive(d) {
  const bags = x => Object.fromEntries(Object.keys(x.kit || {}).filter(i => Object.hasOwn(x.coins, i)).map(i => [i, 1])); if (!d || !fine(d.coins, ROWS * COLS)) return fresh(); const kit = bags(d); if (!(d.left >= 0 && d.left <= STAY + more(kit))) return fresh();
  const F = d.F; if (F && !(fine(F.coins, TALL * COLS) && size(F.coins) >= NEED && F.left > 0 && F.left <= FREE.spins + more(bags(F)) && F.won >= 0)) return fresh();
  return { coins: { ...d.coins }, kit, left: d.left | 0, F: F ? unlock({ left: F.left | 0, open: ROWS, coins: { ...F.coins }, kit: bags(F), wait: Object.fromEntries(Object.entries(F.wait || {}).filter(([i, k]) => i >= ROWS * COLS && i < TALL * COLS && !F.coins[i] && (k === 'god' || k === 'king'))), won: F.won }) : null };
}
// 轉數紀錄：幾轉沒開財神遊戲、幾轉沒中五十倍，和最近三次隔了幾轉
export const BIG = 50, log = () => ({ free: { n: 0, old: [] }, big: { n: 0, old: [] } });
export const note = (H, ...hit) => { [H.free, H.big].forEach((h, i) => { h.n++; if (hit[i]) { h.old = [h.n, ...h.old].slice(0, 3); h.n = 0; } }); };
// 給玩家看的機會。改了滾筒或機率要重算，tests/fortune.test.mjs 會核對
export const ABOUT = { hit: 3, free: 84, back: 117 };
