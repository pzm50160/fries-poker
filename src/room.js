// 房間：房主的手機當裁判，其他人只收自己該看的。不碰畫面，也不管訊息怎麼傳（link 由 net.js 給）
// 每個客人跟房主之間有自己的頻道，別人收不到他的牌。訊息可能會掉，所以每隔一拍互相說「我收到第幾份」，少了就補
import * as B from './rules.js'; import { prop } from './props.js';
const LOST = 3;   // 連續幾拍沒消息就當作斷線
export const lobby = code => 'pz-' + code, lane = (code, id) => `pz-${code}-${id}`;
const waiter = o => { const l = new Set(); return { until: f => new Promise((ok, no) => { if (o.over) return no(o.over); if (f(o)) return ok(o); l.add({ f, ok, no }); }), poke: () => { for (const x of [...l]) if (o.over) { l.delete(x); x.no(o.over); } else if (x.f(o)) { l.delete(x); x.ok(o); } o.change?.(o); } }; };
export const CLOSED = Symbol('房間關了');

// 大家要同一版才能一起打：規則或傳的內容有改，這個數字就加一。有人還開著舊畫面時，兩邊都會被告知要重新整理
const EDITION = 4;
// me: { id, name, star, title, coins }；fresh(座位)：生一個電腦；seats：房主重開時帶回來的座位
export function host({ link, code, me, opts, fresh, seats, phase, game = 0, beat = 4000, edition = EDITION, lost = LOST }) {
  const H = { host: true, code, opts, seats: seats || [{ ...me }, null, null, null], phase: phase || (seats ? 'play' : 'lobby'), wait: [], over: null, game }, w = waiter(H), heard = new Map(), asks = new Map(), gave = new Map(), flung = new Map(); let cur = null, rv = Date.now(), q = rv;   // q：牌局第幾份，rv：房間狀態第幾份，game：第幾盤（換玩法就換一盤）。從現在的時間起算，房主重開也只會變大
  const people = () => H.seats.map((s, i) => ({ s, i })).filter(({ s, i }) => i && s && !s.bot), show = s => s && { name: s.name, star: s.star, title: s.title, coins: s.coins, sum: s.sum || 0, ...(s.wear && { wear: s.wear }), ...(s.frame && { frame: s.frame }), ...(s.pal && !s.bot ? { pal: s.pal } : {}), ...(s.bot ? { bot: 1 } : {}), ...(s.off ? { off: 1 } : {}) }, to = (id, m) => link.send(lane(code, id), { ...m, f: 'h' });
  const room = (id, i) => to(id, { t: 'room', e: edition, rv, g: H.game, me: i, phase: H.phase, opts: H.opts, seats: H.seats.map(show) }), tell = () => { rv++; people().forEach(({ s, i }) => room(s.id, i)); H.wait.forEach(x => room(x.id, -1)); w.poke(); };
  const deal = i => cur && to(H.seats[i].id, { t: 'v', q, g: H.game, r: cur.r, ph: cur.ph, v: B.view(cur.s, i), gave: cur.gave, got: cur.got?.[i], seats: cur.seats });
  const listen = id => link.join(lane(code, id), m => { if (m.f === 'g') got(id, m); }), drop = i => { asks.get(i)?.(null); asks.delete(i); };
  function got(id, m) {
    const i = H.seats.findIndex(s => s?.id === id); heard.set(id, Date.now()); if (i < 1) { if (m.t === 'bye') { H.wait = H.wait.filter(x => x.id !== id); link.leave(lane(code, id)); w.poke(); } else if (m.t === 'hb' && m.rv !== rv && H.wait.some(x => x.id === id)) room(id, -1); return; } const s = H.seats[i]; if (m.t === 'bye') { link.leave(lane(code, id)); H.seats[i] = H.phase === 'lobby' ? null : { ...fresh(H.seats.filter(Boolean)), bot: 1 }; drop(i); return tell(); }
    if (s.off) { delete s.off; tell(); deal(i); }
    if (m.t === 'hb') { if (m.rv !== rv) room(id, i); if (cur && m.q !== q) deal(i); if (H.idle && Number.isFinite(m.coins)) s.coins = m.coins; }
    if (m.t === 'play' && cur && m.r === cur.r && m.i === cur.s.log.length && Array.isArray(m.c)) { if (B.play(cur.s, i, m.c).err) deal(i); else { const f = asks.get(i); if (f) { asks.delete(i); f(m.c); } } }
    if (m.t === 'give' && cur && m.r === cur.r && cur.ph === 'swap' && Array.isArray(m.c)) { gave.set(i, m.c.length <= 3 && new Set(m.c).size === m.c.length && m.c.every(c => cur.s.hands[i].includes(c)) ? m.c : []); w.poke(); }
    if (m.t === 'toss' && prop(m.k) && Number.isInteger(m.to) && H.seats[m.to] && m.to !== i && Date.now() - (flung.get(i) || 0) > 600) { flung.set(i, Date.now()); H.toss?.(i, m.k, m.to); people().forEach(o => o.i !== i && to(o.s.id, { t: 'toss', p: i, k: m.k, o: m.to })); }
    if (m.t === 'say') { H.say?.(i, m.k); people().forEach(o => o.i !== i && to(o.s.id, { t: 'say', p: i, k: m.k })); }
  }
  // 有人敲門：老朋友回原位，有空位就坐，打到一半就等下一局，都沒有就說滿了
  link.join(lobby(code), m => {
    if (m.t !== 'hi' || typeof m.id !== 'string' || H.over) return; const x = { id: m.id.slice(0, 40), name: String(m.name || '').slice(0, 8), star: String(m.star), title: String(m.title || '').slice(0, 8), coins: Math.max(0, +m.coins || 0), pal: typeof m.pal === 'string' ? m.pal.slice(0, 8) : '', wear: String(m.wear || '').slice(0, 8), frame: String(m.frame || '').slice(0, 8), ...(typeof m.mid === 'string' && m.mid ? { mid: m.mid.slice(0, 80) } : {}) }, i = H.seats.findIndex(s => s?.id === x.id); if (x.id === H.seats[0].id) return; if (m.e !== edition) { H.old?.(x.name); link.join(lane(code, x.id), () => {}); to(x.id, { t: 'old' }); return; } listen(x.id); heard.set(x.id, Date.now());
    if (i > 0) { const s = H.seats[i]; delete s.off; Object.assign(s, { name: x.name, star: x.star, title: x.title, pal: x.pal, wear: x.wear, frame: x.frame, ...(x.mid && { mid: x.mid }) }); tell(); return deal(i); } if (H.wait.some(o => o.id === x.id)) return room(x.id, -1);
    const e = H.phase === 'lobby' ? H.seats.indexOf(null) : -1; if (e > 0) { H.seats[e] = x; return tell(); } if (H.phase !== 'lobby' && H.wait.length < H.seats.filter(s => !s || s.bot).length) { H.wait.push(x); return tell(); } to(x.id, { t: 'full' }); setTimeout(() => { if (!H.over && !H.seats.some(s => s?.id === x.id) && !H.wait.some(o => o.id === x.id)) link.leave(lane(code, x.id)); }, beat);
  });
  people().forEach(({ s }) => { heard.set(s.id, Date.now()); listen(s.id); });
  const tick = setInterval(() => { const t = Date.now(); let n = 0; if (H.phase === 'lobby') { H.seats.forEach((s, i) => { if (i && s && t - heard.get(s.id) > beat * lost * 2) { link.leave(lane(code, s.id)); H.seats[i] = null; n++; } }); } people().forEach(({ s, i }) => { if (!s.off && t - heard.get(s.id) > beat * lost) { s.off = 1; drop(i); n++; } to(s.id, { t: 'hb', q }); }); const l = H.wait.length; H.wait = H.wait.filter(x => t - heard.get(x.id) < beat * lost * 2); H.wait.forEach(x => to(x.id, { t: 'hb', q })); if (n || l !== H.wait.length) tell(); }, beat);
  return Object.assign(H, {
    link,     until: w.until, tell, state: () => cur,
    begin() { H.phase = 'play'; H.game = Date.now(); H.next(); }, next() { H.idle = 0; H.wait.splice(0).forEach(x => { const i = H.seats.findIndex((s, i) => i && (!s || s.bot)); if (i > 0) H.seats[i] = x; }); H.seats.forEach((s, i) => { H.seats[i] = s || { ...fresh(H.seats.filter(Boolean)), bot: 1 }; }); tell(); },
    // 回到等待畫面換玩法：電腦先下桌，空位留給新來的人
    back() { H.phase = 'lobby'; cur = null; H.seats.forEach((s, i) => { if (s?.bot) H.seats[i] = null; }); H.wait.splice(0).forEach(x => { const i = H.seats.indexOf(null); if (i > 0) H.seats[i] = x; }); tell(); },
    put(c) { if (cur?.r !== c.r || cur.ph !== c.ph) gave.clear(); cur = { ...c, seats: H.seats.map(show) }; q++; H.r = c.r; people().forEach(({ s, i }) => s.off || deal(i)); },
    // 等某個人出牌；斷線、離開、時間到都回 null
    ask(p, ms) { return new Promise(ok => { const s = H.seats[p]; if (H.over || !s || s.bot || s.off) return ok(null); const t = setTimeout(() => { asks.delete(p); ok(null); }, ms); asks.set(p, c => { clearTimeout(t); ok(c); }); }); },
    gives(ms) { return new Promise(ok => { const out = () => { clearTimeout(t); ok(H.seats.map((_, i) => gave.get(i) ?? null)); }, t = setTimeout(out, ms); w.until(() => people().every(({ s, i }) => s.off || gave.has(i))).then(out, out); }); },
    // 丟道具：from 是誰丟的，沒寫就是房主自己（電腦也由房主代替丟）
    fling(k, o, from = 0) { people().forEach(({ s }) => to(s.id, { t: 'toss', p: from, k, o })); },
    speak(k) { people().forEach(({ s }) => to(s.id, { t: 'say', p: 0, k })); },
    vanish() { H.over = CLOSED; clearInterval(tick); [...asks.keys()].forEach(drop); w.poke(); link.close(); },
    leave() { if (H.over) return; people().forEach(({ s }) => to(s.id, { t: 'bye' })); H.wait.forEach(x => to(x.id, { t: 'bye' })); setTimeout(() => link.close(), 300); H.over = CLOSED; clearInterval(tick); [...asks.keys()].forEach(drop); w.poke(); }
  });
}
export function guest({ link, code, me, beat = 4000, edition = EDITION }) {
  const G = { host: false, code, room: null, v: null, lost: 0, over: null }, w = waiter(G), my = lane(code, me.id), send = m => link.send(my, { ...m, f: 'g' }), hi = () => link.send(lobby(code), { t: 'hi', e: edition, ...me, coins: G.coins?.() ?? me.coins }), born = Date.now(); let last = Date.now(), again = null;
  link.join(lobby(code), () => {}); link.join(my, m => {
    if (m.f !== 'h' || G.over) return; if (m.t === 'old' || m.t === 'room' && m.e !== edition) { G.old = 1; return w.poke(); } last = Date.now(); if (G.lost) G.lost = 0;
    if (m.t === 'full') { G.full = 1; } if (m.t === 'room' && (!G.room || m.rv >= G.room.rv)) { G.room = m; if (G.v && (G.v.g !== m.g || m.phase === 'lobby')) G.v = null; G.full = 0; G.none = 0; } if (m.t === 'bye') { G.closed = 1; G.over = CLOSED; clearInterval(tick); }
    if (m.t === 'v' && G.room?.g === m.g && (!G.v || m.q > G.v.q)) { G.v = m; }  if (again && G.v && !again.need(G)) again = null; if (m.t === 'say') G.say?.(m.p, m.k); if (m.t === 'toss' && prop(m.k)) return G.toss?.(m.p, m.k, m.o); w.poke();
  });
  const tick = setInterval(() => { const t = Date.now(); if (!G.room) { hi(); if (t - born > beat * LOST && !G.none && !G.full) { G.none = 1; w.poke(); } return; } if (t - last > beat * LOST) { if (!G.lost) { G.lost = 1; w.poke(); } hi(); } send({ t: 'hb', rv: G.room.rv, q: G.v?.q ?? 0, coins: G.coins?.() }); if (again) send(again.m); }, beat);
  // 送出去後，沒看到裁判收下就每一拍再送一次
  const push = (m, need) => { again = { m, need }; send(m); };
  hi(); return Object.assign(G, { link, until: w.until, hi, play: (r, i, c) => push({ t: 'play', r, i, c }, g => g.v.r === r && g.v.v.log.length <= i), give: (r, c) => push({ t: 'give', r, c }, g => g.v.r === r && g.v.ph === 'swap'), speak: k => send({ t: 'say', k }), fling: (k, o) => send({ t: 'toss', k, to: o }), leave() { clearInterval(tick); if (!G.closed) send({ t: 'bye' }); G.over = CLOSED; w.poke(); setTimeout(() => link.close(), 300); } });
}
