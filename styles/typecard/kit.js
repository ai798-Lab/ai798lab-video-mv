/* 风格：字卡闪切。纸白、墨黑、朱红三种颜色，细线稿，宋体大字，2.39 宽银幕遮幅。
 * 规矩：画面正中 x = 960 是一条轴线，大字、光缝、片名都立在这条线上；右侧 x 1480~1810 永远留给竖排歌词；
 *       留白是主角，一个画面只讲一件事；朱红只在要紧的地方出现。 */
'use strict';
const P = '#F4F1EA', K = '#0E0E10', R = '#C8161D';
const pa = a => `rgba(244,241,234,${a})`, ka = a => `rgba(14,14,16,${a})`;
const AX = 960, CY = 540, STAGE = 780;               // STAGE：左边画面区（避开歌词栏）的视觉中心
MV.look = { grain: .12, vignette: .18, bars: 138, bloom: 0, sat: 1, contrast: 1, bright: 1 };
const G = { ink: K, show: 1 };                       // 每个镜头写：歌词栏现在用什么墨色、要不要显示
const layer = (parent, bg) => fullLayer(parent, bg);
const vt = (parent, html, st) => spr(parent, Object.assign({ writingMode: 'vertical-rl', fontFamily: font.song, fontWeight: 400, whiteSpace: 'pre' }, st || {}), html);
const on = (e, v) => { const d = v ? '' : 'none'; if (e.style.display !== d) e.style.display = d; };
/* 大字：汉字按字号，英文词自动缩到 maxW 以内 */
const glyph = (parent, c, size, color, st) => spr(parent, Object.assign({ fontFamily: font.song, fontWeight: 400, fontSize: Math.min(size, 1180 / unitW(c)) + 'px', lineHeight: '1.1', color, whiteSpace: 'pre' }, st || {}), c);
/* 闪切时轮着换的四种字面 */
const FACES = [{ fontFamily: font.song, fontWeight: 700 }, { fontFamily: font.song, fontWeight: 400 }, { fontFamily: font.hei, fontWeight: 900 }, { fontFamily: font.song, fontWeight: 700, fontStyle: 'normal', transform: '' }];
const seam = (deg, a, gap) => `repeating-linear-gradient(${deg}deg, ${pa(a)} 0 2px, transparent 2px ${gap}px)`;
/* 零件画成制图用的细线稿：线会自己一笔笔画出来，画完再上墨。draw(e, 0~1) 控制画到哪儿 */
const plot = bg => (role, p, i, c) => {
  const ink = bg === P ? K : P, lw = (role === 'main' ? 3 : 2.2) / c.s, dash = `pathLength="1" stroke-dasharray="1 1.02" style="stroke-dashoffset:var(--d,0);fill-opacity:var(--o,1)"`, st = `stroke="${ink}" stroke-width="${lw}" stroke-linejoin="round" ${dash}`;
  if (role === 'line') return { attr: `fill="none" ${st}` };
  /* 朱红的大圆面改成排线：白底上不出实心红圆 */
  if (role === 'accent' && /A(\d+)/.test(p.d) && +p.d.match(/A(\d+)/)[1] * c.s > 40) { const g = 9 / c.s, col = bg === R ? P : R; return { before: `<pattern id="${c.id}" width="${g}" height="${g}" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><path d="M0 ${g / 2}H${g}" stroke="${col}" stroke-width="${g * .3}"/></pattern><path d="${p.d}" fill="${bg}"/>`, attr: `fill="url(#${c.id})" stroke="${col}" stroke-width="${lw * 1.3}" ${dash}` }; }
  if (role === 'accent') return { attr: `fill="${bg === R ? P : R}" stroke="${bg === R ? P : R}" stroke-width="${lw}" ${dash}` };
  if (role === 'second') return { attr: `fill="${ink}" ${st}` };
  if (role === 'cut') return { attr: `fill="${bg}" ${st}` };
  return { before: `<path d="${p.d}" fill="${bg}" fill-rule="evenodd"/>`, attr: `fill="none" ${st}` };
};
const lineArt = (parent, name, bg, o) => { const m = mkMotif(parent, name, plot(bg), o); m.draw = q => { m.e.style.setProperty('--d', (1 - clamp(q)).toFixed(3)); m.e.style.setProperty('--o', clamp(q * 3 - 2).toFixed(3)); }; return m; };
const fitM = (name, w, h) => { const M = MOTIFS[name]; return { w: M.w * Math.min(w / M.w, h / M.h) }; };

/* ---------- 歌词栏：一行歌词的短句从右往左竖排，翻译贴在每句左边；换卡时不动，只跟着底色换墨色 ---------- */
const LY = { xA: 1768, step: 190, dz: 62, y: 200, fs: 52, ls: .5, zs: 28, maxH: 640 };
const mkLyrics = () => {
  MV.shot({ id: 'reset', a: 0, b: 1e4, z: -99, build() { return {}; }, draw() { G.ink = K; G.show = 1; } });
  MV.shot({ id: 'lyric', a: 0, b: 1e4, z: 90, build(root) {
    const S = { it: [], no: [] };
    LINES.forEach((ln, n) => { const next = LINES[n + 1] ? L[LINES[n + 1].parts[0]].t0 : 1e9, mine = (MV.plan || []).filter(s => s.line === n + 1), end = Math.min(next, phraseEnd(ln.parts[ln.parts.length - 1]), mine.length ? mine[mine.length - 1].b : 1e9);   // 换到下一镜，这一行的小字跟着收走
     
      ln.parts.forEach((k, j) => { const col = j % 2, pageEnd = ln.parts[j - col + 2] != null ? L[ln.parts[j - col + 2]].t0 : end, x = LY.xA - col * LY.step, lt = chars(k).some(c => isLatin(c.c)), fs = Math.min(LY.fs, LY.maxH / (lt ? phraseW(k) * 1.08 : phraseW(k) + chars(k).length * LY.ls + .5));
        const e = vt(root, '', { fontWeight: 700, fontSize: fs + 'px', letterSpacing: (lt ? .03 : LY.ls) + 'em' }), ch = lyChars(e, k, { display: 'inline' }); ch.forEach((c, j) => { c.style.marginLeft = ''; if (chars(k)[j].gap) c.style.marginTop = '.32em'; }); tf(e, { x, y: LY.y, ax: .5, ay: 0 });
        const s = sub(k), lat = isLatin(s || ' '), sl = [...s].reduce((a, c) => a + (lat ? .56 : 1.45), 0), z = vt(root, s, { fontSize: Math.min(LY.zs, LY.maxH / Math.max(1, sl)) + 'px', letterSpacing: lat ? '.04em' : '.45em' }); markSub(z, k); tf(z, { x: x - LY.dz, y: LY.y + 3, ax: .5, ay: 0 });
        S.it.push({ e, z, ch, t0: L[k].t0, t1: Math.min(pageEnd, end) }); });
      const no = spr(root, { fontFamily: font.song, fontWeight: 400, fontSize: '32px', letterSpacing: '.06em' }, String(n + 1).padStart(2, '0')); tf(no, { x: 1794, y: 884, ax: 1, ay: .5 }); S.no.push({ e: no, t0: L[ln.parts[0]].t0, t1: end }); });
    return S; },
  draw(S, lt, p, t) {
    for (const it of S.it) { const v = G.show && t >= it.t0 && t < it.t1; on(it.e, v); on(it.z, v); if (!v) continue; it.e.style.color = it.z.style.color = G.ink; for (const c of it.ch) c.style.opacity = t >= c._t ? 1 : 0; }
    for (const n of S.no) { const v = G.show && t >= n.t0 && t < n.t1; on(n.e, v); if (v) n.e.style.color = G.ink; }
  } });
};

/* ---------- 黑房间：长走廊尽头一道光，光里立着零件的影子 ---------- */
const mkRoom = (root, name) => {
  const sc = scene3d(root, { background: K }), Wd = 1500, Ht = 1050, zF = -3000, Dp = 3900, zc = zF + Dp / 2, dh = 760;
  tf(sc.add({ width: Wd + 'px', height: Dp + 'px', background: `${seam(90, .15, 150)}, ${K}` }), { x: 0, y: 0, z: zc, rx: 90 });
  const wedge = sc.add({ width: Wd + 'px', height: Dp + 'px', background: `linear-gradient(180deg, ${pa(.97)} 0%, ${pa(.8)} 30%, ${pa(.4)} 62%, ${pa(.04)} 88%)`, filter: 'blur(2px)' }); tf(wedge, { x: 0, y: -1, z: zc, rx: 90 });
  for (const g of [-1, 1]) tf(sc.add({ width: Dp + 'px', height: Ht + 'px', boxSizing: 'border-box', background: `${seam(90, .11, 400)}, ${K}`, borderBottom: `3px solid ${pa(.32)}`, borderTop: `3px solid ${pa(.18)}` }), { x: g * Wd / 2, y: -Ht / 2, z: zc, ry: 90 });
  tf(sc.add({ width: Wd + 'px', height: Ht + 'px', boxSizing: 'border-box', background: K, borderBottom: `3px solid ${pa(.3)}` }), { x: 0, y: -Ht / 2, z: zF });
  const gap = sc.add({ width: '1200px', height: dh + 'px', background: P, overflow: 'hidden' }), m = lineArt(gap, name, P, fitM(name, 760, dh * .82));
  return { sc, m, open: w => { gap.style.clipPath = `inset(0 ${600 - w / 2}px)`; tf(gap, { x: 0, y: -dh / 2, z: zF + 3 }); tf(m.e, { x: 600, y: dh * .56 }); const x1 = Wd / 2 - w / 2, x2 = Wd / 2 + w / 2, k = clamp(w / 900), a = lerp(.03, .1, k); wedge.style.clipPath = `polygon(${x1}px 0px, ${x2}px 0px, ${x2 + Dp * a}px ${Dp}px, ${x1 - Dp * a}px ${Dp}px)`; } };
};

/* ---------- 报纸版面：正文、标题都是这首歌的歌词循环排的，图片位放零件 ---------- */
const NEWS = LINES.map(l => l.text.replace(/\s+/g, isLatin(l.text) ? ' ' : '　')).join(isLatin(LINES[0] ? LINES[0].text : 'a') ? '. ' : '　') + '　', NEWSLAT = LINES.length && LINES.every(l => isLatin(l.text));
const mkPage = (root, seed, name) => {
  const r = rng(seed * 131 + 7), pg = layer(root, P), u = [1, 1.3, 1, 1.7, 1, 1.3][seed % 6], X0 = 96, X1 = 1430, fs = 30 * u, pitch = fs * 1.62, wm = NEWSLAT ? 'horizontal-tb' : 'vertical-rl', src = [...NEWS];
  const sets = [[236, 190, 366], [160, 300, 332], [410, 382], [196, 216, 380], [330, 166, 296], [270, 522]], tiers = u > 1.5 ? [[430, 362], [300, 492]][seed % 2] : sets[Math.floor(r() * sets.length)];
  let y = 150, offc = Math.floor(r() * src.length), pic = false; box(pg, X0, y - 4, X1 - X0, 4, K);
  tiers.forEach((h, ti) => { if (y > 150) box(pg, X0, y, X1 - X0, 1, K); let x = X1; const top = y + 18, hh = h - 34;
    while (x > X0 + pitch * 2) { const q = r(); let w;
      if (!pic && hh > 200 && x - X0 > 420 && (q > .45 || ti === tiers.length - 1)) { w = Math.round(lerp(280, 420, r())); pic = true; const f = box(pg, x - w, top, w, hh, seed % 2 ? K : P, { overflow: 'hidden', boxSizing: 'border-box', border: `2px solid ${K}` }), m = lineArt(f, name, seed % 2 ? K : P, fitM(name, w * .84, hh * .84)); tf(m.e, { x: w / 2, y: hh / 2 }); pg._m = m; }
      else if (q < .3 && hh > 150 && x - X0 > 300 && !NEWSLAT) { const s = txt(Math.floor(r() * L.length)).replace(/\s/g, ''), hs = Math.min(hh / 3.3, 150 * u) * (.72 + r() * .28), cpc = Math.max(1, Math.floor(hh / (hs * 1.06))), cols = Math.ceil([...s].length / cpc), rev = r() < .3; w = Math.min(x - X0, cols * hs * 1.2 + (rev ? 30 : 6)); el('div', { position: 'absolute', left: x - w + 'px', top: top + 'px', width: w + 'px', height: hh + 'px', boxSizing: 'border-box', padding: rev ? '10px 15px' : '0 3px', writingMode: wm, fontFamily: font.song, fontWeight: 700, fontSize: hs + 'px', lineHeight: '1.2', letterSpacing: '.04em', overflow: 'hidden', background: rev ? K : 'none', color: rev ? P : K }, pg, s); }
      else { let cols = Math.min(3 + Math.floor(r() * 6), Math.floor((x - X0) / pitch)); if (x - X0 - cols * pitch < pitch * 3) cols = Math.floor((x - X0) / pitch); w = cols * pitch; const cpl = Math.floor(hh / fs), need = cols * cpl * (NEWSLAT ? 3 : 1), a = []; for (let i = 0; i < need; i++) a.push(src[(offc + i) % src.length]); offc += need; el('div', { position: 'absolute', left: x - w + 'px', top: top + 'px', width: w + 'px', height: cpl * fs + 'px', writingMode: wm, fontFamily: font.song, fontWeight: 400, fontSize: fs + 'px', lineHeight: '1.62', overflow: 'hidden', lineBreak: NEWSLAT ? '' : 'anywhere', color: ka(.88) }, pg, a.join('')); }
      x -= w + 16; if (x > X0 + pitch * 2) box(pg, x, top, 1, hh, ka(.85)); x -= 16; }
    y += h; });
  box(pg, X0, y, X1 - X0, 1, K); return pg;
};
