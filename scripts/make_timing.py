#!/usr/bin/env python3
"""把节拍和歌词时间合成时间表。做样片时用 --from --to 截一段（会往小节头对齐），做全曲就不加。
用法：python3 make_timing.py --beats song/beats.json --lyrics song/lyrics_timing.json -o song/timing.js [--from 20 --to 52] [--sample 32]
  --sample 32  自动挑一段约 32 秒、既有安静又有热闹的
会同时导出这一段的音频 song/clip.wav"""
import argparse, json, os, subprocess
from common import load_audio, die
import numpy as np
ap = argparse.ArgumentParser(); ap.add_argument("--beats", default="song/beats.json"); ap.add_argument("--lyrics", default="song/lyrics_timing.json"); ap.add_argument("-o", default="song/timing.js"); ap.add_argument("--from", dest="a", type=float); ap.add_argument("--to", dest="b", type=float); ap.add_argument("--sample", type=float); ap.add_argument("--title", default=""); ap.add_argument("--artist", default=""); ap.add_argument("--fps", type=int, default=24)
a = ap.parse_args()
if os.path.exists("project.json"): PJ = json.load(open("project.json", encoding="utf-8")); a.title = a.title or PJ.get("title", ""); a.artist = a.artist or PJ.get("artist", "")
for f, how in ((a.beats, "先跑 analyze_beats.py"), (a.lyrics, "先跑 transcribe.py，或用 review.py 人工标")):
    if not os.path.exists(f): die(f"没有 {f}。确认是在工程目录里跑的；{how}。")
BJ = json.load(open(a.beats)); LJ = json.load(open(a.lyrics, encoding="utf-8")); FPS = a.fps; M = BJ["beatsPerBar"]; P = BJ["beatP"]; dur = BJ["dur"]; audio = BJ["audio"]
SR = 22050; y = load_audio(audio, SR)
bt = np.array(BJ["beats"]) if BJ["beats"] else BJ["beat0"] + np.arange(int((dur - BJ["beat0"]) / P) + 1) * P; bars = bt[::M]
rms = lambda s, e: float(np.sqrt(np.mean(y[int(max(0, s) * SR):max(int(max(0, s) * SR) + 1, int(e * SR))] ** 2)))
if a.sample and dur > a.sample * 1.15:                 # 自动挑段：要有词、要有强弱变化、从小节头起
    best = None
    for s in bars:
        e = s + a.sample
        if e > dur: break
        ph = [x for x in LJ["phrases"] if x["t0"] >= s - .05 and x["t1"] <= e + .3]; cov = sum(x["t1"] - x["t0"] for x in ph) / a.sample
        q = [rms(s + i * a.sample / 4, s + (i + 1) * a.sample / 4) for i in range(4)]; cut = any(x["t0"] < s - .05 < x["t1"] - .2 for x in LJ["phrases"])
        v = min(cov, .75) * 2 + (max(q) - min(q)) / (max(q) + 1e-9) + (.6 if q[3] >= q[0] else 0) - (1 if cut else 0)
        if best is None or v > best[0]: best = (v, s, e)
    a.a, a.b = best[1], best[2]
A = 0.0 if a.a is None else a.a; Z = dur if a.b is None else min(a.b, dur)
if a.a is not None: A = max(0, float(bars[np.abs(bars - A).argmin()]) - 1 / FPS)       # 对齐到最近的小节头，提前一帧
A = round(A * FPS) / FPS; frames = int(round((Z - A) * FPS)); Z = A + frames / FPS
keep = [x for x in LJ["phrases"] if x["t0"] >= A - .06 and x["t0"] < Z - .4]
if not keep: print("！这一段里没有歌词，会全部用没有字的镜头。")
lines, phs, ids = [], [], {}
for x in keep:
    if x["line"] not in ids: ids[x["line"]] = len(lines); q = LJ["lines"][x["line"]]; lines.append({"n": x["line"] + 1, "text": q["text"], "sub": q["sub"], "sec": q["sec"], "parts": []})
    li = ids[x["line"]]; lines[li]["parts"].append(len(phs))
    phs.append({"i": len(phs), "line": li, "text": x["text"], "sub": x["sub"], "sec": x["sec"], "t0": round(max(0, x["t0"] - A), 3), "t1": round(min(x["t1"], Z) - A, 3), "chars": [{**c, "t": round(max(0, c["t"] - A), 3)} for c in x["chars"]]})
for l in lines: l["t0"], l["t1"] = phs[l["parts"][0]]["t0"], phs[l["parts"][-1]]["t1"]
win = int(SR / FPS); seg = lambda i: y[int((A + i / FPS) * SR): int((A + i / FPS) * SR) + win * 2]
spec = np.abs(np.fft.rfft(np.stack([np.pad(seg(i), (0, max(0, win * 2 - len(seg(i)))))[:win * 2] for i in range(frames + 1)]) * np.hanning(win * 2))); fq = np.fft.rfftfreq(win * 2, 1 / SR)
def band(lo, hi): e = np.log1p(30 * spec[:, (fq >= lo) & (fq < hi)].sum(1)); d = np.maximum(0, np.diff(e, prepend=e[0]))[:frames]; return [round(float(v), 2) for v in np.clip(d / (np.percentile(d, 98) + 1e-9), 0, 1)]
ld = np.array([rms(A + i / FPS - .5, A + i / FPS + .5) for i in range(frames)]); ref = np.percentile([rms(s, s + 1) for s in np.arange(0, max(1, dur - 1), 1)], 97); ld = np.clip(ld / (ref + 1e-9), 0, 1)
rel = bt - A; first = next((i for i in range(0, len(rel), M) if rel[i] >= -.06), 0)
T = {"fps": FPS, "dur": frames / FPS, "frames": frames, "title": a.title, "artist": a.artist, "bpm": BJ["bpm"], "beatP": P, "beat0": round(float(rel[first]), 4), "beatsPerBar": M, "clipFrom": round(A, 4), "lines": lines, "phrases": phs,
     "env": {"env": band(30, 11000), "low": band(30, 180), "mid": band(200, 3000), "hi": band(5000, 11000)}, "loud": [round(float(v), 2) for v in ld]}
if BJ["beats"]: T["beats"] = [round(float(v), 4) for v in rel[first:]]
os.makedirs(os.path.dirname(a.o) or ".", exist_ok=True); open(a.o, "w", encoding="utf-8").write("window.TIMING = " + json.dumps(T, ensure_ascii=False, separators=(",", ":")) + ";\n")
clip = os.path.join(os.path.dirname(a.o) or ".", "clip.wav")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{A:.4f}", "-t", f"{frames / FPS:.4f}", "-i", audio, "-ar", "48000", clip], check=True)
un = [x["text"] for x in keep if not x.get("checked")]
print(f"时间表：全曲第 {A:.2f}~{Z:.2f} 秒，{frames} 帧，{len(lines)} 行歌词、{len(phs)} 个短句 → {a.o}，音频 → {clip}")
if a.sample and A > 1: print("这段样片从歌的中间截取，不含开头和片名。要看开头，用 --from 0 --to 32 再出一条。")
if un: print(f"！有 {len(un)} 句的时间还没人听过，样片可以先出，做全曲之前要校：{'、'.join(un[:6])}{'…' if len(un) > 6 else ''}")
