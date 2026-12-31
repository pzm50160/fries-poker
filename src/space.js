// 立體畫面共用的工具：燈光、金屬反光、圓角方塊、發光、清晰度自動調整。推幣機和薯條店都用它。three.js 是開源的（MIT 授權，放在 lib/）
import * as T from './lib/three.js'; import { stage } from './ui.js'; export { T };
export const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
export const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
// 變模糊：一次縮一半再放大回來。蘋果手機的瀏覽器沒有 filter，所以不用那個寫法
export function soft(g, px, src = g.canvas) { const w = g.canvas.width, h = g.canvas.height, n = Math.max(1, Math.round(Math.log2(px) + .3)), sz = i => [Math.max(2, w >> i), Math.max(2, h >> i)]; let c = src; const step = i => { const [a, b] = sz(i), p = c; c = canvas(a, b, q => { q.imageSmoothingQuality = 'high'; q.drawImage(p, 0, 0, a, b); }); }; for (let i = 1; i <= n; i++) step(i); for (let i = n - 1; i > 0; i--) step(i); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); }
export const paint = (w, h, f, o = {}) => { const t = new T.CanvasTexture(canvas(w, h, f)); t.colorSpace = o.raw ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = 4; if (o.repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...o.repeat); } return t; };
// 高低圖（灰階）換成凹凸，光照上去才有立體感
export function bumps(w, h, f, k = 2) { const c = canvas(w, h, f), s = c.getContext('2d').getImageData(0, 0, w, h).data, out = new Uint8ClampedArray(w * h * 4), at = (x, y) => s[(clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)) * 4] / 255; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (at(x - 1, y) - at(x + 1, y)) * k, dy = (at(x, y + 1) - at(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4; out[i] = (dx / l + 1) * 127.5; out[i + 1] = (dy / l + 1) * 127.5; out[i + 2] = (1 / l + 1) * 127.5; out[i + 3] = 255; } const t = new T.CanvasTexture(canvas(w, h, g => g.putImageData(new ImageData(out, w, h), 0, 0))); t.anisotropy = 4; return t; }
export const mat = (color, rough = .5, metal = 0, o = {}) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...o }), gloss = (color, rough = .25, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 1, clearcoatRoughness: .12, ...o }), lamp = (color, k = 1.6) => { const m = new T.MeshBasicMaterial({ color, toneMapped: false }); m.color.multiplyScalar(k); return m; };
export const mesh = (g, m, x = 0, y = 0, z = 0, o = {}) => { const e = new T.Mesh(g, m); e.position.set(x, y, z); e.castShadow = o.cast ?? true; e.receiveShadow = o.get ?? true; if (o.rot) e.rotation.set(...o.rot); return e; };
// 圓角方塊：先畫圓角矩形再往後拉，邊邊有倒角。中心在原點
export function box(w, h, d, r = .05, bevel = Math.min(r, .03), seg = 4) {
  const a = w / 2 - bevel, b = h / 2 - bevel, q = Math.min(r, a, b), s = new T.Shape(); s.moveTo(-a + q, -b); s.lineTo(a - q, -b); s.quadraticCurveTo(a, -b, a, -b + q); s.lineTo(a, b - q); s.quadraticCurveTo(a, b, a - q, b); s.lineTo(-a + q, b); s.quadraticCurveTo(-a, b, -a, b - q); s.lineTo(-a, -b + q); s.quadraticCurveTo(-a, -b, -a + q, -b);
  const g = new T.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: seg }); g.translate(0, 0, -d / 2 + bevel); return g;
}
// 圓的東西：照輪廓繞一圈。uv 改成從上面看下去的平面，貼圖才會是正的
export function turn(points, seg = 40, flat = 0) { const g = new T.LatheGeometry([...points].reverse().map(([x, y]) => new T.Vector2(x, y)), seg); if (flat) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / flat / 2 + .5, p.getZ(i) / flat / 2 + .5); } return g; }
// 發光的暈：永遠面對鏡頭的亮圓
let halo; export function glow(color, size, a = .6) { halo ||= paint(128, 128, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, '#fff'); q.addColorStop(.25, '#ffffff90'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, w, w); }); const s = new T.Sprite(new T.SpriteMaterial({ map: halo, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: a, toneMapped: false })); s.scale.setScalar(size); return s; }
// 金屬要有東西可以反光：在看不見的地方擺一圈柔光箱，拍成環境圖
function room(R, tint) {
  const s = new T.Scene(), add = (c, k, w, h, p) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new T.Mesh(new T.SphereGeometry(30, 24, 16), new T.ShaderMaterial({ side: T.BackSide, uniforms: { a: { value: new T.Color(tint[0]) }, b: { value: new T.Color(tint[1]) } }, vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 a, b; varying float h; void main(){ gl_FragColor = vec4(mix(b, a, smoothstep(-.6, .8, h)), 1.); }' })));
  add('#fff6e0', 9, 9, 4, [0, 11, 5]); add('#ffffff', 5, 3, 9, [-11, 5, 3]); add('#ffe2b8', 5, 3, 9, [11, 5, 3]); add(tint[2], 4, 5, 3, [-7, 3, -10]); add(tint[3], 4, 5, 3, [7, 3, -10]); add('#fff', 3, 12, 1.2, [0, 3, 13]); add('#ffd9a0', 1.2, 14, 6, [0, -9, 4]);
  const p = new T.PMREMGenerator(R), t = p.fromScene(s, .03).texture; p.dispose(); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return t;
}
// 開一個立體畫面放進 cv。回傳 { S 場景, C 鏡頭, R, size(), draw(毫秒) , stop() }。手機跑不動就自動降低清晰度，還是不行就關影子
export function world(cv, { fov = 32, tint = ['#6a5a90', '#1a1028', '#ff5fa2', '#4fd0ff'], shade = 1024, light = 2.6, shot = 1.05 } = {}) {
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }), S = new T.Scene(), C = new T.PerspectiveCamera(fov, 1, .1, 80); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = shot; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.localClippingEnabled = true; S.environment = room(R, tint);
  const sun = new T.DirectionalLight('#fff1d8', light); sun.castShadow = true; sun.shadow.mapSize.set(shade, shade); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; S.add(sun, sun.target); let q = 1, slow = 0, n = 0;
  const size = () => { const k = Math.min(2, (globalThis.devicePixelRatio || 1) * stage.scale) * q; R.setPixelRatio(1); R.setSize(Math.round(stage.W * k), Math.round(720 * k), false); C.aspect = stage.W / 720; C.updateProjectionMatrix(); }; size();
  return { S, C, R, sun, size, draw(ms) { R.render(S, C); if (ms > 0 && ms < 400 && ++n > 20) { slow += ms > 27 ? 1 : -1; slow = Math.max(0, slow); if (slow > 45) { slow = 0; if (q > .55) { q *= .78; size(); } else if (R.shadowMap.enabled) { R.shadowMap.enabled = false; S.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } } } },
    stop() { S.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const k in m) if (m[k]?.isTexture && m[k] !== halo) m[k].dispose(); m.dispose(); } o.isInstancedMesh && o.dispose(); }); S.environment?.dispose(); halo?.dispose(); halo = null; R.dispose(); R.forceContextLoss(); } };
}
// 手指在螢幕上的點，換成舞台裡的座標（直拿時畫面轉了 90 度也對）
export const point = e => { const s = document.querySelector('#stage').getBoundingClientRect(), x = e.clientX - s.left, y = e.clientY - s.top; return stage.turned ? { x: y / stage.scale, y: (s.width - x) / stage.scale } : { x: x / stage.scale, y: y / stage.scale }; };
// 立體的點在舞台上的哪裡（放文字泡泡用）
const V = new T.Vector3(); export const project = (C, x, y, z) => { V.set(x, y, z).project(C); return { x: (V.x + 1) / 2 * stage.W, y: (1 - V.y) / 2 * 720 }; };
export const works = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
