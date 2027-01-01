// 進入點：把舞台撐好，開大廳
import { $, calm, fit, stage, onFit, toast, keepOn, watch } from './ui.js'; import * as F from './fx.js'; import * as A from './sound.js'; import { start } from './hall.js'; import { ART } from './face.js';
addEventListener('focusout', () => setTimeout(() => { scrollTo(0, 0); fit(); }, 80)); F.mount($('#fx')); onFit(W => F.size(W, stage.H)); let t; const again = () => { clearTimeout(t); t = setTimeout(fit, 60); }; for (const k of ['resize', 'orientationchange']) addEventListener(k, again); fit(); watch();
for (const k of ['pointerdown', 'pointerup', 'keydown']) addEventListener(k, A.unlock, { capture: true, passive: true });
for (const k of ['contextmenu', 'dblclick', 'gesturestart']) addEventListener(k, e => e.preventDefault());
let told = 0; A.onTrouble(() => { if (!told++) toast('有聲音檔讀不到，先安靜地玩；網路好一點時重新打開就有', 9000); });
start(); keepOn(); calm(() => ART.forEach(u => { new Image().src = u; })); globalThis.STAGE = stage;
