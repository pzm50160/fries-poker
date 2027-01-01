// 好友挑戰的規則：每個遊戲比什麼、幾分才上橫幅、誰第一、誰超過誰。只有規則，畫面在 buzz.js；名單和成績由資料庫給（db/feats.sql，只有雙方同意的好友）
const num = n => Math.round(n).toLocaleString('en-US');
// n：遊戲名；go：去哪裡挑戰；u：單位；what：比什麼；say：橫幅上怎麼講；loud：到多少才上橫幅（要跟 db/feats.sql 的 pz_feat_min 一樣，測試會對）。門檻是模擬出來的：財神約 270 轉、麻將約 380 局、推幣機約 2,500 枚、大老二約 90 局、接龍約 60 局一次
export const KIND = {
  god: { n: '薯條財神', go: 'god', u: '倍', what: '一次贏最多倍', say: n => `在薯條財神贏了 ${num(n)} 倍！`, loud: 50 },
  tile: { n: '薯條麻將', go: 'tile', u: '倍', what: '一次贏最多倍', say: n => `在薯條麻將贏了 ${num(n)} 倍！`, loud: 50 },
  mary: { n: '小瑪莉', go: 'mary', u: '倍', what: '一次贏最多倍', say: n => `在小瑪莉贏了 ${num(n)} 倍！`, loud: 50 },
  push: { n: '推幣機', go: 'push', u: '枚', what: '一推掉最多枚', say: n => `在推幣機一推掉了 ${num(n)} 枚！`, loud: 36 },
  big2: { n: '大老二', go: 'big2', u: '分', what: '一局贏最多分', say: n => `大老二一局贏了 ${num(n)} 分！`, loud: 100 },
  sev: { n: '接龍', go: 'sev', u: '分', what: '一局贏最多分', say: n => `接龍一局贏了 ${num(n)} 分！`, loud: 500 },
  shop: { n: '薯條店', go: 'shop', u: '位', what: '連續出餐最多位', say: n => `在薯條店連續出餐 ${num(n)} 位！`, loud: 30 },
  run2: { go: 'big2', say: n => `大老二連贏 ${num(n)} 局！`, loud: 5 }, run7: { go: 'sev', say: n => `接龍連贏 ${num(n)} 局！`, loud: 5 }, star: { go: 'shop', say: n => `薯條店第 ${num(n)} 天拿到三顆星！`, loud: 1 }, jack: { go: 'push', say: n => `搶到薯王巨獎 ${num(n)} 金幣！`, loud: 1 }
};
export const GAMES = ['god', 'tile', 'mary', 'push', 'big2', 'sev', 'shop'];   // 有排名的（每週一重新比）
// 小瑪莉只押一兩樣，很容易開到 50 倍，門檻要高一點。many：押了幾樣
const WIDE = 4, FEW = 200; export const loud = (kind, n, many = WIDE) => n >= (kind === 'mary' && many < WIDE ? FEW : KIND[kind].loud);
export const line = e => `${e.name} ${KIND[e.kind].say(e.n)}`, show = (kind, n) => `${num(n)} ${KIND[kind].u}`;
const val = (x, k) => x?.now?.[k]?.n || 0, rank = (l, k, at) => (l || []).filter(x => x[at]?.[k]?.n > 0).sort((a, b) => b[at][k].n - a[at][k].n || a[at][k].at - b[at][k].at), mine = l => (l || []).find(x => x.me);
export const order = (l, k) => rank(l, k, 'now');   // 一樣高時，先達成的在前面
// 遊戲裡顯示的目標。null：沒有好友，不用顯示
export function aim(l, k) { if (!l || l.length < 2) return null; const a = order(l, k)[0], n = val(mine(l), k); return !a ? { s: 'open' } : a.me ? { s: 'me', n } : { s: 'gap', name: a.name, n: a.now[k].n, mine: n, gap: a.now[k].n - n }; }
// 好友這次才超過我的。was 是上次看到的樣子（沒有就只記下來，不通知舊的）；week 換了就重新比
export function passed(was, l, week) {
  const m = mine(l), same = was?.week === week, state = { week, who: l.map(x => x.name), n: {} }, out = [];
  for (const x of l) if (!x.me) for (const k of GAMES) { const n = val(x, k), o = same ? was.n[x.name + '|' + k] || 0 : 0, me = val(m, k); if (n) state.n[x.name + '|' + k] = n; if (was?.who.includes(x.name) && me > 0 && n > me && o <= me) out.push({ ...x, kind: k, n, mine: me }); }
  return { state, out };
}
// 我從 was 進步到 n，這一次超過了哪些好友；沒有就是 null
export function beat(l, k, was, n) { const r = order(l, k).filter(x => !x.me), got = r.filter(x => x.now[k].n >= was && x.now[k].n < n); return got.length ? { names: got.map(x => x.name), first: n > r[0].now[k].n } : null; }
// 上週冠軍：{ 遊戲: 名字 }。要有好友才比
export const champs = l => !l || l.length < 2 ? {} : Object.fromEntries(GAMES.map(k => [k, rank(l, k, 'last')[0]?.name]).filter(x => x[1]));
