/* 风格：民俗纸艺。米白、墨黑、靛蓝、大红、明黄、草绿的剪纸，一层层叠起来，有投影、有纸纹；底下像打了灯的皮影幕。
 * 规矩：所有东西都是剪出来的纸片，有厚度、有影子、有镂空花；一个画面以一种大色打底；动作像拉线纸偶，一顿一顿的。
 * 路径一律用绝对命令（M L C Q A Z），方便整体镜像、平移、旋转。 */
'use strict';
const C = { paper: '#EDE3CC', ink: '#17110F', indigo: '#1B2A5C', red: '#C8201A', yellow: '#F2B93B', green: '#1F6B3A', glow: '#FBE39A' };
const D2R = Math.PI / 180, r1 = n => Math.round(n * 10) / 10, P_ = (x, y) => r1(x) + ',' + r1(y);

/* ---------- 路径变换 ---------- */
const mapPath = (d, fp, fa) => d.replace(/([MLCQAZ])([^MLCQAZ]*)/g, (m, c, a) => {
  if (c === 'Z') return 'Z';
  const n = a.trim().split(/[\s,]+/).map(Number), o = [];
  if (c === 'A') { for (let i = 0; i < n.length; i += 7) { const q = fa(n.slice(i, i + 7)); o.push(`${r1(q[0])},${r1(q[1])} ${r1(q[2])} ${q[3]},${q[4]} ${P_(q[5], q[6])}`); } return 'A' + o.join(' '); }
  for (let i = 0; i < n.length; i += 2) { const q = fp(n[i], n[i + 1]); o.push(P_(q[0], q[1])); } return c + o.join(' ');
});
const mirX = d => mapPath(d, (x, y) => [-x, y], a => [a[0], a[1], -a[2], a[3], 1 - a[4], -a[5], a[6]]);
const sym = d => d + mirX(d);
const move = (d, tx = 0, ty = 0, rot = 0, s = 1) => {
  const c = Math.cos(rot * D2R), sn = Math.sin(rot * D2R), f = (x, y) => [tx + s * (x * c - y * sn), ty + s * (x * sn + y * c)];
  return mapPath(d, f, a => { const q = f(a[5], a[6]); return [a[0] * s, a[1] * s, a[2] + rot, a[3], a[4], q[0], q[1]]; });
};
const rotP = (p, c, a) => { const co = Math.cos(a * D2R), si = Math.sin(a * D2R), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * co - y * si, c[1] + x * si + y * co]; };

/* ---------- 基本形 ---------- */
const rr_ = r => r1(r) + ',' + r1(r);
const circleP = (cx, cy, r) => `M${P_(cx - r, cy)}A${rr_(r)} 0 1,0 ${P_(cx + r, cy)}A${rr_(r)} 0 1,0 ${P_(cx - r, cy)}Z`;
const ellP = (cx, cy, rx, ry, rot = 0) => { const c = Math.cos(rot * D2R), s = Math.sin(rot * D2R); return `M${P_(cx - rx * c, cy - rx * s)}A${r1(rx)},${r1(ry)} ${rot} 1,0 ${P_(cx + rx * c, cy + rx * s)}A${r1(rx)},${r1(ry)} ${rot} 1,0 ${P_(cx - rx * c, cy - rx * s)}Z`; };
const polyP = pts => 'M' + pts.map(p => P_(p[0], p[1])).join('L') + 'Z';
const rectP = (x, y, w, h) => polyP([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
/* 过点的平滑闭合曲线；点的第三项为 1 表示尖角 */
const smooth = (pts, closed = true, k = 1) => {
  const n = pts.length, T = pts.map((p, i) => {
    if (p[2] || (!closed && (i === 0 || i === n - 1))) return [0, 0];
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const m = Math.min(Math.hypot(p[0] - a[0], p[1] - a[1]), Math.hypot(b[0] - p[0], b[1] - p[1])) * k / 3;
    return [dx / l * m, dy / l * m];
  });
  let d = 'M' + P_(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) { const p = pts[i], q = pts[(i + 1) % n], tp = T[i], tq = T[(i + 1) % n]; d += 'C' + P_(p[0] + tp[0], p[1] + tp[1]) + ' ' + P_(q[0] - tq[0], q[1] - tq[1]) + ' ' + P_(q[0], q[1]); }
  return d + (closed ? 'Z' : '');
};
/* 右半边的点（从上中到下中）补成左右对称的一圈 */
const symPts = right => right.concat(right.slice().reverse().filter(p => Math.abs(p[0]) > .01).map(p => [-p[0], p[1], p[2]]));
/* 沿折线的带子：ws 为各点宽度（数组或单值），两头自动收圆；宽度为 0 的端点成尖 */
const ribbon = (pts, ws) => {
  const n = pts.length, w = i => Array.isArray(ws) ? ws[i] : ws, Lf = [], Rt = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, h = w(i) / 2;
    if (h < .01) { Lf.push([pts[i][0], pts[i][1], 1]); } else { Lf.push([pts[i][0] + nx * h, pts[i][1] + ny * h]); Rt.push([pts[i][0] - nx * h, pts[i][1] - ny * h]); }
  }
  return smooth(Lf.concat(Rt.reverse()));
};
/* 月牙：圆心 (cx,cy)、半径 r，朝 rot 方向鼓出；th 为半张角，k 越大越厚 */
const moonP = (cx, cy, r, rot, th = 62, k = 1.8) => {
  const a = [cx + r * Math.cos((rot + th) * D2R), cy + r * Math.sin((rot + th) * D2R)], b = [cx + r * Math.cos((rot - th) * D2R), cy + r * Math.sin((rot - th) * D2R)], R = r * k;
  return `M${P_(a[0], a[1])}A${rr_(r)} 0 0,0 ${P_(b[0], b[1])}A${rr_(R)} 0 0,1 ${P_(a[0], a[1])}Z`;
};
/* 柳叶：两头尖 */
const leafP = (x0, y0, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w, mx = (x0 + x1) / 2, my = (y0 + y1) / 2; return `M${P_(x0, y0)}Q${P_(mx + nx, my + ny)} ${P_(x1, y1)}Q${P_(mx - nx, my - ny)} ${P_(x0, y0)}Z`; };
/* 水滴：p0 尖、p1 圆 */
const dropP = (x0, y0, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w, mx = x0 + dx * .5, my = y0 + dy * .5; return `M${P_(x0, y0)}C${P_(mx + nx, my + ny)} ${P_(x1 + nx, y1 + ny)} ${P_(x1, y1)}C${P_(x1 - nx, y1 - ny)} ${P_(mx - nx, my - ny)} ${P_(x0, y0)}Z`; };
/* 小花：n 片水滴形花瓣加花心 */
const flowerP = (cx, cy, r, n = 6, rot = 0, r0 = .3, w = .3) => { let d = circleP(cx, cy, r * .16); for (let i = 0; i < n; i++) { const a = (rot + i * 360 / n) * D2R, c = Math.cos(a), s = Math.sin(a); d += dropP(cx + c * r * r0, cy + s * r * r0, cx + c * r, cy + s * r, r * w); } return d; };
/* 锯齿纹：沿曲线 fn(u) 排 n 个细长三角，h 为齿高（正值朝行进方向的右手边） */
const sawPath = (fn, n, h, duty = .64) => { let d = ''; for (let i = 0; i < n; i++) { const u0 = (i + (1 - duty) / 2) / n, u1 = (i + 1 - (1 - duty) / 2) / n, um = (i + .5) / n, a = fn(um - .002), b = fn(um + .002), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m = fn(um), p0 = fn(u0), p1 = fn(u1); d += polyP([p0, [m[0] - (b[1] - a[1]) / l * h, m[1] + (b[0] - a[0]) / l * h], p1]); } return d; };
const sawLine = (x0, y0, x1, y1, n, h, duty) => sawPath(u => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u], n, h, duty);
/* 圆弧上的锯齿：h 正值朝外 */
const sawArc = (cx, cy, r, a0, a1, n, h, duty) => sawPath(u => { const a = (a0 + (a1 - a0) * u) * D2R; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }, n, -h, duty);
const arcBand = (cx, cy, r0, rb, a0, a1) => { const p = (r, a) => P_(cx + r * Math.cos(a * D2R), cy + r * Math.sin(a * D2R)), lg = (a1 - a0) > 180 ? 1 : 0; return `M${p(rb, a0)}A${rr_(rb)} 0 ${lg},1 ${p(rb, a1)}L${p(r0, a1)}A${rr_(r0)} 0 ${lg},0 ${p(r0, a0)}Z`; };
/* 同心断环：n 段，段间留 gap 度的纸桥 */
const ringBands = (cx, cy, r0, rb, n, gap, rot = 0) => { let d = ''; for (let i = 0; i < n; i++) d += arcBand(cx, cy, r0, rb, rot + i * 360 / n + gap / 2, rot + (i + 1) * 360 / n - gap / 2); return d; };
const dotsArc = (cx, cy, r, n, rd, rot = 0, a0 = 0, a1 = 360) => { let d = ''; for (let i = 0; i < n; i++) { const a = (rot + a0 + (a1 - a0) * i / n) * D2R; d += circleP(cx + r * Math.cos(a), cy + r * Math.sin(a), rd); } return d; };
const dotsLine = (x0, y0, x1, y1, n, rd) => { let d = ''; for (let i = 0; i < n; i++) { const u = n === 1 ? .5 : i / (n - 1); d += circleP(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, rd); } return d; };
const pth = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${/fill-rule/.test(extra) ? '' : 'fill-rule="evenodd"'} ${extra}/>`;
const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.round(clamp(k >= 0 ? v + (255 - v) * k : v * (1 + k), 0, 255)); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
/* 空画布 SVG 容器：原点在自己的左上角，内容可以画到外面 */
const svg0 = (parent, inner, style) => { const e = spr(parent, Object.assign({ width: '2px', height: '2px' }, style || {})); e.innerHTML = `<svg xmlns="${SVGNS}" width="2" height="2" style="display:block;overflow:visible;position:absolute;left:0;top:0">${inner}</svg>`; return e; };
const at = (e, x, y, s = 1, rz = 0) => { e.style.transform = `translate(${r1(x)}px,${r1(y)}px)` + (rz ? ` rotate(${r1(rz)}deg)` : '') + (s !== 1 ? ` scale(${s})` : ''); return e; };
/* 纸片投影：一层错位的影子 */
const SHADOW = (dx = 4, dy = 6, b = 2.5, a = .38) => `drop-shadow(${dx}px ${dy}px ${b}px rgba(30,14,6,${a}))`;

/* ---------- 纸纹 ---------- */
/* mul：白底上的暗纤维、色斑、帘纹，用正片叠底盖在最上层；scr：黑底上的亮纤维，用滤色让深色纸也有纤维感 */
const paperTex = (w, h, seed, mode) => tex(w, h, (g, r) => {
  const im = g.createImageData(w, h), d = im.data, mul = mode === 'mul';
  for (let i = 0; i < d.length; i += 4) { const n = (r() + r() + r()) / 3 - .5; const v = mul ? 243 + n * 30 : 6 + n * 16; d[i] = v + (mul ? 1 : 2); d[i + 1] = v; d[i + 2] = v - (mul ? 5 : 2); d[i + 3] = 255; }
  g.putImageData(im, 0, 0);
  if (mul) {
    for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h, rad = 90 + r() * 330, gr = g.createRadialGradient(x, y, 0, x, y, rad); const a = .025 + r() * .05; gr.addColorStop(0, `rgba(112,84,48,${a})`); gr.addColorStop(1, 'rgba(112,84,48,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    g.strokeStyle = 'rgba(96,70,40,.045)'; g.lineWidth = 1; for (let y = 2; y < h; y += 5) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(w, y + .5 + (r() - .5) * 1.2); g.stroke(); }
    g.strokeStyle = 'rgba(96,70,40,.04)'; g.lineWidth = 2; for (let x = 60; x < w; x += 118) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - .5) * 6, h); g.stroke(); }
  }
  const fib = (n, len0, len1, a0, a1, w0, w1, col) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, a = r() * Math.PI * 2, l = len0 + r() * r() * (len1 - len0), bx = Math.cos(a), by = Math.sin(a), k = (r() - .5) * l * .34; g.strokeStyle = `rgba(${col},${(a0 + r() * (a1 - a0)).toFixed(3)})`; g.lineWidth = w0 + r() * (w1 - w0); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + bx * l * .5 - by * k, y + by * l * .5 + bx * k, x + bx * l, y + by * l); g.stroke(); } };
  if (mul) { fib(300, 40, 190, .05, .14, .5, 1.1, '84,58,30'); fib(2600, 4, 20, .07, .2, .5, 1.1, '84,58,30'); fib(60, 60, 200, .08, .18, .6, 1.2, '252,246,232'); }
  else { fib(300, 30, 170, .05, .13, .5, 1.1, '255,236,204'); fib(3000, 4, 18, .05, .16, .5, 1, '255,236,204'); }
}, seed);
/* 把纸纹盖到一个镜头根上 */
const paperOver = root => {
  const a = img(paperTex(W, H, 41, 'scr'), { width: W + 'px', height: H + 'px', mixBlendMode: 'screen', opacity: '.5', pointerEvents: 'none' }, root);
  const b = img(paperTex(W, H, 17, 'mul'), { width: W + 'px', height: H + 'px', mixBlendMode: 'multiply', pointerEvents: 'none' }, root);
  return [a, b];
};
/* 发光的幕布底：中心亮、边缘暗的平滑渐变 */
const setGlow = (e, hex, cx = 50, cy = 46) => { const key = hex + cx + '_' + cy; if (e._hex === key) return e; e._hex = key; e.style.background = `radial-gradient(ellipse 62% 66% at ${cx}% ${cy}%, ${shade(hex, .34)} 0%, ${shade(hex, .1)} 34%, ${hex} 62%, ${shade(hex, -.3)} 100%)`; return e; };
const glowBG = (parent, hex) => setGlow(el('div', { position: 'absolute', left: '-10%', top: '-10%', width: '120%', height: '120%' }, parent), hex);

/* ---------- 剪纸的山：一条圆润的山脊，里面顺着山势排几行锯齿 ---------- */
const ridgeFn = (seed, base, amp, per) => x => base - amp * (.55 * Math.sin(x / per + seed) + .3 * Math.sin(x / (per * .43) + seed * 2.3) + .15 * Math.sin(x / (per * .21) + seed * 5.1));
const ridgeP = (fn, x0, x1, bottom, rows = [], step = 46) => {
  const pts = [[x0, bottom, 1]]; for (let x = x0; x <= x1; x += step) pts.push([x, fn(x)]); pts.push([x1, bottom, 1]);
  let d = smooth(pts);
  for (const r of rows) d += sawPath(u => { const x = x0 + 30 + (x1 - x0 - 60) * u; return [x, fn(x) + r[0]]; }, r[1], -r[2], r[3] || .6);
  return d;
};

/* ---------- 大花布：牡丹简化成几圈圆瓣加叶片，画成可平铺的图案 ---------- */
const clothTex = (ground, pal, seed = 3) => {
  const S = 560;
  return tex(S, S, g => {
    g.fillStyle = ground; g.fillRect(0, 0, S, S);
    const fill = (d, c) => { g.fillStyle = c; g.fill(new Path2D(d), 'evenodd'); };
    const peony = (cx, cy, R, rot) => {
      for (let i = 0; i < 6; i++) { const a = (rot + 30 + i * 60) * D2R, c = Math.cos(a), s = Math.sin(a), l = i % 2 ? 1.34 : 1.6; fill(leafP(cx + c * R * .5, cy + s * R * .5, cx + c * R * l, cy + s * R * l, R * .5), pal.leaf); fill(leafP(cx + c * R * .7, cy + s * R * .7, cx + c * R * (l - .12), cy + s * R * (l - .12), R * .06), pal.vein); }
      const ring = (n, dist, rad, col, off) => { for (let i = 0; i < n; i++) { const a = (rot + off + i * 360 / n) * D2R; fill(circleP(cx + Math.cos(a) * R * dist, cy + Math.sin(a) * R * dist, R * rad + 3), pal.line); } for (let i = 0; i < n; i++) { const a = (rot + off + i * 360 / n) * D2R; fill(circleP(cx + Math.cos(a) * R * dist, cy + Math.sin(a) * R * dist, R * rad), col); } };
      ring(10, .7, .27, pal.p1, 0); ring(8, .46, .25, pal.p2, 22.5); ring(6, .22, .19, pal.p1, 0); fill(circleP(cx, cy, R * .13), pal.core); for (let i = 0; i < 6; i++) { const a = (rot + i * 60 + 30) * D2R; fill(circleP(cx + Math.cos(a) * R * .13, cy + Math.sin(a) * R * .13, R * .025), pal.line); }
    };
    const small = (cx, cy, r, rot) => { for (let i = 0; i < 5; i++) { const a = (rot + i * 72) * D2R; fill(circleP(cx + Math.cos(a) * r * .6, cy + Math.sin(a) * r * .6, r * .42), pal.core); } fill(circleP(cx, cy, r * .26), pal.p2); };
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { peony(430 + ox, 120 + oy, 62, 40); peony(120 + ox, 440 + oy, 62, -8); peony(150 + ox, 150 + oy, 112, 10); peony(420 + ox, 410 + oy, 112, -24); small(290 + ox, 300 + oy, 24, 18); small(10 + ox, 290 + oy, 22, 50); small(300 + ox, 10 + oy, 22, 70); small(540 + ox, 250 + oy, 15, 0); small(270 + ox, 530 + oy, 15, 30); }
  }, seed);
};
const CLOTH_RED = { leaf: '#1F6B3A', vein: '#F2B93B', p1: '#EDE3CC', p2: '#F0958A', line: '#8E1410', core: '#F2B93B' };
const CLOTH_GREEN = { leaf: '#0F4424', vein: '#F2B93B', p1: '#C8201A', p2: '#EDE3CC', line: '#0F4424', core: '#F2B93B' };

/* ---------- 字：像剪出来的纸片 ---------- */
/* 把一句排成一排（或竖着一列）纸片字，自动缩到 max 像素长以内。返回 {box, ch, pos, len, size}，以 (0,0) 为中心 */
const cutText = (parent, k, o) => {
  o = Object.assign({ size: 170, max: 1500, color: C.ink, weight: 700, vertical: false, shadow: [4, 5, 0, .3] }, o || {});
  const cs = chars(k), lat = cs.some(c => isLatin(c.c)); if (lat) o.vertical = false; let u = 0; const mid = cs.map(c => { if (c.gap) u += .35; const w = (o.vertical ? 1.06 : unitW(c.c) * 1.04) + (lat ? .06 : 0), m = u + w / 2; u += w; return m; });
  /* 一排放不下又太小时折成两排（英文长句常见），o.rows: 1 可以关掉 */
  let size = Math.min(o.size, o.max / Math.max(.1, u)), cutAt = -1;
  if (!o.vertical && o.rows !== 1 && cs.length > 3 && size < o.size * .62) { let best = 1e9; mid.forEach((m, i) => { if (i && Math.abs(m - u / 2) < best) { best = Math.abs(m - u / 2); cutAt = i; } }); }
  const st = cutAt > 0 ? mid[cutAt] - (unitW(cs[cutAt].c) * 1.04 + (lat ? .06 : 0)) / 2 : u, w1 = st - (cutAt > 0 && cs[cutAt].gap ? .35 : 0), w2 = u - st; if (cutAt > 0) size = Math.min(o.size * .72, o.max / Math.max(w1, w2));
  const box = spr(parent, { width: '0', height: '0' });
  const ch = lyChars(box, k, { position: 'absolute', left: '0', top: '0', lineHeight: '1.1', whiteSpace: 'pre', fontFamily: font.song, fontWeight: o.weight, fontSize: size + 'px', color: o.color }); ch.forEach(e => { e.style.marginLeft = ''; });
  return { box, ch, h: (cutAt > 0 ? 2.2 : 1.15) * size, pos: mid.map((v, i) => o.vertical ? [0, (v - u / 2) * size] : cutAt < 0 ? [(v - u / 2) * size, 0] : i < cutAt ? [(v - w1 / 2) * size, -.55 * size] : [(v - st - w2 / 2) * size, .55 * size]), o, len: u * size, size };
};
/* 逐字贴上去：到时间才出现，先大一点、歪一点、影子远一点，再落定 */
const cutLit = (T, t) => T.ch.forEach((e, i) => {
  const dt = t - e._t, on = dt >= 0, o = T.o; e.style.opacity = on ? 1 : 0; if (!on) return; const k = Math.exp(-dt * 13), sh = o.shadow;
  e.style.transform = `translate(${r1(T.pos[i][0])}px,${r1(T.pos[i][1])}px) translate(-50%,-50%) rotate(${r1((hash(i * 7.3 + T.pos.length) - .5) * 26 * k)}deg) scale(${Math.round((1 + .5 * k) * 1000) / 1000})`;
  if (sh) e.style.textShadow = `${r1(sh[0] * (1 + 3 * k))}px ${r1(sh[1] * (1 + 3 * k))}px ${sh[2]}px rgba(30,14,6,${sh[3]})`;
});
/* 翻译小字：空字符串时整个不显示；太长自动缩小 */
const subText = (parent, k, o) => {
  o = Object.assign({ size: 44, max: 900, color: C.ink }, o || {}); const s = sub(k), lat = isLatin(s || ' '), gap = lat ? .05 : .22, n = [...s].reduce((a, c) => a + (lat ? .55 : 1) + gap, 0), size = n ? Math.min(o.size, o.max / n) : o.size;
  const e = spr(parent, { fontFamily: font.song, fontWeight: 700, fontSize: r1(size) + 'px', color: o.color, letterSpacing: gap + 'em', whiteSpace: 'pre' }, s); if (!s) e.style.display = 'none'; return markSub(e, k);
};
/* 纸条：边缘略不齐的一片纸，带投影 */
const strip = (parent, w, h, color, seed = 1, sh) => {
  const wrap = spr(parent, { width: w + 'px', height: h + 'px', filter: sh || SHADOW(5, 7, 3, .36) }), r = rng(seed), pts = [], j = () => (r() * 3).toFixed(1);
  for (let i = 0; i <= 8; i++) pts.push(`${(i / 8 * w).toFixed(1)}px ${j()}px`); for (let i = 1; i <= 8; i++) pts.push(`${(w - r() * 3).toFixed(1)}px ${(i / 8 * h).toFixed(1)}px`);
  for (let i = 7; i >= 0; i--) pts.push(`${(i / 8 * w).toFixed(1)}px ${(h - r() * 3).toFixed(1)}px`); for (let i = 7; i >= 1; i--) pts.push(`${j()}px ${(i / 8 * h).toFixed(1)}px`);
  wrap._in = el('div', { position: 'absolute', left: '0', top: '0', width: w + 'px', height: h + 'px', background: color, clipPath: `polygon(${pts.join(',')})` }, wrap); return wrap;
};

/* ---------- 画面零件：剪纸 ---------- */
/* 每个部分是一片彩纸：沿边一圈断续的镂空线（留着纸桥），大块面里再剪几排小花；发光的部分透出灯光 */
const snip = (o = {}) => {
  o = Object.assign({ main: C.ink, second: C.indigo, accent: C.red, hole: C.yellow, light: C.yellow, line: C.ink }, o);
  return (role, p, i, c) => {
    const s = c.s, sh = `style="filter:${SHADOW(3 / s, 4.5 / s, 1.8 / s, .4)}"`, id = c.id;
    if (role === 'line') return { attr: `fill="none" stroke="${o.line}" stroke-width="${7 / s}" stroke-linecap="round" stroke-linejoin="round" ${sh}` };
    if (role === 'cut') return { attr: `fill="${o.cut || o.hole}"` };
    if (role === 'light') return { before: `<radialGradient id="${id}"><stop offset="0" stop-color="${shade(o.light, .5)}"/><stop offset=".6" stop-color="${o.light}"/><stop offset="1" stop-color="${shade(o.light, -.2)}"/></radialGradient>`, attr: `fill="url(#${id})" ${sh}` };
    const col = o[role], P = 84 / s, big = role === 'main', q = P / 84;
    const deco = `<clipPath id="${id}"><path d="${p.d}" clip-rule="evenodd"/></clipPath>` + (big ? `<pattern id="${id}p" width="${P}" height="${P}" patternUnits="userSpaceOnUse"><path d="${move(flowerP(0, 0, 13, 6, 0), P / 4, P / 4, 0, q)}${move(circleP(0, 0, 3.6), P * .75, P * .25, 0, q)}${move(circleP(0, 0, 3.6), P * .25, P * .75, 0, q)}${move(moonP(0, -4, 12, 90, 60, 1.8), P * .75, P * .75, 0, q)}" fill="${o.hole}" fill-rule="evenodd"/></pattern>` : '');
    return { before: deco, attr: `fill="${col}" ${sh}`, after: `<g clip-path="url(#${id})">${big ? `<path d="${p.d}" fill="url(#${id}p)" fill-rule="evenodd"/><path d="${p.d}" fill="none" stroke="${col}" stroke-width="${58 / s}" stroke-linejoin="round"/>` : ''}<path d="${p.d}" fill="none" stroke="${o.hole}" stroke-width="${23 / s}" stroke-dasharray="${46 / s} ${13 / s}" stroke-linejoin="round"/><path d="${p.d}" fill="none" stroke="${col}" stroke-width="${16 / s}" stroke-linejoin="round"/></g>` };
  };
};
const cutOut = (parent, name, o, size) => mkMotif(parent, name, snip(name === 'orange' ? Object.assign({}, o, { accent: '#E2801F' }) : o), size);   // 橘子永远是橘色：不出实心红圆
const fitM = (name, w, h) => { const M = MOTIFS[name]; return { w: M.w * Math.min(w / M.w, h / M.h) }; };
/* 纸偶的动法：半拍一顿，不是滑过去的 */
const step = (t, per = 1) => { const b = beatOf(t) / per, i = Math.floor(b); return i + ease.outBack(clamp((b - i) * 2.6)); };
/* 幕布上沿一排弧形的布帘、下沿一排花边 */
const stageTrim = (root, color = C.ink, dot = C.yellow) => { let d = rectP(-20, -20, 1960, 44), lo = rectP(-20, 1046, 1960, 60) + dotsLine(20, 1062, 1900, 1062, 72, 4); for (let i = 0; i < 27; i++) d += circleP(24 + i * 72, 24, 30); let hd = ''; for (let i = 0; i < 27; i++) hd += flowerP(24 + i * 72, 28, 15, 6, 0); const e = svg0(root, `<g style="filter:${SHADOW(3, 6, 3, .4)}">${pth(d, color, 'fill-rule="nonzero"')}${pth(lo, color)}${pth(sawLine(-20, 1046, 1940, 1046, 110, -16, .66), color)}</g>${pth(hd, dot)}`); return e; };
/* 纸屑 */
const mkScraps = (root, n, seed) => { const r = rng(seed), cols = [C.red, C.paper, C.indigo, C.yellow, C.green]; return [...Array(n)].map((_, i) => { const w = 14 + r() * 26, e = spr(root, { width: w + 'px', height: w * (.5 + r() * .7) + 'px', background: cols[i % 5], filter: SHADOW(3, 4, 1.5, .3), clipPath: i % 3 ? '' : 'polygon(0 0,100% 20%,70% 100%)' }); return { e, x: r() * W, y: r() * H, v: 60 + r() * 130, sp: (r() - .5) * 260, ph: r() * 9 }; }); };
const drawScraps = (S, t) => S.forEach(q => tf(q.e, { x: q.x + Math.sin(t * 1.4 + q.ph) * 40, y: (q.y + q.v * t) % (H + 80) - 40, rz: q.sp * t, ry: 50 * Math.sin(t * 2 + q.ph) }));
