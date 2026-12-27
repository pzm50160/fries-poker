// 傳訊息：一條 WebSocket 接 Supabase 即時廣播。斷了會自己重連，重連後把頻道全部加回來
import { RELAY_URL, RELAY_KEY } from './config.js';
export function connect() {
  const on = new Map(), L = { up: false, change: null }; let ws, ref = 0, beat, retry, tries = 0, dead = false, box = [];
  const raw = (topic, event, payload) => ws?.readyState === 1 && ws.send(JSON.stringify({ topic, event, payload, ref: String(++ref) })), ready = new Set(), enter = t => raw('realtime:' + t, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } }), state = v => { if (L.up !== v) { L.up = v; L.change?.(v); } };
  const cast = (t, m) => raw('realtime:' + t, 'broadcast', { type: 'broadcast', event: 'm', payload: m });
  function open() {
    if (dead) return; ws = new WebSocket(`${RELAY_URL.replace('http', 'ws')}/realtime/v1/websocket?apikey=${RELAY_KEY}&vsn=1.0.0`); const me = ws;
    ws.onopen = () => { tries = 0; for (const t of on.keys()) enter(t); clearInterval(beat); beat = setInterval(() => raw('phoenix', 'heartbeat', {}), 20000); };
    ws.onmessage = e => { const m = JSON.parse(e.data), t = m.topic.slice(9); if (m.event === 'phx_reply' && on.has(t)) { if (m.payload.status === 'ok' && !ready.has(t)) { ready.add(t); state(true); box = box.filter(([x, y]) => x !== t || void cast(x, y)); } else if (m.payload.status === 'error') { L.err = JSON.stringify(m.payload.response); setTimeout(() => on.has(t) && !ready.has(t) && enter(t), 3000); } } else if (m.event === 'broadcast' && m.payload.event === 'm') on.get(t)?.(m.payload.payload); else if (m.event === 'phx_close' || m.event === 'phx_error') { ready.delete(t); if (on.has(t)) setTimeout(() => on.has(t) && enter(t), 1000); } };
    ws.onclose = () => { if (me !== ws) return; clearInterval(beat); ready.clear(); state(false); if (!dead) { clearTimeout(retry); retry = setTimeout(open, Math.min(8000, 600 * 2 ** tries++)); } }; ws.onerror = () => { try { me.close(); } catch { /* 已經關了 */ } };
  }
  // 手機從背景回來，舊的線常常已經死了但沒人說，直接換一條新的
  const back = () => { if (!document.hidden && Date.now() - gone > 5000) { const old = ws; ws = null; try { old?.close(); } catch { /* 已經關了 */ } ready.clear(); state(false); clearTimeout(retry); open(); } if (document.hidden) gone = Date.now(); }; let gone = Infinity; globalThis.document?.addEventListener('visibilitychange', back); open();
  return Object.assign(L, {
    join(t, f) { const had = on.has(t); on.set(t, f); if (!had) enter(t); }, leave(t) { if (on.delete(t)) { raw('realtime:' + t, 'phx_leave', {}); ready.delete(t); box = box.filter(([x]) => x !== t); } },
    // 頻道還沒接好就先放著，接好馬上送。只留最近幾則，舊的反正會重送
    send(t, m) { if (ready.has(t)) cast(t, m); else { box.push([t, m]); if (box.length > 12) box.shift(); } }, close() { dead = true; clearInterval(beat); clearTimeout(retry); globalThis.document?.removeEventListener('visibilitychange', back); ws?.close(); }
  });
}
