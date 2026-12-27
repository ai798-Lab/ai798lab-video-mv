/* 纯图形 · 六个版式。每个版式只拿到「哪几句词、哪几个零件、多热闹」，不认识具体的歌。 */
'use strict';
const GEO = { cut: { maxBeats: 9 }, layouts: {}, setup: mkCaption };
const punch = (t, t0, k = .03) => { MV.post.zoom *= 1 + k * hit(t, t0, 12); };

/* 一、隧道：字框一层层迎面过来，每拍穿过一层；唱到的字立在前方 */
GEO.layouts.tunnel = { heat: .35, bg: () => '黑', maxW: 9, make(root, X) {
  css(root, { background: INK }); const sc = scene3d(root), N = Math.ceil(beatOf(X.b) - beatOf(X.a)) + 9, D = 900, b0 = beatOf(X.a), circle = X.idx % 2, G = 2300;
  const gates = [...Array(N)].map((_, n) => { const blue = n % 4 === 3, e = sc.add({ width: G + 'px', height: G + 'px', boxSizing: 'border-box', border: `${n % 4 === 0 ? 120 : 26}px solid ${blue ? BLUE : BONE}`, borderRadius: circle ? '50%' : '0' }); return { e, z: -n * D }; });
  const ms = X.ks.map(k => { const nm = X.mOf(k), M = MOTIFS[nm]; return { k, m: mkMotif(sc.world, nm, paintFor(nm, INK), { h: Math.min(1150, 1700 * M.h / M.w) }) }; });
  const rows = X.ks.map(k => ({ k, r: blockRow(root, k, 300, 1500, BONE) }));
  return (t, lt, p) => {
    const b = beatOf(t) - b0, z = -D * surge(b) + 500, sw = Math.sin(b * .8) * 3; sc.cam({ x: 0, y: 0, z, rz: circle ? 0 : lerp(-7, 7, p), ry: sw, fov: 62 });
    gates.forEach((g, i) => sc.put(g.e, { x: 0, y: 0, z: g.z, rz: circle ? 0 : i * 6 }, { fog: [D * 4, D * 8.5], near: 60 }));
    const c = activeK(X.ks, t); ms.forEach(({ k, m }) => { if (k !== c) { m.e.style.display = 'none'; return; } sc.put(m.e, { x: 0, y: -160, z: z - 2500, s: 1 + .06 * pulse(t, 1, 5) }, {}); m.tick(t); });
    rows.forEach(({ k, r }) => r.spans.forEach((s, j) => { const q = pop(t, s.t, 1.1, 13); show(s.e, k === c && q > 0); if (k === c && q) { tf(s.e, { x: 960 + s.x, y: 800, s: q }); s.e.style.webkitTextStroke = `${r.size * .16}px ${INK}`; s.e.style.paintOrder = 'stroke fill'; } }));
    capOn(INK); punch(t, X.a);
  };
} };

/* 二、砸字：一个字占满半屏，逐字砸下来；零件压在另一边，底色按句换 */
GEO.layouts.slam = { heat: .95, bg: (n, k) => [0, k - 1].map(i => ['蓝', '白', '黑'][(n + i) % 3]), maxW: 7, make(root, X) {
  const bgs = [[BLUE, BONE], [BONE, INK], [INK, BONE]], base = X.tone % 3, right = X.idx % 2 === 0;
  const P = X.ks.map((k, i) => { const [bg, fg] = bgs[(base + i) % 3], lay = fullLayer(root, bg), n = chars(k).length, cols = n > 4 ? Math.ceil(n / 2) : n > 2 ? 2 : n, rows = Math.ceil(n / cols), lat = chars(k).some(c => isLatin(c.c));
    const nm = X.mOf(k), M = MOTIFS[nm], mm = mkMotif(lay, nm, paintFor(nm, bg), { w: Math.min(900, 760 * M.w / M.h) }), side = right ? 1 : -1, cx = 960 - side * 430;
    if (lat) { const r = blockRow(lay, k, 230, 1700, fg); return { k, lay, bg, mm, sp: r.spans.map(s => Object.assign(s, { X: 960 + s.x, Y: 800 })), mx: 960, my: 360, ms: .72 }; }
    const cell = Math.min(640, 860 / cols, 900 / rows), sp = chars(k).map((c, j) => ({ e: markLy(spr(lay, W9(cell * .98, fg), c.c), k), t: c.t, X: cx + (j % cols - (cols - 1) / 2) * cell, Y: 520 + (Math.floor(j / cols) - (rows - 1) / 2) * cell }));
    return { k, lay, bg, mm, sp, mx: 960 + side * 470, my: 540, ms: 1 }; });
  return t => { const c = activeK(X.ks, t); P.forEach(q => { const on = q.k === c; show(q.lay, on); if (!on) return; capOn(q.bg);
    q.sp.forEach(s => { const z = pop(t, s.t, 1.4, 15); show(s.e, z > 0); if (z) tf(s.e, { x: s.X, y: s.Y, s: z }); impact(t, hit(t, s.t, 16), 9); });
    const e = clamp((t - Math.max(X.a, L[q.k].t0 - .1)) / .22); tf(q.mm.e, { x: q.mx, y: q.my + (1 - ease.outExpo(e)) * 700, rz: noise(beatOf(t) * .5, 3) * 2, s: q.ms * (1 + .05 * pulse(t, 1, 5)) }); q.mm.tick(t, 1.6); }); };
} };

/* 三、对齐：散在空间里的碎块，镜头转到位才拼成一句完整的话 */
GEO.layouts.align = { heat: .5, bg: () => '黑', maxW: 9, maxPhrases: 2, make(root, X) {
  css(root, { background: INK }); const sc = scene3d(root), fov = 60, P = 540 / Math.tan(fov * Math.PI / 360), poses = [{ x: 0, y: 0, z: 0, rx: 0, ry: 0 }, { x: 900, y: -160, z: -500, rx: -5, ry: -34 }], pcs = [];
  X.ks.slice(0, 2).forEach((k, i) => { const cam = poses[i], n = chars(k).length, step = Math.min(300, 1560 / Math.max(1, phraseW(k))); let x = -phraseW(k) * step / 2;
    chars(k).forEach((c, j) => { const w = unitW(c.c) * step, blue = j % 3 === (X.idx % 3), cut = 34 + Math.round(hash(X.seed + j * 3 + i) * 30), vert = hash(j * 7 + i + X.seed) > .5; if (c.gap) x += step * .35;
      for (let h = 0; h < 2; h++) { const e = sc.add({ width: w + 'px', height: step + 'px', background: blue ? BLUE : BONE, outline: `2px solid ${blue ? BLUE : BONE}`, clipPath: vert ? (h ? `inset(0 -2px 0 ${cut}%)` : `inset(0 ${100 - cut}% 0 -2px)`) : (h ? `inset(${cut}% 0 -2px 0)` : `inset(-2px 0 ${100 - cut}% 0)`) });
        const g = el('div', { position: 'absolute', inset: '0', fontFamily: font.hei, fontWeight: 900, fontSize: step * .82 + 'px', lineHeight: step + 'px', textAlign: 'center', color: blue ? BONE : INK }, e, c.c); if (!h) markLy(g, k);
        pcs.push({ e, g, t: c.t, k, i, pos: alignPos(cam, P, 960 + x + w / 2, 700, 600 + hash(X.seed + j * 11 + h * 5 + i) * 2600) }); } x += w; }); });
  const k2 = X.ks[1] != null ? X.mOf(X.ks[1]) : X.motifs[1], k1 = X.mOf(X.ks[0]), m = mkMotif(sc.world, k1, paintFor(k1, INK), { h: 760 }), m2 = mkMotif(sc.world, k2, paintFor(k2, INK), { h: 700 }), mp = alignPos(poses[0], P, 960, 320, 2600), mp2 = alignPos(poses[1], P, 960, 320, 2600);
  const lines = [...Array(16)].map((_, i) => ({ e: sc.add({ width: '6px', height: '7000px', background: BLUE }), x: (i - 7.5) * 420 }));
  const t1 = X.ks[1] != null ? L[X.ks[1]].t0 : 1e9;
  return (t, lt, p) => { const q = snapE((t - t1 + .55) / .6), inn = 1 - ease.outExpo(clamp((lt + .2) / .7)), drift = Math.sin(lt * .6) * .3; const c = {}; for (const a in poses[0]) c[a] = lerp(poses[0][a], poses[1][a], q); c.ry += inn * 38 + drift; c.x += inn * 900; c.fov = fov; sc.cam(c);
    MV.post.blurX = clamp(Math.abs(q - snapE((t - .04 - t1 + .55) / .6)) * 120 + inn * inn * 16, 0, 18);
    lines.forEach(l => tf(l.e, { x: l.x, y: 760, z: -2500, rx: 90 })); sc.put(m.e, Object.assign({}, mp, { s: mp.s * .72 }), { a: 1 - q }); sc.put(m2.e, Object.assign({}, mp2, { s: mp2.s * .72 }), { a: q }); m.tick(t); m2.tick(t);
    pcs.forEach(s => { const lit = t >= s.t, vis = s.i === 0 ? 1 - clamp((t - t1 + .2) / .25) : clamp((t - t1 + .7) / .3); s.e.style.backgroundColor = lit ? '' : 'transparent'; s.e.style.background = lit ? s.e.style.outlineColor : 'transparent'; s.g.style.opacity = lit ? 1 : 0; sc.put(s.e, Object.assign({}, s.pos, { s: s.pos.s * (lit ? 1 + .16 * hit(t, s.t, 14) : 1) }), { a: vis }); });
    capOn(INK); };
} };

/* 四、分格：画面切成大小不一的色块，每拍推一格；字和零件各占一格 */
GEO.layouts.grid = { heat: .75, bg: () => '拼色', maxW: 9, make(root, X) {
  css(root, { background: BONE }); const v = X.idx % 2, R = v ? [[0, 0, 1240, 620], [1240, 0, 680, 620], [0, 620, 680, 460], [680, 620, 1240, 460]] : [[0, 0, 680, 460], [680, 0, 1240, 460], [0, 460, 1240, 620], [1240, 460, 680, 620]];
  const cols = v ? [INK, BLUE, ORANGE, BONE] : [BLUE, INK, BONE, ORANGE], big = v ? 0 : 2, cells = R.map((r, i) => { const c = box(root, r[0], r[1], r[2], r[3], cols[i], { overflow: 'hidden' }); return { c, r, bg: cols[i] }; });
  const fgOf = bg => bg === BONE ? INK : BONE, ms = cells.filter((_, i) => i !== big && i !== (v ? 3 : 1)).map((q, i) => { const nm = X.motifs[(i + 1) % X.motifs.length], M = MOTIFS[nm], s = Math.min(q.r[2] * .8 / M.w, q.r[3] * .84 / M.h), pt = q.bg === ORANGE ? paintFor(nm, ORANGE, { fg: BONE, second: INK, accent: M.parts.some(p => p.role === 'main') ? ORANGE : BONE, glow: BONE }) : paintFor(nm, q.bg); return { q, m: mkMotif(q.c, nm, pt, { w: M.w * s }) }; });
  const main = cells[big], sec = cells[v ? 3 : 1], nm = X.motifs[0], M = MOTIFS[nm], hero = mkMotif(main.c, nm, paintFor(nm, main.bg), { w: M.w * (M.h > M.w * .85 ? main.r[3] * .9 / M.h : Math.max(main.r[2] * .86 / M.w, main.r[3] * .8 / M.h) * .8) });
  const rows = X.ks.map(k => ({ k, r: blockRow(sec.c, k, 270, sec.r[2] - 130, fgOf(sec.bg)) }));
  return (t, lt) => { const c = activeK(X.ks, t); cells.forEach((q, i) => { const e = ease.outExpo(clamp((lt + .14 - i * .05) / .3)), dir = i % 2 ? 1 : -1; q.c.style.transform = `translate(${v ? dir * (1 - e) * 1920 : 0}px,${v ? 0 : dir * (1 - e) * 1080}px)`; });
    const b = beatOf(t); ms.forEach((x, i) => { tf(x.m.e, { x: x.q.r[2] / 2, y: x.q.r[3] / 2, rz: (Math.floor(b + i) % 2 ? 4 : -4) * (1 - pulse(t, 1, 4) * .5), s: 1 + .06 * pulse(t, 2, 4, i) }); x.m.tick(t, 1.5); });
    tf(hero.e, { x: main.r[2] / 2 + Math.sin(b * .35) * 60, y: main.r[3] / 2, s: 1 + .05 * pulse(t, 1, 5) }); hero.tick(t, 1.5);
    rows.forEach(({ k, r }) => r.spans.forEach(s => { const q = pop(t, s.t, .9, 14); show(s.e, k === c && q > 0); if (k === c && q) tf(s.e, { x: sec.r[2] / 2 + s.x, y: sec.r[3] / 2 - (v ? 30 : 0), s: q }); })); capOn(cells[2].bg); punch(t, X.a, .05); };
} };

/* 五、巨像：零件大到出画，画面里只剩它的一部分；字贴着它的边走 */
GEO.layouts.giant = { wide: true, heat: .2, bg: n => ['黑', '白', '蓝'][n % 3], maxW: 12, make(root, X) {
  const bg = [INK, BONE, BLUE][X.tone % 3], fg = bg === BONE ? INK : BONE; css(root, { background: bg }); const nm = X.motifs[0], M = MOTIFS[nm], m = mkMotif(root, nm, paintFor(nm, bg), { w: M.w > M.h ? 2300 : 1350 }), dir = X.idx % 2 ? 1 : -1;
  const hor = box(root, 0, 716, W, 364, fg), rows = X.ks.map(k => ({ k, r: blockRow(root, k, 230, 1640, bg) }));
  return (t, lt, p) => { const c = activeK(X.ks, t); tf(m.e, { x: 960 + dir * lerp(260, -260, p), y: 430, s: lerp(.92, 1, p) + .02 * pulse(t, 1, 5) }); m.tick(t);
    const e = ease.outExpo(clamp(lt / .35)); hor.style.transform = `translateY(${(1 - e) * 380}px)`;
    rows.forEach(({ k, r }) => r.spans.forEach(s => { const q = pop(t, s.t, .5, 13); show(s.e, k === c && q > 0); if (k === c && q) tf(s.e, { x: 960 + s.x, y: 872, s: q }); })); capOn(fg); };
} };

/* 六、队形：字和小图形排成队，跟着拍子换队形，唱到哪个字哪个字放大 */
GEO.layouts.march = { heat: .8, bg: n => n % 2 ? '白' : '黑', maxW: 10, make(root, X) {
  const bg = X.tone % 2 ? BONE : INK; css(root, { background: bg }); const fg = bg === BONE ? INK : BONE, N = 40, r = rng(X.seed), its = [...Array(N)].map((_, i) => { const k = i % 4, col = [fg, BLUE, fg, i % 12 === 3 ? ORANGE : BLUE][k], e = k === 0 ? circ(root, 92, col) : k === 1 ? box(root, 0, 0, 92, 92, col, { transformOrigin: '0 0' }) : k === 2 ? svg(root, 100, 92, `<path d="M50 0L100 92L0 92Z" fill="none" stroke="${col}" stroke-width="9"/>`) : circ(root, 92, 'none', { border: `10px solid ${col}` }); e.style.left = e.style.top = '0'; return { e, rx: r() * 1700 + 110, ry: r() * 460 + 80 }; });
  const F = [(i, b) => [130 + (i % 10) * 184, 110 + Math.floor(i / 10) * 150], (i, b) => { const a = i / N * Math.PI * 2 + b * .12; return [960 + Math.cos(a) * 820, 380 + Math.sin(a) * 300]; }, (i, b) => [60 + i * 46.5, 370 + Math.sin(i * .42 + b * .8) * 240], (i, b) => [its[i].rx, its[i].ry]];
  const nm = X.motifs[0], M = MOTIFS[nm], m = mkMotif(root, nm, paintFor(nm, bg), { h: Math.min(520, 900 * M.h / M.w) }), rows = X.ks.map(k => ({ k, r: blockRow(root, k, 260, 1640, fg) })), b0 = Math.floor(beatOf(X.a) + .1);
  return t => { const b = beatOf(t) - b0, s = Math.floor(b / 2), q = ease.outExpo(clamp((b / 2 - s) * 2.4)), f0 = F[(s + X.idx) % 4], f1 = F[(s + 1 + X.idx) % 4];
    its.forEach((x, i) => { const A = f0(i, b), Bq = f1(i, b); tf(x.e, { x: lerp(A[0], Bq[0], q), y: lerp(A[1], Bq[1], q), s: 1 + .25 * pulse(t, 1, 6, (i % 4) / 8), rz: s * 90 + q * 90 }); });
    tf(m.e, { x: 960, y: 390, s: 1 + .07 * pulse(t, 1, 5) }); m.tick(t, 1.6); const c = activeK(X.ks, t);
    rows.forEach(({ k, r }) => r.spans.forEach(z => { const o = pop(t, z.t, .8, 12); show(z.e, k === c && o > 0); if (k === c && o) { tf(z.e, { x: 960 + z.x, y: 838, s: o }); z.e.style.webkitTextStroke = `${r.size * .14}px ${bg}`; z.e.style.paintOrder = 'stroke fill'; } })); capOn(bg); };
} };
GEO.order = ['tunnel', 'giant', 'align', 'slam', 'grid', 'march'];

/* 没人唱的地方：零件接力，一拍一个大特写 */
GEO.gap = { bg: n => ['黑', '蓝', '白'][n % 3], make(root, X) {
  const bgs = [INK, BLUE, BONE], P = X.motifs.concat(X.motifs).slice(0, 4).map((nm, i) => { const bg = bgs[(X.tone + i) % 3], lay = fullLayer(root, bg), M = MOTIFS[nm]; return { bg, lay, m: mkMotif(lay, nm, paintFor(nm, bg), { w: Math.min(1500, 940 * M.w / M.h) * (i > 1 && M.w > M.h ? 1.7 : 1) }) }; }), b0 = Math.floor(beatOf(X.a) + .1);
  return t => { const b = beatOf(t) - b0, i = Math.floor(b / 2) % P.length; P.forEach((q, j) => { show(q.lay, i === j); if (i !== j) return; tf(q.m.e, { x: 960, y: 540, s: lerp(1.06, 1, ease.outExpo(fract(b / 2))) + .03 * pulse(t, 1, 5), rz: (j % 2 ? 1 : -1) * lerp(5, 0, ease.outExpo(clamp(fract(b / 2) * 3))) }); q.m.tick(t, 1.6); capOn(q.bg); }); };
} };
const geoTitle = (root, X, fin) => {
  const bg = fin ? BONE : INK, fg = fin ? INK : BONE; css(root, { background: bg }); const nm = X.motifs[0], M = MOTIFS[nm], m = mkMotif(root, nm, paintFor(nm, bg), { w: Math.min(1100, 600 * M.w / M.h) }), T = MV.T, s = T.title || '', n = Math.max(1, [...s].reduce((a, c) => a + unitW(c), 0)), z = Math.min(230, 1640 / n);
  const e = spr(root, W9(z, fg), s), a = spr(root, { fontFamily: font.hei, fontWeight: 500, fontSize: '40px', letterSpacing: '.1em', color: fg }, T.artist || ''), bar = box(root, 0, 660, W, 20, BLUE);
  return (t, lt) => { const q = ease.outExpo(clamp((lt + .12) / .4)); tf(m.e, { x: 960, y: 350, s: 1 + .04 * pulse(t, 1, 5) }); m.tick(t, 1.3); bar.style.transform = `scaleX(${q})`; tf(e, { x: 960, y: 812, s: lerp(1.3, 1, q) }); tf(a, { x: 960, y: 990 }); capShow = false; };
};
GEO.title = { bg: () => '黑', make: (root, X) => geoTitle(root, X, false) }; GEO.end = { bg: () => '白', make: (root, X) => geoTitle(root, X, true) };
DIRECT(GEO); FINISH();
