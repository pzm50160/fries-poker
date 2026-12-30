// 跟朋友打：開房間、輸入房號、等人的畫面，還有進出牌桌。房間怎麼運作在 room.js，怎麼傳在 net.js
import { $, sheet, toast, num, esc } from './ui.js'; import * as A from './sound.js'; import * as V from './save.js'; import { host, guest } from './room.js'; import { connect } from './net.js'; import { CAST } from './cast.js'; import { face } from './face.js'; import { trip, tell, report } from './trip.js';
let X, N = null, box = null, lock = null, pic = '';
const link = () => (globalThis.LINK || connect)(), mine = () => { const t = trip(); return { id: V.myId(), ...X.mine(), pal: X.pals.me(), ...(t && { mid: t.mid, ...(t.name && { name: t.name }) }) }; }, invite = code => `${location.origin}${location.pathname}?room=${code}`, SECS = [[20, '20 秒'], [40, '40 秒'], [90, '90 秒']], AIS = [[0, '新手'], [1, '普通'], [2, '高手']], aiOf = o => o.ai ?? X.ROOMS[o.room].ai;   // 房主沒選，就跟著金幣大小走
export const init = x => { X = x; };
export const inRoom = () => !!N, roomCode = () => N?.host ? N.code : null;
const close = () => { const f = box; box = null; f?.(); }, show = (title, html, acts, cls) => { close(); $('#pop').innerHTML = ''; box = sheet(title, html, acts, cls + ' must'); return box; };
// 打牌時螢幕不要自己關掉，不然會斷線
const awake = async () => { try { lock = N && !document.hidden ? await navigator.wakeLock?.request('screen') : null; } catch { lock = null; } }; document.addEventListener('visibilitychange', () => { if (N) awake(); });
function quit(msg) { const n = N, t = trip(); N = null; n?.leave(); if (n?.host) tell({ pz: 'shut' }); V.keepSeat(null); V.keepGame(null); close(); lock?.release?.().catch(() => {}); lock = null; X.home(); if (msg) toast(msg, 4500); if (t && t.go !== 'hall') { msg ? setTimeout(() => N || tell({ pz: 'bye' }), 2600) : tell({ pz: 'bye' }); } }

// ── 進門：開一間，或輸入朋友給的房號 ──
export function door(typed = '') {
  const html = () => `<div class="door"><div><h3>我來開房間</h3><p>你當房主，把連結傳給朋友。<br>人不夠的位子由電腦補。</p><button class="btn huge" data-do="open">開房間</button></div><i></i><div><h3>朋友已經開好了</h3><div class="digits">${Array.from({ length: 6 }, (_, i) => `<b class="${typed[i] ? '' : 'no'}">${typed[i] || ''}</b>`).join('')}</div><div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '←'].map(n => n === '' ? '<span></span>' : `<button data-do="key" data-n="${n}">${n}</button>`).join('')}</div></div></div>`;
  const c = sheet('跟朋友打', html(), { open: () => { c(); openRoom(); }, key: b => { typed = b.dataset.n === '←' ? typed.slice(0, -1) : (typed + b.dataset.n).slice(0, 6); if (typed.length === 6) { c(); joinRoom(typed); } else $('.body', c.el).innerHTML = html(); } }, 'wide');
}
// 點連結進來的人：先取名字、選角色
export function invited(code) {
  if (V.loadSeat() === code) return joinRoom(code); let pick = X.mine().star; const cast = () => CAST.map(c => `<button data-do="pick" data-id="${c.id}" class="${c.id === pick ? 'on' : ''}">${face(c.id, c.id === pick ? 'happy' : 'idle')}<b>${c.n}</b></button>`).join('');
  const c = sheet('朋友找你打牌', `<div class="cast">${cast()}</div><div class="hello"><label>你的名字<input type="text" maxlength="8" value="${esc(X.name())}" placeholder="朋友看得到"></label><button class="btn huge" data-do="ok">進房間</button></div>`, { pick: b => { pick = b.dataset.id; $('.cast', c.el).innerHTML = cast(); }, ok: () => { X.setMe($('input', c.el).value.trim(), pick); c(); joinRoom(code); } }, 'wide');
}

// ── 等人的畫面 ──
const seats = (l, me, host) => `<div class="four">${l.map((s, i) => `<div class="who4 ${s ? '' : 'no'} ${i === me ? 'me' : ''} ${s?.off ? 'off' : ''}"><div class="ava">${s ? face(s.star, 'happy', true, false, s.wear) : '？'}</div><b>${s ? esc(s.name) : '等人來'}</b><i>${!s ? host ? '沒人來就電腦補' : '空位' : s.off ? '斷線' : i === 0 ? '房主' : s.bot ? '電腦' : i === me ? '你' : '準備好了'}</i></div>`).join('')}</div>`;
const rules = o => `${X.GAMES[o.k].n}・${o.rule === 'star' ? '明星規則' : '我家規則'}${o.k === 'big2' ? `${o.swap ? '・換三張' : ''}${o.again ? '・PASS 後還能再出' : ''}${o.cap === 'pay' ? '・拉了沒頂包賠' : ''}` : ''}・${o.k === 'big2' ? '每張' : '每分'} ${num(X.ROOMS[o.room].base)} 金幣・${o.secs} 秒・電腦${AIS[aiOf(o)][1]}`;
const paint = (html, title, acts) => { if (html === pic && box) return; pic = html; if (box?.el.isConnected && box.t === title) $('.body', box.el).innerHTML = html; else { show(title, html, acts, 'wide lobby'); box.t = title; } }, bad = () => N.link.up ? '' : `<p class="warn">${N.slow ? location.hostname.includes('claude') ? '在 Claude 裡打開的版本不能連線，要用遊戲自己的網址。' : '連不上網路，請檢查 Wi-Fi 或行動網路。會一直重試。' : '連線中…'}</p>`;
const wire = () => { N.link.change = () => N?.change?.(); const n = N; n.pals = X.pals; setTimeout(() => { if (N === n) { n.slow = 1; n.change?.(); } }, 8000); awake(); };

export function openRoom(g) {
  const last = X.last(), opts = g?.net.opts || { k: last.k, rule: last.rule, swap: last.swap ? 1 : 0, cap: last.cap, again: last.again ? 1 : 0, room: 0, secs: 20 }; N = host({ link: link(), code: g?.net.code || String(Math.floor(100000 + Math.random() * 900000)), me: mine(), opts, fresh: l => X.fresh(l, X.ROOMS[opts.room]), seats: g?.seats, game: g?.net.game, beat: globalThis.BEAT || 4000 }); let told = 0; N.old = x => { if (Date.now() - told > 9000) { told = Date.now(); toast(`${esc(x) || '有朋友'}的遊戲是舊版，請他關掉再打開`, 5000); } }; N.trip = g ? g.net.trip : trip()?.key; if (N.trip && N.trip === trip()?.key) { const H = N; tell({ pz: 'open', code: H.code }); H.result = (s, r, d, seats, t) => { const x = report(s, r, seats, d, t); if (x) tell({ pz: 'end', id: [H.code, H.game, t.round].join('-'), x }); }; } wire(); if (g) { N.r = g.round; hostTable(g); } else hostLobby();
}
function hostLobby() {
  const H = N, o = H.opts, acts = { seg: b => { const k = b.parentElement.dataset.k, v = b.dataset.v; o[k] = isNaN(v) ? v : +v; H.tell(); }, invite: () => send(H.code), pal: () => X.pals.pick(), out: () => quit(), go: () => { X.setLast(o); H.begin(); hostTable(); } };
  H.change = () => { if (N !== H || H.phase !== 'lobby') return; const n = H.seats.filter(Boolean).length; paint(`${bad()}<div class="code"><span>房號</span><b>${H.code.slice(0, 3)} ${H.code.slice(3)}</b><button class="btn teal" data-do="invite">傳給朋友</button>${X.pals.can() ? '<button class="btn" data-do="pal">邀請好友</button>' : ''}</div>${H.trip ? '<p class="note">旅伴在旅遊程式打開「連線打牌」就看得到這一桌，不用打房號</p>' : ''}${seats(H.seats, 0, 1)}<div class="opts"><div class="row"><span>玩</span>${X.seg('k', o.k, [['big2', '大老二'], ['sev', '接龍']])}</div><div class="row"><span>算分</span>${X.seg('rule', o.rule, [['home', '我家規則'], ['star', '明星規則']])}</div></div><div class="opts"><div class="row"><span>${o.k === 'big2' ? '每張' : '每分'}</span>${X.seg('room', o.room, X.ROOMS.map((r, i) => [i, num(r.base)]))}</div><div class="row"><span>時間</span>${X.seg('secs', o.secs, SECS)}</div></div>${o.k === 'big2' ? `<div class="opts"><div class="row"><span>換三張</span>${X.seg('swap', o.swap, [[1, '要'], [0, '不要']])}</div><div class="row"><span>有人拉了</span>${X.seg('cap', o.cap === 'pay' ? 'pay' : 'free', Object.entries(X.CAPN))}</div></div>` : ''}<div class="opts">${o.k === 'big2' ? `<div class="row"><span>PASS 後</span>${X.seg('again', o.again ? 1 : 0, X.AGAIN)}</div>` : ''}<div class="row"><span>補的電腦</span>${X.seg('ai', aiOf(o), AIS)}</div></div><div class="btns"><button class="btn blue" data-do="out">關掉房間</button><button class="btn huge" data-do="go">${n < 4 ? `開打（補 ${4 - n} 個電腦）` : '開打'}</button></div>`, '等朋友來', acts); }; pic = ''; H.change();
}
async function send(code) {
  const url = invite(code), text = `${X.name() || '我'}找你打牌！房號 ${code}`; try { if (navigator.share) return await navigator.share({ title: '薯條三缺一', text, url }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); toast('連結複製好了，貼給朋友就可以'); } catch { toast(esc(url), 9000); }
}
function hostTable(g) { const H = N, o = H.opts; H.change = null; close(); X.table({ ai: aiOf(o), k: o.k, swap: o.k === 'big2' && !!o.swap, cap: o.cap, again: o.again, rule: o.rule, room: o.room, secs: o.secs, seats: H.seats, net: H, game: g, away: () => quit(), done: other => { if (!other) return quit(); V.keepGame(null); H.back(); X.home(); hostLobby(); } }); }

// ── 客人 ──
export function joinRoom(code) { N = guest({ link: link(), code, me: mine(), beat: globalThis.BEAT || 4000 }); N.coins = () => X.mine().coins; wire(); guestLobby(); }
function guestLobby() {
  const G = N; let going = 0; G.change = () => {
    if (N !== G || going) return; if (G.closed) return quit('房主把房間關了'); const r = G.room; if (r) V.keepSeat(G.code);
    if (r && r.phase === 'play' && r.me >= 0 && G.v && !G.v.v.end) { going = 1; G.change = null; close(); const o = r.opts, m = r.me; return X.table({ k: o.k, swap: o.k === 'big2' && !!o.swap, cap: o.cap, again: o.again, rule: o.rule, room: o.room, secs: o.secs, seats: r.seats.map((_, i) => ({ ...r.seats[(i + m) % 4] })), net: G, away: shut => { if (shut) return quit('房主把房間關了'); X.home(); guestLobby(); }, done: () => quit() }); }
    const t = !r ? G.old ? '你和房主的遊戲版本不一樣。請大家都把遊戲關掉再打開，就會是最新版。' : G.full ? '這一間已經坐滿了，請朋友另外開一間。' : G.none ? '還沒連到房主。請確認房號對不對、房主的畫面有沒有開著，會一直重試。' : '找房間中…' : G.lost ? '連不到房主，正在重連…' : r.me < 0 ? '他們正在打，這一局打完就換你上桌。' : r.phase === 'play' ? '馬上開始…' : '等房主按開打…';
    paint(`${bad()}<div class="code"><span>房號</span><b>${esc(G.code.slice(0, 3))} ${esc(G.code.slice(3))}</b></div>${r ? seats(r.seats, r.me) + `<p class="note">${rules(r.opts)}</p>` : ''}<p class="hang">${t}</p><div class="btns"><button class="btn blue" data-do="out">離開房間</button></div>`, '跟朋友打', { out: () => quit() });
  }; pic = ''; G.change();
}
export const back = code => { const c = sheet('剛才的房間', `<p class="say">你剛才在房間 <b>${esc(code)}</b>，要回去嗎？</p><div class="btns"><button class="btn blue" data-do="n">不用了</button><button class="btn" data-do="y">回去打</button></div>`, { n: () => { V.keepSeat(null); c(); }, y: () => { c(); joinRoom(code); } }, 'small must'); };
