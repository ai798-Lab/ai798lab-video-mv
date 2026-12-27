// 逐帧出片：用本机 Chrome 打开页面，一帧一帧截图，再用 ffmpeg 合成视频并配上音乐
// 成片：node render.mjs styles/zine/index.html --out out/zine.mp4 [--workers 4] [--crf 18] [--maxrate 16M] [--from 0 --to 240]
// 抽帧：node render.mjs styles/zine/index.html --every 12 --dir out/frames [--scale 0.5]      每 12 帧一张
// 分镜表：node render.mjs styles/zine/index.html --plan      打印自动排好的分镜，并存成 out/分镜_zine.md
//       node render.mjs styles/zine/index.html --stills "0,48,96" --dir out/stills            指定帧
import { spawnSync } from 'child_process';
import fs from 'fs'; import path from 'path'; import os from 'os';
import { opt, argv, openPage, ROOT } from './browser.mjs';
const page0 = argv[0]; if (!page0 || !fs.existsSync(page0)) { console.error('✗ 没有这个页面：' + page0); process.exit(1); }
const scale = +(opt('scale') || 1), workers = Math.max(1, +(opt('workers') || Math.min(4, Math.max(1, Math.floor(os.cpus().length / 3)))));
const shoot = async (page, f, file) => { await page.evaluate(async f => { MV.renderFrame(f); await MV.raf2(); }, f); await page.screenshot({ path: file, type: 'jpeg', quality: 95, captureBeyondViewport: false }); };
const first = await openPage(page0, scale, true), info = await first.page.evaluate(() => ({ n: MV.frames, fps: MV.fps, plan: MV.plan, warn: MV.warn }));
if (info.warn && info.warn.length) console.log('！board.js 里这几项没用上（行号超了，或者名字写错了）：' + info.warn.join('、'));
if (opt('plan')) {
  const name = path.basename(path.dirname(page0)), KIND = { title: '片名', gap: '间奏', end: '落版' };
  const md = `# 分镜：${name}\n\n| 镜头 | 时间（秒） | 歌词行 | 版式 | 底色 | 画面零件 | 歌词 |\n|---|---|---|---|---|---|---|\n` + info.plan.map(p => `| ${p.i} | ${p.a.toFixed(2)}~${p.b.toFixed(2)} | ${p.line || ''} | ${p.layout || KIND[p.kind] || p.kind} | ${p.bg}${p.same ? '（和上一镜同色）' : ''} | ${p.motifs.join('、')} | ${p.text} |`).join('\n') + '\n';
  fs.mkdirSync('out', { recursive: true }); fs.writeFileSync(`out/分镜_${name}.md`, md); console.log(md + `→ out/分镜_${name}.md`); await first.browser.close(); process.exit(0);
}
const from = +(opt('from') || 0), to = Math.min(info.n, +(opt('to') || info.n)), t0 = Date.now();
const pool = async (list, dir, name) => {
  let i = 0, done = 0; const n = Math.min(workers, list.length);
  await Promise.all(Array.from({ length: n }, async (_, w) => { const { browser, page } = w ? await openPage(page0, scale, true) : first;
    while (i < list.length) { const f = list[i++]; await shoot(page, f, path.join(dir, name(f))); if (++done % 200 === 0) console.log(`  ${done}/${list.length} 帧，用时 ${((Date.now() - t0) / 1000).toFixed(0)} 秒`); } await browser.close(); }));
};
if (opt('stills') || opt('every')) {
  const dir = path.resolve(String(opt('dir') || 'out/stills')); fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (/^f\d{5}\.jpg$/.test(f)) fs.rmSync(path.join(dir, f));
  const list = opt('stills') ? String(opt('stills')).split(',').map(Number) : Array.from({ length: Math.ceil((to - from) / +opt('every')) }, (_, i) => from + i * +opt('every'));
  await pool(list, dir, f => `f${String(f).padStart(5, '0')}.jpg`);
  console.log(`抽帧 ${list.length} 张 → ${dir}（${((Date.now() - t0) / 1000).toFixed(0)} 秒）`);
} else {
  const out = path.resolve(String(opt('out') || 'out/mv.mp4')); fs.mkdirSync(path.dirname(out), { recursive: true });
  const audio = path.resolve(String(opt('audio') || path.join(path.dirname(page0), '../../song/clip.wav'))); if (!fs.existsSync(audio)) { console.error('✗ 没有音频：' + audio); process.exit(1); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-frames-')), nm = f => String(f - from).padStart(6, '0') + '.jpg', list = Array.from({ length: to - from }, (_, i) => from + i);
  await pool(list, tmp, nm); const miss = list.filter(f => !fs.existsSync(path.join(tmp, nm(f)))); if (miss.length) { console.error('✗ 缺帧：', miss.slice(0, 20)); process.exit(1); }
  const ss = (from / info.fps).toFixed(4), dur = ((to - from) / info.fps).toFixed(4);
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(info.fps), '-i', path.join(tmp, '%06d.jpg'), '-ss', ss, '-t', dur, '-i', audio, '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', String(opt('crf') || 17), '-maxrate', String(opt('maxrate') || '16M'), '-bufsize', '32M', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-t', dur, '-metadata', 'comment=Made with ai798lab-video-mv', '-movflags', '+faststart', out], { stdio: 'inherit' });
  if (!opt('keep')) fs.rmSync(tmp, { recursive: true, force: true }); if (r.status) process.exit(1);
  console.log(`成片 → ${out}（${to - from} 帧，${(fs.statSync(out).size / 1e6).toFixed(1)} MB，用时 ${((Date.now() - t0) / 1000).toFixed(0)} 秒）`);
}
process.exit(0);
