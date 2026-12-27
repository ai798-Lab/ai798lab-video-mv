/* 导演：按歌词和拍点自动排镜头。每套风格只管提供版式，这里决定什么时候切、用哪个版式、配哪个画面零件。
 * 想自己指定，就在 board.js 里写 window.BOARD（见 references/storyboard.md），写了的照写的来，没写的自动排。 */
'use strict';
const snapBeat = t => BT(Math.floor(beatOf(t) + .08));        // 往前收到最近的拍点：切镜头永远不晚于开唱
/* 第 k 句从哪一刻切进来：先试拍点，再试半拍；都会切掉上一句最后一个字，就等上一句唱完再切 */
const cutInto = k => {
  const t0 = L[k].t0, pre = L[k - 1], safe = pre ? pre.chars[pre.chars.length - 1].t + .2 : -1, a = snapBeat(t0), h = BT(Math.floor(beatOf(t0) * 2 + .08) / 2);
  return a >= safe ? a : h >= safe ? h : Math.max(a, Math.min(safe, t0));
};
const loudAt = (a, b) => { const f = MV.T.fps, s = MV.T.loud.slice(Math.max(0, Math.floor(a * f)), Math.max(1, Math.ceil(b * f))); return s.length ? s.reduce((x, y) => x + y, 0) / s.length : .5; };

/* 切分：一行歌词一个镜头；一行太长（超过 maxBeats 拍）就按短句拆开；没人唱的空当单独成镜头 */
/* 太短的落版一闪而过，不如让最后一句多留一会儿；尾巴太长没人唱，就切一个空镜 */
const END_MIN = 1.6, TAIL_BARS = 1.1;
const cutShots = (o = {}) => {
  const maxB = o.maxBeats || 9, minB = o.minBeats || 3, end = MV.T.dur, out = [];
  LINES.forEach((ln, n) => {
    const ks = ln.parts, a = cutInto(ks[0]), next = LINES[n + 1] ? L[LINES[n + 1].parts[0]].t0 : end;
    const long = beatOf(Math.min(next, L[ks[ks.length - 1]].t1 + 1)) - beatOf(a) > maxB;
    if (!long || ks.length < 2) { out.push({ line: n, ks: [...ks], a }); return; }
    let cur = null; ks.forEach(k => { const s = cutInto(k); if (!cur || beatOf(s) - beatOf(cur.a) >= minB) { cur = { line: n, ks: [k], a: s }; out.push(cur); } else cur.ks.push(k); });
  });
  const all = [];
  const gap = (a, b, kind) => { const bars = Math.max(1, Math.round((beatOf(b) - beatOf(a)) / MV.bpb / 4)); let s = a; for (let i = 1; i <= bars; i++) { const e = i === bars ? b : snapBeat(a + (b - a) * i / bars + .02); if (e - s > .2) all.push({ kind, ks: [], a: s, b: e }); s = e; } };
  if (!out.length) gap(0, end, 'gap');
  out.forEach((s, i) => {
    if (i === 0 && s.a > .25) { if (s.a > BT(0) + .6) { const two = BT(MV.bpb * 2), q = snapBeat((two <= 4.6 ? two : BT(MV.bpb)) + .02); if (s.a - q > MV.T.beatP * MV.bpb) { all.push({ kind: 'title', ks: [], a: 0, b: q }); gap(q, s.a, 'gap'); } else gap(0, s.a, 'title'); } else s.a = 0; }   // 前奏长：片名停四五秒，后面接空镜
    else if (i === 0) s.a = 0;
    const last = L[s.ks[s.ks.length - 1]], nx = out[i + 1] ? out[i + 1].a : end, sung = snapBeat(last.t1 + MV.T.beatP * 1.2);
    s.kind = 'lyric';
    if (!out[i + 1]) { s.b = end - sung > END_MIN ? sung : end; all.push(s); if (s.b < end) all.push({ kind: 'end', ks: [], a: s.b, b: end }); return; }
    if (beatOf(nx) - beatOf(sung) > MV.bpb * TAIL_BARS) { s.b = sung; all.push(s); gap(sung, nx, 'gap'); } else { s.b = nx; all.push(s); }
  });
  return all;
};

/* 给镜头配零件：歌词里出现了零件的关键词就用它；没有就从这首歌已经用到的零件里轮着来 */
let onBus = false;                                     // 歌里已经有公交车，“站”就配站牌，不再配列车
const matchMotifs = s => { const hit = []; for (const name in MOTIFS) { if (name === (onBus ? 'train' : 'busstop') && !(name === 'busstop' && /站牌|车站|bus stop/i.test(s))) continue; let best = 1e9; for (const w of MOTIFS[name].keys || []) { const i = s.toLowerCase().search(new RegExp(/^[a-z ]+$/i.test(w) ? '\\b' + w.toLowerCase() : w)); if (i >= 0 && i < best) best = i; } if (best < 1e9) hit.push([best, name]); } return hit.sort((a, b) => a[0] - b[0]).map(x => x[1]); };
const NEUTRAL = ['city', 'moon', 'window', 'road', 'bird', 'lamp', 'wave', 'person'];

/* style = { layouts: {名字: {hot?:0~1, calm?:…, make(root, X) → draw(t, lt, p)}}, order:[…], title, gap, end, setup? } */
const DIRECT = style => {
  if (style.setup) style.setup();
  const STY = location.pathname.split('/').slice(-2)[0], shots = cutShots(style.cut || {}), all = window.BOARD || {}, own = all[STY] || {}, STYLES = ['typecard', 'papercut', 'zine', 'geometry'], used = new Set();
  /* 四种风格共用的写在外面，只给某一种风格的写在 BOARD.zine 这样的格子里，后者盖过前者 */
  const board = key => { for (const [o, pre] of [[all, ''], [own, STY + '.']]) if (o[key]) used.add(pre + key); return Object.assign({}, all[key], own[key]); };
  const whole = matchMotifs(LINES.map(l => l.text).join(' ')); onBus = whole.includes('bus') && !!MOTIFS.busstop; if (onBus) whole.splice(0, whole.length, ...matchMotifs(LINES.map(l => l.text).join(' ')));
  const pool = whole.length >= 3 ? whole : whole.concat(NEUTRAL.filter(n => !whole.includes(n))).slice(0, 4);
  const louds = shots.map(s => loudAt(s.a, s.b)), hi = Math.max(...louds), lo = Math.min(...louds); let recent = [], pi = 0, prev = '';
  shots.forEach((s, i) => {
    s.idx = i; s.seed = i * 7 + 3; s.energy = hi - lo > .08 ? (louds[i] - lo) / (hi - lo) : .5; s.dur = s.b - s.a;
    const bd = s.kind === 'lyric' ? Object.assign(board(s.line + 1), board((s.line + 1) + '.' + (LINES[s.line].parts.indexOf(s.ks[0]) + 1))) : board(s.kind);
    s.opt = bd.opt || {};
    let m = bd.motif ? [].concat(bd.motif) : s.ks.length ? matchMotifs(s.ks.map(txt).join(' ')) : [];
    for (let n = 0; m.length < 3 && n < pool.length * 2; n++) { const c = pool[pi++ % pool.length]; if (!m.includes(c)) m.push(c); }
    for (const c of NEUTRAL) if (m.length < 3 && !m.includes(c)) m.push(c);
    m.forEach(n => { if (!MOTIFS[n]) throw new Error('没有这个画面零件：' + n + '（可用的见 engine/motifs.js，或在 motifs.js 里新画）'); });
    s.motifs = m;
    /* 每个短句自己的零件：这句里有关键词就用对应的，没有就沿用本行的，再没有才按顺序分 */
    const hits = bd.motif ? [].concat(bd.motif) : s.ks.length ? matchMotifs(s.ks.map(txt).join(' ')) : [], from = hits.length ? hits : m;
    s.mOf = k => { const own = bd.motif ? [] : matchMotifs(txt(k)); return own[0] || from[Math.max(0, s.ks.indexOf(k)) % from.length]; };
    let make;
    /* 底色：版式报出自己能用哪几种底（bg(第几号, 几句词) → 颜色名，或 [开头, 结尾]），这里挑一个和上一镜不撞的 */
    const nB = Math.max(1, s.ks.length), bgOf = (q, n) => q.bg ? [].concat(q.bg(n, nB)) : ['']; let q0 = null;
    const free = q => { for (let n = 0; n < 6; n++) { const c = bgOf(q, i + n)[0]; if (!c || c !== prev) return i + n; } return -1; };
    if (s.kind !== 'lyric') { q0 = style[s.kind] || style.gap; make = q0.make; }
    else {
      const names = style.order || Object.keys(style.layouts); let pick = bd.layout;
      if (pick && !style.layouts[pick]) throw new Error('没有这个版式：' + pick + '，可用：' + names.join(' '));
      if (!pick) { let best = -1e9; names.forEach((n, j) => { const q = style.layouts[n], ok = s.ks.every(k => phraseW(k) <= (q.maxW || 14)) && s.ks.length <= (q.maxPhrases || 9); const sc = (ok ? 0 : -9) - Math.abs((q.heat != null ? q.heat : .5) - s.energy) * 1.2 - (recent.includes(n) ? 3 / (recent.length - recent.indexOf(n)) : 0) - (i === 0 && q.first === false ? 6 : 0) - (free(q) < 0 ? .5 : 0) - (q.wide && MOTIFS[m[0]].h > MOTIFS[m[0]].w * 1.3 ? .8 : 0) - j * .001; if (sc > best) { best = sc; pick = n; } }); }
      s.layout = pick; recent.push(pick); if (recent.length > 3) recent.shift(); q0 = style.layouts[pick]; make = q0.make;
    }
    s.tone = bd.tone != null ? bd.tone : Math.max(free(q0), i); const bgs = bgOf(q0, s.tone); s.bg = bgs[0]; s.same = !!s.bg && s.bg === prev; prev = bgs[bgs.length - 1];
    MV.shot({ id: `${String(i + 1).padStart(2, '0')}-${s.layout || s.kind}`, a: s.a, b: s.b + (i === shots.length - 1 ? 1 : 0), z: 0, build: root => { const d = make(root, s); return { d }; }, draw: (S, lt, p, t) => S.d && S.d(t, lt, clamp(p)) });
  });
  MV.plan = shots.map(s => ({ i: s.idx + 1, kind: s.kind, layout: s.layout || '', bg: s.bg || '', same: s.same, line: s.kind === 'lyric' ? s.line + 1 : '', text: s.ks.map(txt).join(' '), motifs: s.motifs, a: +s.a.toFixed(3), b: +s.b.toFixed(3), beat: +beatOf(s.a).toFixed(2), energy: +s.energy.toFixed(2) }));
  MV.warn = Object.keys(all).filter(k => !STYLES.includes(k) && !used.has(k)).concat(Object.keys(own).filter(k => !used.has(STY + '.' + k)).map(k => STY + ' 里的 ' + k));
  return shots;
};
