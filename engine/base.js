/* 公共件：每套风格都先引 mv.js，再引这个文件。只放各风格都用得上的小工具，不放任何风格。 */
'use strict';
const { el, spr, tf, css, show, split, img, sil, scene3d, pulse, hit, env, map, lerp, clamp, fract, ease, hash, hash2, rng, noise, kf, font, handheld, impact, preload, beatOf, barOf } = MV;
const B = MV.barT, BT = MV.beatT, W = 1920, H = 1080, FR = 1 / MV.T.fps;
const L = MV.T.phrases;     // 短句：L[k] = {i, line, text, sub, t0, t1, chars:[{c, t, gap}]}，c 是一个字（英文是一个词），时间是片内秒数
const LINES = MV.T.lines;   // 整行：{n, text, sub, t0, t1, parts:[短句下标…]}
const SVGNS = 'http://www.w3.org/2000/svg';

const beatN = t => Math.floor(beatOf(t) + 1e-4);
/* 砸入：t0 前返回 0（未出现），之后从 1+k 衰减到 1 */
const pop = (t, t0, k = 1.2, d = 12) => t < t0 ? 0 : 1 + k * Math.exp(-(t - t0) * d);
const box = (parent, x, y, w, h, bg, extra) => el('div', Object.assign({ position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', background: bg }, extra || {}), parent);
const circ = (parent, d, bg, extra) => spr(parent, Object.assign({ width: d + 'px', height: d + 'px', borderRadius: '50%', background: bg, boxSizing: 'border-box' }, extra || {}));
const rig = (root, x = 960, y = 540) => el('div', { position: 'absolute', left: x + 'px', top: y + 'px', width: '0', height: '0' }, root);
const spin = (r, deg, s = 1, dx = 0, dy = 0) => { r.style.transform = `translate(${dx}px,${dy}px) rotate(${deg}deg) scale(${s})`; };
const fullLayer = (parent, bg) => el('div', { position: 'absolute', left: '0', top: '0', width: W + 'px', height: H + 'px', background: bg || 'none', overflow: 'hidden' }, parent);
/* 内联 SVG：svg(parent, 宽, 高, '<path …/>', 样式)，viewBox = 0 0 宽 高 */
const svg = (parent, w, h, inner, style) => { const e = spr(parent, Object.assign({ width: w + 'px', height: h + 'px' }, style || {})); e.innerHTML = `<svg xmlns="${SVGNS}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="display:block;overflow:visible">${inner}</svg>`; return e; };
/* 画布纹理：tex(宽, 高, (ctx, 随机函数) => {…}, 种子) → dataURL。随机必须用传入的随机函数，保证每次渲染一致 */
const tex = (w, h, paint, seed = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), rng(seed), c); return c.toDataURL('image/png'); };

/* ---------- 歌词：文字一律从数据取，不要手敲 ---------- */
const txt = k => L[k] ? L[k].text : '', sub = k => (L[k] && L[k].sub) || '';
const chars = k => L[k] ? L[k].chars : [];
const isLatin = c => /^[\x20-\x7e\u00a0-\u024f’]+$/.test(c), isKana = c => /[\u3040-\u30ff]/.test(c);
/* 一个字（词）占几个字宽：汉字 1，假名略窄；英文词按粗黑体的真实宽度量，字体还没加载完时先估 */
const _uw = new Map(), _ug = document.createElement('canvas').getContext('2d');
const latinW = c => { if (_uw.has(c)) return _uw.get(c); if (!document.fonts.check('900 40px MVHei')) return [...c].length * .62; _ug.font = '900 100px MVHei'; const w = Math.max(.6, _ug.measureText(c).width / 100 + .04); _uw.set(c, w); return w; };
const unitW = c => isLatin(c) ? latinW(c) : isKana(c) ? .92 : 1;
const phraseW = k => chars(k).reduce((a, c) => a + unitW(c.c) + (c.gap ? .35 : 0), 0);
/* 让第 k 句在 maxW 像素里放得下的字号，不超过 size */
const fitSize = (k, size, maxW, ls = 0) => Math.min(size, maxW / Math.max(1, phraseW(k) + chars(k).length * ls));
/* 把短句拆成逐字 span，span._t 是这个字的时间 */
const lyChars = (parent, k, style) => chars(k).map(c => { const e = el('span', Object.assign({ display: 'inline-block', whiteSpace: 'pre' }, style || {}), parent, c.c); if (c.gap) e.style.marginLeft = '.35em'; e._t = c.t; e._c = c.c; e.dataset.ly = k; return e; });
/* 逐字检查靠这两个标记认字：自己摆歌词时，每个字标 markLy(元素, 句号)，翻译标 markSub(元素, 句号) */
const markLy = (e, k) => { e.dataset.ly = k; return e; }, markSub = (e, k) => { e.dataset.sub = k; return e; };
/* 逐字点亮：到时间才出现，出现时带一点砸入缩放 */
const lyLit = (spans, t, k = .5, d = 14) => spans.forEach(e => { const p = pop(t, e._t, k, d); e.style.opacity = p ? 1 : 0; e.style.transform = p ? `scale(${p})` : ''; });
/* 这句从哪一刻起该让位：下一句开始，或者唱完以后再留一会儿 */
const phraseEnd = k => L[k + 1] ? Math.min(L[k + 1].t0, L[k].t1 + 1.6) : L[k].t1 + 2;

/* 一个镜头里有几句时，现在唱到哪一句 */
const activeK = (ks, t) => { let c = ks[0]; for (const k of ks) if (t >= L[k].t0 - .02) c = k; return c; };

/* 出片稳妥：换镜头时多等几帧再截图，免得大图层没画完就被拍下来 */
(() => {
  const raf = () => new Promise(r => requestAnimationFrame(r)), rf0 = MV.renderFrame; let sig = '', changed = false;
  MV.renderFrame = f => { const t = (f + .5) / MV.T.fps, s = (MV.shots || []).filter(q => t >= q.a && t < q.b).map(q => q.id).join(','); if (s !== sig) { sig = s; changed = true; } return rf0(f); };
  MV.raf2 = async () => { const n = changed ? 8 : 4; changed = false; for (let i = 0; i < n; i++) await raf(); };
})();
/* 每个页面的最后一行调用。音频路径相对页面 */
const FINISH = audio => { MV.init(); MV.player(audio || MV.T.audio || '../../song/clip.wav'); };
