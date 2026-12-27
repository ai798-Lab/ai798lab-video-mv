#!/usr/bin/env python3
"""把抽帧拼成一张带时间码的总览图。用法：python3 contact_sheet.py out/frames out/sheet.jpg [--cols 6] [--width 480] [--timing song/timing.js]"""
import argparse, glob, os, re
from common import read_js, die
from PIL import Image, ImageDraw, ImageFont
ap = argparse.ArgumentParser(); ap.add_argument("dir"); ap.add_argument("out"); ap.add_argument("--cols", type=int, default=6); ap.add_argument("--width", type=int, default=480); ap.add_argument("--timing", default="song/timing.js"); a = ap.parse_args()
T = read_js(a.timing); fs = sorted(glob.glob(os.path.join(a.dir, "f*.jpg")))
if not fs: die("目录里没有抽帧：" + a.dir)
cw, ch, pad, lab = a.width, a.width * 9 // 16, 6, 20; rows = (len(fs) + a.cols - 1) // a.cols
sh = Image.new("RGB", (a.cols * (cw + pad) + pad, rows * (ch + lab + pad) + pad), (24, 24, 24)); dr = ImageDraw.Draw(sh); font = ImageFont.load_default(14)
for i, f in enumerate(fs):
    n = int(re.search(r"f(\d+)", os.path.basename(f)).group(1)); x = pad + i % a.cols * (cw + pad); y = pad + i // a.cols * (ch + lab + pad)
    sh.paste(Image.open(f).convert("RGB").resize((cw, ch), Image.LANCZOS), (x, y + lab)); dr.text((x + 2, y + 2), f"{(n + .5) / T['fps']:.2f}s  #{n}", fill=(235, 235, 235), font=font)
sh.save(a.out, quality=88); print("总览图 →", a.out, f"{len(fs)} 格")
