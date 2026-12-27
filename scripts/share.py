#!/usr/bin/env python3
"""压一个能发群、能上传的小体积版，可选加上“AI 生成”的角标和文件里的标识。
用法：python3 share.py out/zine.mp4 [--mb 25] [--label "AI 生成"] [--where 右上] [-o out/zine_分享版.mp4]
  --mb     压到大约多少 MB（不写就按画质压）
  --label  加角标，同时写进文件的元数据。音乐或画面用了 AI 生成的，发到国内平台要标"""
import argparse, json, os, shutil, subprocess, tempfile
from common import die
ap = argparse.ArgumentParser(); ap.add_argument("mp4"); ap.add_argument("-o"); ap.add_argument("--mb", type=float); ap.add_argument("--label"); ap.add_argument("--where", default="右上", choices=["左上", "右上", "左下", "右下"]); a = ap.parse_args()
if not os.path.exists(a.mp4): die("没有这个文件：" + a.mp4)
out = a.o or os.path.splitext(a.mp4)[0] + "_分享版.mp4"; info = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", a.mp4], capture_output=True, text=True).stdout); dur = float(info["format"]["duration"]); v = next(s for s in info["streams"] if s["codec_type"] == "video"); W, H = v["width"], v["height"]
inp, vf, tmp = ["-i", a.mp4], ["-vf", "format=yuv420p"], None
if a.label:                                            # 角标画成图片再叠上去：不挑 ffmpeg 有没有带写字功能
    from PIL import Image, ImageDraw, ImageFont
    fz = round(H * .026); fp = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../fonts/MVHei-Medium.woff2")
    try: f = ImageFont.truetype(fp, fz); f.getmask(a.label)
    except Exception: die("读不了包里的字体，角标加不上。升级一下 pillow 再试：python3 -m pip install -U pillow")
    x0, y0, x1, y1 = f.getbbox(a.label); px, py = round(fz * .7), round(fz * .45); im = Image.new("RGBA", (x1 - x0 + px * 2, y1 - y0 + py * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(im); d.rounded_rectangle((0, 0, im.width - 1, im.height - 1), radius=round(fz * .4), fill=(0, 0, 0, 150)); d.text((px - x0, py - y0), a.label, font=f, fill=(255, 255, 255, 235))
    tmp = tempfile.NamedTemporaryFile(suffix=".png", delete=False).name; im.save(tmp); m = round(H * .03); xy = f"{m if '左' in a.where else f'W-w-{m}'}:{m if '上' in a.where else f'H-h-{m}'}"; inp += ["-i", tmp]; vf = ["-filter_complex", f"[0:v][1:v]overlay={xy},format=yuv420p[v]", "-map", "[v]", "-map", "0:a?"]
common = ["-c:v", "libx264", "-preset", "slow", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709"]; meta = ["-movflags", "+faststart"] + (["-metadata", "comment=" + a.label, "-metadata", "description=" + a.label] if a.label else [])
if a.mb:
    kb = a.mb * 8 * 1000 * .97 / dur - 128
    if kb < 300: die(f"{a.mb} MB 装不下 {dur:.0f} 秒的片子，至少要 {int(dur * 430 / 7760) + 1} MB")
    td = tempfile.mkdtemp(); log = os.path.join(td, "pass"); rate = ["-b:v", f"{kb:.0f}k", "-maxrate", f"{kb * 1.6:.0f}k", "-bufsize", f"{kb * 3:.0f}k", "-passlogfile", log]
    subprocess.run(["ffmpeg", "-y", "-v", "error", *inp, *vf, *common, *rate, "-pass", "1", "-an", "-f", "null", os.devnull], check=True); subprocess.run(["ffmpeg", "-y", "-v", "error", *inp, *vf, *common, *rate, "-pass", "2", "-c:a", "aac", "-b:a", "128k", *meta, out], check=True)
    shutil.rmtree(td, ignore_errors=True)
else: subprocess.run(["ffmpeg", "-y", "-v", "error", *inp, *vf, *common, "-crf", "23", "-c:a", "aac", "-b:a", "192k", *meta, out], check=True)
if tmp: os.remove(tmp)
print(f"分享版 → {out}（{os.path.getsize(out) / 1e6:.1f} MB）"); print("放大看一眼颗粒和细线有没有糊；糊了就把 --mb 加大。")
