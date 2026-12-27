/* 风格：纯图形。墨黑、骨白、电光蓝三色，一点橙；粗黑体当建筑材料用；硬边，没有阴影和渐变。
 * 规矩：一个画面最多三种颜色；字要么极大要么极小；图形只有直边和正圆；运动只有推、甩、对齐、砸到位。 */
'use strict';
const INK = '#0A0A0A', BONE = '#F2EFE6', BLUE = '#2D5BFF', ORANGE = '#FF5A1F';
MV.look = { grain: .02, vignette: 0, bars: 0, bloom: 0, sat: 1, contrast: 1, bright: 1 };
const D2R = Math.PI / 180;
/* 方块字：盒子是正方形，以中心做变换 */
const W9 = (size, color, extra) => Object.assign({ fontFamily: font.hei, fontWeight: 900, fontSize: size + 'px', lineHeight: size * 1.06 + 'px', height: size * 1.06 + 'px', textAlign: 'center', color: color || BONE }, extra || {});
const setSolid = (e, on, c, w) => { e.style.color = on ? c : 'transparent'; e.style.webkitTextStroke = on ? '0px transparent' : `${w}px ${c}`; };
/* 每拍一冲：拍点最快、拍中最慢 */
const surge = (u, k = .13) => { const i = Math.floor(u), x = u - i; return i + x + k * Math.sin(2 * Math.PI * x); };
const snapE = u => { u = clamp(u); return lerp(u, u * u * u, .72); };
/* 透视反算：机位 cam、焦距 P 下，让一个东西落在屏幕 (sx, sy)、纵深 d，算出它在世界里的位置和大小 */
const alignPos = (cam, P, sx, sy, d) => {
  const a = -cam.rx * D2R, b = -cam.ry * D2R, X = (sx - 960) * d / P, Y = (sy - 540) * d / P, Z = -d;
  const y1 = Y * Math.cos(a) - Z * Math.sin(a), z1 = Y * Math.sin(a) + Z * Math.cos(a), x2 = X * Math.cos(b) + z1 * Math.sin(b), z2 = -X * Math.sin(b) + z1 * Math.cos(b);
  return { x: cam.x + x2, y: cam.y + y1, z: cam.z + z2, ry: -cam.ry, rx: -cam.rx, s: d / P };
};
/* 零件的上色：平涂。bg 决定主色是骨白还是墨黑 */
const flat = (bg, o = {}) => (role, p, i, c) => {
  const fg = o.fg || (bg === INK || bg === BLUE ? BONE : INK), sec = o.second || (bg === BLUE ? INK : BLUE), acc = o.accent || ORANGE, lw = 9 / c.s;
  return { attr: role === 'main' ? `fill="${fg}"` : role === 'second' ? `fill="${sec}"` : role === 'accent' ? `fill="${acc}"` : role === 'light' ? `fill="${bg}" stroke="${fg}" stroke-width="${lw * .7}"` : role === 'cut' ? `fill="${bg}"` : `fill="none" stroke="${fg}" stroke-width="${lw}" stroke-linecap="butt" stroke-linejoin="miter"` };
};
/* 发光件在深色底上直接实心，免得只剩一个线框（月亮、太阳、眼白） */
const solidLight = (bg, o = {}) => { const f = flat(bg, o); return (role, p, i, c) => role === 'light' ? { attr: `fill="${o.glow || (bg === BONE ? BLUE : BONE)}"` } : f(role, p, i, c); };
/* 有主体的零件，发光处挖成底色；没有主体、光靠发光处撑着的（月亮、太阳）才涂实 */
const paintFor = (name, bg, o = {}) => {
  const ps = MOTIFS[name].parts, big = ps.some(p => p.role === 'main' && p.d.length > 60), any = ps.some(p => p.role === 'main'), acc = ps.some(p => p.role === 'accent');
  if (name === 'sun') return solidLight(bg, Object.assign({ glow: bg === ORANGE ? BONE : bg === BONE ? BLUE : ORANGE }, o));   // 白底上的太阳只用蓝色：白底加红橙实心圆像国旗
  if (name === 'clock') return solidLight(bg, Object.assign({ fg: INK }, o));                       // 表盘是亮的，指针一律墨黑
  if (name === 'letter') { const f = flat(bg, o); return (role, p, i, c) => role === 'line' ? { attr: `fill="none" stroke="${bg}" stroke-width="${10 / c.s}" stroke-linejoin="miter"` } : f(role, p, i, c); }   // 信封折线用底色刻出来
  return ((big || name === 'road' || (!any && acc)) ? flat : solidLight)(bg, o);
};
/* 一句话排成一行方块字，自动缩到 maxW 以内。返回 {spans:[{e,x,w,t}], size, len}，以 (0,0) 为中心 */
const blockRow = (parent, k, size, maxW, color, o = {}) => {
  const ls = o.ls != null ? o.ls : .02, sz = fitSize(k, size, maxW, ls), cs = chars(k); let x = 0; const out = [];
  cs.forEach(c => { if (c.gap) x += sz * .35; const w = unitW(c.c) * sz; out.push({ e: markLy(spr(parent, W9(sz, color, o.style), c.c), k), x: x + w / 2, w, t: c.t, c: c.c }); x += w + sz * ls; });
  x -= sz * ls; out.forEach(q => { q.x -= x / 2; }); return { spans: out, size: sz, len: x };
};
/* ---------- 小字对照条：左下角，全片同一个位置。翻译为空时整条不显示 ---------- */
const CAP = { x: 96, y: 1004 }; let capInk = BONE, capHalo = INK, capShow = true;
const capOn = bg => { capShow = true; capInk = bg === BONE || bg === ORANGE ? INK : BONE; capHalo = bg; };
const mkCaption = () => MV.shot({ id: 'caption', a: 0, b: 1e4, z: 100, build(root) {
  const rows = []; L.forEach((x, k) => {
    const s = sub(k); if (!s) return; const row = el('div', { position: 'absolute', left: CAP.x + 'px', top: CAP.y - 20 + 'px', height: '40px', display: 'none', alignItems: 'center', gap: '16px', whiteSpace: 'nowrap' }, root), halo = { webkitTextStroke: '6px var(--halo)', paintOrder: 'stroke fill' };
    el('div', Object.assign({ fontFamily: font.num, fontSize: '26px', lineHeight: '40px', letterSpacing: '.06em' }, halo), row, String(x.line + 1).padStart(2, '0')); el('div', { width: '34px', height: '3px', background: 'currentColor' }, row);
    el('div', Object.assign({ fontFamily: font.hei, fontWeight: 500, fontSize: '30px', lineHeight: '40px', letterSpacing: isLatin(s) ? '.03em' : '.2em' }, halo), row, s).dataset.sub = k; rows.push({ row, a: x.t0 - .06, b: phraseEnd(k) - .06 }); });
  return { root, rows }; },
draw(S, lt, p, t) { S.root.style.color = capInk; S.root.style.setProperty('--halo', capHalo); for (const r of S.rows) r.row.style.display = capShow && t >= r.a && t < r.b ? 'flex' : 'none'; } });
