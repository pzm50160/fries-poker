// 舞台大小、彈出視窗、提示字。舞台固定 720 高，照螢幕比例縮放；每個遊戲的方向是固定的，手機怎麼轉都貼著手機不動：一般的畫面是橫的（手機直的時候整個轉 90 度），自己說要直著玩的畫面（stand）是直的（手機橫的時候整個轉回來），舞台改成 720 寬、高度照手機
import * as A from './sound.js';
// 等畫面上的字和圖都到了才做（聲音檔很大，不要跟畫面搶網路）
export const calm = f => document.readyState === 'complete' ? f() : addEventListener('load', f, { once: true });
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const num = n => Math.round(n).toLocaleString('en-US'), sign = n => (n > 0 ? '+' : '') + num(n);
// spin：整個畫面轉了幾度（0、90、-90）；turned：橫的畫面轉了 90 度；tall：直的舞台；top、low：直的時候上面瀏海、下面橫條佔掉多少
export const stage = { W: 1280, H: 720, scale: 1, spin: 0, turned: false, tall: false, top: 0, low: 0 }; let upright = null; const later = []; export const onFit = f => { later.push(f); return () => { const i = later.indexOf(f); if (i >= 0) later.splice(i, 1); }; };
// 這個畫面還在的時候，手機一律用直的舞台；太方的平板、電腦照舊用橫的。安卓手機裝在主畫面時可以真的叫手機轉向，蘋果不准（沒有這個功能），所以用畫的
export const stand = el => { upright = el; fit(); way(); };
const way = () => { try { screen.orientation?.lock?.(upright?.isConnected ? 'portrait' : 'landscape')?.catch?.(() => {}); } catch { /* 不給轉就用畫的 */ } };
const PHONE = 600, angle = () => globalThis.orientation ?? screen.orientation?.angle ?? 0;   // PHONE：短邊比這個小才算手機；angle：手機往哪一邊倒，90 是頭朝左
// 轉向之後，蘋果手機有時晚半秒才給新的尺寸又不通知，整頁還可能被捲開一截（看到的跟按到的差一截）。一直核對，不一樣就重排
let was = ''; const now = () => `${innerWidth}x${innerHeight}x${angle()}`; export const watch = () => { setInterval(() => { if (document.hidden || document.activeElement?.matches(TYPE)) return; if (scrollX || scrollY) scrollTo(0, 0); if (was !== now()) fit(); }, 400); for (const k of ['pointerup', 'visibilitychange']) addEventListener(k, way, { passive: true }); };
let wide = 0; const TYPE = 'input:not([type=range])';   // TYPE：要叫出鍵盤的格子
export function fit() {
  if (innerWidth === wide && document.activeElement?.matches(TYPE)) return; wide = innerWidth; was = now();   // 鍵盤跳出來會把畫面擠矮，這時不要重新排版
  const pad = getComputedStyle($('#safe')), px = k => parseFloat(pad[k]) || 0, vw = innerWidth, vh = innerHeight, touch = matchMedia('(pointer: coarse)').matches, held = touch && vh > vw * 1.05, up = touch && !!upright?.isConnected, lie = up && vw > vh * 1.4 && vh < PHONE, tall = up && vh > vw * 1.4 || lie; $('#stage').classList.toggle('tall', tall); if (tall) { $('#stage').classList.remove('turned'); return lie ? upstand(vh, vw, px, angle() === 90 ? -90 : 90) : upstand(vw, vh, px, 0); } const turned = held; $('#stage').classList.toggle('turned', turned); const L = turned ? vh : vw, H = turned ? vw : vh;
  const a = turned ? px('paddingTop') : px('paddingLeft'), b = turned ? px('paddingBottom') : px('paddingRight'), side = Math.max(a, b), low = turned ? 0 : px('paddingBottom') * .5, w = L - side * 2, h = H - low, W = Math.round(Math.min(1640, Math.max(1160, 720 * w / h))), scale = Math.min(w / W, h / 720);
  Object.assign(stage, { W, H: 720, scale, spin: turned ? 90 : 0, turned, tall: false, top: 0, low: 0 }); const o = $('#world').style; o.width = L + 'px'; o.height = H + 'px'; o.transform = turned ? `translateX(${vw}px) rotate(90deg)` : ''; const s = $('#stage').style; s.width = W + 'px'; s.height = '720px'; s.left = (L - W * scale) / 2 + 'px'; s.top = (h - 720 * scale) / 2 + 'px'; s.transform = `scale(${scale})`; s.setProperty('--W', W + 'px'); s.setProperty('--H', '720px'); later.forEach(f => f(W));
}
// 直的舞台。spin 不是 0：手機橫著，畫面轉回直的，瀏海在左邊或右邊
function upstand(vw, vh, px, spin) {
  const H = Math.round(Math.max(1240, 720 * vh / vw)), W = Math.round(H * vw / vh), scale = vh / H, o = $('#world').style, s = $('#stage').style, [a, b] = spin ? spin < 0 ? ['paddingLeft', 'paddingRight'] : ['paddingRight', 'paddingLeft'] : ['paddingTop', 'paddingBottom']; Object.assign(stage, { W, H, scale, spin, turned: false, tall: true, top: px(a) / scale, low: px(b) / scale });
  o.width = vw + 'px'; o.height = vh + 'px'; o.transform = spin ? spin < 0 ? `translateY(${vw}px) rotate(-90deg)` : `translateX(${vh}px) rotate(90deg)` : ''; s.width = W + 'px'; s.height = H + 'px'; s.left = s.top = '0px'; s.transform = `scale(${scale})`; for (const [k, v] of [['--W', W], ['--H', H], ['--top', stage.top], ['--low', stage.low]]) s.setProperty(k, v + 'px'); later.forEach(f => f(W));
}
// 螢幕上的點換成舞台裡的座標（畫面轉了也對）
export const into = (cx, cy) => { const s = $('#stage').getBoundingClientRect(), x = cx - s.left, y = cy - s.top, k = stage.scale; return stage.spin > 0 ? { x: y / k, y: (s.width - x) / k } : stage.spin < 0 ? { x: (s.height - y) / k, y: x / k } : { x: x / k, y: y / k }; };
export const spot = el => { const b = el.getBoundingClientRect(); return into(b.left + b.width / 2, b.top + b.height / 2); };
let tt; export function toast(t, ms = 1900) { const e = $('#toast'); e.innerHTML = t; e.className = 'on'; clearTimeout(tt); tt = setTimeout(() => { e.className = ''; }, ms); }
// 彈出視窗：回傳關閉函式；acts 是 { 名字: 函式 }，對應 data-do
export function sheet(title, html, acts = {}, cls = '', closed) {
  const d = document.createElement('div'); d.className = 'mask ' + cls; d.innerHTML = `<div class="sheet" role="dialog" aria-label="${title}"><header><h2 class="gold" data-t="${title}">${title}</h2>${cls.includes('must') ? '' : '<button class="x" data-do="x" aria-label="關閉">✕</button>'}</header><div class="body">${html}</div></div>`; if (!cls.includes('full') && ($(TYPE, d) || $('#pop .typing'))) d.classList.add('typing'); $('#pop').append(d);   // typing：手機直拿時鍵盤是直的，要打字的視窗也轉成直的
  const close = () => { if (!d.isConnected) return; d.remove(); closed?.(); }; d.addEventListener('click', e => { if (e.target === d && !cls.includes('must')) return close(); const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; A.sfx('tap'); const k = b.dataset.do; if (k === 'x') return close(); acts[k]?.(b, close, d); }); return Object.assign(close, { el: d });
}
export const ask = (title, text, yes, no) => new Promise(r => { let v = false; const c = sheet(title, `<p class="say">${text}</p><div class="btns"><button class="btn blue" data-do="n">${no}</button><button class="btn" data-do="y">${yes}</button></div>`, { y: () => { v = true; c(); }, n: () => c() }, 'small', () => r(v)); });
export const big = (text, cls = '') => { const e = document.createElement('div'); e.className = 'bigword ' + cls; e.innerHTML = [...text].map((c, i) => `<b class="gold" data-t="${c}" style="--i:${i}">${c}</b>`).join(''); return e; };
// 玩的時候手機不要自己黑屏。放著 REST 毫秒沒人碰就讓它休息（省電），連線打牌時 online(true) 不休息；蘋果手機切走、省電模式會自己收回去，回來或點一下再要求
const REST = 30 * 60e3; let lamp = null, asking = false, busy = false, touched = Date.now(); const idle = () => !busy && Date.now() - touched > REST;
async function awake() { if (lamp || asking || document.hidden || idle() || !navigator.wakeLock) return; asking = true; try { const l = await navigator.wakeLock.request('screen'); lamp = l; l.addEventListener('release', () => { if (lamp === l) lamp = null; }); } catch { /* 手機不給就算了，下次點再試 */ } asking = false; }
export const online = v => { busy = v; touched = Date.now(); awake(); };
export function keepOn() { for (const k of ['pointerdown', 'pointerup']) addEventListener(k, () => { touched = Date.now(); awake(); }, { capture: true, passive: true }); document.addEventListener('visibilitychange', awake); setInterval(() => { if (lamp && idle()) lamp.release().catch(() => {}); }, 1000); awake(); }
// 眨眼：每隔一下隨便挑一個人眨一次
setInterval(() => { if (document.hidden) return; const l = $$('#stage .fc.idle'), e = l[Math.floor(Math.random() * l.length)]; if (!e) return; e.classList.add('bk'); setTimeout(() => e.classList.remove('bk'), 130); }, 1100);
