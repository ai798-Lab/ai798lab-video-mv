#!/usr/bin/env python3
"""看看这台电脑缺什么。用法：python3 doctor.py"""
import importlib.util, os, platform, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); has = lambda m: importlib.util.find_spec(m) is not None; bad = 0; mac = platform.system() == "Darwin"
def row(ok, name, fix="", need=True):
    global bad; bad += (not ok and need); print(("✓ " if ok else "✗ " if need else "– ") + name + ("" if ok else "　→ " + fix))
row(sys.version_info >= (3, 9), f"Python {platform.python_version()}", "要 3.9 或更新")
row(bool(shutil.which("ffmpeg") and shutil.which("ffprobe")), "ffmpeg", "brew install ffmpeg" if mac else "到 ffmpeg.org 下载，或用系统的包管理器装")
node = shutil.which("node"); v = subprocess.run([node, "-v"], capture_output=True, text=True).stdout.strip() if node else ""; row(bool(node) and int(v[1:].split(".")[0]) >= 18, "Node " + v, "要 18 或更新，到 nodejs.org 下载")
for m, p in [("numpy", "numpy"), ("scipy", "scipy"), ("PIL", "pillow")]: row(has(m), "Python 库 " + p, f"python3 -m pip install {p}")
if node:
    r = subprocess.run([node, "--input-type=module", "-e", "const b = await import(process.argv[1]); console.log((b.findPuppeteer() ? 1 : 0) + '|' + (b.findChrome() || ''))", "file://" + os.path.join(HERE, "browser.mjs")], capture_output=True, text=True, cwd=HERE).stdout.strip().split("|")
    row(r[0] == "1", "puppeteer-core（控制浏览器截图）", f"在 {HERE} 里跑 npm install"); row(len(r) > 1 and bool(r[1]), "Chrome 或 Edge", "装一个 Google Chrome；装在别处就设环境变量 MV_CHROME")
fonts = [f for f in ("MVHei-Heavy", "MVHei-Medium", "MVSong-Bold", "MVSong-Regular", "DelaGothicOne-Regular", "Anton-Regular") if not os.path.exists(os.path.join(HERE, "../fonts", f + ".woff2"))]; row(not fonts, "字体 6 个", "缺：" + "、".join(fonts))
asr = [m for m in ("mlx_whisper", "faster_whisper", "whisper") if has(m)]; row(bool(asr), "识别歌词时间的工具" + (f"（{asr[0]}）" if asr else ""), "可选。pip install mlx-whisper（苹果芯片）或 faster-whisper；不装就人工打拍子标", need=False)
row(has("pypinyin"), "pypinyin（中文歌对词更准）", "可选。pip install pypinyin", need=False)
print("\n都齐了，可以开工。" if not bad else f"\n还缺 {bad} 样，装好再跑一次。"); sys.exit(1 if bad else 0)
