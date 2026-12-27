/* 字卡闪切 · 七个版式。每个版式只拿到「哪几句词、哪几个零件、多热闹」，不认识具体的歌。 */
'use strict';
const TYP = { cut: { maxBeats: 9 }, layouts: {}, setup: mkLyrics };
/* 一句里最适合放大的字：跳过「的了着」一类虚字 */
const WEAK = new Set([...'的了着过在是我你他她它这那就也都和与啊吧呢吗把被还又再很一个のはがをにでともてるたさなよねか', 'the', 'a', 'an', 'to', 'of', 'in', 'on', 'and', 'is', 'it', 'i', 'my', 'me', 'for']);
const keyChars = ks => { const all = ks.flatMap(k => chars(k)), ok = c => !WEAK.has(c.c.toLowerCase()), i0 = all.findIndex(ok); return i0 < 0 ? all : all.filter((c, i) => i < i0 || ok(c)); };   // 第一个实字还没唱到时，先放前面的虚字，不抢唱

/* 一、制图：零件的线稿一笔笔画出来，配尺寸线和轴线 */
TYP.layouts.plan = { heat: .2, first: false, bg: n => n % 4 === 3 ? '黑' : '白', maxW: 14, make(root, X) {
  const bg = X.tone % 4 === 3 ? K : P, ink = bg === P ? K : P; css(root, { background: bg }); const R0 = el('div', { position: 'absolute', left: '0', top: '0' }, root);
  const ms = X.ks.map(k => { const nm = X.mOf(k), f = fitM(nm, 1120, 520), m = lineArt(R0, nm, bg, f), w = m.w, h = m.h, x0 = STAGE - w / 2, x1 = STAGE + w / 2, yb = CY + h / 2 + 44, xl = x0 - 44, y0 = CY - h / 2, y1 = CY + h / 2; let s = `<path d="M${x0} ${yb}H${x1}M${xl} ${y0}V${y1}" stroke="${ink}" stroke-width="1.2" fill="none"/>`;
    const n = 8; for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); s += `<path d="M${x} ${yb - (i % 4 ? 5 : 11)}V${yb + (i % 4 ? 5 : 11)}M${x - 5} ${yb + 5}l10 -10" stroke="${ink}" stroke-width="1.2"/>`; } for (let i = 0; i <= 4; i++) { const y = lerp(y0, y1, i / 4); s += `<path d="M${xl - 7} ${y}h14M${xl - 5} ${y + 5}l10 -10" stroke="${ink}" stroke-width="1.2"/>`; }
    const g = svg(R0, W, H, s); tf(g, { x: AX, y: CY }); return { k, m, g }; });
  const ax = svg(R0, W, H, `<path d="M${STAGE} 150V930M110 ${CY}H1420" stroke="${ink}" stroke-width="1" stroke-dasharray="30 8 3 8" opacity=".4"/>`); tf(ax, { x: AX, y: CY });
  return (t, lt, p) => { const k = activeK(X.ks, t); R0.style.transform = `translateY(${lerp(16, -16, p).toFixed(2)}px)`; ms.forEach((q, i) => { const v = q.k === k; on(q.m.e, v); on(q.g, v); if (!v) return; const a = i ? L[k].t0 - .1 : X.a - .35, z = clamp((t - a) / (MV.T.beatP * 3)); q.m.draw(ease.inOutQuad(z)); tf(q.m.e, { x: STAGE, y: CY }); q.m.tick(t, clamp(z * 2 - 1)); q.g.style.clipPath = `inset(0 ${((1 - ease.outCubic(z)) * 100).toFixed(1)}% 0 0)`; }); G.ink = ink; };
} };

/* 二、光缝：黑里一道缝，每拍宽一点，零件从缝里露出来 */
TYP.layouts.slit = { heat: .32, first: false, bg: () => '黑', maxW: 14, make(root, X) {
  css(root, { background: K }); const win = layer(root, P), nm = X.motifs[0], m = lineArt(win, nm, P, fitM(nm, 1000, 600)), n = spr(root, { fontFamily: font.song, fontSize: '28px', letterSpacing: '.08em', color: pa(.75) }, String(X.idx + 1).padStart(2, '0')), nb = Math.max(2, Math.round(beatOf(X.b) - beatOf(X.a)));
  return (t, lt, p) => { const b = beatOf(t) - beatOf(X.a), i = Math.floor(b + .02), e = ease.outExpo(clamp(fract(b + .02) * 2.4)), at = j => j <= 0 ? 90 : Math.min(1120, 90 + 1030 * Math.pow(j / Math.max(2, nb - 1), 1.35)), w = lerp(at(i), at(i + 1), e * .999), x0 = STAGE - w / 2; win.style.clipPath = `inset(170px ${W - x0 - w}px 170px ${x0}px)`; m.draw(1); tf(m.e, { x: STAGE + lerp(30, -30, p), y: CY }); m.tick(t); tf(n, { x: x0 - 20, y: 896, ax: 1, ay: .5 }); G.ink = P; };
} };

/* 三、黑房间：走廊尽头的光越开越大，镜头贴着地面往前走 */
TYP.layouts.room = { heat: .42, first: false, bg: () => '黑', maxW: 14, make(root, X) {
  const S = mkRoom(root, X.motifs[0]); S.m.draw(1); const w1 = X.energy > .6 ? 1100 : 760;
  return (t, lt, p) => { S.sc.cam({ x: 180, y: -120, z: lerp(-250, -1250, ease.inOutSine(p)), rx: 5, ry: -3, fov: 60 }); S.open(lerp(60, w1, ease.inOutCubic(clamp(lt / Math.max(.8, X.dur * .6))))); S.m.tick(t); G.ink = P; };
} };

/* 四、一字一卡：唱一个字换一张卡，底色在白、黑、红之间跳 */
TYP.layouts.flash = { heat: .95, bg: n => [n % 2 ? '黑' : '白', '红'], maxW: 12, make(root, X) {
  const cs = X.ks.flatMap(k => chars(k)), bgs = [P, K, R], S = cs.map((c, i) => { const strong = !WEAK.has(c.c.toLowerCase()), bg = i === cs.length - 1 && strong ? R : [P, K][(i + X.tone) % 2], e = glyph(root, c.c, strong ? 640 : 460, bg === P ? K : P, FACES[(i + X.idx) % 3]); return { e, bg, t0: i ? c.t : X.a - 1, sing: c.t }; });
  return t => { let cur = S[0]; for (const s of S) if (t >= s.t0) cur = s; for (const s of S) on(s.e, s === cur && t >= s.sing - .03); const dt = Math.max(0, t - cur.sing); tf(cur.e, { x: STAGE + 90, y: CY, s: 1 + .05 * Math.exp(-dt * 14) + dt * .012 }); root.style.background = cur.bg; G.ink = cur.bg === P ? K : P; };
} };

/* 五、墨圆：字立在墨圆里，每拍从圆边放出一圈细线 */
TYP.layouts.ring = { heat: .7, bg: () => '白', maxW: 12, make(root, X) {
  const cs = keyChars(X.ks), D = 560, b0 = Math.floor(beatOf(X.a) + .1), rs = svg(root, W, H, [...Array(8)].map(() => `<circle cx="${STAGE}" cy="${CY}" r="${D / 2}" fill="none" stroke-width="1.6"/>`).join('')), rc = [...rs.querySelectorAll('circle')], disc = circ(root, D, K); tf(rs, { x: AX, y: CY });
  const gs = cs.map((c, i) => ({ t: c.t - .03, e: glyph(root, c.c, Math.min(340, 470 / unitW(c.c)), P, FACES[i % 3]) }));
  return (t, lt) => { const b = beatOf(t), n = Math.floor(b + .02) - b0, half = Math.floor(n / MV.bpb) % 2, bg = half ? R : P; root.style.background = bg; let cur = null; for (const g of gs) if (t >= g.t) cur = g; for (const g of gs) on(g.e, g === cur); if (cur) tf(cur.e, { x: STAGE, y: CY, s: 1 + .12 * Math.exp(-(t - cur.t) * 14) }); tf(disc, { x: STAGE, y: CY, s: 1 + .03 * pulse(t, 1, 8) });
    rc.forEach((c, i) => { const age = (b - b0 - (n - i)) / 3.2, v = n - i >= -2 && age >= 0 && age < 1; c.style.display = v ? '' : 'none'; if (!v) return; c.setAttribute('r', (D / 2 + 760 * ease.outQuad(age)).toFixed(1)); c.setAttribute('stroke', half ? P : K); c.setAttribute('opacity', (1 - age * age).toFixed(3)); }); G.ink = half ? P : K; };
} };

/* 六、字雨：这句词一列列往上滚，到下一小节整屏翻红 */
TYP.layouts.rain = { heat: .6, bg: () => '白', maxW: 14, make(root, X) {
  const nm = X.motifs[0], cols = [], r = rng(X.seed), sizes = [58, 30, 44, 24, 36, 52, 27, 40, 25, 47]; let x = 130; const s0 = X.ks.map(txt).join('　'); for (let j = 0; x < 1380; j++) { const fs = sizes[j % sizes.length], e = vt(root, s0 + '　', { fontSize: fs + 'px', letterSpacing: '.36em', color: 'inherit', fontWeight: j % 3 ? 400 : 700 }), rep = Math.ceil(2400 / (fs * 1.36 * Math.max(4, [...s0].length))) + 1; e.textContent = (s0 + '　').repeat(rep); cols.push({ e, x: x + fs / 2, v: lerp(90, 240, r()) * (.6 + fs / 80), loop: 0, ph: r(), a: lerp(.45, 1, clamp((fs - 24) / 30)), rep }); x += fs + 26 + r() * 26; }
  const card = box(root, 0, 0, 0, 0, 'none'), mw = 560, mh = 560; const mP = [P, R].map(bg => { const c = box(card, STAGE - mw / 2, CY - mh / 2, mw, mh, bg), m = lineArt(c, nm, bg, fitM(nm, mw * .8, mh * .8)); m.draw(1); return { c, m, bg }; });
  return (t, lt) => { const red = beatOf(t) - beatOf(X.a) >= MV.bpb - .03 && Math.floor((beatOf(t) - beatOf(X.a) + .03) / MV.bpb) % 2 === 1; root.style.background = red ? R : P; root.style.color = red ? K : R; G.ink = red ? P : K; mP.forEach(q => { on(q.c, (q.bg === R) === red); tf(q.m.e, { x: mw / 2, y: mh / 2, s: 1 + .04 * pulse(t, 1, 7) }); q.m.tick(t, 1.4); }); cols.forEach(c => { if (!c.loop) c.loop = (c.e.offsetHeight || 2400) / c.rep; tf(c.e, { x: c.x, y: -((c.v * lt + c.ph * c.loop) % c.loop), ay: 0 }); c.e.style.opacity = red ? Math.min(1, c.a + .2) : c.a; }); };
} };

/* 七、报纸：一拍翻一版，唱到的字用朱红大字压在上面 */
TYP.layouts.news = { heat: .82, bg: () => '白', maxW: 14, make(root, X) {
  css(root, { background: P }); const n = Math.min(12, Math.max(2, Math.ceil(beatOf(X.b) - beatOf(X.a) + .1))), pages = [...Array(n)].map((_, i) => mkPage(root, X.seed + i, X.motifs[i % X.motifs.length])), b0 = Math.floor(beatOf(X.a) + .1); box(root, 1452, 0, 1, H, K); const cs = keyChars(X.ks), gs = cs.map((c, i) => ({ t: c.t - .03, e: glyph(root, c.c, Math.min(640, 1200 / unitW(c.c)), R, { fontWeight: 700, mixBlendMode: 'multiply' }) }));
  return t => { const i = clamp(Math.floor(beatOf(t) + .02) - b0, 0, n - 1); pages.forEach((e, j) => { on(e, j === i); if (j === i && e._m) { e._m.draw(1); e._m.tick(t); } }); let cur = null; for (const g of gs) if (t >= g.t) cur = g; for (const g of gs) on(g.e, g === cur); if (cur) tf(cur.e, { x: 763, y: CY, s: 1 + .1 * Math.exp(-(t - cur.t) * 14) }); G.ink = K; };
} };
TYP.order = ['plan', 'room', 'slit', 'flash', 'rain', 'ring', 'news'];

/* 没人唱的地方：一拍一张线稿卡，白黑相间，每四张来一张红 */
TYP.gap = { make(root, X) {
  const n = clamp(Math.round((beatOf(X.b) - beatOf(X.a)) / 2), 2, 8), cards = [...Array(n)].map((_, i) => { const bg = i % 4 === 3 ? R : i % 2 ? K : P, lay = layer(root, bg), nm = X.motifs[i % X.motifs.length], m = lineArt(lay, nm, bg, fitM(nm, 1300, 620)); return { bg, lay, m }; }), b0 = beatOf(X.a);
  return (t, lt) => { const b = (beatOf(t) - b0) / 2, i = Math.min(n - 1, Math.floor(b + .01)); cards.forEach((c, j) => { on(c.lay, j === i); if (j !== i) return; const q = clamp(b - i); c.m.draw(ease.outCubic(clamp(q * 1.6 + .3))); tf(c.m.e, { x: AX, y: CY, s: lerp(1, 1.04, q) }); c.m.tick(t); G.ink = c.bg === P ? K : P; }); };
} };
const typTitle = (root, X, fin) => {
  const bg = fin ? P : K, ink = fin ? K : P, T = MV.T, s = T.title || '', lat = isLatin(s || ' '); css(root, { background: bg }); const nm = X.motifs[0], m = lineArt(root, nm, bg, fitM(nm, 620, 460)), n = Math.max(1, [...s].reduce((a, c) => a + unitW(c), 0));
  const ti = lat ? spr(root, { fontFamily: font.song, fontWeight: 700, fontSize: Math.min(130, 900 / n) + 'px', color: ink, whiteSpace: 'pre' }, s) : vt(root, s, { fontWeight: 700, fontSize: Math.min(118, 600 / (n * 1.3)) + 'px', letterSpacing: '.3em', color: ink }), by = spr(root, { fontFamily: font.song, fontSize: '30px', letterSpacing: '.2em', color: ink, whiteSpace: 'pre' }, T.artist || ''), line = box(root, AX, 200, 2, 680, ink), seal = s && !lat ? spr(root, { width: '64px', height: '64px', background: R, color: P, fontFamily: font.song, fontWeight: 700, fontSize: '42px', lineHeight: '62px', textAlign: 'center' }, [...s][0]) : null;
  return (t, lt) => { const q = ease.inOutCubic(clamp((lt + .25) / 1.1)); m.draw(q); tf(m.e, { x: 540, y: CY }); m.tick(t); line.style.transform = `scaleY(${q})`; if (lat) tf(ti, { x: 1040, y: CY, ax: 0 }); else tf(ti, { x: 1200, y: 236, ax: .5, ay: 0 }); tf(by, { x: 1080, y: 850, ax: 0, ay: .5 }); if (seal) { on(seal, lt > MV.T.beatP * 2); tf(seal, { x: 1310, y: 270, rz: -2 }); } G.show = 0; };
};
TYP.title = { bg: () => '黑', make: (root, X) => typTitle(root, X, false) }; TYP.end = { bg: () => '白', make: (root, X) => typTitle(root, X, true) };
DIRECT(TYP); FINISH();
