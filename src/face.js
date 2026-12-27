// 十位薯條明星的頭像和全身。圖在 art/（由 tools/art.py 從原圖切出來）：平常用原圖的表情，其他表情在清掉五官的臉上重畫。座標都是原圖的位置
// mood：idle 平常、happy 開心、sad 哭、angry 生氣、smug 得意、shock 嚇到。as：原圖本來就是哪一種表情（沒寫就是平常）
const P = {
  jing: { bg: ['#8FD0EA', '#3C86B8'], box: [100, 170, 475, 540], face: [202, 322, 317, 415], eyes: [229, 373, 293, 368], mouth: [262, 388], brows: [224, 345, 294, 340], view: [240, 308, 216] },
  fubo: { bg: ['#9CCBA8', '#3E7A5A'], box: [475, 185, 805, 540], face: [564, 259, 684, 362], eyes: [593, 321, 653, 323], mouth: [622, 345], brows: [590, 278, 657, 281], view: [645, 300, 212] },
  lian: { bg: ['#9DB9F2', '#4360B4'], box: [850, 180, 1130, 540], face: [916, 266, 1043, 370], eyes: [950, 314, 1014, 319], mouth: [981, 343], brows: [949, 284, 1018, 292], view: [1000, 284, 204], lash: 1 },
  fengjie: { bg: ['#F7AE98', '#BF5540'], box: [1200, 185, 1540, 540], face: [1323, 292, 1436, 376], eyes: [1348, 340, 1412, 344], mouth: [1379, 358], brows: [1347, 310, 1414, 313], view: [1402, 306, 228] },
  weiwei: { bg: ['#DDBBEA', '#84559F'], box: [1600, 175, 1930, 545], face: [1685, 291, 1795, 368], eyes: [1710, 333, 1771, 338], mouth: [1740, 351], brows: [1709, 309, 1774, 312], view: [1758, 292, 206] },
  xiaomi: { bg: ['#AEE3CB', '#46977A'], box: [125, 655, 420, 1010], face: [191, 758, 304, 855], eyes: [219, 811, 280, 802], mouth: [253, 828], brows: [213, 786, 279, 776], view: [229, 768, 210] },
  dabing: { bg: ['#B9A2EE', '#5C41A6'], box: [455, 650, 800, 1010], face: [553, 781, 680, 870], eyes: [582, 819, 652, 819], mouth: [617, 842], brows: [581, 794, 653, 794], view: [632, 772, 218], as: 'happy' },
  laoke: { bg: ['#7FB4B4', '#1F5058'], box: [850, 655, 1150, 1010], face: [930, 793, 1045, 890], eyes: [956, 836, 1020, 836], mouth: [989, 862], brows: [957, 815, 1018, 815], view: [1006, 772, 228] },
  aluo: { bg: ['#8AA3D8', '#2C3E7C'], box: [1230, 665, 1540, 1010], face: [1303, 743, 1421, 830], eyes: [1333, 789, 1395, 790], mouth: [1366, 810], brows: [1332, 765, 1393, 766], view: [1387, 772, 214] },
  tai: { bg: ['#F2BDB4', '#B35C66'], box: [1600, 650, 1900, 1010], face: [1686, 763, 1806, 866], eyes: [1715, 812, 1778, 818], mouth: [1737, 838], brows: [1716, 782, 1783, 789], view: [1772, 770, 236] }
};
const INK = '#4A1C10', N = 'fill="none"', R = 'stroke-linecap="round" stroke-linejoin="round"', line = (d, w = 4.4) => `<path d="${d}" ${N} stroke="${INK}" stroke-width="${w}" ${R}/>`;
const tear = (x, y, k = 1) => `<path class="tear" d="M${x} ${y}c${-6 * k} 9-${6 * k} ${15 * k} 0 ${16 * k}s${6 * k}-${7 * k} 0-${16 * k}z" fill="#A5E4FA" stroke="#3F8FB8" stroke-width="1.800"/>`;
let uid = 0;
// 五官以兩眼中間為原點，跟著臉歪的角度轉
function features(p, m) {
  const [ax, ay, bx, by] = p.eyes, cx = (ax + bx) / 2, cy = (ay + by) / 2, a = Math.atan2(by - ay, bx - ax), e = Math.hypot(bx - ax, by - ay) / 2, un = (x, y) => { const u = x - cx, v = y - cy; return [u * Math.cos(a) + v * Math.sin(a), v * Math.cos(a) - u * Math.sin(a)]; };
  const [mx, my] = un(...p.mouth), b0 = (un(p.brows[0], p.brows[1])[1] + un(p.brows[2], p.brows[3])[1]) / 2, X = [-e, e], S = [-1, 1], id = 'e' + ++uid;
  const lash = (y = 0) => p.lash ? line(`M${-e - 9} ${y - 5}l-7-4M${-e - 10} ${y}l-7-1`, 3) : '', arcs = (h, y) => X.map(x => line(`M${x - 11} ${y}q11 ${h} 22 0`, 4.8)).join('') + lash(y);
  const eye = (rx, ry, cut) => X.map((x, i) => { const q = cut ? cut.map((v, j) => S[i] < 0 ? v : cut[1 - j]) : 0; return `${q ? `<clipPath id="${id}${i}"><path d="M${x - 14} ${q[0]}L${x + 14} ${q[1]}V24H${x - 14}z"/></clipPath>` : ''}<g ${q ? `clip-path="url(#${id}${i})"` : ''}><ellipse cx="${x}" cy="0" rx="${rx}" ry="${ry}" fill="${INK}"/><ellipse cx="${x}" cy="${ry * .5}" rx="${rx * .62}" ry="${ry * .34}" fill="#8A4526" opacity=".75"/><circle cx="${x + 1.500}" cy="${q ? 1 : -4.500}" r="${m === 'sad' ? 3.700 : 3.200}" fill="#fff"/>${m === 'sad' ? `<circle cx="${x - 3}" cy="5" r="2" fill="#fff"/>` : ''}</g>`; }).join('') + lash();
  const brow = (o, n, w = 4) => X.map((x, i) => line(`M${x + S[i] * 9} ${b0 + o}Q${x} ${b0 + (o + n) / 2 - 3} ${x - S[i] * 9} ${b0 + n}`, w)).join(''), big = `<path d="M${mx - 14} ${my - 9}q14 5 28 0c1 25-29 25-28 0z" fill="#8E2A22" stroke="${INK}" stroke-width="3.600" stroke-linejoin="round"/><path d="M${mx - 8.500} ${my + 5}q8.500-7 17 0-8 7.500-17 0z" fill="#F07A72"/>`;
  const t = { idle: () => eye(9.500, 11.500) + brow(1, 0) + line(`M${mx - 11} ${my - 3}q11 9 22 0`), happy: () => arcs(-15, 4) + brow(-1, -1) + big,
    sad: () => eye(9.500, 11.500) + brow(3, -6) + line(`M${mx - 9} ${my + 5}q9-11 18 0`) + X.map((x, i) => tear(x + S[i] * 7, 10)).join(''), angry: () => eye(9.500, 11.500, [-9, 0]) + brow(-3, 9, 5.600) + line(`M${mx - 9} ${my + 4}q9-8 18 0`, 4.800),
    smug: () => eye(9.500, 11.500, [-1, -1]) + X.map(x => line(`M${x - 12} -1h24`, 4.800)).join('') + `<g transform="translate(0 -1)">${line(`M${-e - 9} ${b0 + 3}q9-4 18 0M${e - 9} ${b0 - 3}q9-6 18 0`)}</g>` + line(`M${mx - 11} ${my}q14 8 22-7`),
    shock: () => X.map(x => `<circle cx="${x}" cy="0" r="11.500" fill="#fff" stroke="${INK}" stroke-width="3.400"/><circle cx="${x}" cy="0" r="3.600" fill="${INK}"/>`).join('') + brow(-5, -6) + `<ellipse cx="${mx}" cy="${my + 1}" rx="6" ry="8" fill="#8E2A22" stroke="${INK}" stroke-width="3.400"/>` }[m];
  return `<g transform="translate(${cx} ${cy}) rotate(${a * 57.2958})">${t ? t() : ''}</g>`;
}
// 眨眼：只蓋住眼睛那一小塊，嘴巴不動。海苔松露本來就閉著眼
const shut = (p, key) => { const [ax, ay, bx, by] = p.eyes, id = 'e' + ++uid, r = Math.atan2(by - ay, bx - ax) * 57.2958, [a, b, c, d] = p.face; return `<g class="shut"><clipPath id="${id}"><ellipse cx="${ax}" cy="${ay}" rx="${p.lash ? 20 : 13}" ry="16"/><ellipse cx="${bx}" cy="${by}" rx="14" ry="16"/></clipPath><image clip-path="url(#${id})" href="art/${key}-f.webp" x="${a}" y="${b}" width="${c - a}" height="${d - b}"/>${[[ax, ay], [bx, by]].map(([x, y]) => `<g transform="translate(${x} ${y}) rotate(${r})">${line('M-10-1q10 8 20 0', 4.600)}</g>`).join('')}</g>`; };
const inside = (p, m, key) => { const own = m === (p.as || 'idle'), [vx, vy, vs] = [p.view[0] - p.view[2] / 2, p.view[1] - p.view[2] / 2, p.view[2]], k = vs / 210, at = (x, y, t) => `<g transform="translate(${vx + vs * x} ${vy + vs * y}) scale(${k})">${t}</g>`;
  const mark = m === 'angry' ? at(.80, .16, `<path d="M-4-14q2 10-10 10M4-14q-2 10 10 10M-4 14q2-10-10-10M4 14q-2-10 10-10" ${N} stroke="#D92B20" stroke-width="5.500" ${R}/>`) : m === 'shock' ? at(.84, .16, tear(0, -10, 1.500)) : m === 'smug' ? at(.84, .17, '<path d="M0-15q3 12 14 15-11 3-14 15-3-12-14-15 11-3 14-15z" fill="#FFF3B0" stroke="#D98A1C" stroke-width="2.400" stroke-linejoin="round"/>') : '';
  return (own ? '' : features(p, m)) + (m === 'idle' && key !== 'tai' ? shut(p, key) : '') + mark; };
// full：整個人（大廳用）；'sit'：坐在桌邊，每位同樣比例、臉在正中間；'far'：坐對面，下半身被桌子擋住，所以由上往下排、嘴巴一定露出來；不給就是頭像
export function face(id, m = 'idle', bg = true, full = false) {
  const key = P[id] ? id : 'jing', p = P[key], g = 'g' + ++uid, [x0, y0, x1, y1] = p.box, [a, b, c, d] = p.face, [cx, cy, s] = p.view, far = Math.max(375, (p.mouth[1] - y0 + 26) * 1.850), v = full === 'sit' ? [cx - 185, y1 - 375, 370, 375] : full === 'far' ? [cx - far * .492, y0 - 6, far * .984, far] : full ? [x0, y0, x1 - x0, y1 - y0] : [cx - s / 2, cy - s / 2, s, s], own = m === (p.as || 'idle');
  return `<svg viewBox="${v.join(' ')}" class="fc ${m}${own ? ' own' : ''}" data-star="${key}" aria-hidden="true">${bg ? `<defs><radialGradient id="${g}" cx=".42" cy=".34" r=".85"><stop offset="0" stop-color="${p.bg[0]}"/><stop offset="1" stop-color="${p.bg[1]}"/></radialGradient></defs><rect x="${v[0]}" y="${v[1]}" width="${v[2]}" height="${v[3]}" fill="url(#${g})"/>` : ''}${full === true ? `<ellipse cx="${(x0 + x1) / 2}" cy="${y1 - 14}" rx="${(x1 - x0) * .3}" ry="9" fill="#000" opacity=".22"/>` : ''}<g class="head"><image href="art/${key}.webp" x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"/><image class="clean" href="art/${key}-f.webp" x="${a}" y="${b}" width="${c - a}" height="${d - b}"/><g class="feat">${inside(p, m, key)}</g></g></svg>`;
}
// 換表情：圖不重載，只換五官，才不會閃一下
export function remood(box, id, m, full = false) { const s = box.querySelector('svg.fc'), key = P[id] ? id : 'jing', p = P[key]; if (s?.dataset.star !== key) { box.innerHTML = full ? face(id, m, false, full) : face(id, m); return; } s.setAttribute('class', `fc ${m}${m === (p.as || 'idle') ? ' own' : ''}`); s.querySelector('.feat').innerHTML = inside(p, m, key); }
export const COLOR = id => (P[id] || P.jing).bg;
export const ART = Object.keys(P).flatMap(k => [`art/${k}.webp`, `art/${k}-f.webp`]);
