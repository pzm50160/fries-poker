// 推幣機的物理：不寫「多好推」，只算力。每樣東西有重量、速度、轉動；推盤只能推到碰得到的東西，力量一枚傳一枚
// 每一步：①上面壓著誰（重量往下傳）②找出誰碰到誰 ③反覆算碰撞的力和摩擦力，直到每一對都不再互相穿過 ④照算出來的速度移動 ⑤被擠得太用力的翹起來爬到上層、重心沒撐住的滑下去
// 單位：1＝0.68 公釐（金幣半徑 19 就是直徑 26 公釐的代幣）；力用「一枚金幣的重量」當單位
export const G = 9.8 * 19 / .013;            // 重力加速度
export const MU = { still: .51, move: .44 }; // 摩擦係數：黃銅對鋼（工程手冊）。still 是停著要推動、move 是已經在滑
export const ROLLING = .02, SPHERE = .4;     // 球是用滾的，阻力小很多；SPHERE 是球的轉動慣量
export const THICK = 7.5;                    // 金幣厚度，跟畫面上一樣
export const TIERS = 4;                      // 台面上最多疊幾層。l：0 貼台面、1 第二層、3 第三層、4 第四層；2 是推盤上
const tier = l => l > 2 ? l - 1 : l, layer = t => t > 1 ? t + 1 : t;
// 立體的東西（球、寶箱、骰子、炸彈、塔）比好幾層金幣高，每一層的金幣都會碰到它；其他是扁的
const TALL = { g: 1, s: 1, m: 1, r: 1, x: 1, h: 1 }, BALL = { g: 1, s: 1 }, N = 600, C = 5000, f64 = n => new Float64Array(n), i16 = n => new Int16Array(n);
const X = f64(N), Y = f64(N), VX = f64(N), VY = f64(N), W = f64(N), IM = f64(N), II = f64(N), R = f64(N), LOAD = f64(N), GX = f64(N), GY = f64(N), GW = f64(N), PRESS = f64(N), PN = f64(N), T = i16(N), S0 = i16(N * 6), SN = i16(N), WALLJ = f64(N);
const A = i16(C), B = i16(C), NX = f64(C), NY = f64(C), GAP = f64(C), JN = f64(C), JT = f64(C), KN = f64(C), KT = f64(C), H = new Uint8Array(N), ID = f64(N), MA = f64(N), CNT = i16(N), CM = f64(N), LIM = f64(N), GM = f64(N);
// 上一步每一對碰在一起的力（用一張表記，手機才跟得上）：兩張輪流用，鍵是兩個東西的編號
const SIZE = 8192; let key = f64(SIZE), kn = f64(SIZE), kt = f64(SIZE), key2 = f64(SIZE), kn2 = f64(SIZE), kt2 = f64(SIZE), id = 0; const spot = (t, k) => { let h = (k * 7 + Math.floor(k / 1048576) * 2654435) % SIZE; while (t[h] && t[h] !== k) h = (h + 1) % SIZE; return h; };
// 一步。o：f 推盤前緣、was 上一步的前緣、back 後面板子、width 台面寬、wall 兩側擋板到哪裡、edge 前緣、mass 重量、jerk 台面被拍的速度、dt。回傳哪些東西的重心超出台面前緣掉下去了
export function move(all, { f, was, back, width, wall, edge, mass, jerk = 0, dt }) {
  const n = Math.min(N, all.length), vp = (f - was) / dt, g = G * dt; let m = 0;
  for (let i = 0; i < n; i++) { const c = all[i]; if (!c.id) { c.id = ++id; c.vx = c.vx || 0; c.vy = c.vy || 0; c.w = c.a = c.press = c.load = c.hop = c.squeeze = 0; c.lift = c.lift || 0; c.gx = c.gy = 0; c.still = c.lean = false; } ID[i] = c.id; X[i] = c.x; Y[i] = c.y; VX[i] = c.vx; VY[i] = c.vy; W[i] = c.w; R[i] = c.r; const w = MA[i] = mass(c); IM[i] = c.base ? 0 : 1 / w; II[i] = c.base ? 0 : (BALL[c.k] ? 1 / SPHERE : 2) / (w * c.r * c.r); T[i] = c.l === 2 ? 9 : tier(c.l); H[i] = TALL[c.k] || 0; LOAD[i] = w; SN[i] = 0; GX[i] = GY[i] = GW[i] = PRESS[i] = PN[i] = WALLJ[i] = 0; }
  // ①② 由後往前排好了，只要看前面一小段。疊著的：上一層壓在下一層；同一層靠近的：可能會碰到
  for (let i = 0; i < n; i++) { const ta = T[i], ha = H[i], ra = R[i], xi = X[i], yi = Y[i], ka = ID[i] * 1048576; for (let j = i + 1; j < n; j++) {
    const dy = Y[j] - yi; if (dy > ra + 67) break; const r = ra + R[j], dx = X[j] - xi; if (dy > r + 3 || dx > r + 3 || dx < -r - 3) continue; const tb = T[j]; const q = dx * dx + dy * dy; if (q > (r + 3) * (r + 3)) continue; const hb = H[j];
    if (ta === tb || ta !== 9 && tb !== 9 && (ha && tb > ta || hb && ta > tb)) { if (m >= C) continue; const d = Math.sqrt(q) || 1; A[m] = i; B[m] = j; NX[m] = d > 1 ? dx / d : i % 2 ? 1 : -1; NY[m] = d > 1 ? dy / d : 0; GAP[m] = d - r; KN[m] = IM[i] + IM[j]; if (!KN[m]) continue; const h = spot(key, ka + ID[j]); JN[m] = key[h] ? kn[h] : 0; JT[m] = key[h] ? kt[h] : 0; KT[m] = KN[m] + ra * ra * II[i] + R[j] * R[j] * II[j]; m++; }
    else if (ta !== 9 && tb !== 9 && q < r * r * .9) { if (tb === ta + 1 && SN[j] < 6) S0[j * 6 + SN[j]++] = i; else if (ta === tb + 1 && SN[i] < 6) S0[i * 6 + SN[i]++] = j; }
  } }
  for (let t = TIERS - 1; t > 0; t--) for (let i = 0; i < n; i++) if (T[i] === t && SN[i]) { const w = LOAD[i] / SN[i]; for (let k = 0; k < SN[i]; k++) LOAD[S0[i * 6 + k]] += w; }
  // 接著上一步的力往下算，重的東西才推得準
  for (let k = 0; k < m; k++) { const i = A[k], j = B[k], p = JN[k], s = JT[k], ux = NX[k], uy = NY[k]; VX[i] -= (ux * p - uy * s) * IM[i]; VY[i] -= (uy * p + ux * s) * IM[i]; VX[j] += (ux * p - uy * s) * IM[j]; VY[j] += (uy * p + ux * s) * IM[j]; W[i] -= s * R[i] * II[i]; W[j] -= s * R[j] * II[j]; }
  // 每樣東西的摩擦力上限（摩擦係數 × 壓著的重量，lift 是被風托起來的重量），還有它靠著幾個東西
  for (let i = 0; i < n; i++) { const c = all[i], cnt = CNT[i] = T[i] > 0 && T[i] < 9 ? SN[i] : 0; let im = IM[i]; for (let k = 0; k < cnt; k++) im += IM[S0[i * 6 + k]] / cnt / cnt; CM[i] = im; GM[i] = Math.max(0, LOAD[i] - c.lift) * g * (BALL[c.k] ? ROLLING : c.lean ? .3 : c.still ? MU.still : MU.move); LIM[i] = R[i] * .667 * GM[i]; }
  // 摩擦力也接著上一步的往下算
  for (let i = 0; i < n; i++) { const c = all[i]; if (!IM[i] || !c.gx && !c.gy) continue; const lim = GM[i], q = Math.sqrt(c.gx * c.gx + c.gy * c.gy), s = q > lim ? lim / q : 1, cnt = CNT[i], x = GX[i] = c.gx * s, y = GY[i] = c.gy * s; VX[i] += x * IM[i]; VY[i] += y * IM[i]; for (let k = 0; k < cnt; k++) { const o = S0[i * 6 + k]; VX[o] -= x / cnt * IM[o]; VY[o] -= y / cnt * IM[o]; } }
  // ③ 反覆算：碰撞的力只能推不能拉；摩擦力最多是「摩擦係數 × 壓著的重量」，不夠就一動也不動
  for (let it = 0; it < 20; it++) {
    for (let i = 0; i < n; i++) { if (!IM[i]) continue; const cnt = CNT[i], at = i * 6; let sx = 0, sy = T[i] === 9 ? vp : jerk; if (cnt) { sy = 0; for (let k = 0; k < cnt; k++) { const o = S0[at + k]; sx += VX[o]; sy += VY[o]; } sx /= cnt; sy /= cnt; }
      const lim = GM[i]; let jx = GX[i] + (sx - VX[i]) / CM[i], jy = GY[i] + (sy - VY[i]) / CM[i]; const q = jx * jx + jy * jy; if (q > lim * lim) { const s = lim / Math.sqrt(q); jx *= s; jy *= s; } const ax = jx - GX[i], ay = jy - GY[i]; GX[i] = jx; GY[i] = jy; VX[i] += ax * IM[i]; VY[i] += ay * IM[i]; for (let k = 0; k < cnt; k++) { const o = S0[at + k]; VX[o] -= ax / cnt * IM[o]; VY[o] -= ay / cnt * IM[o]; }
      const lw = LIM[i]; let w = GW[i] - W[i] / II[i]; w = w > lw ? lw : w < -lw ? -lw : w; W[i] += (w - GW[i]) * II[i]; GW[i] = w; }
    for (let k = 0; k < m; k++) { const i = A[k], j = B[k], ux = NX[k], uy = NY[k], im = KN[k]; let dx = VX[j] - VX[i], dy = VY[j] - VY[i]; const push = GAP[k] < -.4 ? Math.min(90, (-.4 - GAP[k]) * .2 / dt) : GAP[k] > 0 ? -GAP[k] / dt : 0;
      let p = JN[k] + (push - dx * ux - dy * uy) / im; if (p < 0) p = 0; if (!p && !JN[k]) { JT[k] = 0; continue; } const a = p - JN[k]; JN[k] = p; VX[i] -= ux * a * IM[i]; VY[i] -= uy * a * IM[i]; VX[j] += ux * a * IM[j]; VY[j] += uy * a * IM[j];
      dx = VX[j] - VX[i]; dy = VY[j] - VY[i]; const vt = -dx * uy + dy * ux - W[i] * R[i] - W[j] * R[j], cap = p * MU.move; let s = JT[k] - vt / KT[k]; s = s > cap ? cap : s < -cap ? -cap : s; const b = s - JT[k]; JT[k] = s; VX[i] += uy * b * IM[i]; VY[i] -= ux * b * IM[i]; VX[j] -= uy * b * IM[j]; VY[j] += ux * b * IM[j]; W[i] -= b * R[i] * II[i]; W[j] -= b * R[j] * II[j]; }
    // 推盤的前面、後面的板子、兩側的擋板：重得推不動，只會推別人
    for (let i = 0; i < n; i++) { if (!IM[i]) continue; const r = R[i], lo = ((T[i] === 9 ? back : f) + r - Y[i]) / dt; if (VY[i] < lo) { PN[i] += lo - VY[i]; VY[i] = lo; } if (Y[i] < wall || T[i] === 9) { const l = (r - X[i]) / dt, h = (width - r - X[i]) / dt; if (VX[i] < l) VX[i] = l; if (VX[i] > h) VX[i] = h; } }
  }
  key2.fill(0); for (let k = 0; k < m; k++) if (JN[k] > 0) { const i = A[k], j = B[k], q = ID[i] * 1048576 + ID[j], h = spot(key2, q); key2[h] = q; kn2[h] = JN[k]; kt2[h] = JT[k]; if (JN[k] > PRESS[i]) PRESS[i] = JN[k]; if (JN[k] > PRESS[j]) PRESS[j] = JN[k]; } [key, key2, kn, kn2, kt, kt2] = [key2, key, kn2, kn, kt2, kt];
  // ④ 移動
  for (let i = 0; i < n; i++) { const c = all[i]; if (!IM[i]) { c.vx = c.vy = c.w = 0; c.press = PRESS[i] / g; continue; } c.vx = VX[i]; c.vy = VY[i]; c.w = W[i]; c.a += W[i] * dt; c.x += VX[i] * dt; c.y += VY[i] * dt; const slip = Math.abs(VX[i]) + Math.abs(VY[i] - (T[i] === 9 ? vp : 0)); c.still = slip < 2; c.press = PRESS[i] / g; c.load = LOAD[i]; c.lift = 0; c.gx = GX[i]; c.gy = GY[i]; }
  // 兩個東西不可能佔同一個位置：被夾到疊進去一半以上，就是其中一枚（上面壓得比較輕的那枚）已經翹起來爬到另一枚上面了
  for (let k = 0; k < m; k++) { const i = A[k], j = B[k]; if (GAP[k] > -.5 * (R[i] + R[j])) continue; const u = H[i] || !IM[i] ? j : H[j] || !IM[j] ? i : LOAD[i] <= LOAD[j] ? i : j; if (H[u] || T[u] >= TIERS - 1 || all[u].hop) continue; all[u].l = layer(T[u] + 1); all[u].hop = 12; T[u]++; }
  // ⑤ 換層。擠過頭：左右兩邊的力高低差半個厚度，會把金幣翹起來；翹起的力矩（力 × 半個厚度）大過重量壓住的力矩（重量 × 半徑）就爬到別人上面
  for (let i = 0; i < n; i++) { const c = all[i], t = T[i]; if (t === 9 || !t && H[i]) continue; if (c.hop > 0) c.hop--;
    if (!H[i] && t < TIERS - 1 && !c.hop && LOAD[i] <= MA[i] * 1.01 && (PRESS[i] / g) * THICK / 2 > LOAD[i] * R[i]) { if (++c.squeeze > 3) { c.l = layer(t + 1); c.squeeze = 0; c.hop = 12; continue; } } else c.squeeze = 0;
    if (!t) { c.lean = false; continue; }
    // 重心有沒有撐住：下面的人把它的重心圍起來（或正好在誰的正上方）才穩；只撐到一邊就往沒撐住的那邊滑，滑出來就掉到下一層
    let sx = 0, sy = 0, held = false, deep = 0; const cnt = SN[i], at = i * 6; for (let k = 0; k < cnt; k++) { const o = S0[at + k], dx = X[o] - X[i], dy = Y[o] - Y[i], d = Math.sqrt(dx * dx + dy * dy) || 1; if (d < R[o]) held = true; const q = 1 - d / (R[o] + R[i]); if (q > deep) deep = q; sx += dx / d; sy += dy / d; }
    // 圍不圍得住：每一個支撐點的左邊半圈裡都還有別的支撐點，就是圍住了
    if (!held && cnt > 1) { held = true; for (let k = 0; k < cnt && held; k++) { const o = S0[at + k], ax = X[o] - X[i], ay = Y[o] - Y[i]; let ok = false; for (let q = 0; q < cnt; q++) { const p = S0[at + q]; if (ax * (Y[p] - Y[i]) - ay * (X[p] - X[i]) > 0) ok = true; } held = ok; } }
    c.lean = !held; if (held) continue; const d = Math.sqrt(sx * sx + sy * sy); if (d > .01) { c.vx -= sx / d * G * .35 * dt; c.vy -= sy / d * G * .35 * dt; } if (deep < .2 && !c.hop) { c.l = layer(t - 1); c.hop = 12; c.lean = false; }
  }
  // 前緣：重心超出去就掉；上面還有人壓著後半邊的，要等壓住的力矩輸了才掉
  const out = new Set(); for (let i = 0; i < n; i++) { const c = all[i]; if (c.y <= edge) continue; let hold = 0; if (T[i] < TIERS - 1) for (let j = i - 1; j >= 0 && Y[i] - Y[j] < 60; j--) if (T[j] === T[i] + 1 && all[j].y < edge) for (let k = 0; k < SN[j]; k++) if (S0[j * 6 + k] === i) hold += LOAD[j] / SN[j] * (edge - all[j].y); if (MA[i] * (c.y - edge) >= hold || c.y > edge + c.r * .9) out.add(c); }
  return out;
}
// 從高處掉到台面上，會停在第幾層：壓得到誰就疊在誰上面
export function land(all, c) { let t = 0; for (const o of all) { if (o === c || o.l === 2 || TALL[o.k] || o.gone || o.air) continue; const r = (o.r + c.r) * .8, dx = o.x - c.x, dy = o.y - c.y; if (dx * dx + dy * dy < r * r) t = Math.max(t, tier(o.l) + 1); } return layer(Math.min(TIERS - 1, t)); }
// 滑 d 這麼遠需要多快（速度平方＝兩倍摩擦 × 重力 × 距離）
export const speed = d => Math.sqrt(2 * MU.move * G * Math.max(0, d));
