/* ai798lab-video-mv 引擎：时间轴 + DOM/CSS 3D 摄影机 + 后期（抖动、动态模糊、色散、辉光、颗粒、暗角、遮幅）
 * 约定：所有画面只由 renderFrame(f) 决定，不用 CSS 动画、计时器、Math.random、Date，保证逐帧渲染可重复。
 * 时间表在 window.TIMING（由 scripts/make_timing.py 生成）。用法见 references/engine.md。 */
(() => {
'use strict';
const T = window.TIMING;
const W = 1920, H = 1080;
const MV = window.MV = { W, H, fps: T.fps, T, frames: T.frames, shots: [], t: 0, f: 0, assets: [] };
const RENDER = /[?&]render\b/.test(location.search);
const ENGINE_DIR = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
MV.RENDER = RENDER;

/* ---------- 数学 ---------- */
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const fract = x => x - Math.floor(x);
const map = (x, a, b, c = 0, d = 1, e) => { let p = clamp((x - a) / (b - a)); if (e) p = e(p); return c + (d - c) * p; };
const ease = {
  linear: t => t,
  inQuad: t => t * t, outQuad: t => 1 - (1 - t) * (1 - t), inOutQuad: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  inCubic: t => t * t * t, outCubic: t => 1 - Math.pow(1 - t, 3), inOutCubic: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  inQuart: t => t * t * t * t, outQuart: t => 1 - Math.pow(1 - t, 4), inOutQuart: t => t < .5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2,
  inExpo: t => t === 0 ? 0 : Math.pow(2, 10 * t - 10), outExpo: t => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
  inOutExpo: t => t === 0 ? 0 : t === 1 ? 1 : t < .5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2,
  inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
  outBack: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  inBack: t => { const c1 = 1.70158, c3 = c1 + 1; return c3 * t * t * t - c1 * t * t; },
  outElastic: t => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI) / 3) + 1,
  step: n => t => Math.floor(t * n) / n,           // 一拍一动（抽帧感）
};
const hash = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453123);
const hash2 = (a, b) => hash(a * 157.31 + b * 31.17 + .5);
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const noise = (x, seed = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 91.7), hash(i + 1 + seed * 91.7), u) * 2 - 1; };
/* 关键帧：kf(t, [[t0,v0],[t1,v1,easeFn],...])，v 可以是数或数组；easeFn 作用在「到达这一帧」的那一段 */
const kf = (t, keys) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, v0] = keys[i - 1], [t1, v1, e] = keys[i]; let p = (t - t0) / (t1 - t0 || 1); if (e) p = e(p);
      return Array.isArray(v0) ? v0.map((v, j) => lerp(v, v1[j], p)) : lerp(v0, v1, p);
    }
  }
  return keys[keys.length - 1][1];
};

/* ---------- 音乐时间 ---------- */
/* 速度稳的歌只用 beat0 + 拍长；速度会漂的歌在 T.beats 里给出每一拍的秒数，拍与拍之间线性插值，两头按平均拍长外推 */
const BB = T.beats && T.beats.length > 2 ? T.beats : null, BPB = MV.bpb = T.beatsPerBar || 4;
const beatT = b => {                               // 第 b 拍的秒数（可以是小数）
  if (!BB) return T.beat0 + b * T.beatP;
  const n = BB.length - 1; if (b <= 0) return BB[0] + b * T.beatP; if (b >= n) return BB[n] + (b - n) * T.beatP;
  const i = Math.floor(b); return BB[i] + (BB[i + 1] - BB[i]) * (b - i);
};
const beatOf = t => {
  if (!BB) return (t - T.beat0) / T.beatP;
  const n = BB.length - 1; if (t <= BB[0]) return (t - BB[0]) / T.beatP; if (t >= BB[n]) return n + (t - BB[n]) / T.beatP;
  let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (BB[m] <= t) lo = m; else hi = m; } return lo + (t - BB[lo]) / (BB[hi] - BB[lo]);
};
const barT = b => beatT(b * BPB);                  // 第 b 小节的秒数
const barOf = t => beatOf(t) / BPB;
/* 拍脉冲：每 every 拍打一下，指数衰减，返回 0..1 */
const pulse = (t, every = 1, decay = 5, offset = 0) => { const ph = fract((beatOf(t) - offset) / every); return Math.exp(-ph * every * decay); };
/* 单次冲击：t0 之后指数衰减 */
const hit = (t, t0, decay = 8) => t < t0 ? 0 : Math.exp(-(t - t0) * decay);
/* 音频包络（逐帧）：name = env | low | mid | hi | loud */
const env = (name, t) => { const a = name === 'loud' ? T.loud : T.env[name]; return a[clamp(Math.floor(t * T.fps), 0, a.length - 1)]; };
/* 歌词工具：lyric(i) 取第 i 句；charT(i, j) 第 i 句第 j 个字的时间 */
const lyric = i => T.lyrics[i];

/* ---------- DOM ---------- */
const css = (e, s) => { for (const k in s) { if (k.startsWith('--')) e.style.setProperty(k, s[k]); else e.style[k] = s[k]; } return e; };
const el = (tag, style, parent, html) => { const e = document.createElement(tag); if (style) css(e, style); if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
/* 精灵：以自身中心（或 ax/ay 锚点）定位的绝对定位元素，配合 tf() 使用 */
const spr = (parent, style, html) => el('div', Object.assign({ position: 'absolute', left: '0', top: '0', transformOrigin: '0 0', whiteSpace: 'nowrap', lineHeight: '1' }, style || {}), parent, html);
/* 变换：x,y,z 像素；rx,ry,rz 度；s/sx/sy 缩放；skx 斜切；ax,ay 锚点（0..1，默认中心 .5） */
const tf = (e, o) => {
  const sx = (o.sx != null ? o.sx : 1) * (o.s != null ? o.s : 1), sy = (o.sy != null ? o.sy : 1) * (o.s != null ? o.s : 1);
  e.style.transform = `translate3d(${o.x || 0}px,${o.y || 0}px,${o.z || 0}px)` +
    (o.ry ? ` rotateY(${o.ry}deg)` : '') + (o.rx ? ` rotateX(${o.rx}deg)` : '') + (o.rz ? ` rotateZ(${o.rz}deg)` : '') +
    (o.skx ? ` skewX(${o.skx}deg)` : '') + ((sx !== 1 || sy !== 1) ? ` scale(${sx},${sy})` : '') +
    ` translate(${-(o.ax != null ? o.ax : .5) * 100}%,${-(o.ay != null ? o.ay : .5) * 100}%)`;
  return e;
};
const show = (e, v) => { e.style.display = v ? '' : 'none'; return e; };
/* 把一段文字拆成逐字 span（inline-block，可单独变换） */
const split = (parent, str, style) => [...str].map(c => el('span', Object.assign({ display: 'inline-block', whiteSpace: 'pre' }, style || {}), parent, c === ' ' ? '&nbsp;' : c));
/* 图片资源：登记后会在开拍前全部加载解码 */
const img = (src, style, parent) => { const e = el('img', Object.assign({ position: 'absolute', left: '0', top: '0', transformOrigin: '0 0', display: 'block' }, style || {}), parent); e.decoding = 'sync'; e.src = src; MV.assets.push(e); return e; };
const preload = src => { const e = new Image(); e.src = src; MV.assets.push(e); return src; };
/* 剪影：用图片的透明通道做遮罩，颜色由 background 决定（可随时换色） */
const sil = (src, w, h, color, parent) => { preload(src); return spr(parent, { width: w + 'px', height: h + 'px', background: color || '#000', webkitMaskImage: `url("${src}")`, webkitMaskSize: '100% 100%', webkitMaskRepeat: 'no-repeat', maskImage: `url("${src}")`, maskSize: '100% 100%', maskRepeat: 'no-repeat' }); };

/* ---------- 3D 场景：CSS perspective 摄影机 ---------- */
/* 世界坐标：x 右、y 下、z 朝观众为正；摄影机默认看向 -z。cam({x,y,z,rx,ry,rz,fov})：ry>0 向右摇，rx>0 向上仰，rz>0 顺时针滚转 */
const scene3d = (root, style) => {
  const scene = el('div', Object.assign({ position: 'absolute', left: '0', top: '0', width: W + 'px', height: H + 'px', overflow: 'hidden' }, style || {}), root);
  const world = el('div', { position: 'absolute', left: '50%', top: '50%', width: '0', height: '0', transformStyle: 'preserve-3d' }, scene);
  const o = { scene, world, P: 1000, c: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, fov: 50 } };
  o.cam = c => {
    c = o.c = Object.assign({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, fov: 50 }, c);
    const P = o.P = (H / 2) / Math.tan(c.fov * Math.PI / 360);
    scene.style.perspective = P + 'px';
    world.style.transform = `translateZ(${P}px) rotateZ(${-c.rz}deg) rotateX(${c.rx}deg) rotateY(${c.ry}deg) translate3d(${-c.x}px,${-c.y}px,${-c.z}px)`;
    return o;
  };
  /* 世界点到摄影机的纵深（>0 在镜头前） */
  o.depth = p => {
    const c = o.c, d2r = Math.PI / 180; let x = (p.x || 0) - c.x, y = (p.y || 0) - c.y, z = (p.z || 0) - c.z;
    let a = c.ry * d2r, x1 = x * Math.cos(a) + z * Math.sin(a), z1 = -x * Math.sin(a) + z * Math.cos(a);
    a = c.rx * d2r; const z2 = y * Math.sin(a) + z1 * Math.cos(a);
    return -z2;
  };
  /* 放置物体：自动近裁剪；opt.dof 景深强度（配合 opt.focus 对焦距离）；opt.fog=[近,远] 远处淡出；opt.a 基础不透明度 */
  o.put = (e, pos, opt) => {
    opt = opt || {}; const d = o.depth(pos);
    if (d < (opt.near != null ? opt.near : o.P * 0.06)) { e.style.display = 'none'; return d; }
    e.style.display = ''; tf(e, pos);
    let a = opt.a != null ? opt.a : 1;
    if (opt.fog) a *= 1 - clamp((d - opt.fog[0]) / (opt.fog[1] - opt.fog[0]));
    if (opt.fadeNear) a *= clamp((d - o.P * 0.06) / opt.fadeNear);
    e.style.opacity = a;
    if (opt.dof) { const b = Math.min(opt.maxBlur || 40, Math.abs(d - (opt.focus || o.P)) / (opt.focus || o.P) * opt.dof * (o.P / Math.max(d, 1))); e.style.filter = b > .4 ? `blur(${b.toFixed(1)}px)` : ''; }
    return d;
  };
  o.add = (style, html) => spr(world, style, html);
  o.cam(o.c);
  return o;
};

/* ---------- 舞台与后期 ---------- */
const stage = el('div', { position: 'absolute', left: '50%', top: '50%', width: W + 'px', height: H + 'px', overflow: 'hidden', background: '#000', transformOrigin: 'center center' }, document.body);
stage.id = 'stage';
const view = el('div', { position: 'absolute', left: '0', top: '0', width: W + 'px', height: H + 'px', transformOrigin: '50% 50%', background: '#000' }, stage);
const fxLayer = el('div', { position: 'absolute', left: '0', top: '0', width: W + 'px', height: H + 'px', pointerEvents: 'none' }, stage);
const svgNS = 'http://www.w3.org/2000/svg';
const svgHost = el('div', { position: 'absolute', width: '0', height: '0', overflow: 'hidden' }, document.body);
svgHost.innerHTML = `<svg xmlns="${svgNS}" width="0" height="0"><defs>
<filter id="mv-mblur" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB"><feGaussianBlur id="mv-mblur-g" stdDeviation="0 0"/></filter>
<filter id="mv-ca" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
<feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/><feOffset id="mv-ca-r" in="r" dx="0" dy="0" result="ro"/>
<feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>
<feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/><feOffset id="mv-ca-b" in="b" dx="0" dy="0" result="bo"/>
<feBlend in="ro" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="bo" mode="screen"/></filter>
<filter id="mv-bloom" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
<feComponentTransfer in="SourceGraphic" result="hi"><feFuncR type="linear" slope="3" intercept="-1.9"/><feFuncG type="linear" slope="3" intercept="-1.9"/><feFuncB type="linear" slope="3" intercept="-1.9"/></feComponentTransfer>
<feGaussianBlur in="hi" stdDeviation="22" result="glow"/>
<feComponentTransfer in="glow" result="glow2"><feFuncR id="mv-bloom-r" type="linear" slope="1"/><feFuncG id="mv-bloom-g" type="linear" slope="1"/><feFuncB id="mv-bloom-b" type="linear" slope="1"/></feComponentTransfer>
<feBlend in="SourceGraphic" in2="glow2" mode="screen"/></filter>
</defs></svg>`;
const $ = id => document.getElementById(id);
const flashEl = el('div', { position: 'absolute', inset: '0', opacity: '0' }, fxLayer);
const vigEl = el('div', { position: 'absolute', inset: '0', background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,.55) 100%)', opacity: '0' }, fxLayer);
const grainEl = el('div', { position: 'absolute', left: '-64px', top: '-64px', width: (W + 128) + 'px', height: (H + 128) + 'px', mixBlendMode: 'overlay', opacity: '0' }, fxLayer);
const barT_ = el('div', { position: 'absolute', left: '0', top: '0', width: '100%', height: '0', background: '#000' }, fxLayer);
const barB_ = el('div', { position: 'absolute', left: '0', bottom: '0', width: '100%', height: '0', background: '#000' }, fxLayer);
(() => { // 颗粒贴图（固定种子，保证每次渲染一致）
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), d = g.createImageData(512, 512), r = rng(798);
  for (let i = 0; i < d.data.length; i += 4) { const v = 128 + ((r() + r() + r()) / 3 - .5) * 190; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); grainEl.style.backgroundImage = `url(${c.toDataURL()})`;
})();
/* 每帧开头重置为 MV.look（各版自己的默认质感），镜头里按需覆盖 MV.post.xxx */
MV.look = { grain: .16, vignette: .5, bars: 0, bloom: 0, sat: 1, contrast: 1, bright: 1 };
const postDefaults = () => Object.assign({ shakeX: 0, shakeY: 0, rot: 0, zoom: 1, blurX: 0, blurY: 0, ca: 0, caY: 0, flash: 0, flashColor: '#fff', flashBlend: 'normal', invert: 0, hue: 0, bg: '#000' }, MV.look);
MV.post = postDefaults();
const applyPost = () => {
  const p = MV.post, f = [];
  view.style.transform = (p.shakeX || p.shakeY || p.rot || p.zoom !== 1) ? `translate(${p.shakeX}px,${p.shakeY}px) rotate(${p.rot}deg) scale(${p.zoom})` : '';
  if (p.blurX > .3 || p.blurY > .3) { $('mv-mblur-g').setAttribute('stdDeviation', `${p.blurX.toFixed(1)} ${p.blurY.toFixed(1)}`); f.push('url(#mv-mblur)'); }
  if (Math.abs(p.ca) > .3 || Math.abs(p.caY) > .3) { $('mv-ca-r').setAttribute('dx', p.ca.toFixed(1)); $('mv-ca-r').setAttribute('dy', p.caY.toFixed(1)); $('mv-ca-b').setAttribute('dx', (-p.ca).toFixed(1)); $('mv-ca-b').setAttribute('dy', (-p.caY).toFixed(1)); f.push('url(#mv-ca)'); }
  if (p.bloom > .02) { for (const k of 'rgb') $('mv-bloom-' + k).setAttribute('slope', p.bloom.toFixed(2)); f.push('url(#mv-bloom)'); }
  if (p.sat !== 1) f.push(`saturate(${p.sat})`); if (p.contrast !== 1) f.push(`contrast(${p.contrast})`); if (p.bright !== 1) f.push(`brightness(${p.bright})`);
  if (p.hue) f.push(`hue-rotate(${p.hue}deg)`); if (p.invert) f.push(`invert(${p.invert})`);
  view.style.filter = f.join(' ');
  stage.style.background = p.bg;
  flashEl.style.opacity = p.flash; flashEl.style.background = p.flashColor; flashEl.style.mixBlendMode = p.flashBlend;
  vigEl.style.opacity = p.vignette;
  grainEl.style.opacity = p.grain; grainEl.style.backgroundPosition = `${Math.floor(hash(MV.f * 1.7) * 512)}px ${Math.floor(hash(MV.f * 3.1 + 9) * 512)}px`;
  barT_.style.height = barB_.style.height = p.bars + 'px';
};
/* 手持抖动：给 post 加一点低频晃动；amp 像素 */
const handheld = (t, amp = 4, speed = 1.3, seed = 0) => { MV.post.shakeX += noise(t * speed, seed + 1) * amp; MV.post.shakeY += noise(t * speed * 1.13, seed + 2) * amp; MV.post.rot += noise(t * speed * .7, seed + 3) * amp * .04; };
/* 冲击抖动：k 为 0..1 的冲击量（通常传 hit() 或 pulse()） */
const impact = (t, k, amp = 26) => { if (k < .01) return; const f = Math.floor(t * T.fps); MV.post.shakeX += (hash(f * 2.3) - .5) * 2 * amp * k; MV.post.shakeY += (hash(f * 5.1 + 3) - .5) * 2 * amp * k; };

/* ---------- 镜头 ---------- */
/* MV.shot({ id, a, b, z, build(root) → S, draw(S, lt, p, t) })：a/b 为秒（可用 barT()/beatT()），z 为叠放顺序 */
MV.shot = def => { MV.shots.push(def); return def; };
MV.init = async () => {
  await MV.fontsReady();                              // 先等字体，版式要按真实字宽排
  MV.shots.forEach((s, i) => { s._i = i; s.z = s.z || 0; });
  MV.shots.sort((x, y) => (x.z - y.z) || (x.a - y.a) || (x._i - y._i));
  for (const s of MV.shots) { s.root = el('div', { position: 'absolute', left: '0', top: '0', width: W + 'px', height: H + 'px', overflow: 'hidden', display: 'none' }, view); s.root.dataset.shot = s.id || ''; s.S = s.build ? (s.build(s.root) || {}) : {}; }
  await MV.fontsReady(); await document.fonts.ready;
  await Promise.all(MV.assets.map(i => i.complete ? (i.decode ? i.decode().catch(() => 0) : 0) : new Promise(r => { i.onload = () => (i.decode ? i.decode().catch(() => 0).then(r) : r()); i.onerror = () => { console.error('资源加载失败', i.src); MV.failed = (MV.failed || []).concat(i.src); r(); }; })));
  MV.renderFrame(0); window.MV_READY = true;
};
MV.renderFrame = f => {
  MV.f = f; const t = MV.t = (f + .5) / T.fps;
  MV.post = postDefaults();
  for (const s of MV.shots) {
    const on = t >= s.a && t < s.b;
    if (on !== s._on) { s.root.style.display = on ? '' : 'none'; s._on = on; }
    if (on) s.draw(s.S, t - s.a, (t - s.a) / (s.b - s.a), t);
  }
  if (MV.global) MV.global(t);
  applyPost();
};
MV.raf2 = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
/* 预热：把每个镜头都显示一遍，逼浏览器把图片、遮罩、字体都加载好 */
MV.warmup = async () => { for (const s of MV.shots) { const f = Math.floor(((s.a + s.b) / 2) * T.fps); MV.renderFrame(clamp(f, 0, T.frames - 1)); await MV.raf2(); } await new Promise(r => setTimeout(r, 300)); MV.renderFrame(0); await MV.raf2(); };

/* ---------- 预览播放器（非渲染模式）：舞台按容器等比缩放并居中 ---------- */
const fit = () => { const s = RENDER ? 1 : Math.min(document.documentElement.clientWidth / W, document.documentElement.clientHeight / H); stage.style.transform = `translate(-50%,-50%) scale(${s})`; };
css(document.documentElement, { margin: '0', height: '100%', background: '#111', overflow: 'hidden' }); css(document.body, { margin: '0', height: '100%', overflow: 'hidden', position: 'relative' });
if (RENDER) css(stage, { left: (W / 2) + 'px', top: (H / 2) + 'px' });
fit(); addEventListener('resize', fit); document.addEventListener('fullscreenchange', fit); if (window.ResizeObserver) new ResizeObserver(fit).observe(document.documentElement);
MV.player = audioSrc => {
  if (RENDER) return;
  const au = new Audio(audioSrc); au.preload = 'auto';
  const bar = el('div', { position: 'fixed', left: '0', right: '0', bottom: '0', height: '34px', background: 'rgba(0,0,0,.6)', color: '#fff', font: '13px/34px -apple-system,sans-serif', display: 'flex', gap: '12px', padding: '0 12px', alignItems: 'center', zIndex: 9 }, document.body);
  const btn = el('button', { font: 'inherit', cursor: 'pointer' }, bar, '播放/暂停（空格）');
  const rg = el('input', { flex: '1' }, bar); rg.type = 'range'; rg.min = 0; rg.max = T.frames - 1; rg.value = 0;
  const lab = el('span', { minWidth: '210px', fontVariantNumeric: 'tabular-nums' }, bar);
  const upd = f => { MV.renderFrame(f); rg.value = f; lab.textContent = `${(f / T.fps).toFixed(2)}s  帧${f}  小节${barOf(f / T.fps).toFixed(2)}`; };
  const toggle = () => au.paused ? au.play() : au.pause();
  btn.onclick = toggle; addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); toggle(); } if (e.code === 'ArrowRight') { au.pause(); au.currentTime = Math.min(T.dur, au.currentTime + 1 / T.fps); upd(Math.floor(au.currentTime * T.fps)); } if (e.code === 'ArrowLeft') { au.pause(); au.currentTime = Math.max(0, au.currentTime - 1 / T.fps); upd(Math.floor(au.currentTime * T.fps)); } });
  rg.oninput = () => { au.currentTime = rg.value / T.fps; upd(+rg.value); };
  const loop = () => { if (!au.paused) upd(clamp(Math.floor(au.currentTime * T.fps), 0, T.frames - 1)); requestAnimationFrame(loop); }; loop();
};

Object.assign(MV, { clamp, lerp, fract, map, ease, hash, hash2, rng, noise, kf, beatT, barT, beatOf, barOf, pulse, hit, env, lyric, css, el, spr, tf, show, split, img, preload, sil, scene3d, handheld, impact, stage, view });
/* 字体：随包分发的都是 OFL 字体（fonts/），放在 engine 的上一级。每台电脑渲染出来的字是同一套 */
(() => {
  const dir = MV.fontDir = ENGINE_DIR + '../fonts/';
  const F = [['MVHei', 900, 'MVHei-Heavy'], ['MVHei', 500, 'MVHei-Medium'], ['MVSong', 700, 'MVSong-Bold'], ['MVSong', 400, 'MVSong-Regular'], ['MVDela', 400, 'DelaGothicOne-Regular'], ['MVAnton', 400, 'Anton-Regular']];
  const st = document.createElement('style');
  st.textContent = F.map(f => `@font-face{font-family:"${f[0]}";font-weight:${f[1]};src:url("${dir}${f[2]}.woff2") format("woff2");font-display:block}`).join('\n');
  document.head.appendChild(st);
  MV.fontsReady = () => Promise.all(F.map(f => document.fonts.load(`${f[1]} 40px "${f[0]}"`, f[0] === 'MVAnton' ? 'A1' : '永あA1').then(r => { if (!r.length) { console.error('字体没加载出来', f[2]); (MV.failed = MV.failed || []).push(f[2]); } })));
})();
MV.font = {
  hei: 'MVHei,sans-serif',        // 粗黑体，字重 900 / 500
  song: 'MVSong,serif',           // 宋体，字重 700 / 400
  dela: 'MVDela,MVHei,sans-serif', // 超粗展示体（日文字形；没有的简体字会自动落到粗黑体）
  num: 'MVAnton,MVHei,sans-serif', // 窄高的数字和拉丁字母
  mono: '"Courier New",Courier,monospace', // 只用来做小字纹理
};
})();
