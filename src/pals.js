// 好友：清單、加好友、在不在線上、邀請進房。誰是好友、誰能看到什麼，全部由資料庫判斷（db/friends.sql），這裡只管畫面
import { $, sheet, ask, toast, esc } from './ui.js'; import * as A from './sound.js'; import { KEY } from './save.js'; import { face } from './face.js';
const ERR = { out: '這支手機已經被登出，請重新登入', self: '不能加自己', who: '找不到這個人，看看名字有沒有打錯', many: '還有太多邀請沒人回，先取消幾個', bad: '房間還沒開好，等一下再試' }, SEEN = KEY + '-calls', LATE = 15 * 60e3;
const ago = s => s == null ? '還沒上線過' : s < 3600 ? `${Math.max(1, Math.round(s / 60))} 分鐘前在線上` : s < 86400 ? `${Math.round(s / 3600)} 小時前在線上` : `${Math.round(s / 86400)} 天前在線上`, state = f => f.busy ? '打牌中' : f.on ? '在線上' : ago(f.ago);
// where()：hall 在大廳、table 自己在打、room 在連線房間裡。room()：我開的房號。join(房號)、open()：開房間
export function pals({ acct, where, room, join, open, login, changed }) {
  let D = null, last = null, busy = false, lost = false, box = null, seen; try { seen = JSON.parse(localStorage.getItem(SEEN)) || []; } catch { seen = []; }
  const none = { friends: [], asks: [], sent: [], calls: [] }, id = c => c.name + c.at, on = () => (D || none).friends.filter(f => f.on);
  const mark = c => { seen = [...seen, id(c)].slice(-20); try { localStorage.setItem(SEEN, JSON.stringify(seen)); } catch { /* 不能存就只記這一次 */ } };
  // 有人找我：在大廳就直接問；正在打就先說一聲，回大廳再問
  const offer = async () => { if (!last || where() !== 'hall') return; const c = last; last = null; if (Date.now() - c.t > LATE) return; A.sfx('turn'); if (await ask(`${esc(c.name)} 找你打牌`, `房號 ${c.room.slice(0, 3)} ${c.room.slice(3)}，按「加入」就直接進去。`, '加入', '先不要') && where() === 'hall') { $('#pop').innerHTML = ''; join(c.room); } };
  async function poll() {
    if (busy || !acct.who() || document.hidden) return; busy = true; const who = acct.who().name; try { const r = await acct.call('pz_friend_list', { p_busy: where() !== 'hall' }); if (acct.who()?.name !== who || !r?.friends) return; lost = false; const n = (D || none).asks.length; D = r; if (n !== r.asks.length) changed(); box?.();
      const c = r.calls.find(x => !seen.includes(id(x)) && x.room !== room()); if (c) { r.calls.forEach(mark); last = { ...c, t: Date.now() }; where() === 'hall' ? offer() : toast(`${esc(c.name)} 找你打牌，回大廳就能加入`, 5000); } } catch { lost = true; box?.(); /* 沒網路或還沒開通：下次再試 */ } finally { busy = false; }
  }
  const act = async (b, f, a, ok) => { b.disabled = true; try { const r = await acct.call(f, a); toast(r.err ? ERR[r.err] || '沒有成功，再試一次' : ok, 2600); if (!r.err) { while (busy) await new Promise(z => setTimeout(z, 60)); await poll(); return true; } } catch (e) { toast(e.message, 2600); } if (b.isConnected) b.disabled = false; return false; };
  const call = (b, name) => act(b, 'pz_friend_call', { p_to: name, p_room: room() }, `已經邀請 ${esc(name)}`);
  const row = (f, btns) => `<div class="pal ${f.on ? 'on' : ''} ${f.busy ? 'busy' : ''}"><div class="ava">${face(f.star, f.on ? 'happy' : 'idle')}</div><p><b>${esc(f.name)}</b><span>${state(f)}</span></p>${btns}</div>`, btn = (k, n, t, c = '') => `<button class="btn sm ${c}" data-do="${k}" data-n="${esc(n)}">${t}</button>`;
  function panel() {
    if (!acct.who()) { const c = sheet('好友', '<p class="say">登入以後才能加好友，也看得到誰在線上。</p><div class="btns"><button class="btn" data-do="go">登入</button></div>', { go: () => { c(); login(); } }, 'small'); return; }
    const list = () => { const d = D || none; return `${d.asks.map(n => `<div class="pal ask"><p><b>${esc(n)}</b><span>想加你好友</span></p>${btn('yes', n, '同意', 'teal')}${btn('no', n, '拒絕', 'gray')}</div>`).join('')}${d.friends.map(f => row(f, `${f.on && !f.busy ? btn('play', f.name, '找他打牌') : ''}${btn('del', f.name, '刪除', 'gray')}`)).join('')}${d.sent.map(n => `<div class="pal"><p><b>${esc(n)}</b><span>等對方同意</span></p>${btn('no', n, '取消', 'gray')}</div>`).join('')}` || `<p class="say">${D ? '還沒有好友。輸入朋友的登入名字，對方同意就會出現在這裡。' : lost ? '現在連不上，等一下會自動再試。' : '讀取中…'}</p>`; };
    const c = sheet('好友', `<div class="gift addpal"><input type="text" maxlength="8" autocomplete="off" spellcheck="false" placeholder="朋友的登入名字" aria-label="朋友的登入名字"><button class="btn teal" data-do="add">加好友</button></div><div class="palist">${list()}</div>`, {
      add: async b => { const i = $('.addpal input', c.el), n = i.value.trim(); if (!n) return toast('先輸入朋友的名字'); if (await act(b, 'pz_friend_ask', { p_to: n }, `送出了，等 ${esc(n)} 同意`)) i.value = ''; b.disabled = false; },
      yes: b => act(b, 'pz_friend_set', { p_to: b.dataset.n, p_yes: true }, `跟 ${esc(b.dataset.n)} 是好友了`), no: b => act(b, 'pz_friend_set', { p_to: b.dataset.n, p_yes: false }, '好了'),
      del: async b => { const n = b.dataset.n; if (await ask('刪除好友？', `<b>${esc(n)}</b> 會從好友裡拿掉，對方那邊也會不見。`, '刪除', '先不要')) act(b, 'pz_friend_set', { p_to: n, p_yes: false }, '刪掉了'); },
      play: b => { const n = b.dataset.n; c(); open(); call(b, n); }
    }, '', () => { box = null; }); box = () => { const e = $('.palist', c.el); if (e) e.innerHTML = list(); }; poll();
  }
  // 房主等人時：挑在線上的好友
  function pick() {
    const sent = new Set(), list = () => (D || none).friends.map(f => row(f, f.on && !f.busy ? sent.has(f.name) ? '<em>已邀請</em>' : btn('call', f.name, '邀請', 'teal') : '')).join('') || '<p class="say">還沒有好友。回大廳按「好友」就能加。</p>';
    const c = sheet('邀請好友', `<div class="palist">${list()}</div><p class="note">沒開遊戲的好友收不到，用「傳給朋友」把連結傳給他。</p>`, { call: async b => { const n = b.dataset.n; if (await call(b, n)) { sent.add(n); box?.(); } } }, 'small', () => { box = null; }); box = () => { const e = $('.palist', c.el); if (e) e.innerHTML = list(); }; poll();
  }
  setInterval(poll, globalThis.PAL || 10000);
  // 打完一局：對方有登入、還不是好友、也還沒邀請過，才顯示「加好友」。認登入名字，不認牌桌上可以亂改的名字
  const low = s => String(s || '').trim().toLowerCase(), fresh = n => !!(n && D && acct.who() && low(n) !== low(acct.who().name) && ![...D.friends.map(f => f.name), ...D.sent].some(x => low(x) === low(n)));
  const add = async (b, n) => { if (await act(b, 'pz_friend_ask', { p_to: n }, `送出了，等 ${esc(n)} 同意`)) b.remove(); };
  return { poll, panel, fresh, add, me: () => acct.who()?.name || '', pick, offer, asks: () => acct.who() ? (D || none).asks.length : 0, on: () => on().length, can: () => !!acct.who(), clear: () => { D = null; last = null; } };
}
