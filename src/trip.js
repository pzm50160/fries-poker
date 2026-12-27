// 從旅遊程式打開時：旅遊程式用內嵌的方式開這個遊戲，告訴我們「哪趟旅程、我是誰、要開桌還是加入」，每局打完把成績交回去，由它存進那趟旅程
// 只跟同一個網站的外框說話。直接打開遊戲網址時，這裡什麼都不做
import { type } from './rules.js';
let T = null; export const trip = () => T;
const text = (v, n) => typeof v === 'string' ? [...v].slice(0, n).join('') : '';
export function tripOf(x) {
  const key = text(x?.key, 80), mid = text(x?.me?.id, 80); if (!key || !mid) return null;
  const o = { key, mid, name: text(x.me.n, 8), go: ['open', 'join'].includes(x.go) ? x.go : 'hall' }; if (o.go === 'join') { if (/^\d{6}$/.test(x.code)) o.code = x.code; else o.go = 'hall'; } return o;
}
export const inside = () => parent !== window && new URLSearchParams(location.search).has('trip'), tell = m => { if (T) parent.postMessage(m, location.origin); };
// 跟外框打招呼，等它把旅程交過來；沒回就當作自己玩
export const hello = (ms = 6000) => new Promise(ok => {
  const got = e => { if (e.source !== parent || e.origin !== location.origin || e.data?.pz !== 'trip') return; end(T = tripOf(e.data)); }, end = v => { clearTimeout(t); removeEventListener('message', got); ok(v); }, t = setTimeout(() => end(null), ms); addEventListener('message', got); parent.postMessage({ pz: 'ready' }, location.origin);
});
// 一局的成績。s 牌局、r 結算、seats 座位、d 金幣輸贏。每個人：m 旅伴編號（沒有就是外來朋友）、p 輸贏幾張或幾分、c 金幣、x 做了什麼
export function report(s, r, seats, d, { rule, base }) {
  if (seats.filter(x => !x.bot).length < 2) return null;   // 只有自己跟電腦打，不算
  const mine = p => s.log.filter(x => x.p === p && x.c?.length), made = (p, t) => mine(p).filter(x => type(x.c)?.t === t).length, stuck = p => s.hands[p].length === 13;
  const did = p => { const w = p === r.win; return s.k === 'big2' ? { four: made(p, 'four'), flush: made(p, 'flush'), two: +(w && mine(p).at(-1).c.some(c => c >= 48)), shut: w ? seats.filter((_, i) => stuck(i)).length : 0, zero: +stuck(p) } : { chain: mine(p).filter(x => x.run).length, off7: +(w && r.off7), off: +(w && r.off && !r.off7), all: +(w && s.cov[p].length === 13) }; };
  return { k: s.k, rule, base, w: r.win, s: seats.map((x, p) => ({ n: x.name, ...(x.mid && !x.bot ? { m: x.mid } : {}), ...(x.bot ? { bot: 1 } : {}), p: r.rows[p].total, c: d[p], x: Object.fromEntries(Object.entries({ ...did(p), bao: +(p === r.bao) }).filter(([, v]) => v)) })) };
}
