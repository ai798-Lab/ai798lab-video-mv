/* 民俗纸艺 · 六个版式。每个版式只拿到「哪几句词、哪几个零件、多热闹」，不认识具体的歌。 */
'use strict';
const PAP = { cut: { maxBeats: 9 }, layouts: {}, setup: () => MV.shot({ id: 'paper', a: 0, b: MV.T.dur + 9, z: 90, build(root) { root.style.pointerEvents = 'none'; paperOver(root); return {}; }, draw() {} }) };
MV.look = { grain: .07, vignette: .42, bars: 0, bloom: 0, sat: 1, contrast: 1, bright: 1 };
/* 六种底色，各自配好剪纸和字的颜色：hole 是镂空处透出来的颜色 */
const SCH = {
  yellow: { bg: C.yellow, ink: C.ink, hole: C.yellow, main: C.ink, second: C.indigo, accent: C.red, light: '#FFF2C8', line: C.ink },
  red: { bg: C.red, ink: C.paper, hole: C.yellow, main: C.ink, second: C.indigo, accent: C.yellow, light: C.yellow, line: C.ink },
  indigo: { bg: C.indigo, ink: C.paper, hole: C.indigo, main: C.paper, second: C.red, accent: C.yellow, light: C.yellow, line: C.paper },
  green: { bg: C.green, ink: C.yellow, hole: C.yellow, main: C.ink, second: C.red, accent: C.yellow, light: C.yellow, line: C.ink },
  paper: { bg: C.paper, ink: C.ink, hole: C.paper, main: C.indigo, second: C.ink, accent: C.red, light: C.yellow, line: C.ink },
};
const sch = (X, list) => SCH[list[X.tone % list.length]], CN = { yellow: '黄', red: '红', indigo: '靛蓝', green: '绿', paper: '米白' }, bgs = list => n => CN[list[n % list.length]];
/* 一句词一组：剪纸字 + 翻译；只显示正在唱的那一组 */
const words = (parent, X, f) => X.ks.map((k, i) => { const o = f(k, i), g = el('div', { position: 'absolute', left: '0', top: '0' }, parent), T = cutText(g, k, o), z = subText(g, k, { color: o.color, max: o.subMax || o.max || 900 }); tf(T.box, { x: o.x, y: o.y }); return { k, g, T, z, o }; });
const drawWords = (Q, t, k) => Q.forEach(q => { show(q.g, q.k === k); if (q.k !== k) return; cutLit(q.T, t); q.z.style.opacity = t >= L[k].t0 ? 1 : 0; const dy = q.T.o.vertical ? q.T.len / 2 + 46 : q.T.h / 2 + 34; tf(q.z, { x: q.o.x, y: q.o.y + dy }); });
/* 零件被竹签举着：半拍一顿地晃，换句时从下面升上来 */
const puppet = (m, t, x, y, a, o = {}) => { const e = ease.outBack(clamp((t - a) / .4)), w = step(t, o.per || 1) % 2, sw = (w < 1 ? w : 2 - w) * 2 - 1; tf(m.e, { x, y: y + (1 - e) * (o.rise || 700), rz: sw * (o.amp || 3), s: (o.s || 1) * (1 + .03 * pulse(t, 1, 6)) }); m.tick(t, o.k || 1.3); };

/* 一、叠山：一层层山往后退，零件从山后面升起来 */
PAP.layouts.hills = { heat: .3, maxW: 14, bg: bgs(['paper', 'indigo', 'red']), make(root, X) {
  const S = sch(X, ['paper', 'indigo', 'red']), pal = { [C.paper]: ['#E1D6B9', '#5B6794', C.indigo, C.ink], [C.indigo]: ['#26397A', '#31589A', C.green, C.ink], [C.red]: ['#A81712', '#8E1410', C.green, C.ink] }[S.bg]; glowBG(root, S.bg);
  const mk = () => el('div', { position: 'absolute', left: '0', top: '0' }, root), sky = mk(), lays = [], ms = []; const orb = circ(sky, 210, `radial-gradient(circle, ${shade(C.yellow, .5)}, ${C.yellow})`, { filter: SHADOW(5, 7, 3, .3) });
  pal.forEach((c, i) => { if (i === 2) X.ks.forEach(k => { const nm = X.mOf(k), h = mk(); ms.push({ k, m: cutOut(h, nm, S, fitM(nm, 1050, 560)) }); }); const l = mk(), f = ridgeFn(X.seed + i * 2.7, 560 + i * 128, 110 - i * 12, 420 - i * 60); svg0(l, pth(ridgeP(f, -700, 2700, 1500, [[40, 150, 20, .5], [84, 130, 18, .5]]), c, `style="filter:${SHADOW(0, -6, 4, .34)}"`)); lays.push(l); });
  const Q = words(root, X, () => ({ rows: 1, x: 960, y: 860, size: 165, max: 1500, color: C.paper, shadow: [4, 6, 0, .6] }));
  return (t, lt, p) => { const k = activeK(X.ks, t), dir = X.idx % 2 ? 1 : -1; show(orb, X.mOf(k) !== 'moon' && X.mOf(k) !== 'sun'); tf(orb, { x: 960 + dir * 640, y: 210 - p * 40, s: 1 + .03 * pulse(t, 2, 4) }); lays.forEach((l, i) => { l.style.transform = `translate(${r1(dir * (p - .5) * 90 * (i + 1))}px,${r1((1 - ease.outCubic(clamp((lt + .2) / .6 - i * .1))) * 300)}px)`; }); ms.forEach((q, i) => { show(q.m.e, q.k === k); if (q.k === k) puppet(q.m, t, 960 - dir * 120 + dir * (p - .5) * 160, 400, i ? L[k].t0 - .15 : X.a - .2, { rise: 560, amp: 2.4 }); }); drawWords(Q, t, k); };
} };

/* 二、皮影台：打了灯的幕布，零件在左右一侧，字剪成纸片贴在另一侧 */
PAP.layouts.stage = { heat: .5, maxW: 14, bg: bgs(['yellow', 'green', 'red']), make(root, X) {
  const S = sch(X, ['yellow', 'green', 'red']), side = X.idx % 2 ? 1 : -1; glowBG(root, S.bg); const ms = X.ks.map(k => { const nm = X.mOf(k); return { k, m: cutOut(root, nm, S, fitM(nm, 860, 720)) }; }); stageTrim(root, C.ink, S.bg === C.red ? C.yellow : S.bg);
  const Q = words(root, X, k => { const n = phraseW(k), v = n > 3.2 && n < 9 && !chars(k).some(c => isLatin(c.c)); return { x: 960 - side * 470, y: v ? 510 : 480, size: v ? 170 : 250, max: v ? 720 : 780, vertical: v, color: S.ink, subMax: 760 }; });
  return (t, lt, p) => { const k = activeK(X.ks, t); ms.forEach((q, i) => { show(q.m.e, q.k === k); if (q.k === k) puppet(q.m, t, 960 + side * lerp(400, 440, p), 560, i ? L[k].t0 - .15 : X.a - .2, { amp: 4 }); }); drawWords(Q, t, k); };
} };

/* 三、撕夜：一张大纸从中间撕开，露出后面发亮的零件 */
PAP.layouts.rip = { heat: .68, maxW: 14, bg: bgs(['red', 'green']), make(root, X) {
  const S = sch(X, ['red', 'green']), front = C.indigo; glowBG(root, S.bg); const nm = X.motifs[0], m = cutOut(root, nm, S, fitM(nm, 1000, 600)), r = rng(X.seed), xs = []; for (let y = -40; y <= 1120; y += 34) xs.push([960 + (r() - .5) * 90 + Math.sin(y / 150 + X.seed) * 60, y]);
  const half = L_ => { const g = el('div', { position: 'absolute', left: '0', top: '0', width: W + 'px', height: H + 'px', filter: SHADOW(L_ ? 10 : -10, 8, 8, .5) }, root), pts = off => (L_ ? [[-300, -40], ...xs.map(q => [q[0] + off * (.6 + hash(q[1]) * .8), q[1]]), [-300, 1120]] : [[2220, -40], ...xs.map(q => [q[0] - off * (.6 + hash(q[1] + 3) * .8), q[1]]), [2220, 1120]]), cp = a => 'polygon(' + a.map(q => `${r1(q[0] + 300)}px ${r1(q[1] + 40)}px`).join(',') + ')'; el('div', { position: 'absolute', left: '-300px', top: '-40px', width: '2520px', height: '1160px', background: C.paper, clipPath: cp(pts(16)) }, g); const f = el('div', { position: 'absolute', left: '-300px', top: '-40px', width: '2520px', height: '1160px', background: `radial-gradient(ellipse 60% 60% at 50% 45%, ${shade(front, .12)}, ${front} 60%, ${shade(front, -.25)})`, clipPath: cp(pts(-6)) }, g); let st = ''; for (let i = 0; i < 26; i++) st += flowerP(r() * 2520, r() * 1160, 9 + r() * 14, i % 2 ? 4 : 6, r() * 60); svg0(f, pth(st, C.yellow)); return g; };
  const A = half(true), Bq = half(false), Q = words(root, X, () => ({ x: 960, y: 850, size: 200, max: 1560, color: C.paper, shadow: [5, 7, 0, .55] }));
  return (t, lt, p) => { const k = activeK(X.ks, t), e = ease.outExpo(clamp((lt + .12) / .5)), g = 560 * e + 60 * p; A.style.transform = `translate(${r1(-g)}px,0px) rotate(${r1(-3 * e)}deg)`; Bq.style.transform = `translate(${r1(g)}px,0px) rotate(${r1(3 * e)}deg)`; impact(t, hit(t, X.a, 10), 9); puppet(m, t, 960, 400, X.a - .5, { amp: 4, s: lerp(.92, 1.04, p) }); drawWords(Q, t, k); };
} };

/* 四、转盘：花布上一只大纸盘，零件围成一圈转，每拍换一次灯色 */
PAP.layouts.wheel = { heat: .92, maxW: 14, bg: () => '花布', make(root, X) {
  const cl = [[C.red, CLOTH_RED], [C.green, CLOTH_GREEN]].map(([g, pl]) => el('div', { position: 'absolute', inset: '-60px', background: `url(${clothTex(g, pl, X.seed)})`, backgroundSize: '560px 560px' }, root)); const side = X.idx % 2 ? 1 : -1, cx = 960 + side * 330, R0 = 470, D = el('div', { position: 'absolute', left: '0', top: '0' }, root);
  const base = circ(D, R0 * 2, C.ink, { filter: SHADOW(10, 14, 8, .5) }), lit = circ(D, R0 * 2 - 90, C.yellow), trim = svg0(D, pth(dotsArc(0, 0, R0 - 23, 44, 6), C.paper) + pth(ringBands(0, 0, 168, 176, 8, 10), C.ink)), hub = X.mOf(X.ks[0]), n = 6, S = SCH.yellow, spk = el('div', { position: 'absolute', left: '0', top: '0' }, D);
  tf(base, { x: 0, y: 0 }); tf(lit, { x: 0, y: 0 });
  const its = [...Array(n)].map((_, i) => { const nm = X.motifs[i % Math.min(2, X.motifs.length)], h = el('div', { position: 'absolute', left: '0', top: '0', transform: `rotate(${i * 360 / n}deg) translate(0px,-292px)` }, spk); return cutOut(h, nm, Object.assign({}, S, { hole: C.glow }), fitM(nm, 230, 200)); }), mid = cutOut(D, hub, S, fitM(hub, 270, 270));
  const cards = X.ks.map((k, i) => { const n = phraseW(k), lat = chars(k).some(c => isLatin(c.c)), v = !lat && n < 9, g = el('div', { position: 'absolute', left: '0', top: '0' }, root), w = v ? 250 : 760, h = v ? Math.min(900, n * 172 + 130) : 330, pc = strip(g, w, h, C.paper, X.seed + i), T = cutText(g, k, { size: v ? 158 : 190, max: v ? h - 110 : 680, vertical: v, color: C.ink }), z = subText(g, k, { max: 720, color: C.ink, size: 36 }); if (v) css(z, { background: C.paper, padding: '10px 20px', filter: SHADOW(4, 5, 2, .4) }); svg0(pc, pth(rectP(14, 14, w - 28, h - 28) + rectP(20, 20, w - 40, h - 40), C.red)); return { k, g, T, z, pc, w, h, v }; });
  return (t, lt, p) => { const b = beatOf(t), nb = Math.floor(b + .02), g = Math.floor(nb / 2) % 2; show(cl[0], !g); show(cl[1], g); lit.style.background = g ? C.paper : C.yellow; const e = ease.outBack(clamp((lt + .2) / .45)); D.style.transform = `translate(${cx}px,540px) scale(${r1(e * 100) / 100})`; spk.style.transform = `rotate(${r1(step(t) * 15 * side)}deg)`; its.forEach(m => { tf(m.e, { x: 0, y: 0, s: 1 + .08 * pulse(t, 1, 6) }); m.tick(t, 1.6); }); tf(mid.e, { x: 0, y: 0, s: 1 + .08 * pulse(t, 1, 6, .5) }); mid.tick(t, 1.6);
    const k = activeK(X.ks, t); cards.forEach((q, i) => { show(q.g, q.k === k); if (q.k !== k) return; const a = i ? L[k].t0 - .12 : X.a - .1, d = ease.outBack(clamp((t - a) / .3)), x = 960 - side * 560; q.g.style.transform = `translate(${x}px,${r1(q.v ? 500 : 470 - (1 - d) * 900)}px)`; if (q.v) q.g.style.transform = `translate(${x}px,${r1(490 - (1 - d) * 1000)}px)`; tf(q.pc, { x: 0, y: 0, rz: 1.5 * Math.sin(t * 2) * .6 }); tf(q.T.box, { x: 0, y: q.v ? 0 : -24 }); cutLit(q.T, t); q.z.style.opacity = t >= L[k].t0 ? 1 : 0; tf(q.z, { x: 0, y: q.v ? q.h / 2 + 34 : 106 }); }); };
} };

/* 五、开窗：两扇剪纸窗到拍子往两边打开，灯光里站着零件 */
PAP.layouts.window = { heat: .6, maxW: 14, bg: bgs(['yellow', 'red']), make(root, X) {
  const S = sch(X, ['yellow', 'red']); glowBG(root, S.bg); const ms = X.ks.map(k => { const nm = X.mOf(k); return { k, m: cutOut(root, nm, S, fitM(nm, 900, 580)) }; }), col = S.bg === C.red ? C.green : C.indigo;
  const leaf = (() => { const w = 960, h = 1080; let d = rectP(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = 70 + i * 214, y = 90 + j * 214; d += (i + j) % 2 ? rectP(x, y, 178, 178) : ringBands(x + 89, y + 89, 58, 78, 4, 14, 45) + flowerP(x + 89, y + 89, 48, 6, 0); } d += rectP(70, 772, 820, 14); for (let i = 0; i < 4; i++) d += flowerP(177 + i * 214, 900, 70, 8, 0); d += dotsLine(80, 1010, 880, 1010, 24, 7); return d; })();
  const G2 = [0, 1].map(i => { const g = el('div', { position: 'absolute', left: i * 960 + 'px', top: '0', width: '960px', height: '1080px', transformOrigin: i ? '100% 50%' : '0% 50%', filter: SHADOW(i ? -8 : 8, 6, 6, .5) }, root); svg0(g, pth(leaf, col)); circ(g, 86, C.yellow, { left: (i ? 60 : 900) + 'px', top: '830px', transform: 'translate(-50%,-50%)', border: `14px solid ${C.ink}` }); return g; });
  const band = strip(root, 1700, 300, C.paper, X.seed), Q = words(root, X, () => ({ rows: 1, x: 960, y: 850, size: 150, max: 1480, color: C.ink })); svg0(band, pth(rectP(14, 14, 1672, 272) + rectP(20, 20, 1660, 260), C.red));
  return (t, lt, p) => { const k = activeK(X.ks, t), b = clamp((beatOf(t) - beatOf(X.a) + .1) / 2), e = ease.outBack(clamp(b * 1.15)), s = lerp(.86, .36, clamp(e)) - .05 * p; G2.forEach((g, i) => { g.style.transform = `scale(${r1(s * 1000) / 1000},1)`; }); ms.forEach((q, i) => { show(q.m.e, q.k === k); if (q.k === k) puppet(q.m, t, 960, 400, i ? L[k].t0 - .15 : X.a - .4, { amp: 3 }); }); tf(band, { x: 960, y: 886 + (1 - ease.outBack(clamp((lt + .1) / .35))) * 400 }); drawWords(Q, t, k); };
} };

/* 六、挂线：一根线上挂着一串剪纸，横着走过去 */
PAP.layouts.line = { heat: .42, maxW: 14, bg: bgs(['paper', 'green', 'indigo']), make(root, X) {
  const S = sch(X, ['paper', 'green', 'indigo']); glowBG(root, S.bg); const wd = el('div', { position: 'absolute', left: '0', top: '0' }, root), cols = [C.red, C.yellow, C.indigo, C.paper, C.green].filter(c => c !== S.bg), N = 11, gap = 430, fy = x => 96 + 60 * Math.sin(x / 700); let ln = ''; for (let x = -1200; x < 4200; x += 40) ln += (x > -1200 ? 'L' : 'M') + P_(x, fy(x)); svg0(wd, `<path d="${ln}" fill="none" stroke="${S.ink}" stroke-width="5"/>`);
  const its = [...Array(N)].map((_, i) => { const x = -1000 + i * gap, c = cols[i % cols.length], w = 370, h = 500, g = el('div', { position: 'absolute', left: '0', top: '0' }, wd); let d = rectP(-w / 2, 0, w, h - 60); for (let j = 0; j < 6; j++) d += polyP([[-w / 2 + j * w / 6, h - 61], [-w / 2 + (j + 1) * w / 6, h - 61], [-w / 2 + (j + .5) * w / 6, h]]); d += dotsLine(-w / 2 + 24, 24, w / 2 - 24, 24, 9, 6) + sawLine(-w / 2 + 16, h - 72, w / 2 - 16, h - 72, 14, -16); svg0(g, pth(d, c, `fill-rule="evenodd" style="filter:${SHADOW(7, 10, 4, .4)}"`)); const nm = X.motifs[i % Math.min(3, X.motifs.length)], dark = c === C.indigo || c === C.green || c === C.red, m = cutOut(g, nm, dark ? Object.assign({}, SCH.indigo, { hole: c, second: C.ink, accent: c === C.red ? C.yellow : C.red }) : Object.assign({}, SCH.paper, { hole: c, main: C.ink, second: c === C.yellow ? C.indigo : C.green }), fitM(nm, 290, 320)); return { g, m, x, i }; });
  const Q = words(root, X, () => ({ x: 960, y: 830, size: 215, max: 1600, color: S.ink }));
  return (t, lt, p) => { const k = activeK(X.ks, t), dir = X.idx % 2 ? 1 : -1, sx = lerp(-150, 150, p) * dir; wd.style.transform = `translateX(${r1(sx - 200)}px)`; its.forEach(q => { q.g.style.transform = `translate(${q.x}px,${r1(fy(q.x))}px) rotate(${r1(noise(t * 1.1 + q.i * .37, q.i) * 5 + 4 * Math.sin(beatOf(t) * Math.PI + q.i))}deg)`; tf(q.m.e, { x: 0, y: 225, s: 1 + .05 * pulse(t, 1, 6, q.i % 2 / 2) }); q.m.tick(t, 1.5); }); drawWords(Q, t, k); };
} };
PAP.order = ['hills', 'stage', 'line', 'window', 'rip', 'wheel'];

/* 没人唱的地方：零件一个个从幕布下面举上来，换底色 */
PAP.gap = { bg: n => ['黄', '靛蓝', '红', '绿'][n % 4], make(root, X) {
  const names = [...new Set(X.motifs)].slice(0, 3), n = clamp(Math.round((beatOf(X.b) - beatOf(X.a)) / 4), 1, 4), P2 = [...Array(n)].map((_, i) => { const S = [SCH.yellow, SCH.indigo, SCH.red, SCH.green][(X.tone + i) % 4], lay = fullLayer(root); glowBG(lay, S.bg); const nm = names[i % names.length], m = cutOut(lay, nm, S, fitM(nm, 1100, 720)), sc = mkScraps(lay, 26, X.seed + i); stageTrim(lay, C.ink, C.yellow); return { lay, m, sc }; }), b0 = beatOf(X.a), per = (beatOf(X.b) - b0) / n;
  return t => { const i = clamp(Math.floor((beatOf(t) - b0) / per + .01), 0, n - 1); P2.forEach((q, j) => { show(q.lay, i === j); if (i !== j) return; puppet(q.m, t, 960, 560, j ? BT(b0 + per * j) - .1 : X.a - .25, { amp: 5 }); drawScraps(q.sc, t); }); };
} };
const papTitle = (root, X, fin) => {
  const S = fin ? SCH.yellow : SCH.red; glowBG(root, S.bg); const nm = X.motifs[0], m = cutOut(root, nm, S, fitM(nm, 820, 480)), sc = mkScraps(root, 34, 5); stageTrim(root, C.ink, C.yellow); const s = MV.T.title || '', lat = isLatin(s || ' '), parts = lat ? [s] : [...s].filter(c => c.trim()), n = parts.length, z = Math.min(210, 1500 / Math.max(1, lat ? unitW(s) + 1 : n * 1.16));
  const cs = parts.map((c, i) => { const w = lat ? (unitW(c) + .8) * z : z, g = strip(root, w, z * (lat ? 1.3 : 1), fin ? C.red : C.yellow, i + 3), f = fin ? C.paper : C.ink; svg0(g, pth(rectP(9, 9, w - 18, z * (lat ? 1.3 : 1) - 18) + rectP(14, 14, w - 28, z * (lat ? 1.3 : 1) - 28), f)); el('div', { position: 'absolute', inset: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: font.song, fontWeight: 700, fontSize: z * .72 + 'px', lineHeight: '1', color: f, whiteSpace: 'pre' }, g, c); return { g, x: 960 + (i - (n - 1) / 2) * z * 1.14, sd: i }; }), by = spr(root, { fontFamily: font.song, fontWeight: 700, fontSize: '38px', letterSpacing: '.16em', color: S.ink, whiteSpace: 'pre' }, MV.T.artist || '');
  return (t, lt) => { puppet(m, t, 960, 660, X.a - .3, { amp: 3.5 }); drawScraps(sc, t); cs.forEach((q, i) => { const e = ease.outBack(clamp((lt + .2 - i * .06) / .35)); tf(q.g, { x: q.x, y: 236 - (1 - e) * 500, rz: (hash(i + 2) - .5) * 7 + Math.sin(beatOf(t) * Math.PI + i) * 2 }); }); tf(by, { x: 960, y: 990 }); };
};
PAP.title = { bg: () => '红', make: (root, X) => papTitle(root, X, false) }; PAP.end = { bg: () => '黄', make: (root, X) => papTitle(root, X, true) };
DIRECT(PAP); FINISH();
