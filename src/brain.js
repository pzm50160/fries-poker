// 電腦對手的程度：0 新手常看走眼，1 常客偶爾，2 高手照最好的打法。
// 試過讓高手在腦中先試打幾百局，跟現在的打法差不多強（差距在誤差內），只會讓手機變慢，所以沒有用
import * as B from './rules.js';
// 接龍和換三張用：多常看走眼。大老二的程度差別在 rules.js 的 big2()，以前隨機亂喊 PASS 不像人，2026-12-30 拿掉
const SLIP = [.34, .12, 0];
export function think(v, lv = 1, rnd = Math.random) { const m = B.moves(v), win = v.k === 'big2' && m.find(c => c.length === v.hand.length); if (win) return win; if (v.k === 'big2') return B.bot(v, lv, rnd); if (rnd() < SLIP[lv]) { if (m.length > 1) return m[Math.floor(rnd() * m.length)]; if (!m.length) return [v.hand[Math.floor(rnd() * v.hand.length)]]; } return B.bot(v, lv); }
export const swapPick = (h, lv = 1, rnd = Math.random) => rnd() < SLIP[lv] ? h.filter(() => rnd() < .2).slice(0, 3) : B.botSwap(h);
