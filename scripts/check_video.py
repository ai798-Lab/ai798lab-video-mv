#!/usr/bin/env python3
"""检查成片：直接量 mp4，不看代码。查规格、有没有空画面、切镜头卡不卡拍、闪得太不太厉害、有没有不该出现的图形。
用法（在工程目录里）：python3 check_video.py out/zine.mp4"""
import argparse, json, math, os, subprocess, sys
from common import read_js, die
import numpy as np
from scipy import ndimage
ap = argparse.ArgumentParser(); ap.add_argument("mp4"); ap.add_argument("--timing", default="song/timing.js"); a = ap.parse_args()
if not os.path.exists(a.mp4): die("没有这个文件：" + a.mp4)
T = read_js(a.timing); FPS, P, B0 = T["fps"], T["beatP"], T["beat0"]; bad, warn = [], []
info = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", a.mp4], capture_output=True, text=True).stdout); v = next(s for s in info["streams"] if s["codec_type"] == "video"); au = [s for s in info["streams"] if s["codec_type"] == "audio"]; dur = float(info["format"]["duration"])
print(f"规格：{v['width']}×{v['height']}，{v['r_frame_rate']} 帧，{dur:.2f} 秒（时间表 {T['dur']:.2f} 秒），{'有' if au else '没有'}音轨，{os.path.getsize(a.mp4) / 1e6:.1f} MB")
if v["width"] * 9 != v["height"] * 16: bad.append("画面不是 16:9")
if abs(dur - T["dur"]) > .2: bad.append("时长和时间表对不上")
if not au: bad.append("没有声音")
else:
    vol = [l for l in subprocess.run(["ffmpeg", "-i", a.mp4, "-vn", "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr.splitlines() if "max_volume" in l]
    if vol and float(vol[0].split("max_volume:")[1].split("dB")[0]) < -30: bad.append("音轨几乎没声音")
w, h = 160, 90; raw = subprocess.run(["ffmpeg", "-v", "error", "-i", a.mp4, "-vf", f"scale={w}:{h}:flags=area,format=rgb24", "-f", "rawvideo", "-"], capture_output=True).stdout
C = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3); N = len(C); G = (C @ np.array([.299, .587, .114], np.float32)) / 255; bar = 0
while bar < 20 and G[:, bar].max() < .1 and G[:, h - 1 - bar].max() < .1: bar += 1                      # 宽银幕黑边不算画面
G = G[:, bar:h - bar]; C = C[:, bar:h - bar]
# 空画面：整屏几乎一个颜色
flat = G.reshape(N, -1).std(1) < .012; run = 0; empt = []
for f in range(N + 1):
    if f < N and flat[f]: run += 1
    else:
        if run > FPS * .25: empt.append((f - run, f))
        run = 0
print("空画面：" + ("没有" if not empt else "，".join(f"{x / FPS:.2f}~{y / FPS:.2f} 秒" for x, y in empt)))
if flat[0]: bad.append("第一帧是空的，开头要抓得住人")
if empt: warn.append("有超过四分之一秒的空画面")
# 硬切卡不卡拍
D = np.zeros(N); D[1:] = np.abs(G[1:] - G[:-1]).mean((1, 2)); near = lambda f: [g for g in range(max(1, min(f - 6, N - 13)), min(N, max(f + 7, 14))) if g != f]; cuts = [f for f in range(1, N) if D[f] > .05 and D[f] > 4 * np.median(D[near(f)]) + .01]
bt = np.array(T["beats"]) if T.get("beats") else B0 + np.arange(-8, int(T["dur"] / P) + 8) * P; grid = np.sort(np.r_[bt, (bt[1:] + bt[:-1]) / 2, [c["t"] for x in T["phrases"] for c in x["chars"]]]); tol = 1.6 / FPS
on = [f for f in cuts if np.abs(grid - f / FPS).min() <= tol]; off = [f for f in cuts if f not in set(on)]
print(f"硬切 {len(cuts)} 次，{len(on)} 次落在拍点、半拍或起唱的字上" + ("" if not off else "；没落上的：" + "，".join(f"{f / FPS:.2f} 秒" for f in off[:12])))
if len(cuts) >= 5 and len(on) / len(cuts) < .85: bad.append("切镜头不卡拍")
# 闪烁：整屏明暗在一秒里来回翻太多次，对光敏感的人有危险
Y = G.mean((1, 2)); J = [f for f in range(1, N) if abs(Y[f] - Y[f - 1]) > .2]; ev = []
for f in J:
    if not ev or f - ev[-1] > 2: ev.append(f)
mx = max([sum(1 for g in ev if f <= g < f + FPS) for f in ev] or [0]); at = next((f for f in ev if sum(1 for g in ev if f <= g < f + FPS) == mx), 0)
print(f"整屏明暗跳变：任意一秒内最多 {mx} 次" + (f"（{at / FPS:.2f} 秒起）" if mx else ""))
if mx > 6: bad.append("闪得太厉害（一秒超过 6 次明暗跳变，等于 3 个来回），对光敏感的人有危险")
# 不该出现的图形：白底上一个实心红圆，容易被看成别国国旗或军旗
def disc(im):
    im = im.astype(np.int16); r, g, b = im[..., 0], im[..., 1], im[..., 2]; red = (r > 140) & (g < 70) & (b < 80); wh = (r > 185) & (g > 178) & (b > 160)
    if red.sum() < 40: return False
    lab, _ = ndimage.label(red)
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        m = lab[sl] == i; q, p = m.shape
        if p < 8 or q < 8 or not .85 <= p / q <= 1.18 or not .7 <= m.mean() <= .87: continue
        k = max(1, round(min(p, q) * .15)); cor = np.r_[m[:k, :k].ravel(), m[:k, -k:].ravel(), m[-k:, :k].ravel(), m[-k:, -k:].ravel()].mean()
        if cor > .25 or m[q // 4:q - q // 4, p // 4:p - p // 4].mean() < .9: continue
        y0, y1, x0, x1 = max(0, sl[0].start - 3), sl[0].stop + 3, max(0, sl[1].start - 3), sl[1].stop + 3; ring = np.ones_like(red[y0:y1, x0:x1]); ring[sl[0].start - y0:sl[0].stop - y0, sl[1].start - x0:sl[1].stop - x0] = False
        if wh[y0:y1, x0:x1][ring].mean() > .6: return True
    return False
yy, xx = np.mgrid[0:66, 0:w]; t1 = np.full((66, w, 3), 240, np.uint8); t1[(yy - 33) ** 2 + (xx - 80) ** 2 < 196] = (200, 22, 29); assert disc(t1), "自检没过"
hits = [f for f in range(0, N, 2) if disc(C[f])]; print("白底实心红圆：" + ("没有" if not hits else f"有，{hits[0] / FPS:.2f} 秒起，共 {len(hits) * 2} 帧"))
if hits: bad.append("有白底实心红圆")
for x in warn: print("！" + x)
print("不通过：" + "；".join(bad) if bad else "机器能查的都通过。画面好不好看、字和歌声合不合，还得人看人听。"); sys.exit(1 if bad else 0)
