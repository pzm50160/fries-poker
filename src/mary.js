// 薯條小瑪莉：二十四盞燈繞一圈，停在哪一格就賠哪一樣。只有規則，不碰畫面。亂數一律用外面給的 rnd
// 每一格的機會不是手寫的：照賠率和好康算出來，讓八樣餐點長期拿回一樣多（BACK），所以沒有笨押法。改賠率、燈盤、好康，機會會自己跟著變
export const BACK = .985;
// x：大格賠幾倍（薯條王有兩種）；每一樣另外都有賠 2 倍的小格（SMALL）
export const SYM = [{ k: 'K', n: '薯條王', x: [100, 50] }, { k: 'B', n: '漢堡', x: [40] }, { k: 'D', n: '炸雞腿', x: [30] }, { k: 'C', n: '可樂', x: [20] }, { k: 'I', n: '霜淇淋', x: [20] }, { k: 'O', n: '洋蔥圈', x: [15] }, { k: 'G', n: '雞塊', x: [10] }, { k: 'N', n: '番茄醬', x: [5] }];
export const SMALL = 2, CHIPS = [10, 50, 100, 500, 1000], MOST = 10000, TOP = 14, DOUBLES = 6;   // MOST：一樣最多押多少；TOP：比大小從 1 抽到幾；DOUBLES：最多連猜幾次
// 從左上角開始順時針：上 7、右 5、下 7、左 5
export const RING = 'O15 O2 K50 K100 N5 G10 O15 D30 D2 luck N5 C2 C20 B2 B40 N5 I2 I20 G10 K2 N5 luck N2 G2'.split(' ').map(t => t === 'luck' ? { k: 'luck', x: 0 } : { k: t[0], x: +t.slice(1) });
const LUCKY = .06;   // 停在福星的機會，兩格平分
// 好康：w 多常抽到，lo～hi 亮幾盞燈。of：固定亮哪幾樣的大格；沒有 of 的：train 是連著的一排，其他是一盞一盞重新抽
export const LUCK = {
  train: { n: '開火車', w: 26, lo: 3, hi: 5, s: '連續三到五格一起中' }, rain: { n: '天女散花', w: 26, lo: 3, hi: 6, s: '再亮三到六盞燈' }, again: { n: '再送兩燈', w: 20, lo: 2, hi: 2, s: '馬上再轉兩盞' },
  four: { n: '大四喜', w: 14, lo: 4, hi: 4, of: ['N'], s: '四格番茄醬全中' }, little: { n: '小三元', w: 9, lo: 3, hi: 3, of: ['I', 'O', 'G'], s: '霜淇淋、洋蔥圈、雞塊全中' }, big3: { n: '大三元', w: 4.5, lo: 3, hi: 3, of: ['B', 'D', 'C'], s: '漢堡、炸雞腿、可樂全中' }, all: { n: '大滿貫', w: .5, lo: 22, hi: 22, s: '二十二格全部中' }
};
export const BOOST = [[5, .004], [3, .02], [2, .06]];   // 開轉以後才抽：這一轉全部加倍的機會
export const PARTY = { need: 40, lamps: 8 };   // 每轉一次薯條盒多一根，滿了就開派對：送幾盞燈，用這一輪平均押的來算
const find = (k, x) => RING.findIndex(c => c.k === k && c.x === x), W = Object.values(LUCK).reduce((a, k) => a + k.w, 0), paying = RING.map((c, i) => c.k === 'luck' ? -1 : i).filter(i => i >= 0), big = Object.fromEntries(SYM.map(s => [s.k, s.x[0]]));
const cellsOf = { four: RING.map((c, i) => c.k === 'N' && c.x === big.N ? i : -1).filter(i => i >= 0), little: LUCK.little.of.map(k => find(k, big[k])), big3: LUCK.big3.of.map(k => find(k, big[k])), all: paying };
// ── 算機會 ── G：福星裡固定會亮的燈，平均賠這一樣幾倍；again：福星裡平均重新抽幾盞；mult：加倍的平均
const mid = k => (LUCK[k].lo + LUCK[k].hi) / 2, mult = 1 + BOOST.reduce((a, [v, p]) => a + (v - 1) * p, 0), redraw = (LUCK.rain.w * mid('rain') + LUCK.again.w * mid('again')) / W, sumOf = (l, k) => l.reduce((a, i) => a + (RING[i].k === k ? RING[i].x : 0), 0);
const fixed = k => (LUCK.train.w * mid('train') * sumOf(paying, k) / RING.length + ['four', 'little', 'big3', 'all'].reduce((a, q) => a + LUCK[q].w * sumOf(cellsOf[q], k), 0)) / W;
const ahead = mult * (1 + LUCKY * redraw / (1 - LUCKY)) + PARTY.lamps / PARTY.need / (1 - LUCKY), base = Object.fromEntries(SYM.map(s => [s.k, (BACK - mult * LUCKY * fixed(s.k)) / ahead]));
// 一樣的錢，一部分從大格給、一部分從小格給；小格給的比例（low）剛好讓全部機會加起來是一
const perBig = s => s.x.reduce((a, x) => a + 1 / x, 0) / s.x.length, A = SYM.reduce((a, s) => a + base[s.k] * perBig(s), 0), low = (1 - LUCKY - A) / (SYM.reduce((a, s) => a + base[s.k] / SMALL, 0) - A);
export const P = RING.map(c => { if (c.k === 'luck') return LUCKY / 2; const s = SYM.find(q => q.k === c.k), same = RING.filter(q => q.k === c.k && q.x === c.x).length; return base[c.k] * (c.x === SMALL ? low : (1 - low) / s.x.length) / c.x / same; });
// 押這一樣，長期拿回多少：照上面抽出來的機會重新加一次（測試會對）
export const back = k => { const b = RING.reduce((a, c, i) => a + (c.k === k ? P[i] * c.x : 0), 0); return mult * (b + LUCKY * (fixed(k) + redraw * b / (1 - LUCKY))) + PARTY.lamps / PARTY.need * b / (1 - LUCKY); };
const draw = (rnd, lucky) => { let u = rnd() * (lucky ? 1 : 1 - LUCKY); for (let i = 0; i < 24; i++) { if (!lucky && RING[i].k === 'luck') continue; if ((u -= P[i]) < 0) return i; } return paying.at(-1); };

// ── 玩 ── S：這台機器記得的事。fry：薯條盒幾根；sum：這一輪每一樣總共押了多少
export const fresh = () => ({ fry: 0, sum: {} });
export const revive = d => { if (!d || !Number.isInteger(d.fry) || d.fry < 0 || d.fry >= PARTY.need || typeof d.sum !== 'object' || !d.sum) return fresh(); const sum = {}; for (const s of SYM) { const v = d.sum[s.k]; if (v === undefined) continue; if (!Number.isInteger(v) || v < 0 || v > MOST * PARTY.need) return fresh(); sum[s.k] = v; } return { fry: d.fry, sum }; };
export const total = bets => SYM.reduce((a, s) => a + (bets[s.k] || 0), 0);
// 轉一次。回傳 { at 停在哪, kind 抽到哪種好康, mult 加幾倍, hits 亮的每一盞 { at, k, pay }, party 派對的燈（沒開就是 null）, pay 總共 }
export function play(S, bets, rnd) {
  const at = draw(rnd, true); let u = rnd(), m = 1, kind = '', l = [at]; for (const [v, p] of BOOST) { if (u < p) { m = v; break; } u -= p; }
  if (RING[at].k === 'luck') {
    let w = rnd() * W; kind = Object.keys(LUCK).find(k => (w -= LUCK[k].w) < 0) || 'train'; const K = LUCK[kind], n = K.lo + Math.floor(rnd() * (K.hi - K.lo + 1));
    if (kind === 'train') { const s = Math.floor(rnd() * 24); l = Array.from({ length: n }, (_, i) => (s + i) % 24); } else l = cellsOf[kind] || Array.from({ length: n }, () => draw(rnd));
  }
  const hits = l.map(i => ({ at: i, k: RING[i].k, pay: (bets[RING[i].k] || 0) * RING[i].x * m })); for (const s of SYM) if (bets[s.k]) S.sum[s.k] = (S.sum[s.k] || 0) + bets[s.k]; let party = null;
  if (++S.fry >= PARTY.need) { party = Array.from({ length: PARTY.lamps }, () => { const i = draw(rnd), k = RING[i].k; return { at: i, k, pay: Math.floor((S.sum[k] || 0) * RING[i].x / PARTY.need) }; }); S.fry = 0; S.sum = {}; }
  return { at, kind, mult: m, hits, party, pay: [...hits, ...(party || [])].reduce((a, h) => a + h.pay, 0) };
}
// 比大小：1～7 是小、8～14 是大，一半一半
export const guess = (big, rnd) => { const n = 1 + Math.floor(rnd() * TOP); return { n, win: n > TOP / 2 === !!big }; };
// 說明頁寫給玩家看的機會：全部從上面算出來
export const chance = k => RING.reduce((a, c, i) => a + (c.k === k && c.x !== SMALL ? P[i] : 0), 0), ABOUT = { luck: Math.round(1 / LUCKY), boost: Math.round(1 / BOOST.reduce((a, [, p]) => a + p, 0)), back: Math.round(BACK * 1000) / 10 };
