// 大廳：選遊戲、選桌子、任務、簽到、商店、換角色、戰績、玩法、設定
import { $, $$, sheet, toast, num, esc, big, onFit, spot } from './ui.js'; import * as A from './sound.js'; import * as F from './fx.js'; import * as V from './save.js'; import * as B from './rules.js'; import { CAST, star } from './cast.js'; import { face } from './face.js'; import { faceUrl, backUrl, BACKS, prepare } from './cards.js'; import { SCENES, FELT, backdrop, panda, COIN } from './scene.js'; import { open, now } from './table.js'; import { HOME, STAR } from './score.js'; import * as N from './friends.js';
const me = V.today(V.load()), save = () => { me.day.d === V.date() || V.today(me); V.save(me); };
// 桌子：base 是每張（每分）幾個金幣，need 是最少要帶多少才能坐，ai 是對手程度
export const ROOMS = [{ n: '新手桌', base: 10, need: 0, ai: 0, tag: '輕鬆玩' }, { n: '常客桌', base: 50, need: 8000, ai: 1, tag: '有點實力' }, { n: '高手桌', base: 200, need: 40000, ai: 2, tag: '幾乎不失誤' }, { n: '巨星桌', base: 1000, need: 200000, ai: 2, tag: '大贏大輸' }];
const GAMES = { big2: { n: '大老二', s: '先把 13 張出完的贏', a: ['lian', 'laoke'], c: ['s2', 'hA', 'dK'] }, sev: { n: '接龍', s: '從 7 開始接，蓋最少分的贏', a: ['fubo', 'xiaomi'], c: ['h7', 's8', 'c6'] } };
const ICON = { task: '<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4"/>', sign: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M8.500 15l2.500 2.500 4.500-4.500"/>', shop: '<path d="M5 8h14l-1 12H6zM8.500 8a3.500 4 0 0 1 7 0"/>', role: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>', stat: '<path d="M5 20V11M12 20V4M19 20v-6"/>', help: '<path d="M4 5c3-1.500 6-1 8 1 2-2 5-2.500 8-1v14c-3-1.500-6-1-8 1-2-2-5-2.500-8-1zM12 6v14"/>', set: '<circle cx="12" cy="12" r="3.500"/><path d="M12 2.500v4M12 17.500v4M2.500 12h4M17.500 12h4M5.300 5.300l2.800 2.800M15.900 15.900l2.800 2.800M5.300 18.700l2.800-2.800M15.900 8.100l2.800-2.800"/>' }, svg = k => `<svg viewBox="0 0 24 24">${ICON[k]}</svg>`;
const NAV = [['task', '任務'], ['sign', '簽到'], ['shop', '商店'], ['role', '角色'], ['stat', '戰績'], ['help', '玩法'], ['set', '設定']], ready = () => V.TASKS.filter(t => V.taskAt(me, t) >= t.goal && !me.day.got.includes(t.id)).length, nick = () => me.name || star(me.star).n;
const tips = ['大老二剩很多張要加倍，別太晚出牌', '接龍手上有 7 先別急，看看兩邊再放', '按「提示」會幫你挑一手，再按會換下一手', '用「刁牌」把湊好的牌先綁在一起', '接龍一整排從 A 接到 K，出的人加分', '接龍可以把牌拖到右邊的備用區，慢慢出或慢慢蓋'], tipNow = () => V.canSign(me) ? '今天還沒簽到，先去領金幣！' : ready() ? '有任務做完了，快去領獎！' : me.coins < V.RELIEF.to ? '金幣不多了，按右上角可以領救濟金' : tips[Math.floor(Math.random() * tips.length)];
function draw() {
  const lv = V.level(me.xp), h = $('#hall'); if (h.hidden) return; $('#bg').innerHTML = backdrop('stage', 1500);
  h.innerHTML = `<div class="veil"></div><div class="top"><button class="mecard" data-h="role"><div class="ava">${face(me.star, 'happy')}</div><div><b>${esc(nick())}</b><span class="lv">${lv.n} 級</span><i>${lv.t}</i><div class="bar"><i style="width:${lv.at * 100}%"></i></div></div></button><div class="logo">${big('薯條三缺一').outerHTML}<small>大老二・接龍</small></div><button class="purse" data-h="purse">${COIN}<b>${num(me.coins)}</b>${me.coins < V.RELIEF.to ? '<em>領救濟金</em>' : ''}</button></div>
  <div class="mid"><div class="host">${panda()}<div class="talk">${tipNow()}</div></div>${Object.entries(GAMES).map(([k, g]) => `<button class="game ${k}" data-h="game" data-k="${k}"><div class="glow"></div><div class="fan">${g.c.map((c, i) => `<i style="background-image:url('${faceUrl(B.id(c))}');--i:${i}"></i>`).join('')}</div><div class="duo">${g.a.map((a, i) => `<span>${face(a, i ? 'smug' : 'happy', false)}</span>`).join('')}</div>${big(g.n).outerHTML}<small>${g.s}</small><em>${me.st[k].n ? `贏 ${me.st[k].w} 局・共 ${me.st[k].n} 局` : '還沒玩過'}</em></button>`).join('')}</div>
  <div class="nav">${NAV.map(([k, n]) => `<button data-h="${k}">${svg(k)}<span>${n}</span>${k === 'task' && ready() ? `<b>${ready()}</b>` : k === 'sign' && V.canSign(me) ? '<b>！</b>' : ''}</button>`).join('')}<button class="btn teal pals" data-h="net">跟朋友打</button><button class="btn quick" data-h="quick">快速開始</button></div>`;
}
// 找三個對手：不重複、不跟自己同一個人
const fresh = (taken, room) => { const x = CAST.filter(c => !taken.some(t => t.star === c.id)), c = x[Math.floor(Math.random() * x.length)], lo = Math.max(2500, room.need * 1.1); return { star: c.id, name: c.n, title: c.job, coins: Math.round((lo + Math.random() * lo * 3) / 10) * 10 }; };
function sit(o = me.last) {
  const r = ROOMS[o.room]; if (me.coins < Math.max(1, r.need)) { toast(r.need ? `${r.n}要帶 ${num(r.need)} 金幣才能坐` : '金幣用完了，先領救濟金'); if (me.coins < V.RELIEF.to) ACT.purse(); return; }
  Object.assign(me.last, o); save(); const lv = V.level(me.xp), seats = [{ star: me.star, name: nick(), title: lv.t, coins: me.coins }]; while (seats.length < 4) seats.push(fresh(seats, r));
  table({ k: o.k, swap: o.k === 'big2' && !!o.swap, rule: o.rule, room: o.room, seats });
}
// 牌還沒畫好就先留在大廳，不讓畫面空著；最多等 5 秒，沒畫好的牌打的時候再畫
let going = false;
async function table(o) {
  if (going) return; going = true; const slow = setTimeout(() => toast('洗牌中，馬上開桌…', 5000), 250); await Promise.race([prepare(), new Promise(r => setTimeout(r, 5000))]); clearTimeout(slow); going = false; $('#toast').className = '';
  const r = ROOMS[o.room]; $('#pop').innerHTML = ''; $('#hall').hidden = true; $('#hall').innerHTML = ''; open({ done: home, ...o, base: r.base, need: r.need || 1, ai: r.ai, me, save, panel: (k, done) => PANEL[k](done), fresh: s => fresh(s, r) });
}
// 上次打到一半：問要不要接著打
function resume(g) {
  const s = g.s, c = sheet('上一局還沒打完', `<p class="say">${GAMES[s.k].n}・${ROOMS[g.room].n}，你手上還有 ${s.hands[0].length} 張。</p><div class="btns"><button class="btn blue" data-do="n">不打了</button><button class="btn" data-do="y">接著打</button></div>`, { n: () => { V.keepGame(null); c(); }, y: () => { c(); g.seats[0].coins = me.coins; if (g.net) return N.openRoom(g); table({ k: s.k, swap: g.swap, rule: g.rule, room: g.room, seats: g.seats, game: g }); } }, 'small must');
}
function home() { $('#hall').hidden = false; F.weather('light'); A.music('hall'); A.cast([me.star]); save(); draw(); if (!me.coins) setTimeout(() => ACT.purse(), 500); }
const seg = (k, v, l) => `<div class="seg" data-k="${k}">${l.map(([x, n]) => `<button data-do="seg" data-v="${x}" class="${String(x) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`;
const mult = R => [['over', 'overX', v => `超過 ${v} 張`], ['', 'twoX', () => '手上還有老二'], ['', 'allX', () => '13 張都沒出'], ['', 'lastX', () => '贏家用老二收尾'], ['', 'c3X', () => '贏家用梅花 3 收尾']].filter(([, x]) => R[x] > 1).map(([a, x, f]) => `<li>${f(R[a])}：<b>×${R[x]}</b></li>`).join('');
const sevs = R => `<li>${R.diff ? '付的是跟贏家的分數差' : '蓋幾分就付幾分'}，接成一條龍 <b>+${R.chain}</b> 分</li>${R.offPt ? `<li>脫手（一張都沒蓋）<b>+${R.offPt}</b> 分、全蓋 <b>+${R.allPt}</b> 分</li>` : ''}<li>輸家蓋超過 ${R.bust} 分：<b>×${R.bustX}</b></li><li>贏家脫手：<b>×${R.offX}</b>，用 7 脫手：<b>×${R.off7X}</b></li><li>有人 13 張全蓋算他贏，其他人：<b>×${R.allX}</b></li><li>同分時，先到那個分數的人贏</li>`;
const gain = (n, from) => { save(); A.sfx('coins'); const a = spot(from); F.burst('coin', a.x, a.y, 22, { up: 1, v: 620 }); toast(`${COIN} +${num(n)}`); const u = $('#table .s0 .plate span'); if (u) u.textContent = num(me.coins); };
function setPanel(done) {
  const s = me.set, pct = v => Math.round(v * 100), bar = (k, n) => `<label class="row"><span>${n}</span><input type="range" min="0" max="100" value="${pct(s[k])}" data-k="${k}"><b>${pct(s[k])}</b></label>`;
  const c = sheet('設定', `${bar('voice', '人物說話')}${bar('sfx', '音效')}${bar('music', '音樂')}<div class="row"><span>出牌時間</span>${seg('secs', s.secs, [[15, '15 秒'], [20, '20 秒'], [40, '40 秒'], [0, '不限時']])}</div><div class="row"><span>牌局快慢</span>${seg('speed', s.speed, [[.75, '慢'], [1, '剛好'], [1.5, '快']])}</div><div class="row"><span>沒牌可出</span>${seg('auto', s.auto, [[1, '4 秒後自動過'], [0, '自己按']])}</div><p class="note">聽不到聲音？看一下手機側邊的靜音鍵有沒有打開。</p>`, { seg: b => { s[b.parentElement.dataset.k] = +b.dataset.v; $$('button', b.parentElement).forEach(x => x.classList.toggle('on', x === b)); save(); } }, '', done);
  c.el.addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; s[k] = e.target.value / 100; e.target.nextElementSibling.textContent = e.target.value; A.set(s); save(); }); c.el.addEventListener('change', e => { if (e.target.dataset.k === 'sfx') A.sfx('coin'); if (e.target.dataset.k === 'voice') A.say(me.star, 'chat0'); });
}
function taskPanel(done) {
  const html = () => `<div class="tasks">${V.TASKS.map(t => { const n = V.taskAt(me, t), got = me.day.got.includes(t.id), can = n >= t.goal && !got; return `<div class="task ${got ? 'got' : ''}"><div><b>${t.n}</b><div class="bar"><i style="width:${n / t.goal * 100}%"></i></div></div><span>${n}/${t.goal}</span><em>${COIN}${num(t.coin)}</em><button class="btn sm ${can ? '' : 'gray'}" data-do="claim" data-id="${t.id}" ${can ? '' : 'disabled'}>${got ? '已領' : '領取'}</button></div>`; }).join('')}</div><p class="note">每天半夜 12 點重新開始</p>`;
  const c = sheet('每日任務', html(), { claim: b => { const n = V.claim(me, b.dataset.id); if (!n) return; if (now()) now().seats[0].coins = me.coins; gain(n, b); $('.body', c.el).innerHTML = html(); draw(); } }, '', done);
}
const PANEL = { set: setPanel, task: taskPanel };
function purse() {
  if (me.coins >= V.RELIEF.to) return sheet('金幣', `<p class="say">你有 <b>${num(me.coins)}</b> 金幣。</p><p class="say">金幣是遊戲裡的分數，不能買也不能換錢。簽到、做任務、贏牌都會變多。</p>`, {}, 'small');
  const left = V.RELIEF.times - me.day.help, c = sheet('救濟金', `<div class="center">${panda('lose')}<p class="say">金幣補到 ${num(V.RELIEF.to)}，今天還能領 ${left} 次</p></div><div class="btns"><button class="btn" data-do="ok" ${left ? '' : 'disabled'}>${left ? '領取' : '明天再來'}</button></div>`, { ok: b => { const n = V.relief(me); if (n) gain(n, b); c(); draw(); } }, 'small');
}
function signIn() {
  const can = V.canSign(me), i = V.signDay(me), days = V.SIGN.map((x, j) => `<div class="${(can ? j < i : j < (i || V.SIGN.length)) ? 'past' : ''} ${can && j === i ? 'now' : ''}"><span>第 ${j + 1} 天</span>${COIN}<b>${num(x)}</b></div>`).join('');
  const c = sheet('每日簽到', `<div class="days">${days}</div><div class="btns"><button class="btn" data-do="ok" ${can ? '' : 'disabled'}>${can ? '簽到領金幣' : '今天領過了'}</button></div>`, { ok: b => { const n = V.sign(me); if (n) gain(n, b); c(); draw(); } });
}
function shop() {
  let tab = 'back'; const all = () => tab === 'back' ? BACKS : SCENES, pic = x => tab === 'back' ? `<i style="background-image:url('${backUrl(x.id)}')"></i>` : `<div class="view" style="--a:${(FELT[x.id] || FELT.snow)[0]};--b:${(FELT[x.id] || FELT.snow)[1]}">${backdrop(x.id === 'auto' ? 'sakura' : x.id, 900)}<s></s></div>`;
  const list = () => all().map(x => { const own = x.p === 0 || me.own[tab].includes(x.id), use = me.use[tab] === x.id; return `<button class="good ${use ? 'use' : ''}" data-do="buy" data-id="${x.id}">${pic(x)}<b>${x.n}</b><span>${use ? '使用中' : own ? '換上' : COIN + num(x.p)}</span></button>`; }).join('');
  const html = () => `<div class="tabs"><button data-do="tab" data-t="back" class="${tab === 'back' ? 'on' : ''}">牌背</button><button data-do="tab" data-t="scene" class="${tab === 'scene' ? 'on' : ''}">牌桌場景</button></div><div class="goods ${tab}">${list()}</div>`, re = () => { $('.body', c.el).innerHTML = html(); };
  const c = sheet('商店', html(), { tab: b => { tab = b.dataset.t; re(); }, buy: b => { const x = all().find(y => y.id === b.dataset.id), had = me.coins; if (!V.buy(me, tab, x)) return toast(`還差 ${num(x.p - me.coins)} 金幣`); save(); A.sfx(had > me.coins ? 'buy' : 'flip'); toast(had > me.coins ? `買到「${x.n}」，已經換上了` : `換上「${x.n}」`); draw(); re(); } }, 'wide');
}
function role() {
  let id = me.star; const html = () => { const x = star(id); return `<div class="cast">${CAST.map(c => `<button data-do="pick" data-id="${c.id}" class="${c.id === id ? 'on' : ''}">${face(c.id, c.id === id ? 'happy' : 'idle')}<b>${c.n}</b></button>`).join('')}</div><div class="roleinfo"><div><b>${x.n}</b><i>${x.job}</i><p>「${x.hi[0]}」</p></div><label>暱稱<input type="text" maxlength="8" value="${esc(me.name)}" placeholder="${x.n}"></label><button class="btn" data-do="ok">就決定是你</button></div>`; };
  const c = sheet('選擇角色', html(), { pick: async b => { keep(); id = b.dataset.id; $('.body', c.el).innerHTML = html(); const mine = id; await A.cast([id, me.star]); if (mine === id) { A.hush(); A.say(id, 'hi0'); } }, ok: () => { keep(); me.star = id; save(); A.cast([id]); draw(); c(); } }, 'wide'), keep = () => { me.name = $('input', c.el).value.trim(); };
}
function stat() {
  const lv = V.level(me.xp), box = ([k, g]) => { const t = me.st[k], line = [['玩過', t.n + ' 局'], ['贏', t.w + ' 局'], ['勝率', (t.n ? Math.round(t.w / t.n * 100) : 0) + '%'], ['最長連勝', t.best], ['一局最多贏', num(t.max)]]; return `<div class="statbox"><h3>${g.n}</h3>${line.map(([a, b]) => `<p><span>${a}</span><b>${b}</b></p>`).join('')}</div>`; };
  sheet('我的戰績', `<div class="stats"><div class="statme"><div class="ava">${face(me.star, 'smug')}</div><b>${esc(nick())}</b><i>${lv.n} 級・${lv.t}</i><small>再 ${lv.left} 經驗升級</small></div>${Object.entries(GAMES).map(box).join('')}</div>`);
}
const HOW = {
  big2: ['有梅花 3 的人先出，第一手要包含梅花 3', '可以出單張、一對、三條、順子、葫蘆、鐵支、同花順', '後面的人要出一樣的牌型、更大的牌；鐵支和同花順什麼都能壓', '大小：2 最大，再來 A、K、Q…3 最小；花色黑桃＞紅心＞方塊＞梅花', '順子 3-4-5-6-7 最小，A-2-3-4-5 和 2-3-4-5-6 最大', '過了，這一輪就不能再出', '下家剩一張時，單張要出手上最大的'],
  sev: ['每局抽一張 7，有那張的人先出', '每種花色從 7 往兩邊接：8、9、10…K，和 6、5、4…A', '有牌能接就一定要出', '沒牌能接，要選一張蓋起來；蓋的牌要扣分，A 是 1 分、K 是 13 分', '大家的牌都出完或蓋完，分數最高的贏', '備用區：把牌往右拖，或按「移牌」再點牌，可以先放一邊，要出再出']
};
function help() {
  let tab = 'big2'; const score = R => `<ul>${tab === 'big2' ? mult(R.big2) : sevs(R.sev)}</ul>`, html = () => `<div class="tabs"><button data-do="tab" data-t="big2" class="${tab === 'big2' ? 'on' : ''}">大老二</button><button data-do="tab" data-t="sev" class="${tab === 'sev' ? 'on' : ''}">接龍</button></div><div class="rules"><div><h3>怎麼玩</h3><ul>${HOW[tab].map(x => `<li>${x}</li>`).join('')}</ul></div><div><h3>算分</h3>${tab === 'big2' ? '<p>輸家剩幾張就輸幾張，符合就一直乘：</p>' : ''}<h4>我家規則</h4>${score(HOME)}<h4>明星規則</h4>${score(STAR)}</div></div>`;
  const c = sheet('玩法', html(), { tab: b => { tab = b.dataset.t; $('.body', c.el).innerHTML = html(); } }, 'wide');
}
function rooms(k) {
  const o = { ...me.last, k }; while (o.room && me.coins < ROOMS[o.room].need) o.room--;
  const html = () => `<div class="rooms">${ROOMS.map((r, i) => { const no = me.coins < r.need; return `<button class="room r${i} ${o.room === i ? 'on' : ''} ${no ? 'no' : ''}" data-do="room" data-i="${i}"><b>${r.n}</b><i>${r.tag}</i><span>${k === 'big2' ? '每張' : '每分'}</span><strong>${num(r.base)}</strong><small>${no ? '要帶 ' + num(r.need) : r.need ? num(r.need) + ' 以上' : '誰都能坐'}</small></button>`; }).join('')}</div><div class="opts"><div class="row"><span>算分</span>${seg('rule', o.rule, [['home', '我家規則'], ['star', '明星規則']])}</div>${k === 'big2' ? `<div class="row"><span>換三張</span>${seg('swap', o.swap, [[1, '要換'], [0, '不換']])}</div>` : ''}</div><div class="btns"><button class="btn huge" data-do="go">入座</button></div>`, re = () => { $('.body', c.el).innerHTML = html(); };
  const c = sheet(GAMES[k].n, html(), { room: b => { const i = +b.dataset.i; if (me.coins < ROOMS[i].need) return toast(`${ROOMS[i].n}要帶 ${num(ROOMS[i].need)} 金幣才能坐`); o.room = i; re(); }, seg: b => { const x = b.parentElement.dataset.k; o[x] = x === 'swap' ? +b.dataset.v : b.dataset.v; re(); }, go: () => { c(); sit(o); } }, 'wide');
}
const ACT = { set: () => setPanel(), task: () => taskPanel(), quick: () => sit(), game: b => rooms(b.dataset.k), purse, sign: signIn, shop, role, stat, help, net: () => N.door() };
N.init({ GAMES, ROOMS, seg, fresh, table, home, name: () => me.name, mine: () => ({ name: nick(), star: me.star, title: V.level(me.xp).t, coins: me.coins }), setMe: (name, star) => { me.name = name; me.star = star; save(); A.cast([star]); draw(); }, last: () => me.last, setLast: o => { Object.assign(me.last, { k: o.k, rule: o.rule, swap: o.swap }); save(); } });
export function start() {
  A.set(me.set); save(); $('#hall').addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (!b) return; A.unlock(); A.sfx('tap'); ACT[b.dataset.h](b); }); home(); prepare(); const g = V.loadGame(), code = new URLSearchParams(location.search).get('room'), seat = V.loadSeat(); if (/^\d{6}$/.test(code || '') && g?.net?.code !== code) N.invited(code); else if (g && ROOMS[g.room]) resume(g); else if (seat) N.back(seat); onFit(() => $('#hall').hidden || draw());
  document.addEventListener('visibilitychange', () => { if (!document.hidden && me.day.d !== V.date()) { save(); draw(); } });
}
