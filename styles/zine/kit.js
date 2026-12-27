/* 风格：朋克复印拼贴。黑白复印件 + 一种荧光色；剪报字、撕纸、网点、胶带、手画线，全部由代码画。
 * 规矩：一个画面最多一种荧光色；所有东西每 2 帧轻轻抖一下，像翻拍出来的；纸片有硬投影，没有柔光和渐变。 */
'use strict';
const K = '#111', PW = '#EDEAE0', PINK = '#FF2E93', YEL = '#F2FF00';
const f2 = () => Math.floor(MV.f / 2);          // 每 2 帧一个「翻拍格」
const TAU = Math.PI * 2;
let _uid = 0; const uid = p => p + (++_uid);

/* ================= 一、复印纹理 ================= */
const TEX = {};
/* 碳粉颗粒：透明底上的黑点，带几条横向脏痕（叠在全片最上层，正片叠底） */
TEX.toner = tex(1024, 1024, (g, r) => {
  const N = 1024, d = g.createImageData(N, N), a = d.data, row = new Float32Array(N).fill(.016);
  for (let s = 0; s < 9; s++) { const y0 = r() * N | 0, h = 2 + (r() * r() * 46 | 0), k = .05 + r() * .2; for (let y = y0; y < y0 + h; y++) row[y & 1023] += k * (.4 + .6 * r()); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, v = r() < row[y] ? (.4 + r() * .6) : 0; a[i] = a[i + 1] = a[i + 2] = 17; a[i + 3] = v * 255; }
  g.putImageData(d, 0, 0); g.fillStyle = '#111';
  for (let i = 0; i < 420; i++) { const x = r() * N, y = r() * N, s = .7 + r() * r() * 3.4; g.globalAlpha = .55 + r() * .45; g.beginPath(); g.ellipse(x, y, s, s * (.45 + r() * .6), r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 22; i++) { const y = r() * N, x = r() * N, w = 60 + r() * 700; g.globalAlpha = .1 + r() * .3; g.fillRect(x, y, w, .7 + r() * 1.8); }
  for (let i = 0; i < 5; i++) { const x = r() * N, y = r() * N; g.globalAlpha = .5; g.lineWidth = .8 + r(); g.strokeStyle = '#111'; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 20 * r(), y + 30 * r(), x - 30 * r(), y + 50 * r(), x + 40 * (r() - .5), y + 80 * r()); g.stroke(); }   // 几根毛发/纤维
}, 51);
/* 掉粉：透明底上的纸白点和横向白痕（让黑色大面不死黑） */
TEX.drop = tex(1024, 1024, (g, r) => {
  const N = 1024, d = g.createImageData(N, N), a = d.data, row = new Float32Array(N).fill(.012);
  for (let s = 0; s < 12; s++) { const y0 = r() * N | 0, h = 1 + (r() * r() * 30 | 0), k = .03 + r() * .14; for (let y = y0; y < y0 + h; y++) row[y & 1023] += k * (.4 + .6 * r()); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, v = r() < row[y] ? (.35 + r() * .65) : 0; a[i] = 237; a[i + 1] = 234; a[i + 2] = 224; a[i + 3] = v * 255; }
  g.putImageData(d, 0, 0); g.fillStyle = PW;
  for (let i = 0; i < 240; i++) { const x = r() * N, y = r() * N, s = .7 + r() * r() * 3; g.globalAlpha = .5 + r() * .5; g.beginPath(); g.ellipse(x, y, s, s * (.5 + r() * .5), r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 16; i++) { const y = r() * N, x = r() * N, w = 100 + r() * 800; g.globalAlpha = .08 + r() * .22; g.fillRect(x, y, w, .7 + r() * 2.2); }
}, 77);
/* 边缘暗：复印机盖板没压实的那圈黑，用抖动颗粒画，不是平滑暗角 */
TEX.edge = tex(960, 540, (g, r) => {
  const w = 960, h = 540, d = g.createImageData(w, h), a = d.data;
  const nz = (x, s) => noise(x, s) * .5 + .5;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const L0 = 7 + nz(y * .013, 3) * 16 + nz(y * .11, 4) * 4, R0 = 4 + nz(y * .017, 5) * 10, T0 = 4 + nz(x * .009, 6) * 9, B0 = 6 + nz(x * .012, 7) * 14 + nz(x * .1, 8) * 3;
    const k = Math.max(1 - x / L0, 1 - (w - 1 - x) / R0, 1 - y / T0, 1 - (h - 1 - y) / B0, 0);
    const soft = Math.max(1 - x / 90, 1 - (w - 1 - x) / 70, 1 - y / 50, 1 - (h - 1 - y) / 70, 0);
    const p = Math.min(1, k * 1.5) + soft * soft * .22, i = (y * w + x) * 4;
    a[i] = a[i + 1] = a[i + 2] = 17; a[i + 3] = r() < p ? 255 : 0;
  }
  g.putImageData(d, 0, 0);
}, 5);
/* 纸面小块纹理：dust 给浅色纸（淡淡的灰点和纸纹），pin 给黑色纸（针孔和横向浅带） */
TEX.dust = tex(512, 512, (g, r) => {
  const N = 512, d = g.createImageData(N, N), a = d.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, m = (noise(x * .02 + noise(y * .03, 2) * 2, 1) * .5 + .5) * .06; a[i] = a[i + 1] = a[i + 2] = 17; a[i + 3] = (r() < .05 ? r() * .5 : m * r()) * 255; }
  g.putImageData(d, 0, 0); g.fillStyle = '#111';
  for (let i = 0; i < 70; i++) { g.globalAlpha = .25 + r() * .5; g.beginPath(); g.arc(r() * N, r() * N, .5 + r() * 1.6, 0, 7); g.fill(); }
}, 31);
TEX.pin = tex(512, 512, (g, r) => {
  const N = 512, d = g.createImageData(N, N), a = d.data, row = new Float32Array(N);
  for (let s = 0; s < 10; s++) { const y0 = r() * N | 0, h = 3 + (r() * 50 | 0), k = .02 + r() * .07; for (let y = y0; y < y0 + h; y++) row[y & 511] += k; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; a[i] = 237; a[i + 1] = 234; a[i + 2] = 224; a[i + 3] = (r() < .018 + row[y] * .5 ? .4 + r() * .6 : row[y] * r() * 1.2) * 255; }
  g.putImageData(d, 0, 0); g.fillStyle = PW;
  for (let i = 0; i < 60; i++) { g.globalAlpha = .4 + r() * .6; g.beginPath(); g.arc(r() * N, r() * N, .5 + r() * 1.8, 0, 7); g.fill(); }
}, 32);
const isDark = c => c === K || c === '#000' || c === '#111111';
const paperBg = c => ({ backgroundColor: c, backgroundImage: `url(${isDark(c) ? TEX.pin : TEX.dust})`, backgroundSize: '512px 512px' });

/* 全片最上层的复印层：边缘暗（固定）+ 掉粉 + 碳粉（每 2 帧换偏移） */
const OV = (() => {
  const st = MV.stage, mk = s => el('div', Object.assign({ position: 'absolute', pointerEvents: 'none' }, s), st);
  const drop = mk({ inset: '0', backgroundImage: `url(${TEX.drop})`, opacity: '.8' });
  const toner = mk({ inset: '0', backgroundImage: `url(${TEX.toner})`, mixBlendMode: 'multiply' });
  const edge = mk({ inset: '0', backgroundImage: `url(${TEX.edge})`, backgroundSize: '100% 100%', imageRendering: 'pixelated' });
  const band = mk({ left: '0', width: '100%', height: '10px', background: K, opacity: '0' });   // 偶尔扫过一条横向脏带
  return { drop, toner, edge, band };
})();
MV.look = { grain: .05, vignette: .12, bars: 0, bloom: 0, sat: 1, contrast: 1.06, bright: 1 };
/* 翻拍抖动：每 2 帧换一个位置和极小的角度；复印层偏移同步换 */
const copyJitter = (amp = 1) => {
  const n = f2();
  MV.post.zoom *= 1.022; MV.post.shakeX += (hash(n * 3.17) - .5) * 9 * amp; MV.post.shakeY += (hash(n * 7.31 + 2) - .5) * 7 * amp; MV.post.rot += (hash(n * 11.3 + 5) - .5) * .42 * amp;
  OV.toner.style.backgroundPosition = `${Math.floor(hash(n * 1.7) * 1024)}px ${Math.floor(hash(n * 3.1 + 9) * 1024)}px`;
  OV.drop.style.backgroundPosition = `${Math.floor(hash(n * 2.9 + 4) * 1024)}px ${Math.floor(hash(n * 5.3 + 1) * 1024)}px`;
  const b = hash(n * 13.7 + 3); OV.band.style.opacity = b > .86 ? .1 + hash(n) * .25 : 0; OV.band.style.top = Math.floor(hash(n * 4.1) * 1080) + 'px'; OV.band.style.height = (2 + hash(n * 9.9) * 14) + 'px';
};

/* ================= 二、撕纸边 ================= */
/* 不规则纸边。e=[上,右,下,左] 每边毛边幅度（0 = 剪刀边，只是略歪）；返回外轮廓 outer 和露白芯后的内轮廓 inner */
const tornShape = (w, h, seed, e = [0, 0, 0, 0], step = 18, rim = 0, cut = 0) => {
  const r = rng(seed * 7919 + 13), outer = [], inner = [];
  const c = cut ? [[r() * cut, r() * cut], [w - r() * cut, r() * cut], [w - r() * cut, h - r() * cut], [r() * cut, h - r() * cut]] : [[0, 0], [w, 0], [w, h], [0, h]];
  const nrm = [[0, 1], [-1, 0], [0, -1], [1, 0]];
  for (let s = 0; s < 4; s++) {
    const [x0, y0] = c[s], [x1, y1] = c[(s + 1) % 4], [nx, ny] = nrm[s], amp = e[s], len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len;
    const n = amp > 0 ? Math.max(2, Math.round(len / step)) : 1; let drift = 0;
    for (let i = 0; i < n; i++) {
      let off = 0, al = 0;
      if (amp > 0 && i > 0) { drift = drift * .62 + (r() - .5) * amp * .9; off = Math.abs(drift) + r() * amp * .45 + (r() < .07 ? r() * amp * 1.7 : 0); al = (r() - .5) * step * .55; }
      const u = i / n, px = x0 + (x1 - x0) * u + ux * al + nx * off, py = y0 + (y1 - y0) * u + uy * al + ny * off;
      outer.push([px, py]); const ri = amp > 0 ? rim * (.25 + r() * 1.1) : 0; inner.push([px + nx * ri, py + ny * ri]);
    }
  }
  return { outer, inner };
};
const poly = pts => 'polygon(' + pts.map(p => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px').join(',') + ')';
/* 一张纸片：硬投影 + 毛边（rim>0 时撕口露白芯）。返回 spr 元素，子内容加到 .face 上（会被纸边裁切） */
const paper = (parent, w, h, o = {}) => {
  const bg = o.bg || PW, sh = tornShape(w, h, o.seed || 1, o.e || [0, 0, 0, 0], o.step || 18, o.rim || 0, o.cut || 0);
  const wrap = spr(parent, { width: w + 'px', height: h + 'px' }), full = { position: 'absolute', left: '0', top: '0', width: w + 'px', height: h + 'px' };
  if (o.shadow !== 0) wrap.shadow = el('div', Object.assign({}, full, { left: (o.sx != null ? o.sx : 7) + 'px', top: (o.sy != null ? o.sy : 9) + 'px', background: o.shadowColor || K, clipPath: poly(sh.outer) }), wrap);
  if (o.rim) { const base = el('div', Object.assign({}, full, paperBg(PW), { clipPath: poly(sh.outer) }), wrap); wrap.face = el('div', Object.assign({}, full, paperBg(bg), { clipPath: poly(sh.inner) }), base); }
  else wrap.face = el('div', Object.assign({}, full, paperBg(bg), { clipPath: poly(sh.outer) }), wrap);
  wrap.w = w; wrap.h = h; return wrap;
};
/* 任意轮廓的撕纸（山形、撕开的两半）：pts 为轮廓点，torn(i) 说明第 i 段是不是撕口 */
const roughen = (pts, seed, amp, step, isTorn) => {
  const r = rng(seed * 331 + 7), out = [];
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length], len = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
    out.push([x0, y0]); if (isTorn && !isTorn(i)) continue;
    const n = Math.max(1, Math.round(len / step)); let drift = 0;
    for (let j = 1; j < n; j++) { drift = drift * .6 + (r() - .5) * amp; const off = drift + (r() - .5) * amp * .5, u = j / n + (r() - .5) * .4 / n; out.push([x0 + (x1 - x0) * u + nx * off, y0 + (y1 - y0) * u + ny * off]); }
  }
  return out;
};
/* 把轮廓往里缩一点（做白芯）：简单按重心收缩加随机 */
const shrink = (pts, d, seed) => { const r = rng(seed + 99); let cx = 0, cy = 0; pts.forEach(p => { cx += p[0]; cy += p[1]; }); cx /= pts.length; cy /= pts.length; return pts.map(p => { const l = Math.hypot(p[0] - cx, p[1] - cy) || 1, k = d * (.3 + r() * 1.1); return [p[0] - (p[0] - cx) / l * k, p[1] - (p[1] - cy) / l * k]; }); };

/* ================= 三、网点 ================= */
const dotR = (P, v) => Math.min(P * .53, P * Math.sqrt(Math.max(0, v) / TAU));   // 错位网格里，黑度 v 对应的网点半径
/* CSS 平铺网点（均匀一档灰）：返回 background 样式 */
const dotBg = (P, v, color = K) => { const r = dotR(P, v), g = `radial-gradient(circle at center, ${color} ${r.toFixed(2)}px, transparent ${(r + .7).toFixed(2)}px)`; return { backgroundImage: `${g}, ${g}`, backgroundSize: `${P}px ${P}px`, backgroundPosition: `0 0, ${P / 2}px ${P / 2}px` }; };
/* 随明暗变大小的网点：fn(x,y) 返回黑度 0~1.6（>0.8 网点粘连，>1.4 接近实黑），返回一条 path 的 d */
const htD = (w, h, P, fn, x0 = 0, y0 = 0) => {
  let d = ''; const hp = P / 2, rows = Math.ceil(h / hp) + 1;
  for (let j = 0; j < rows; j++) { const y = y0 + j * hp; for (let x = x0 + ((j & 1) ? hp : 0); x <= x0 + w + hp; x += P) { const r = dotR(P, fn(x, y)); if (r < .35) continue; const R = r.toFixed(1); d += `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${R} ${R} 0 1 0 ${(2 * r).toFixed(1)} 0a${R} ${R} 0 1 0 ${(-2 * r).toFixed(1)} 0`; } }
  return d;
};
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* —— 爆炸形对话框：不规则锯齿边的一块纸（不是从中心射出的条纹） —— */
const burstPts = (rx, ry, seed, n = 13) => { const r = rng(seed * 97 + 3), pts = []; for (let i = 0; i < n * 2; i++) { const a = (i + (r() - .5) * .5) / (n * 2) * TAU, k = i % 2 ? .6 + r() * .1 : .86 + r() * .3; pts.push([rx + Math.cos(a) * rx * k * .84, ry + Math.sin(a) * ry * k * .84]); } return pts; };
const ptsD = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';

/* ================= 四、剪报字 ================= */
const JF = [{ ff: font.dela, fw: 400, k: .9 }, { ff: font.hei, fw: 900, k: .94 }, { ff: font.song, fw: 700, k: .98 }, { ff: font.song, fw: 700, k: 1 }, { ff: font.hei, fw: 900, k: .94 }, { ff: font.dela, fw: 400, k: .9 }];
/* 把第 k 句拆成一张张剪报字（文字从歌词数据取，英文一个词一张）。o.size 基准字号；o.fluo 本画面的荧光色（可不给）；o.seed 定种子。
 * 返回纸片数组：chip.t 演唱时间，chip.w/h 尺寸；用 layRow 排位，drawChips 逐帧贴上去 */
const ransom = (parent, k, o = {}) => {
  const r = rng((o.seed || 1) * 131 + k * 17), size = o.size || 160; let pf = -1, ps = -1;
  return chars(k).map((q, j) => {
    const c = q.c, lat = isLatin(c), kana = isKana(c), s = size * (kana ? .68 + r() * .2 : .94 + r() * (lat ? .1 : .3));
    let fi; do fi = Math.floor(r() * JF.length); while (fi === pf);
    let st; do { st = Math.floor(r() * 6); if (st === 2 && !o.fluo) st = 0; } while (st === ps && r() < .85); ps = st;
    if (st === 3 && fi > 1 && fi < 4) fi = fi - 2; pf = fi; const F = JF[fi];
    const w = Math.round(lat ? s * (unitW(c) * (F.ff === font.dela ? 1.22 : 1.08) + .34) : s * (kana ? .96 : 1.06) + r() * s * .1), h = Math.round(s * (1.12 + r() * .12));
    const bg = (st === 1 || st === 5) ? K : st === 2 ? o.fluo : PW, fg = (st === 1 || st === 5) ? PW : K;
    const e = [0, 0, 0, 0]; if (r() < .45) e[Math.floor(r() * 4)] = 3 + r() * 4;
    const p = paper(parent, w, h, { bg, seed: (o.seed || 1) * 50 + k * 10 + j, e, step: 9, rim: 0, cut: s * .07, sx: 5, sy: 6, shadowColor: o.shadowColor });
    if (st === 3) el('div', Object.assign({ position: 'absolute', inset: '0' }, dotBg(Math.max(7, s * .065), .17)), p.face);
    if (st === 4) el('div', { position: 'absolute', inset: Math.round(s * .07) + 'px', border: Math.max(3, Math.round(s * .035)) + 'px solid ' + K }, p.face);
    if (st === 5) el('div', { position: 'absolute', inset: '0', backgroundImage: `url(${TEX.drop})`, backgroundPosition: `${Math.floor(r() * 900)}px ${Math.floor(r() * 900)}px`, opacity: '.9' }, p.face);
    el('span', { position: 'absolute', left: '0', top: '0', width: w + 'px', height: h + 'px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.ff, fontWeight: F.fw, fontSize: Math.round(s * F.k) + 'px', lineHeight: '1', color: fg, whiteSpace: 'pre' }, p.face, c).dataset.ly = k;
    Object.assign(p, { t: q.t, c, j, gap: !!q.gap && !lat, kana, rz0: (r() - .5) * (lat ? 6 : 13), dy0: (r() - .5) * s * .12, sd: r() * 1000 });
    p.style.opacity = 0; return p;
  });
};
/* 一句剪报字排成一块：太长就折成两行、三行，整块缩到 maxW × maxH 里。(x,y) 是整块的中心（或左边中点，align:0） */
const chipBlock = (parent, k, o = {}) => {
  const cs = ransom(parent, k, o), total = cs.reduce((a, c) => a + c.w, 0), maxW = o.maxW || 1500, maxH = o.maxH || 560, size = o.size || 200; let best = null;
  for (let n = 1; n <= Math.min(4, cs.length); n++) { const lh = size * 1.32, s = Math.min(1, maxW / (total / n * 1.06), maxH / (lh * n)); if (!best || s > best.s * 1.12) best = { n, s, lh }; }
  const rows = [[]]; let acc = 0; cs.forEach(c => { if (acc + c.w * .5 > total / best.n * rows.length && rows.length < best.n && rows[rows.length - 1].length) rows.push([]); rows[rows.length - 1].push(c); acc += c.w; });
  const widest = Math.max(...rows.map(r => r.reduce((a, c) => a + c.w * (c.gap ? 1.4 : 1), 0))), s = Math.min(best.s, maxW / widest), a = (o.ang || 0) * Math.PI / 180;
  rows.forEach((r, i) => { const d = (i - (rows.length - 1) / 2) * best.lh * s; layRow(r, o.x - Math.sin(a) * d, o.y + Math.cos(a) * d, { ang: o.ang, s, align: o.align != null ? o.align : .5, rot: o.rot }); });
  cs.h = rows.length * best.lh * s; cs.s = s; return cs;
};
/* 排成一行：从 (x,y) 起沿 ang 度方向排，纸片之间略微压叠；返回总长。align: 0 左起 / .5 居中 / 1 右止 */
const layRow = (chips, x, y, o = {}) => {
  const ang = (o.ang || 0) * Math.PI / 180, sc = o.s || 1, ov = o.overlap != null ? o.overlap : .06, gapW = (o.gapW != null ? o.gapW : .45);
  let len = 0; const pos = [];
  chips.forEach((c, i) => { if (c.gap) len += c.w * gapW * sc; pos.push(len + c.w * sc / 2); len += c.w * sc * (1 - ov); });
  len += chips.length ? chips[chips.length - 1].w * sc * ov : 0;
  const x0 = x - len * (o.align || 0) * Math.cos(ang), y0 = y - len * (o.align || 0) * Math.sin(ang);
  chips.forEach((c, i) => { c.x = x0 + pos[i] * Math.cos(ang) - c.dy0 * sc * Math.sin(ang); c.y = y0 + pos[i] * Math.sin(ang) + c.dy0 * sc * Math.cos(ang); c.rz = (o.ang || 0) + c.rz0 * (o.rot != null ? o.rot : 1); c.s = sc; });
  return len;
};
/* 逐帧：到演唱时间砸上去（放大回落、角度甩一下），之后每 2 帧轻轻抖。o.wob 抖动幅度；o.all 为真则不等时间全部显示 */
const drawChips = (chips, t, o = {}) => {
  const n = f2(), wob = o.wob != null ? o.wob : 1;
  chips.forEach(c => {
    const t0 = o.all ? -9 : c.t, on = t >= t0 - 1e-3; c.style.opacity = on ? 1 : 0; if (!on) return;
    const k = Math.exp(-(t - t0) * 15), j = (hash(c.sd + n * 1.37) - .5);
    tf(c, { x: c.x + (o.dx || 0) + j * 3 * wob, y: c.y + (o.dy || 0) + (hash(c.sd * 2 + n * 2.11) - .5) * 3 * wob, rz: c.rz + j * 1.6 * wob + k * (c.rz0 > 0 ? 16 : -16), s: (c.s || 1) * (1 + k * 1.1) * (o.s || 1) });
  });
};
/* 翻译小字：一条打字带。空字符串时不出条；字多时自动缩字号，宽度不超过 o.maxW。dark=黑底白字 */
const subStrip = (parent, k, o = {}) => {
  const s = sub(k); if (!s) { const d = spr(parent, { display: 'none' }); d.empty = true; d.w = d.h = 0; d.t = 1e9; return d; }
  const lat = isLatin(s), sp = lat ? .04 : .2, n = [...s].reduce((a, c) => a + (lat ? .56 : 1) + sp, 0), size = Math.max(24, Math.min(o.size || 50, Math.floor((o.maxW || 900) / (n + 1)))), w = Math.round(n * size + size * 1.0), h = Math.round(size * 1.62), dark = o.dark !== false;
  const p = paper(parent, w, h, { bg: o.bg || (dark ? K : PW), seed: (o.seed || 3) + k * 7, e: [0, 5, 0, 5], step: 8, cut: 4, sx: 5, sy: 6, rim: dark ? 3 : 0 });
  el('span', { position: 'absolute', left: '0', top: '0', width: w + 'px', height: h + 'px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: font.hei, fontWeight: 900, fontSize: size + 'px', letterSpacing: sp + 'em', textIndent: sp + 'em', color: dark ? PW : K, whiteSpace: 'pre' }, p.face, s).dataset.sub = k;
  p.t = L[k].t0; p.sd = (o.seed || 3) * 13 + k; p.style.opacity = 0; return p;
};
/* 对照条贴上去：到时间啪地出现，之后每 2 帧微抖。ax：0 = (x,y) 是条的左端，.5 居中，1 右端（字数变了也不会出界） */
const slap = (p, t, x, y, rz = 0, ax = .5, s = 1) => { if (p.empty) return; const on = t >= p.t - 1e-3; p.style.opacity = on ? 1 : 0; if (!on) return; const k = Math.exp(-(t - p.t) * 16), n = f2(), j = hash(p.sd + n * 1.9) - .5; tf(p, { x: x + j * 2.5, y: y + (hash(p.sd + n * 3.3) - .5) * 2.5, rz: rz + j * 1.1 - k * 5, s: s * (1 + k * .35), ax }); };
const hideAll = a => a.forEach(c => { c.style.opacity = 0; });

/* ================= 五、刮痕、叉号、手画线 ================= */
/* 干笔触：一头钝一头尖、边缘毛，返回闭合 path */
const brushD = (x0, y0, x1, y1, w, r, n = 8) => {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, A = [], Bq = [];
  for (let i = 0; i <= n; i++) { const u = i / n, prof = (u < .1 ? .55 + u * 4.5 : 1 - .82 * Math.pow((u - .1) / .9, 2.2)) * (.8 + r() * .4), wob = (r() - .5) * w * .22, px = x0 + dx * u + nx * wob, py = y0 + dy * u + ny * wob, hw = w / 2 * prof; A.push([px + nx * hw, py + ny * hw]); Bq.push([px - nx * hw * (.7 + r() * .5), py - ny * hw * (.7 + r() * .5)]); }
  return ptsD(A.concat(Bq.reverse()));
};
/* 叉号：两笔，每笔再补一道细的；seed 跟帧号走就会抖 */
const crossD = (cx, cy, s, w, seed) => {
  const r = rng(seed), j = () => (r() - .5) * s * .14; let d = '';
  d += brushD(cx - s + j(), cy - s + j(), cx + s + j(), cy + s + j(), w, r) + brushD(cx - s * .8 + j(), cy - s * .95 + j(), cx + s * .9 + j(), cy + s * .8 + j(), w * .35, r);
  d += brushD(cx + s + j(), cy - s + j(), cx - s + j(), cy + s + j(), w, r) + brushD(cx + s * .9 + j(), cy - s * .75 + j(), cx - s * .85 + j(), cy + s * .95 + j(), w * .3, r);
  return d;
};
/* 细刮痕：n 条带折点的线（stroke 用），主要走竖向，像刮在胶片上 */
const scratchD = (seed, n, o = {}) => {
  const r = rng(seed); let d = '';
  for (let i = 0; i < n; i++) { let x = (o.x0 || 0) + r() * (o.w || W), y = (o.y0 || 0) + r() * (o.h || H) * .7; const len = 80 + r() * r() * (o.len || 700), a = (o.ang != null ? o.ang : 90) * Math.PI / 180 + (r() - .5) * (o.spread != null ? o.spread : .5), seg = 3 + Math.floor(r() * 4); d += `M${x.toFixed(0)} ${y.toFixed(0)}`; for (let s = 0; s < seg; s++) { x += Math.cos(a) * len / seg + (r() - .5) * 14; y += Math.sin(a) * len / seg + (r() - .5) * 14; d += `L${x.toFixed(0)} ${y.toFixed(0)}`; } }
  return d;
};
/* 乱涂：来回的折线（像圆珠笔涂黑一块） */
const scribbleD = (x, y, w, h, n, seed) => { const r = rng(seed); let d = `M${x} ${y + r() * h}`; for (let i = 1; i <= n; i++) { const u = i / n; d += `L${(x + u * w + (r() - .5) * w * .08).toFixed(0)} ${(y + (i % 2 ? r() * h * .25 : h - r() * h * .25)).toFixed(0)}`; } return d; };
/* 手画圈：半径抖、收笔过头；prog 0~1 画出进度 */
const loopD = (cx, cy, rx, ry, seed, prog = 1, turns = 1.12) => {
  const r = rng(seed), N = 44, a0 = -2.2 + (r() - .5) * .3, m = Math.max(2, Math.round(N * turns * clamp(prog))); let d = ''; const ph = r() * 9, w1 = .06 + r() * .04;
  for (let i = 0; i <= m; i++) { const u = i / N, a = a0 + u * TAU, k = 1 + Math.sin(a * 2 + ph) * w1 + (r() - .5) * .025 - u * .05; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rx * k).toFixed(1) + ' ' + (cy + Math.sin(a) * ry * k).toFixed(1); }
  return d;
};
/* 手画箭头：一条抖的线加两笔箭头 */
const arrowD = (x0, y0, x1, y1, seed, head = 46) => {
  const r = rng(seed), dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), a = Math.atan2(dy, dx), nx = -dy / len, ny = dx / len, bow = (r() - .5) * len * .16; let d = '';
  for (let i = 0; i <= 8; i++) { const u = i / 8, b = Math.sin(u * Math.PI) * bow + (r() - .5) * 5; d += (i ? 'L' : 'M') + (x0 + dx * u + nx * b).toFixed(1) + ' ' + (y0 + dy * u + ny * b).toFixed(1); }
  const h = (da) => `M${(x1 - Math.cos(a + da) * head * (.8 + r() * .4)).toFixed(1)} ${(y1 - Math.sin(a + da) * head * (.8 + r() * .4)).toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`;
  return d + h(.5) + h(-.55);
};
/* 满屏的画线层：返回 { el, path(样式) → <path> }，每帧只改 d，不重建节点 */
const inkLayer = (parent, w = W, h = H) => {
  const e = el('div', { position: 'absolute', left: '0', top: '0', width: w + 'px', height: h + 'px', pointerEvents: 'none' }, parent);
  e.innerHTML = `<svg xmlns="${SVGNS}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="display:block;overflow:visible"></svg>`; const s = e.firstChild;
  const path = (attr) => { const p = document.createElementNS(SVGNS, 'path'); for (const k in attr) p.setAttribute(k, attr[k]); s.appendChild(p); return p; };
  return { el: e, svg: s, path, fillPath: c => path({ fill: c || K }), linePath: (c, w, extra) => path(Object.assign({ fill: 'none', stroke: c || K, 'stroke-width': w || 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, extra || {})) };
};
/* 每个镜头都叠一层的胶片刮痕：一组纸白、一组黑，每 2 帧重画 */
const scratchFx = parent => { const ink = inkLayer(parent), a = ink.linePath(PW, 2.2), b = ink.linePath(K, 2.2); return (amt = 1, seedOff = 0) => { const n = f2() + seedOff * 1000; a.setAttribute('d', amt > 0 ? scratchD(n * 3 + 1, Math.round((1 + hash(n) * 3) * amt)) : ''); b.setAttribute('d', amt > 0 ? scratchD(n * 5 + 2, Math.round((1 + hash(n + .5) * 2) * amt)) : ''); }; };

/* ================= 六、胶带、订书钉、小字块、对位标记 ================= */
const tape = (parent, w, h, o = {}) => {
  const r = rng((o.seed || 1) * 53), z = 7, pts = [], nz = Math.max(3, Math.round(h / z));
  for (let i = 0; i <= nz; i++) pts.push([(i % 2 ? z * .7 : 0) + r() * 1.5, h * i / nz]);
  for (let i = nz; i >= 0; i--) pts.push([w - (i % 2 ? 0 : z * .7) - r() * 1.5, h * i / nz]);
  const e = spr(parent, Object.assign({ width: w + 'px', height: h + 'px', clipPath: poly(pts), background: o.color || 'rgba(17,17,17,.2)', backgroundImage: `linear-gradient(180deg, rgba(17,17,17,.3) 0, transparent 9%, transparent 88%, rgba(17,17,17,.32) 100%), url(${TEX.dust})`, backgroundSize: '100% 100%, 512px 512px' }, o.style || {}));
  return e;
};
const staple = (parent, len = 46, color = K) => { const e = spr(parent, { width: len + 'px', height: '14px' }); e.innerHTML = `<div style="position:absolute;left:2px;top:6px;width:${len}px;height:6px;background:rgba(0,0,0,.35)"></div><div style="position:absolute;left:0;top:3px;width:${len}px;height:6px;border-radius:2px;background:${color}"></div><div style="position:absolute;left:0;top:1px;width:5px;height:10px;border-radius:2px;background:${color}"></div><div style="position:absolute;right:0;top:1px;width:5px;height:10px;border-radius:2px;background:${color}"></div>`; return e; };
/* 小字块：只当灰度纹理用。src 是歌词数据里的字串（重复排）或数字 */
const tiny = (parent, src, w, lines, o = {}) => {
  const size = o.size || 15, e = spr(parent, { width: w + 'px', height: Math.round(lines * size * 1.45) + 'px', overflow: 'hidden', whiteSpace: 'normal', wordBreak: 'break-all', fontFamily: o.ff || font.song, fontWeight: o.fw || 700, fontSize: size + 'px', lineHeight: '1.45', letterSpacing: o.ls || '.08em', color: o.color || K, textAlign: 'justify' });
  e.textContent = src.repeat(Math.ceil(w / size * lines / Math.max(1, [...src].length)) * 2 + 1);
  return e;
};
/* 数字纹理串：定种子的伪随机数字（不成句） */
const digits = (seed, n) => { const r = rng(seed); let s = ''; for (let i = 0; i < n; i++) s += (i % 5 === 4 ? ' ' : '') + Math.floor(r() * 10); return s; };
/* 对位十字（印刷套准标记）：一个圈加十字 */
const regMark = (parent, s = 46, color = K) => svg(parent, s, s, `<circle cx="${s / 2}" cy="${s / 2}" r="${s * .28}" fill="none" stroke="${color}" stroke-width="2.5"/><path d="M0 ${s / 2}H${s}M${s / 2} 0V${s}" stroke="${color}" stroke-width="2.5"/>`);
/* 一排大圆点 */
const dotRow = (parent, n, d, gap, color = K) => { const e = spr(parent, { width: (n * d + (n - 1) * gap) + 'px', height: d + 'px' }); for (let i = 0; i < n; i++) el('div', { position: 'absolute', left: i * (d + gap) + 'px', top: '0', width: d + 'px', height: d + 'px', borderRadius: '50%', background: color }, e); return e; };

/* ================= 七、画面零件：剪下来的复印件 ================= */
/* 主体铺网点（上浅下深）、粗描边，外面一圈剪刀留的白边，再压一层硬投影；点睛的部分用本画面的荧光色 */
const xerox = (fluo, dark) => (role, p, i, c) => {
  const lw = 7 / c.s, P = 13 / c.s, line = `stroke="${K}" stroke-width="${lw}" stroke-linejoin="round" stroke-linecap="round"`;
  if (role === 'line') return { attr: `fill="none" ${line}` };
  if (role === 'accent') return { attr: `fill="${fluo || PW}" ${line}` };
  if (role === 'light') return { attr: `fill="${PW}" ${line}` };
  if (role === 'second') return { attr: `fill="${K}" ${line}` };
  if (role === 'cut') return { attr: `fill="${K}"` };
  const id = c.id, fn = (x, y) => .1 + sm(c.m.h * .15, c.m.h, y) * .62 + sm(c.m.w * .55, c.m.w, x) * .22;
  return { before: `<clipPath id="${id}"><path d="${p.d}" clip-rule="evenodd"/></clipPath><path d="${p.d}" fill="${PW}" fill-rule="evenodd"/><path d="${htD(c.m.w, c.m.h, P, fn)}" fill="${K}" clip-path="url(#${id})"/>`, attr: `fill="none" ${line}` };
};
const xcopy = (parent, name, o = {}) => { const m = MOTIFS[name], s = o.w ? o.w / m.w : o.h / m.h, e = 34 / s; return mkMotif(parent, name, xerox(o.fluo), Object.assign({ edges: o.edge === 0 ? [] : [{ attr: `fill="${K}" stroke="${K}" stroke-width="${e}" stroke-linejoin="round"`, dx: 10 / s, dy: 12 / s }, { attr: `fill="${PW}" stroke="${PW}" stroke-width="${e}" stroke-linejoin="round"` }] }, o)); };
/* 换镜头、换句的那一下：往里冲一点再弹回来 */
const cutHit = (t, t0, a = 20) => { const h = hit(t, t0, 16); MV.post.zoom *= 1 + h * a * .0022; impact(t, h, a * .5); };
