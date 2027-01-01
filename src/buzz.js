// 好友挑戰的畫面：上面跑的橫幅、遊戲裡「這週第一是誰、還差多少」的牌子、挑戰榜。比什麼、誰超過誰在 feats.js；成績存在資料庫（db/feats.sql）
import { $, $$, esc, num, toast } from './ui.js'; import * as A from './sound.js'; import * as K from './feats.js'; import { KEY, monday } from './save.js'; import { face } from './face.js';
const BOX = KEY + '-buzz', SHOW = 5600, MORE = 4, DAY = 86400;   // SHOW：一條跑多久；MORE：一次最多補跑幾條
export const CROWN = '<svg class="wcrown" viewBox="0 0 64 44"><path d="M6 36L2 10l15 11L32 2l15 19L62 10l-4 26z" fill="#ffd23c" stroke="#7a2a00" stroke-width="3.500" stroke-linejoin="round"/><circle cx="32" cy="25" r="4.500" fill="#ff3348"/><circle cx="17" cy="28" r="3.500" fill="#2ad0ff"/><circle cx="47" cy="28" r="3.500" fill="#2ad0ff"/></svg>';
const ago = s => s < 3600 ? `${Math.max(1, Math.round(s / 60))} 分鐘前` : s < DAY ? `${Math.round(s / 3600)} 小時前` : `${Math.round(s / DAY)} 天前`, load = () => { try { return JSON.parse(localStorage.getItem(BOX)) || {}; } catch { return {}; } };
// free()：現在可以跑橫幅嗎；jump()：可以直接去別的遊戲嗎；go(遊戲)：去挑戰
export function buzz({ acct, me, free, jump, go }) {
  let D = null, S = load(), at = 0, asking = false, queue = [], on = false, chip = null; const keep = () => { try { localStorage.setItem(BOX, JSON.stringify(S)); } catch { /* 不能存就只記這一次 */ } }, mine = k => D?.list.find(x => x.me)?.now[k]?.n || 0;
  async function poll() {
    if (asking || !acct.who() || document.hidden) return; asking = true; const who = acct.who().name; try {
      if (S.who !== who) { S = { who, late: [] }; D = null; } await flush(); const r = await acct.call('pz_feats', { p_after: 0 }); if (acct.who()?.name !== who || !r?.list) return; D = r; at = Date.now();
      // 超過我的另外講，同一件事不跑兩條；第一次打開只補一天內的
      const { state, out } = K.passed(S.was, r.list, r.week), since = S.at || r.at - DAY, fresh = r.news.filter(x => x.at > since && !out.some(o => o.name === x.name && o.kind === x.kind)).slice(0, MORE).reverse(); S.was = state; S.at = r.at; keep();
      for (const x of out) push({ ...x, win: 1, t: `<b>${esc(x.name)}</b> ${K.KIND[x.kind].n} <b>${K.show(x.kind, x.n)}</b>，超過你的 ${K.show(x.kind, x.mine)}！` }); for (const x of fresh) push({ ...x, t: `<b>${esc(x.name)}</b> ${K.KIND[x.kind].say(x.n)}` }); sign();
    } catch { /* 沒網路或還沒開通：下次再試 */ } finally { asking = false; }
  }
  // 沒送出去的先記著，下次一起送；過了一週就不算
  const flush = async () => { const l = (S.late || []).filter(x => x.week === monday()); S.late = []; while (l.length) if (!await send(l.shift())) { S.late.push(...l); keep(); break; } }, send = async x => { const who = acct.who()?.name; try { await acct.call('pz_feat', { p_kind: x.kind, p_n: x.n, p_news: x.news }); return true; } catch { if (S.who === who) { S.late = [...S.late || [], x].slice(-8); keep(); } } };
  // ── 橫幅 ── 一條一條跑；正在玩的時候先等著
  const push = x => { if (me.set.news && queue.length < 8) queue.push(x); }, hold = () => on || !queue.length || document.hidden || !free() || chip?.el.isConnected && chip.busy() || $('#pop .typing');
  function run() {
    if (hold()) return; const x = queue.shift(), d = document.createElement('div'), k = K.KIND[x.kind].go, can = !x.self && jump() && chip?.go() !== k; on = true; d.className = 'buzzbar ' + (x.win ? 'hot' : x.self ? 'mine' : ''); d.innerHTML = `<div class="ava">${face(x.star || me.star, 'happy', true, false, x.wear)}</div><p>${x.t}</p>${can ? '<button class="btn sm">去挑戰</button>' : ''}`; $('#stage').append(d); A.sfx(x.win || x.self ? 'crown' : 'gate');
    const end = () => { if (!d.isConnected) return; d.remove(); on = false; }, t = setTimeout(end, SHOW); d.addEventListener('click', e => { clearTimeout(t); const b = e.target.closest('.btn'); end(); if (!b) return; A.sfx('tap'); if (chip?.el.isConnected && chip.busy()) return toast('先把這一場玩完再去'); $$('#pop .x').reverse().forEach(y => y.click()); go(k); });
  }
  setInterval(run, 400); setInterval(poll, globalThis.BUZZ || 45000);
  // ── 遊戲裡的牌子 ──
  const words = k => { const a = K.aim(D?.list, k), x = K.KIND[k]; return !a ? '' : a.s === 'open' ? `<small>這週好友榜</small><b>還沒有人上榜，搶第一！</b>` : a.s === 'me' ? `<small>${CROWN}這週你是第一</small><b>${K.show(k, a.n)}</b>` : `<small>這週第一<i>${esc(a.name)}</i>${K.show(k, a.n)}</small><b>${a.gap ? `你還差 ${K.show(k, a.gap)}` : '平手了，再多一點就贏'}</b>`; };
  const sign = () => { if (!chip?.el.isConnected) return; let d = $('.buzztag', chip.el); const t = acct.who() ? words(chip.k) : ''; if (!t) return d?.remove(); if (!d) { d = document.createElement('div'); d.className = 'buzztag'; $('.body', chip.el).append(d); } if (d.dataset.t !== t) { d.dataset.t = t; d.innerHTML = t; } d.hidden = false; const a = d.getBoundingClientRect(), b = $('[class$=-purse]', chip.el)?.getBoundingClientRect(); d.hidden = !!b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; };   // 平板上放不下會壓到金幣，就收起來
  return {
    poll, line: words, clear: () => { D = null; queue = []; S = {}; keep(); },
    // 遊戲打開時掛上牌子。busy()：正在演大場面，橫幅先等一下
    sit(k, el, busy = () => false) { chip = { k, el, busy, go: () => K.KIND[k].go }; sign(); if (Date.now() - at > 15000) poll(); },
    // 這一次的成績。馬上送出去，回傳的函式等畫面演完再叫（不然先講出結果）
    feat(kind, n, many) { n = Math.floor(n); if (!acct.who() || !(n > 0)) return () => {}; const was = mine(kind), news = K.loud(kind, n, many), up = K.GAMES.includes(kind) && n > was; if (!up && !news) return () => {}; send({ kind, n, news, week: monday() });
      return () => { if (!up || !D) return; const w = K.beat(D.list, kind, was, n), m = D.list.find(x => x.me); if (n > mine(kind)) m.now[kind] = { n, at: Date.now() / 1000 }; sign(); if (w) push({ self: 1, kind, star: me.star, wear: me.use.wear, t: `你超過 <b>${w.names.slice(0, 2).map(esc).join('、')}</b>${w.names.length > 2 ? ` 等 ${w.names.length} 人` : ''}了${w.first ? '，現在是這週第一！' : '！'}` }); }; },
    // 上週拿到冠軍的，名字旁邊有皇冠
    crown: name => { const l = Object.entries(K.champs(D?.list)).filter(x => x[1] === name).map(x => K.KIND[x[0]].n); return l.length ? `<u class="champ">${CROWN}${l.length > 1 ? `${l.length} 項週冠軍` : l[0].replace('薯條財', '財') + '週冠軍'}</u>` : ''; },
    board(tab) {
      if (!D) return '<p class="say">讀取中…連得上網路就會出現</p>'; const tabs = `<div class="tabs sm buzztabs">${[['new', '最近'], ...K.GAMES.map(k => [k, K.KIND[k].n.replace('薯條財', '財').replace('薯條麻', '麻')])].map(([k, n]) => `<button data-do="game" data-k="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div>`, pic = (x, m) => `<div class="ava">${face(x.star, m, true, false, x.wear)}</div>`;
      if (tab === 'new') return tabs + `<div class="palist">${D.news.map(x => `<div class="pal on">${pic(x, 'happy')}<p><b>${esc(x.name)}</b><span>${K.KIND[x.kind].say(x.n)}</span></p><em>${ago(D.at - x.at)}</em><button class="btn sm" data-do="dare" data-k="${K.KIND[x.kind].go}">去挑戰</button></div>`).join('') || `<p class="say">${D.list.length > 1 ? '這三天還沒有大消息，去拿一個嚇嚇大家！' : '先加好友，就看得到他們的好成績。'}</p>`}</div>`;
      const l = K.order(D.list, tab), c = K.champs(D.list)[tab], last = c && D.list.find(x => x.name === c).last[tab].n; return tabs + `<p class="note">比「${K.KIND[tab].what}」，每週一重新開始${c ? `。上週冠軍 ${CROWN}<b>${esc(c)}</b> ${K.show(tab, last)}` : ''}</p><div class="palist">${l.map((x, i) => `<div class="pal rank r${i + 1} ${x.me ? 'me' : ''}"><strong>${i + 1}</strong>${pic(x, i ? 'idle' : 'happy')}<p><b>${esc(x.name)}${x.name === c ? CROWN : ''}</b><span>${K.show(tab, x.now[tab].n)}</span></p></div>`).join('') || '<p class="say">這週還沒有人上榜，第一名等你拿！</p>'}</div><div class="btns"><button class="btn" data-do="dare" data-k="${K.KIND[tab].go}">去挑戰</button></div>`;
    },
    shy: () => !!D?.shy, hide: async v => { const r = await acct.call('pz_feat_shy', { p_on: v }); if (r?.err) throw new Error('沒有成功，再試一次'); await poll(); }, on: () => !!acct.who() && !!D, see: () => ({ D, queue, on, S })
  };
}
