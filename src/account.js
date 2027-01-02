// 帳號：暱稱＋6 位數字密碼，把金幣、等級、戰績存到雲端，換手機也在。沒登入照樣能玩，斷線就先存手機、連上再對帳
import { RELAY_URL, RELAY_KEY } from './config.js'; import { fresh, revive, TASKS, SIGN, KEY } from './save.js'; import { MAX } from './stall.js'; import { MAX as TOP, ALBUM } from './mall.js';
const KEEP = ['name', 'star', 'coins', 'xp', 'st', 'day', 'sign', 'own', 'use', 'seen', 'stall', 'week', 'toys', 'push', 'mall'], copy = x => JSON.parse(JSON.stringify(x));
export const pick = s => copy(Object.fromEntries(KEEP.map(k => [k, s[k]])));
const flat = x => Array.isArray(x) ? x.map(flat) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map(k => [k, flat(x[k])])) : x, same = (a, b) => JSON.stringify(flat(a)) === JSON.stringify(flat(b));   // 資料庫存回來的欄位順序會變，先排好再比
const kitOf = x => x.kit;
// 對帳：base 是上次兩邊一樣的時候，a 是這支手機，b 是雲端（別支手機存的）。數字各自加上變化
export function merge(base, a, b) {
  const add = (x, y, z) => Math.max(0, y + z - x), since = k => base[k] ? add : (_, y, z) => Math.max(y, z), grow = k => base[k] ? (x, y, z) => x + Math.max(0, y - x) + Math.max(0, z - x) : since(k), mine = k => same(a[k], base[k]) ? b[k] : a[k], both = (x, y) => [...new Set([...y, ...x])], m = { name: mine('name'), star: mine('star'), use: mine('use'), seen: { ...b.seen, ...a.seen }, xp: add(base.xp, a.xp, b.xp), st: {}, own: Object.fromEntries(Object.keys(a.own).map(k => [k, both(a.own[k], b.own[k])])) };
  for (const k in a.st) { const [o, x, y] = [base, a, b].map(s => s.st[k]); m.st[k] = { n: add(o.n, x.n, y.n), w: add(o.w, x.w, y.w), run: x.n === o.n ? y.run : x.run, best: Math.max(x.best, y.best), max: Math.max(x.max, y.max) }; }
  // since：上次對帳時還沒有這一格（舊版存的），不知道各自多了多少，就留比較多的；不能拿雲端當「上次的樣子」，會把別支手機升的級、投過的都扣光
  // grow：只會增加的數字（等級、累計）。比上次還少，一定是舊版存檔時弄丟了這一格，不是真的變少，不能照扣（2027-01-02 四層樓就是這樣不見的）
  // 薯條店：各自升的級都算；卡片張數各自加減；加倍時間取比較晚的；時間和招呼過幾位看比較晚的那邊。這一週贏的金幣：同一週就相加，不同週留新的
  const o = base.stall || b.stall, shop = since('stall'), more = grow('stall'), up = {}; for (const k in a.stall.up) up[k] = Math.min(MAX, more(o.up[k] || 0, a.stall.up[k], b.stall.up[k])); m.stall = { up, at: Math.max(a.stall.at, b.stall.at), sum: more(o.sum, a.stall.sum, b.stall.sum), day: Math.max(a.stall.day, b.stall.day), star: Array.from({ length: Math.max(a.stall.star.length, b.stall.star.length) }, (_, i) => Math.max(a.stall.star[i] || 0, b.stall.star[i] || 0)).join(''), ...(a.stall.hour >= b.stall.hour ? { hour: a.stall.hour, met: a.stall.met } : { hour: b.stall.hour, met: b.stall.met }), x2: [a.stall.x2, b.stall.x2].sort((x, y) => y.to - x.to || x.from - y.from)[0], bag: Object.fromEntries(both(Object.keys(a.stall.bag), Object.keys(b.stall.bag)).sort().map(k => [k, shop(o.bag?.[k] || 0, a.stall.bag[k] || 0, b.stall.bag[k] || 0)])) };
  const w = base.week?.d === a.week.d ? base.week : { won: 0, n: 0 }; m.week = a.week.d === b.week.d ? { d: a.week.d, won: add(w.won, a.week.won, b.week.won), n: add(w.n, a.week.n, b.week.n) } : a.week.d > b.week.d ? a.week : b.week;
  // 公仔：各自開到的都算
  const g = base.toys || b.toys, toy = grow('toys'), got = {}; for (const k of both(Object.keys(a.toys.got), Object.keys(b.toys.got))) got[k] = toy(g.got[k] || 0, a.toys.got[k] || 0, b.toys.got[k] || 0); m.toys = { got, paid: toy(g.paid, a.toys.paid, b.toys.paid) };
  // 推幣機：投過幾枚、字卡、道具各自加減；集滿後卡片歸零，也是用加減算
  const p = base.push || b.push, coin = since('push'), up1 = grow('push'), sums = f => Object.fromEntries(both(Object.keys(f(a.push)), Object.keys(f(b.push))).sort().map(k => [k, coin(f(p)[k] || 0, f(a.push)[k] || 0, f(b.push)[k] || 0)]).filter(x => x[1] || f === kitOf)); m.push = { n: up1(p.n, a.push.n, b.push.n), card: sums(x => x.card), album: up1(p.album, a.push.album, b.push.album), kit: sums(kitOf) };
  // 薯條百貨：各自升的級、賺的錢都算，補貨和特賣看比較晚的，認識的客人合在一起；兩邊都領了同一個圖鑑獎，只算一次
  const e = base.mall || b.mall, mall = grow('mall'), two = k => Object.fromEntries(Object.keys(a.mall[k]).map(f => [f, k === 'lv' ? Math.min(TOP, mall(e.lv[f] || 0, a.mall.lv[f], b.mall.lv[f])) : Math.max(a.mall.at[f], b.mall.at[f])])); m.mall = { lv: two('lv'), at: two('at'), sum: mall(e.sum, a.mall.sum, b.mall.sum), sale: Math.max(a.mall.sale, b.mall.sale), met: { ...b.mall.met, ...a.mall.met }, paid: Math.max(a.mall.paid, b.mall.paid) };
  // 同一天兩邊都領了一樣的獎，只算一次
  let twice = 0; if (base.mall) for (let i = base.mall.paid; i < Math.min(a.mall.paid, b.mall.paid); i++) twice += ALBUM[i]?.[1] || 0; const d = base.day.d === a.day.d ? base.day : { c: {}, got: [] };
  if (a.day.d !== b.day.d) m.day = a.day.d > b.day.d ? a.day : b.day; else { m.day = { d: a.day.d, c: {}, got: both(a.day.got, b.day.got), help: Math.max(a.day.help, b.day.help) }; for (const k of both(Object.keys(a.day.c), Object.keys(b.day.c))) m.day.c[k] = add(d.c[k] || 0, a.day.c[k] || 0, b.day.c[k] || 0); for (const t of TASKS) if (!d.got.includes(t.id) && a.day.got.includes(t.id) && b.day.got.includes(t.id)) twice += t.coin; }
  if (a.sign.d === b.sign.d) { m.sign = a.sign.n > b.sign.n ? a.sign : b.sign; if (a.sign.d !== base.sign.d) twice += SIGN[Math.min(a.sign.n, b.sign.n) - 1] || 0; } else m.sign = a.sign.d > b.sign.d ? a.sign : b.sign;
  m.coins = Math.max(0, a.coins + b.coins - base.coins - twice); return copy(m);
}
const SAY = { taken: '這個名字已經有人用了，換一個', wrong: '名字或密碼不對', hold: '密碼錯太多次，10 分鐘後再試', busy: '現在太多人在建立帳號，晚點再試', bad: '名字 1～8 個字，密碼 6 個數字', off: '連不上網路，等一下再試', none: '登入功能還沒開通' };
const GIFT = { nocode: '沒有這個禮包碼，看看有沒有打錯', got: '這個禮包碼你領過了', off: '這個禮包碼已經停用了', late: '這個禮包碼過期了', full: '這個禮包碼已經被領完了', out: '這支手機已經被登出，請重新登入' };
// 雲端那份如果是舊版遊戲存的，會少掉後來才有的欄位：當作沒變，不能當成歸零
const LATER = ['stall', 'week', 'toys', 'push', 'mall'], INNER = ['x2', 'bag'], whole = (d, base) => { const t = pick(revive(JSON.stringify(d))); for (const k of LATER) if (!d[k] && base[k]) t[k] = copy(base[k]); for (const k of INNER) if (d.stall && !d.stall[k] && base.stall?.[k]) t.stall[k] = copy(base.stall[k]); return t; }, asIs = (t, d) => { const o = Object.fromEntries(Object.entries(t).filter(([k]) => !LATER.includes(k) || d[k])); if (d.stall) o.stall = Object.fromEntries(Object.entries(t.stall).filter(([k]) => !INNER.includes(k) || d.stall[k])); return o; };   // INNER：薯條店裡後來才有的格子。asIs：雲端真正有的，少的那些才會再存上去
const lacks = base => LATER.some(k => !base[k]) || INNER.some(k => !base.stall?.[k]);   // 上次對帳時還是舊版，不知道雲端有沒有這幾格
export async function rpc(f, a) {
  let r; try { r = await fetch(`${RELAY_URL}/rest/v1/rpc/${f}`, { method: 'POST', keepalive: true, headers: { apikey: RELAY_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(a), signal: AbortSignal.timeout(12000) }); } catch { throw new Error(SAY.off); }
  if (r.status === 404) throw new Error(SAY.none); if (!r.ok) throw new Error(SAY.off); return r.status === 204 ? null : r.json();
}
const BOX = KEY + '-acct', shelf = { get: () => { try { return JSON.parse(localStorage.getItem(BOX)); } catch { return null; } }, set: v => { try { v ? localStorage.setItem(BOX, JSON.stringify(v)) : localStorage.removeItem(BOX); } catch { /* 不能存就只登入這一次 */ } } };
// me：存檔本人（直接改它）。changed(金幣差多少)：雲端有新的，畫面要跟著換
export function account({ me, changed, rpc: call = rpc, box = shelf }) {
  let A = box.get(), tail = Promise.resolve(); const keep = v => { A = v; box.set(v); };
  const put = d => { const was = me.coins, s = revive(JSON.stringify(d)); Object.assign(me, pick(s)); return me.coins - was; }, id = () => [...crypto.getRandomValues(new Uint8Array(9))].map(x => (x % 36).toString(36)).join('');
  const enter = r => { if (r.err) throw new Error(SAY[r.err] || SAY.off); put(r.data); keep({ name: r.name, token: r.token, ver: r.ver, base: pick(me), ids: r.data.ids || [], sent: [], at: Date.now() }); };
  // 每次存都帶一個編號：存到了但沒收到回音時，看到自己的編號就知道那筆算過了，不會加兩次
  // 剛更新成新版的手機：第一次故意說自己的版本舊（0），先拿雲端的回來合併再存，不然會把全新的空格子蓋上去
  async function run() {
    for (let i = 0; i < 4 && A; i++) {
      const mine = pick(me), idle = same(mine, A.base) && !A.sent.length, n = id(), who = A.name; if (!idle) keep({ ...A, sent: [...A.sent, { n, d: mine }].slice(-6) });
      let r; try { r = await call('pz_save', { p_name: A.name, p_token: A.token, p_ver: i || !lacks(A.base) ? A.ver : 0, p_data: idle ? null : { ...mine, ids: [...A.ids, n].slice(-12) } }); } catch { return false; }
      if (!A || A.name !== who) return false; if (r.err === 'out') { keep(null); changed(0); return false; } if (r.err) return false;
      if (r.ok) { keep({ ...A, ver: r.ver, base: mine, ids: [...A.ids, n].slice(-12), sent: [], at: Date.now() }); return true; }
      const ids = r.data.ids || [], got = A.sent.findLast(x => ids.includes(x.n)), theirs = whole(r.data, A.base), now = pick(me), fresher = merge(got ? got.d : A.base, now, theirs), diff = !same(fresher, now), d = put(fresher); keep({ ...A, ver: r.ver, base: asIs(theirs, r.data), ids, sent: [], at: Date.now() }); if (diff) changed(d); if (same(pick(me), A.base)) return true;
    }
    return false;
  }
  const sync = () => tail = tail.then(run); let timer;
  return {
    who: () => A && { name: A.name, at: A.at }, sync, later() { if (!A) return; clearTimeout(timer); timer = setTimeout(sync, 1500); },
    async join(name, pin) { enter(await call('pz_join', { p_name: name, p_pin: pin, p_data: { ...pick(me), name: me.name || name } })); }, async login(name, pin) { enter(await call('pz_login', { p_name: name, p_pin: pin })); },
    // 用登入的身分呼叫；被登出就改成沒登入
    async call(f, a) { if (!A) return { err: 'out' }; const who = A.name, r = await call(f, { p_name: who, p_token: A.token, ...a }); if (r?.err === 'out' && A?.name === who) { keep(null); changed(0); } return r; },
    // 領禮包碼：不管回什麼都對一次帳，上次領到了卻沒收到回音的也會補進來
    async gift(code) { if (!A) throw new Error('先登入才能領禮包碼'); const r = await this.call('pz_redeem', { p_code: code }); await sync(); if (r.err) throw new Error(GIFT[r.err] || SAY.off); return r; },
    async out() { if (!A) return; const ok = await sync(); if (!A) return; if (!ok) throw new Error('連不上網路，還沒存好，先不登出'); const { name, token } = A; keep(null); put(fresh()); await Promise.resolve(call('pz_out', { p_name: name, p_token: token })).catch(() => {}); }
  };
}
