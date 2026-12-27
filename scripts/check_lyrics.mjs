// 逐字检查：每一句唱完的时候，画面上的字和歌词对不对得上、有没有跑出画面；再找画面上有没有歌词以外的字
// 用法（在工程目录里）：node check_lyrics.mjs styles/zine/index.html
import { opt, argv, openPage } from './browser.mjs';
const { browser, page, errs } = await openPage(argv[0], 1, false);
const T = await page.evaluate(() => ({ fps: MV.T.fps, frames: MV.T.frames, ph: MV.T.phrases, title: MV.T.title, artist: MV.T.artist, plan: MV.plan || [] }));
const look = (f, k) => page.evaluate(async (f, k) => {
  MV.renderFrame(f); await new Promise(r => requestAnimationFrame(r)); const stage = MV.stage, cache = new Map();
  const vis = e => { if (!e || e === stage) return 1; if (cache.has(e)) return cache.get(e); const cs = getComputedStyle(e); let v = cs.display === 'none' || cs.visibility === 'hidden' ? 0 : parseFloat(cs.opacity); if (v > 0) v *= vis(e.parentElement); cache.set(e, v); return v; };
  const read = sel => [...stage.querySelectorAll(sel)].map(e => ({ s: e.textContent, v: vis(e), b: (r => { if (!e.firstChild) return [0, 0, 0, 0]; const q = document.createRange(); q.selectNodeContents(e); const z = q.getBoundingClientRect(); const h = (z.bottom - z.top) * .1; return [z.left, z.top + h, z.right, z.bottom - h]; })() })).filter(x => x.v > .5 && x.b[2] > x.b[0]);
  const bars = (MV.look && MV.look.bars) || 0; return { ly: read(`[data-ly="${k}"]`), sub: read(`[data-sub="${k}"]`), bars };
}, f, k);
const flat = s => s.replace(/[\s　]/g, ''), out = (b, bars) => b[0] < -4 || b[1] < bars - 4 || b[2] > 1924 || b[3] > 1084 - bars;
let bad = 0;
for (const x of T.ph) {
  // 唱完最后一个字之后、下一句开始之前，挑三个时刻看；有一个时刻整句都在就算对
  const next = T.ph[x.i + 1], last = x.chars[x.chars.length - 1].t, z = Math.min(next ? next.t0 : 1e9, Math.max(x.t1, last + .6), T.frames / T.fps, ...T.plan.filter(s => last >= s.a - .001 && last < s.b).map(s => s.b - 1.5 / T.fps)), want = x.chars.map(c => c.c); let msg, f, first;
  for (const q of [.5, .25, .85]) {
    f = Math.min(T.frames - 1, Math.max(Math.ceil(last * T.fps + .5), Math.floor((last + (z - last) * q) * T.fps))); const r = await look(f, x.i), pool = r.ly.map(q => q.s);
    const miss = want.filter(c => { const i = pool.indexOf(c); if (i < 0) return true; pool.splice(i, 1); return false; }), off = r.ly.filter(q => out(q.b, r.bars)).map(q => q.s), sb = x.sub ? r.sub.some(q => flat(q.s) === flat(x.sub)) : true, soff = r.sub.some(q => out(q.b, r.bars));
    msg = [miss.length && '缺字：' + miss.join(' '), off.length && '跑出画面：' + off.join(' '), !sb && '翻译没显示', soff && '翻译跑出画面'].filter(Boolean); if (!msg.length) break; first = first || [msg, f];
  }
  if (msg.length) { bad++; [msg, f] = first; }
  console.log(`${msg.length ? '✗' : '✓'} ${String(x.i + 1).padStart(3)}  ${(f / T.fps).toFixed(2)} 秒  ${x.text}${msg.length ? '  ← ' + msg.join('；') : ''}`);
}
// 歌词以外的汉字、假名：装饰字也只许用歌词里的字
const allow = new Set([...T.ph.map(x => x.text + x.sub).join(''), ...T.title, ...T.artist]), odd = new Map(), step = Math.max(1, Math.floor(T.frames / 240));
for (let f = 0; f < T.frames; f += step) { const s = await page.evaluate(f => { MV.renderFrame(f); return MV.shots.filter(q => q._on).map(q => q.root.innerText).join(''); }, f); for (const c of s) if (/[\u3040-\u30ff\u3400-\u9fff]/.test(c) && !allow.has(c) && !odd.has(c)) odd.set(c, f); }
if (odd.size) { console.log('！画面上有歌词以外的字：' + [...odd].map(([c, f]) => `${c}（第 ${f} 帧）`).join(' ')); }
if (errs.length) console.log('✗ 页面有报错：', errs.slice(0, 5));
console.log(bad || errs.length ? `不通过：${bad} 句有问题` : `通过：${T.ph.length} 句都对得上，都在画面里` + (odd.size ? '（上面那些多出来的字请人看一眼）' : ''));
await browser.close(); process.exit(bad || errs.length ? 1 : 0);
