// 聲音：音效當場合成、報牌是錄好的語音（每人一個檔，照時間表切來放）、背景音樂循環
import { AT } from './voices.js';
const AC = globalThis.AudioContext || globalThis.webkitAudioContext, vol = { voice: .9, sfx: .8, music: .45 }, bus = {}, HERE = new URL('../audio/', import.meta.url); let ctx, song = '', now = null, hidden = false;
const TIME = { hall: 41.7391, table: 32.5423 };   // 音樂真正的一圈有多長，由 tools/music.py 決定
export function unlock() {
  if (!AC) return; try {
    if (!ctx) { ctx = new AC(); const all = ctx.createDynamicsCompressor(); all.connect(ctx.destination); for (const k in vol) { bus[k] = ctx.createGain(); bus[k].gain.value = gainOf(k); bus[k].connect(all); } }
    if (ctx.state !== 'running' && !hidden) ctx.resume(); if (song && !now) music(song);
  } catch { /* 這支手機不能放聲音 */ }
}
const gainOf = k => k === 'music' ? vol.music * .5 : k === 'voice' ? vol.voice * 1.25 : vol.sfx;
export const set = o => { for (const k in vol) if (o[k] !== undefined) { vol[k] = +o[k]; if (bus[k]) bus[k].gain.setTargetAtTime(gainOf(k), ctx.currentTime, .05); } };
// 切到別的 App 時整個安靜
globalThis.document?.addEventListener('visibilitychange', () => { hidden = document.hidden; if (ctx) hidden ? ctx.suspend() : ctx.resume(); });

// ── 檔案 ──
let trouble; export const onTrouble = f => { trouble = f; };
const files = new Map(), decode = async (n, rate) => { const b = await (await fetch(new URL(n + '.mp3', HERE))).arrayBuffer(), O = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext; return new O(1, 1, rate).decodeAudioData(b); };
const get = (n, rate) => { if (!files.has(n)) files.set(n, decode(n, rate).then(b => { files.get(n).b = b; return b; }).catch(() => { files.delete(n); trouble?.(); return null; })); return files.get(n); };
// 只留牌桌上這幾個人的語音，省記憶體
export const cast = l => { for (const k of files.keys()) if (AT[k] && !l.includes(k)) files.delete(k); return Promise.all(l.map(x => get(x, 22050))); };
export async function music(n) { song = n; if (!ctx) { if (n) get(n, 44100); return; } if (now?.n === n) return; const old = now; now = { n }; const me = now; if (old?.s) { old.g.gain.setTargetAtTime(0, ctx.currentTime, .3); old.s.stop(ctx.currentTime + 1.5); } if (!n) return; const b = await get(n, 44100); if (now !== me || !b) { if (now === me) now = null; return; } const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = .2; s.loopEnd = .2 + TIME[n]; g.gain.value = 0; g.gain.setTargetAtTime(1, ctx.currentTime, .5); s.connect(g); g.connect(bus.music); s.start(0, .2); Object.assign(me, { s, g }); }

// ── 說話 ── 同一時間只有一個人說；後面的排隊，太久沒輪到就不說了
let free = 0; const talking = new Set();
export const has = (who, key) => !!AT[who]?.[key];
export function say(who, key, { late = 1.4 } = {}) {
  const at = AT[who]?.[key], b = files.get(who)?.b; if (!at || !b || !ctx || ctx.state !== 'running' || !vol.voice) return 0; const t = ctx.currentTime, start = Math.max(t, free); if (start - t > late) return 0;
  const s = ctx.createBufferSource(); s.buffer = b; s.connect(bus.voice); s.start(start, Math.max(0, at[0] - .03), at[1] + .08); free = start + at[1] + .06; talking.add(s); s.onended = () => talking.delete(s); const m = bus.music.gain; m.cancelScheduledValues(t); m.setTargetAtTime(gainOf('music') * .45, start, .05); m.setTargetAtTime(gainOf('music'), free + .1, .3); return (free - t) * 1000;
}
export const hush = () => { for (const s of talking) try { s.stop(); } catch { /* 還沒開始 */ } talking.clear(); free = 0; };
export const busy = () => ctx ? Math.max(0, (free - ctx.currentTime) * 1000) : 0;

// ── 音效 ──
const env = (at, d, g, a = .008) => { const n = ctx.createGain(), t = ctx.currentTime + at; n.gain.setValueAtTime(.0001, t); n.gain.exponentialRampToValueAtTime(g, t + a); n.gain.exponentialRampToValueAtTime(.0001, t + d); n.connect(bus.sfx); return [n, t]; };
const tone = (f, at, d, g = .12, type = 'triangle', to) => { const [a, t] = env(at, d, g), o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); o.connect(a); o.start(t); o.stop(t + d + .02); };
const bell = (f, at, d = .6, g = .09) => { tone(f, at, d, g, 'sine'); tone(f * 2.76, at, d * .5, g * .35, 'sine'); tone(f * 5.4, at, d * .22, g * .2, 'sine'); };
let noise; const hiss = (at, d, f, g, q = 1, to) => { if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const x = noise.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } const [a, t] = env(at, d, g, .004), s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); s.connect(b); b.connect(a); s.start(t, Math.random() * .4); s.stop(t + d); };
const brass = (f, at, d, g = .07) => { for (const k of [1, 1.004, .5]) tone(f * k, at, d, g * (k < 1 ? .8 : .6), 'sawtooth'); };
const SFX = {
  tap: () => { tone(620, 0, .05, .1, 'sine', 820); hiss(0, .03, 3200, .1); }, pick: () => { tone(760, 0, .06, .07, 'sine', 980); hiss(0, .03, 4200, .12); }, drop: () => tone(700, 0, .06, .06, 'sine', 480),
  deal: () => hiss(0, .07, 2700 + Math.random() * 900, .24, 1.4), flip: () => { hiss(0, .08, 2100, .22, 1, 4200); hiss(.05, .05, 3400, .16); }, shuffle: () => { for (let i = 0; i < 22; i++) hiss(i * .045 + Math.random() * .012, .045, 2300 + i * 70, .2, 1.8); }, whoosh: () => hiss(0, .3, 500, .4, .8, 2600),
  card: () => { hiss(0, .07, 1700, .55, .9); tone(170, .02, .09, .26, 'sine', 80); }, slam: () => { hiss(0, .14, 900, .9, .7); tone(140, 0, .24, .5, 'sine', 46); hiss(.03, .2, 3800, .2); }, pass: () => { tone(330, 0, .12, .1, 'sine', 240); tone(240, .09, .16, .09, 'sine', 160); }, cover: () => { hiss(0, .16, 620, .5); tone(120, .02, .2, .2, 'sine', 62); },
  turn: () => { bell(784, 0, .5, .1); bell(1175, .1, .7, .1); }, tick: () => { tone(1150, 0, .05, .1, 'square'); }, hurry: () => { tone(1500, 0, .06, .12, 'square'); tone(1500, .11, .06, .12, 'square'); }, chain: () => { [659, 784, 988, 1319, 1568].forEach((f, i) => bell(f, i * .065, .6, .1)); hiss(0, .5, 1800, .16, .6, 7000); },
  splat: () => { hiss(0, .16, 480, 1, .6, 160); tone(190, 0, .14, .35, 'sine', 60); for (let i = 0; i < 4; i++) hiss(.06 + i * .035, .05, 900 + i * 200, .22, 2); }, kiss: () => { [880, 1175, 1568].forEach((f, i) => bell(f, i * .07, .4, .09)); }, ice: () => { hiss(0, .35, 2600, .5, .7, 900); [2093, 2637, 3136, 2349].forEach((f, i) => bell(f, .03 + i * .05, .3, .05)); }, fire: () => { tone(300, 0, .22, .1, 'sine', 1500); hiss(.2, .5, 1400, .7, .5, 300); for (let i = 0; i < 6; i++) bell(1600 + Math.random() * 1400, .24 + i * .05, .3, .04); },
  drip: () => { const f = 1500 + Math.random() * 700; bell(f, 0, .22, .06); hiss(0, .03, 5200, .1); }, ping: () => { const f = 2600 + Math.random() * 1500; tone(f, 0, .07, .035, 'sine'); hiss(0, .02, 6500, .06); }, gate: () => { [988, 1319, 1760].forEach((f, i) => bell(f, i * .05, .35, .09)); }, nope: () => { tone(180, 0, .16, .13, 'sawtooth', 90); hiss(0, .09, 500, .2); }, reel: () => { for (let i = 0; i < 16; i++) hiss(i * .055, .035, 1500 + i % 3 * 300, .16, 3); }, stop: () => { tone(150, 0, .1, .35, 'square', 80); hiss(0, .06, 1200, .5); bell(1568, .01, .25, .05); }, egg: () => { hiss(0, .1, 1500, .5); tone(300, 0, .12, .2, 'triangle', 900); [784, 1047, 1319, 1568, 2093].forEach((f, i) => bell(f, .18 + i * .07, .6, .1)); }, jack: () => { for (let k = 0; k < 3; k++) [[523, 0], [659, .12], [784, .24], [1047, .36]].forEach(([f, t]) => brass(f, k * .62 + t, .3, .1)); [523, 659, 784, 1047].forEach(f => brass(f, 1.9, 1.8, .07)); for (let i = 0; i < 40; i++) bell(1700 + Math.random() * 1500, .3 + i * .08, .3, .05); hiss(1.9, 1.6, 6500, .25, .4); }, sizzle: () => { hiss(0, .9, 5200, .18, .7, 3600); hiss(.05, .5, 2600, .16, .6); }, ding: () => { bell(1319, 0, .5, .12); bell(1760, .1, .6, .1); }, clunk: () => { hiss(0, .05, 2400, .25); tone(420, 0, .06, .12, 'triangle', 260); }, tray: () => { const f = 1900 + Math.random() * 1100; bell(f, 0, .32, .075); bell(f * 1.34, .035, .3, .05); }, drum: () => { for (let i = 0; i < 18; i++) hiss(i * .055, .06, 260 + i * 14, .22 + i * .02, 1); }, serve: () => { bell(1046, 0, .3, .1); bell(1568, .09, .5, .1); }, build: () => { for (let i = 0; i < 3; i++) { hiss(i * .13, .06, 700, .6); tone(210, i * .13, .07, .3, 'square', 120); } [784, 988, 1319].forEach((f, i) => bell(f, .42 + i * .08, .7, .1)); },
  bomb: () => { hiss(0, .7, 260, 1.4, .5, 70); tone(110, 0, .7, .55, 'sawtooth', 32); hiss(.02, .3, 4200, .35, .5); [523, 659, 784, 1047].forEach((f, i) => brass(f, .24 + i * .08, .4, .09)); }, crown: () => { tone(98, 0, .5, .5, 'sine', 48); [784, 988, 1175, 1568].forEach((f, i) => bell(f, .05 + i * .07, .9, .12)); },
  coin: () => { const i = Math.random() * 200; bell(1850 + i, 0, .28, .07); bell(2500 + i, .045, .3, .06); }, coins: () => { for (let i = 0; i < 16; i++) bell(1700 + Math.random() * 1100, i * .055 + Math.random() * .03, .26, .055); }, buy: () => { bell(1320, 0, .4); bell(1760, .08, .6); },
  win: () => { [[523, 0], [523, .13], [523, .26], [698, .39], [880, .72], [784, .9], [880, 1.06], [1047, 1.24]].forEach(([f, t], i) => brass(f, t, i === 7 ? 1.1 : i === 3 ? .34 : .17, .11)); [523, 659, 784].forEach(f => brass(f, 1.24, 1.1, .05)); hiss(1.24, .9, 6000, .22, .4); }, lose: () => [[440, 0], [415, .24], [392, .48], [330, .74]].forEach(([f, t], i) => tone(f, t, i === 3 ? .8 : .3, .13, 'triangle', i === 3 ? 262 : f)), swap: () => { hiss(0, .4, 700, .4, .8, 3000); hiss(.3, .4, 3000, .35, .8, 700); }, up: () => [659, 784, 988, 1319].forEach((f, i) => bell(f, i * .09, .7, .11))
};
export const sfx = k => { if (vol.sfx && ctx?.state === 'running') try { SFX[k](); } catch { /* 少一個音效沒關係 */ } };
export const state = () => ({ on: ctx?.state, song: now?.n, playing: !!now?.s, files: [...files.keys()] });
