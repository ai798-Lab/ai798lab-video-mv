/* 朋克复印拼贴 · 六个版式。每个版式只拿到「哪几句词、哪几个零件、多热闹」，不认识具体的歌。 */
'use strict';
const ZIN = { cut: { maxBeats: 9 }, layouts: {} };
const fluoOf = X => (X.tone % 4 < 2 ? PINK : YEL), fluoN = n => n % 4 < 2 ? '粉' : '黄';
/* 一句词一组：剪报字块 + 翻译打字带；只显示正在唱的那一组 */
const words = (parent, X, f) => X.ks.map((k, i) => { const o = f(k, i), g = el('div', { position: 'absolute', left: '0', top: '0' }, parent), cs = chipBlock(g, k, Object.assign({ seed: X.seed + i }, o)), z = subStrip(g, k, Object.assign({ seed: X.seed + 5 }, o.sub || {})); return { k, g, cs, z, o }; });
const drawWords = (G, t, k, wob = 1.2) => G.forEach(q => { show(q.g, q.k === k); if (q.k !== k) return; drawChips(q.cs, t, { wob }); const s = q.o.sub || {}; slap(q.z, t, s.x != null ? s.x : q.o.x, s.y != null ? s.y : q.o.y + q.cs.h / 2 + 62, s.rz || q.o.ang || 0, s.ax != null ? s.ax : .5); });
const jig = (e, t, o, a = 1) => { const n = f2(), j = hash((o.sd || 1) + n * 1.31) - .5; tf(e, Object.assign({}, o, { x: o.x + j * 4 * a, y: o.y + (hash((o.sd || 1) * 2 + n * 2.7) - .5) * 4 * a, rz: (o.rz || 0) + j * .9 * a })); };
const dropIn = (t, t0, d = 14) => t < t0 ? 0 : 1 + .55 * Math.exp(-(t - t0) * d);
const lyr = ks => ks.map(txt).join('') || LINES.map(l => l.text).join('');

/* 一、传单：一张复印件用胶带贴在纸上，旁边是剪报字 */
ZIN.layouts.flyer = { heat: .4, bg: n => n % 2 ? '黑' : '白', maxW: 14, make(root, X) {
  const fl = fluoOf(X), dark = X.tone % 2, m = X.idx % 2 ? -1 : 1; css(root, paperBg(dark ? K : PW)); const R = rig(root);
  const card = paper(R, 760, 830, { bg: dark ? PW : fl, seed: X.seed, e: [9, 9, 12, 9], step: 16, rim: 6, sx: 12, sy: 15 }), dots = el('div', Object.assign({ position: 'absolute', left: '0', top: '520px', width: '760px', height: '310px' }, dotBg(20, .3)), card.face);
  const pics = X.ks.map(k => { const nm = X.mOf(k), M = MOTIFS[nm]; return xcopy(R, nm, { w: M.w * Math.min(660 / M.w, 660 / M.h), fluo: dark ? fl : PW }); }), tp = [tape(R, 230, 60, { seed: X.seed, color: 'rgba(237,234,224,.7)' }), tape(R, 210, 60, { seed: X.seed + 1, color: 'rgba(237,234,224,.7)' })];
  const rg = regMark(R, 52, dark ? PW : K);
  const W2 = words(R, X, () => ({ x: m * 420, y: -40, maxW: 960, maxH: 640, size: 330, ang: -4 * m, fluo: fl, sub: { dark: !dark, maxW: 880 } })), fx = scratchFx(root);
  return (t, lt, p) => { copyJitter(); const k = activeK(X.ks, t), i = X.ks.indexOf(k); spin(R, (i % 2 ? 1.6 : -1.2) * m, 1 + .03 * p, i % 2 ? -20 : 0, 0); cutHit(t, X.a, 24); X.ks.slice(1).forEach(q => cutHit(t, L[q].t0, 16));
    jig(card, t, { x: -m * 480, y: 0, rz: -3 * m, sd: 3 }); pics.forEach((pic, j) => { show(pic.e, j === i); if (j !== i) return; const z = dropIn(t, j ? L[k].t0 - .03 : X.a - .05); jig(pic.e, t, { x: -m * 480, y: -20, rz: 3 * m, s: z * (1 + .05 * pulse(t, 1, 6)), sd: 7 }); pic.tick(t, 1.5); });
    jig(tp[0], t, { x: -m * 480 - 250, y: -405, rz: -32, sd: 9 }, .4); jig(tp[1], t, { x: -m * 480 + 270, y: -400, rz: 28, sd: 11 }, .4); tf(rg, { x: m * 880, y: -460 });
    drawWords(W2, t, k); fx(.8, X.idx); };
} };

/* 二、横幅：零件大到出画，一条撕纸横幅斜着压过去，字贴在横幅上 */
ZIN.layouts.banner = { wide: true, heat: .6, bg: n => n % 2 ? '白' : '黑', maxW: 16, make(root, X) {
  const fl = fluoOf(X), dark = !(X.tone % 2), m = X.idx % 2 ? -1 : 1; css(root, paperBg(dark ? K : PW)); const R = rig(root), nm = X.motifs[0], M = MOTIFS[nm], s = Math.min(1500 / M.w, 640 / M.h);
  const half = spr(R, Object.assign({ width: '2300px', height: '620px' }, dotBg(26, dark ? .5 : .3, dark ? PW : K))), pic = xcopy(R, nm, { w: M.w * s, fluo: fl }), band = paper(R, 2300, 380, { bg: dark ? fl : K, seed: X.seed, e: [16, 0, 16, 0], step: 15, rim: 7, sx: 0, sy: 18 }), dr = dotRow(R, 7, 26, 18, dark ? PW : K);
  const W2 = words(R, X, () => ({ x: 0, y: 262, maxW: 1560, maxH: 290, size: 240, ang: -3 * m, fluo: dark ? PW : fl, sub: { dark, x: m * 420, y: 40, maxW: 900 } })), fx = scratchFx(root);
  return (t, lt, p) => { copyJitter(); const k = activeK(X.ks, t), i = X.ks.indexOf(k); spin(R, i % 2 ? 2 * m : 0, 1); cutHit(t, X.a, 28); X.ks.slice(1).forEach(q => cutHit(t, L[q].t0, 18));
    tf(half, { x: 0, y: -270 }); jig(pic.e, t, { x: m * lerp(90, -90, p), y: -165 - i * 14, rz: 4 * m, s: dropIn(t, X.a - .05, 12) * (1 + .05 * pulse(t, 1, 6)), sd: 5 }); pic.tick(t, 1.6);
    const e = ease.outExpo(clamp((lt + .08) / .26)); tf(band, { x: m * (1 - e) * 2300, y: 262, rz: -3 * m }); tf(dr, { x: -m * 690, y: -470 }); drawWords(W2, t, k); fx(1.2, X.idx); };
} };

/* 三、撕开：上下两半纸被撕开，中间露出零件和字 */
ZIN.layouts.tear = { wide: true, heat: .5, bg: fluoN, maxW: 16, make(root, X) {
  const fl = fluoOf(X), m = X.idx % 2 ? -1 : 1; css(root, paperBg(fl)); const R = rig(root), r = rng(X.seed); const edge = [...Array(9)].map((_, i) => [i * 270, 0]);
  const mk = up => { const g = el('div', { position: 'absolute', left: '-1080px', top: (up ? -900 : 0) + 'px', width: '2160px', height: '900px' }, R), base = edge.map(q => [q[0], up ? 900 - 40 + r() * 60 : r() * 60]), pts = up ? [[0, 0], [2160, 0], ...base.slice().reverse()] : [[0, 900], ...base, [2160, 900]], tor = roughen(pts, X.seed + (up ? 1 : 2), 26, 14, i => up ? i >= 1 && i <= base.length : i >= 0 && i <= base.length);
    const sh = tor.map(q => [q[0] + 10, q[1] + (up ? 26 : -26)]); el('div', { position: 'absolute', inset: '-60px', background: K, clipPath: poly(sh.map(q => [q[0] + 60, q[1] + 60])) }, g); el('div', Object.assign({ position: 'absolute', inset: '0', clipPath: poly(tor) }, paperBg(PW)), g);
    const inn = tor.map(q => [q[0], q[1] + (up ? -20 : 20) * (.6 + hash(q[0]) * .8)]); const f = el('div', Object.assign({ position: 'absolute', inset: '0', clipPath: poly(inn) }, paperBg(up ? K : PW)), g); g.face = f; return g; };
  const nm = X.motifs[0], M = MOTIFS[nm], pic = xcopy(R, nm, { w: Math.min(1100, (M.h > M.w * 1.1 ? 450 : 540) * M.w / M.h), fluo: PW }), A = mk(true), Bq = mk(false), t1 = tiny(A.face, digits(X.seed, 40), 520, 4, { size: 22, color: PW, ff: font.num, fw: 400 });
  const W2 = words(R, X, () => ({ x: m * 60, y: 255, maxW: 1400, maxH: 300, size: 250, ang: 2 * m, fluo: fl, sub: { x: m * 60, y: 450, maxW: 1000 } })), fx = scratchFx(root);
  return (t, lt, p) => { copyJitter(); const k = activeK(X.ks, t), e = ease.outExpo(clamp((lt + .06) / .4)), gap = 300 * e + 24 * p; cutHit(t, X.a, 26); X.ks.slice(1).forEach(q => cutHit(t, L[q].t0, 16)); spin(R, -2 * m, 1.02);
    A.style.transform = `translate(0px,${-120 - gap}px) rotate(${-1.5 * e * m}deg)`; Bq.style.transform = `translate(0px,${-190 + gap * .82}px) rotate(${1.2 * e * m}deg)`; tf(t1, { x: 1080 + m * 600, y: 520 });
    jig(pic.e, t, { x: -m * lerp(40, 0, p), y: -165, s: (.8 + .2 * e) * (1 + .05 * pulse(t, 1, 6)), rz: 2 * m, sd: 4 }); pic.tick(t, 1.5); drawWords(W2, t, k); fx(1, X.idx); };
} };

/* 四、拍字：一拍换一次底，每唱一个字，那个字单独占满画面，旁边是零件 */
ZIN.layouts.punch = { heat: .95, bg: (n, k) => [0, k - 1].map(i => ['白', '黑', fluoN(n)][(n + i) % 3]), maxW: 9, make(root, X) {
  const fl = fluoOf(X), P = []; X.ks.forEach((k, i) => chars(k).forEach((c, j) => P.push({ k, i, j, t: c.t, c: c.c }))); const bgs = [PW, K, fl], lat = P.some(q => isLatin(q.c));
  const S = X.ks.map((k, i) => { const nm = X.mOf(k), M = MOTIFS[nm], bgi = (X.tone + i) % 3, lay = fullLayer(root), R = rig(lay), pic = xcopy(R, nm, { w: Math.min(720, 760 * M.w / M.h), fluo: bgs[bgi] === fl ? PW : fl }), n = chars(k).length; css(lay, paperBg(bgs[bgi]));
    const m = (X.idx + i) % 2 ? -1 : 1, wd = chipBlock(R, k, { x: m * 420, y: -40, maxW: 940, maxH: 690, size: n <= 3 && !lat ? 460 : 340, seed: X.seed + i, ang: -3 * m, fluo: bgs[bgi] === fl ? null : fl }), z = subStrip(R, k, { seed: X.seed, dark: bgs[bgi] !== K, maxW: 780, size: 44 }), ink = inkLayer(lay), x1 = ink.fillPath(bgs[bgi] === K ? PW : K); return { k, lay, R, pic, m, wd, z, x1 }; });
  const fx = scratchFx(root);
  return t => { copyJitter(1.3); const k = activeK(X.ks, t); cutHit(t, X.a, 30); P.forEach(q => cutHit(t, q.t, 15)); S.forEach(q => { show(q.lay, q.k === k); if (q.k !== k) return; const a = k === X.ks[0] ? X.a : L[k].t0 - .1, nB = Math.max(0, Math.floor(beatOf(t) + .02) - Math.floor(beatOf(a) + .08));   // 数的是歌的拍子，不是从这句开头数
     
    spin(q.R, (nB % 2 ? 2.4 : -1.6) * q.m, nB % 2 ? 1.06 : 1); jig(q.pic.e, t, { x: -q.m * 500, y: 20, rz: (nB % 2 ? -9 : 6) * q.m, s: dropIn(t, a - .06, 15) * (1 + .07 * pulse(t, 1, 6)), sd: 6 }, 1.4); q.pic.tick(t, 1.8); drawChips(q.wd, t, { wob: 1.8 }); slap(q.z, t, q.m * 420, 408, -2 * q.m); q.x1.setAttribute('d', nB % 2 ? crossD(960 - q.m * 830, 140, 62, 30, 40 + f2()) : ''); }); fx(2, X.idx); };
} };

/* 五、复印墙：同一个零件印了一整墙，每拍翻一批；字压在最前面 */
ZIN.layouts.wall = { heat: .78, bg: () => '满墙', maxW: 14, make(root, X) {
  const fl = fluoOf(X); css(root, paperBg(K)); const R = rig(root), C = 6, Rn = 3, cw = 372, chh = 400, cells = []; const nms = X.motifs.slice(0, 2);
  for (let j = 0; j < Rn; j++) for (let i = 0; i < C; i++) { const n = j * C + i, hot = n % 7 === (X.idx % 7), nm = nms[(i + j) % 2], M = MOTIFS[nm], s = Math.min(300 / M.w, 320 / M.h), c = paper(R, cw - 14, chh - 14, { bg: hot ? fl : (i + j) % 2 ? PW : K, seed: X.seed + n, cut: 8, sx: 6, sy: 7, shadowColor: '#000' }); const m = xcopy(c.face, nm, { w: M.w * s, fluo: hot ? PW : fl }); cells.push({ c, m, n, x: (i - (C - 1) / 2) * cw, y: (j - 1) * chh }); }
  const W2 = words(R, X, () => ({ x: 0, y: 10, maxW: 1640, maxH: 540, size: 300, ang: -3, fluo: fl, sub: { maxW: 1100, size: 56 } })), veil = el('div', Object.assign({ position: 'absolute', left: '-1100px', top: '-210px', width: '2200px', height: '420px', opacity: '.0' }, {}), R), fx = scratchFx(root), b0 = Math.floor(beatOf(X.a) + .1);
  return (t, lt, p) => { copyJitter(1.2); const k = activeK(X.ks, t), b = beatOf(t), nb = Math.floor(b + .02) - b0; cutHit(t, X.a, 26); X.ks.slice(1).forEach(q => cutHit(t, L[q].t0, 18)); spin(R, -2, lerp(1.0, 1.05, p));
    cells.forEach(q => { const on = lt > q.n % 5 * .03 - .05, fl2 = (q.n * 5 + nb) % 4 === 0, h = Math.exp(-fract(b) * 7); show(q.c, on); if (!on) return; tf(q.c, { x: q.x + (nb % 2 ? 30 : -30), y: q.y, rz: (hash(q.n + 3) - .5) * 5 + (fl2 ? h * 10 : 0), s: 1 + (fl2 ? .14 * h : 0) }); tf(q.m.e, { x: cw / 2 - 7, y: chh / 2 - 7, rz: ((q.n + nb) % 2 ? 7 : -7) }); q.m.tick(t, 1.6); }); drawWords(W2, t, k, 1.5); fx(1.6, X.idx); };
} };

/* 六、扫描：复印机的光条扫过去，扫到哪儿零件显到哪儿；字沿着底边一张张贴 */
ZIN.layouts.scan = { wide: true, heat: .2, bg: () => '网点', maxW: 14, make(root, X) {
  const fl = fluoOf(X), m = X.idx % 2 ? -1 : 1; css(root, paperBg(K)); const nm = X.motifs[0], M = MOTIFS[nm], s = Math.max(Math.min(1700 / M.w, 1500 / M.h), 1000 / M.w), sheet = el('div', Object.assign({ position: 'absolute', left: '0', top: '0', width: W + 'px', height: H + 'px', overflow: 'hidden' }, paperBg(PW)), root), dots = fullLayer(sheet), pic = xcopy(sheet, nm, { w: M.w * s, fluo: fl, edge: 0 }); css(dots, dotBg(30, .16)); const bar = el('div', { position: 'absolute', top: '0', left: '0', width: '60px', height: H + 'px', background: fl, borderLeft: `14px solid ${PW}`, borderRight: `14px solid ${PW}` }, root), rg = [regMark(root, 56), regMark(root, 56)];
  const foot = paper(root, 2000, 390, { bg: K, seed: X.seed, e: [14, 0, 0, 0], step: 14, rim: 7, sx: 0, sy: 0 }), W2 = words(root, X, () => ({ x: 960, y: 842, maxW: 1600, maxH: 250, size: 260, ang: 0, fluo: fl, sub: { dark: false, y: 1012, maxW: 1100, size: 42 } })), fx = scratchFx(root), dur = Math.min(X.dur * .5, MV.T.beatP * 3);
  return (t, lt, p) => { copyJitter(.8); const k = activeK(X.ks, t), q = lerp(X.idx ? .45 : .96, 1.06, ease.outCubic(clamp(lt / dur))), x = q * W; sheet.style.clipPath = m > 0 ? `inset(0 ${W - x}px 0 0)` : `inset(0 0 0 ${W - x}px)`; bar.style.transform = `translateX(${m > 0 ? x - 30 : W - x - 58}px)`; cutHit(t, X.a, 16);
    jig(pic.e, t, { x: 960 + m * lerp(50, -110, p), y: 400, rz: m * -3, s: lerp(1, 1.07, p) + .02 * pulse(t, 1, 6), sd: 8 }); pic.tick(t); tf(foot, { x: 960, y: 912 }); tf(rg[0], { x: 90, y: 90 }); tf(rg[1], { x: 1830, y: 90 }); drawWords(W2, t, k); fx(.6, X.idx); };
} };
ZIN.order = ['flyer', 'banner', 'scan', 'punch', 'tear', 'wall'];

/* 没人唱的地方：零件一拍一张往桌上拍 */
ZIN.gap = { bg: n => n % 2 ? '白' : '黑', make(root, X) {
  const fl = fluoOf(X); css(root, paperBg(X.tone % 2 ? PW : K)); const R = rig(root), n = Math.max(4, Math.min(10, Math.round(beatOf(X.b) - beatOf(X.a)))), r = rng(X.seed), names = X.motifs.slice(0, 3), b0 = Math.floor(beatOf(X.a) + .1), spots = [[-470, -120], [450, 110], [0, 0], [-560, 230], [520, -220], [60, -210], [-130, 230], [600, 260], [-620, -250], [0, 60]];
  const its = [...Array(n)].map((_, i) => { const nm = names[i % names.length], M = MOTIFS[nm], big = i % 3 === 2, s = Math.min((big ? 1050 : 720) / M.w, (big ? 860 : 600) / M.h), bg = [fl, PW, K][i % 3], c = paper(R, M.w * s + 130, M.h * s + 110, { bg, seed: X.seed + i, e: [8, 8, 8, 8], step: 14, rim: 6, sx: 12, sy: 14 }), m = xcopy(c.face, nm, { w: M.w * s, fluo: bg === fl ? PW : fl }); return { c, m, w: M.w * s + 130, h: M.h * s + 110, x: spots[i][0], y: spots[i][1], rz: (r() - .5) * 18, t: i ? BT(b0 + i) : X.a - .2 }; }), fx = scratchFx(root);
  return (t, lt, p) => { copyJitter(1.1); spin(R, lerp(-2, 2, p), lerp(1.06, 1, p)); its.forEach((q, i) => { const z = dropIn(t, q.t, 13); show(q.c, z > 0); if (!z) return; cutHit(t, q.t, 16); jig(q.c, t, { x: q.x, y: q.y, rz: q.rz, s: z, sd: i + 2 }, .7); tf(q.m.e, { x: q.w / 2, y: q.h / 2 }); q.m.tick(t, 1.6); }); fx(1.4, X.idx); };
} };
/* 片名和落版：一张演出传单，左边复印件，右边片名和节目单（整首歌词的小字） */
const zinTitle = (root, X, fin) => {
  const fl = PINK, T = MV.T; css(root, paperBg(fin ? K : fl)); const R = rig(root), F = paper(R, 1760, 960, { seed: X.seed, cut: 6, sx: 16, sy: 18 }), f = F.face, nm = X.motifs[0], M = MOTIFS[nm], s = Math.min(640 / M.w, 700 / M.h);
  box(f, 50, 46, 1660, 12, K); box(f, 50, 900, 1660, 24, K); const card = paper(f, 700, 760, { bg: fin ? fl : K, seed: X.seed + 1, e: [12, 12, 12, 12], rim: 6, sx: 10, sy: 12 }), pic = xcopy(f, nm, { w: M.w * s, fluo: fin ? PW : fl });
  const ch = [...(T.title || '')], g = el('div', { position: 'absolute', left: '0', top: '0' }, f), k = L.length; L.push({ i: k, line: -1, text: T.title || '', sub: '', t0: X.a, t1: X.b, chars: (/^[\x20-\x7e]+$/.test(T.title || '') ? (T.title || '').split(/\s+/) : ch).filter(c => c.trim()).map((c, i) => ({ c, t: X.a - .3 + i * .07 })) });
  const cs = T.title ? chipBlock(g, k, { x: 1240, y: 300, maxW: 900, maxH: 460, size: 340, seed: X.seed, ang: -2, fluo: fl }) : []; L.pop();
  const by = el('div', { position: 'absolute', left: '830px', top: '560px', width: '860px', fontFamily: font.hei, fontWeight: 900, fontSize: '40px', letterSpacing: '.06em', color: K, textAlign: 'center' }, f, T.artist || ''), list = tiny(f, LINES.map(l => l.text).join('　') + '　', 830, 6, { size: 24 }), tp = [tape(R, 240, 62, { seed: 3, color: 'rgba(237,234,224,.7)' }), tape(R, 240, 62, { seed: 4, color: 'rgba(237,234,224,.7)' })], ink = inkLayer(f, 1760, 960), lp = ink.linePath(K, 9), fx = scratchFx(root);
  return (t, lt, p) => { copyJitter(); cutHit(t, X.a, 24); spin(R, lerp(-2.4, -1, p), lerp(1.05, 1, ease.outCubic(p))); tf(F, { x: 0, y: 0 }); tf(card, { x: 430, y: 480, rz: -3 }); jig(pic.e, t, { x: 430, y: 480, rz: 3, s: 1 + .05 * pulse(t, 1, 6), sd: 3 }); pic.tick(t, 1.5); drawChips(cs, t, { wob: 1 }); tf(list, { x: 1255, y: 760 }); tf(tp[0], { x: -780, y: -470, rz: -36 }); tf(tp[1], { x: 780, y: -470, rz: 36 }); lp.setAttribute('d', loopD(430, 480, 400, 420, 9 + f2(), clamp(lt / .6))); fx(.8); };
};
ZIN.title = { bg: () => '粉', make: (root, X) => zinTitle(root, X, false) }; ZIN.end = { bg: () => '黑', make: (root, X) => zinTitle(root, X, true) };
DIRECT(ZIN); FINISH();
