// 畫布特效：飄雪、花瓣、金幣、彩帶、火花。沒有東西在動的時候就停下來省電
let cv, g, W = 1280, H = 720, live = [], air = '', raf = 0, last = 0; const calm = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let cash; export const art = i => { cash = i; };   // 噴出來的金幣用哪張圖（薯條財神）
export const mount = c => { cv = c; g = c.getContext('2d'); }, size = (w, h = 720) => { W = w; H = h; const d = Math.min(1, globalThis.devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); };
const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } }, rnd = (a, b) => a + Math.random() * (b - a);
export const weather = k => { air = calm() ? '' : k; live = live.filter(p => !p.air); if (air) { for (let i = 0; i < 24; i++) live.push(flake(1)); go(); } };
const flake = any => ({ air, k: air, x: rnd(0, W), y: any ? rnd(0, H) : -10, vx: rnd(-14, 6), vy: rnd(18, 46), r: rnd(1.5, 3.8), a: rnd(0, 6), w: rnd(-2, 2), life: 99 });
export function burst(k, x, y, n = 30, o = {}) { if (calm()) n = Math.min(n, 6); for (let i = 0; i < n; i++) { const a = o.up ? rnd(-2.6, -.5) : rnd(0, 6.283), v = rnd(.35, 1) * (o.v || 520); live.push({ k, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(.6, 1) * (o.r || (k === 'coin' ? 15 : k === 'cash' ? 27 : 7)), a: rnd(0, 6), w: rnd(-9, 9), c: o.c || ['#FF4F6D', '#FFD84E', '#38D6A0', '#5AA9FF', '#C77BFF', '#fff'][i % 6], life: rnd(.8, 1.5) * (o.t || 1), t: 0, grav: k === 'spark' ? 160 : k === 'love' ? 260 : k === 'cash' ? 1500 : 900, d: i * (o.lag || 0) }); } go(); }
export const rain = (k, n = 60) => { for (let i = 0; i < (calm() ? 8 : n); i++) live.push({ k, x: rnd(0, W), y: rnd(-420, -20), vx: rnd(-30, 30), vy: rnd(180, 320), r: k === 'coin' ? rnd(10, 18) : k === 'cash' ? rnd(16, 38) : rnd(5, 9), a: rnd(0, 6), w: rnd(-7, 7), c: ['#FF4F6D', '#FFD84E', '#38D6A0', '#5AA9FF', '#C77BFF', '#fff'][i % 6], life: 4, t: 0, grav: 120, d: 0 }); go(); };
// 金幣從一個人飛到另一個人
export const flow = (a, b, n = 14) => { for (let i = 0; i < n; i++) live.push({ k: 'coin', from: { x: a.x + rnd(-24, 24), y: a.y + rnd(-18, 18) }, to: { x: b.x + rnd(-14, 14), y: b.y + rnd(-10, 10) }, bend: rnd(-90, 90), r: 13, a: rnd(0, 6), w: 9, life: .75, t: 0, d: i * .045, x: a.x, y: a.y }); go(); };
export const clear = () => { live = live.filter(p => p.air); };
// 只有雪花在飄的時候，隔一格才畫一次
let skip = 0;
function step(now) {
  if (live.every(p => p.air) && (skip = !skip)) { raf = document.hidden ? 0 : requestAnimationFrame(step); return; }
  const dt = Math.min(.05, (now - last) / 1000); last = now; g.clearRect(0, 0, W, H); const keep = [];
  for (const p of live) {
    if (p.d > 0) { p.d -= dt; keep.push(p); continue; }
    if (p.air) { p.a += p.w * dt; p.x += (p.vx + Math.sin(p.a) * 12) * dt; p.y += p.vy * dt; if (p.y > H + 20 || p.x < -20) Object.assign(p, flake(0)); g.globalAlpha = .75; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.k === 'petal' ? '#FFC4DA' : p.k === 'light' ? '#FFE9A8' : '#fff'; g.beginPath(); p.k === 'petal' ? g.ellipse(0, 0, p.r * 2, p.r, 0, 0, 7) : g.arc(0, 0, p.r, 0, 7); g.fill(); g.restore(); keep.push(p); continue; }
    p.t += dt; if (p.t >= p.life || p.y > H + 60) continue; p.a += p.w * dt; if (p.to) { const u = p.t / p.life, e = u * u * (3 - 2 * u), s = Math.sin(u * 3.1416); p.x = p.from.x + (p.to.x - p.from.x) * e + s * p.bend * .4; p.y = p.from.y + (p.to.y - p.from.y) * e - s * 70; } else { p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k !== 'coin' && p.k !== 'cash') p.vx *= .985; }
    g.globalAlpha = p.to ? 1 : Math.min(1, (p.life - p.t) * 2.5); g.save(); g.translate(p.x, p.y); const f = Math.cos(p.a * 1.6);
    if (p.k === 'cash' && cash) { g.rotate(p.a * .5); g.scale(Math.max(.14, Math.abs(f)), 1); g.drawImage(cash, -p.r, -p.r, p.r * 2, p.r * 2); }
    else if (p.k === 'coin') { g.scale(Math.max(.16, Math.abs(f)), 1); g.fillStyle = '#A8660A'; g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); g.fillStyle = '#FFC93A'; g.beginPath(); g.arc(0, 0, p.r * .86, 0, 7); g.fill(); g.fillStyle = '#FFE98F'; g.beginPath(); g.arc(-p.r * .1, -p.r * .1, p.r * .52, 0, 7); g.fill(); }
    else if (p.k === 'spark') { g.globalCompositeOperation = 'lighter'; const q = p.r * (1 - p.t / p.life) * 1.6; g.fillStyle = '#FFE38A'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * .7854, r = i % 2 ? q * .3 : q * 1.6; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); }
    else if (p.k === 'drop') { g.fillStyle = p.c; g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); }
    else if (p.k === 'love') { g.scale(p.r / 12, p.r / 12); g.fillStyle = '#FF4F7B'; g.beginPath(); g.moveTo(0, 11); g.bezierCurveTo(-16, 0, -11, -13, -5, -11); g.bezierCurveTo(-1, -11, 0, -6, 0, -6); g.bezierCurveTo(0, -6, 1, -11, 5, -11); g.bezierCurveTo(11, -13, 16, 0, 0, 11); g.fill(); }
    else { g.rotate(p.a); g.scale(1, f); g.fillStyle = p.c; g.fillRect(-p.r, -p.r * .6, p.r * 2, p.r * 1.2); } g.restore(); keep.push(p);
  }
  g.globalAlpha = 1; live = keep; raf = live.length && !document.hidden ? requestAnimationFrame(step) : 0;
}
globalThis.document?.addEventListener('visibilitychange', () => { if (!document.hidden && live.length) go(); });
