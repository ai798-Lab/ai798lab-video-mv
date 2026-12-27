#!/usr/bin/env python3
"""量节拍：找出这首歌的速度、每一拍在哪、哪一拍是小节头。
用法：python3 analyze_beats.py <音频> -o song/beats.json [--bpm 120] [--beats-per-bar 4] [--shift 1]
  --bpm    量出来是真实速度的一半或两倍时，直接告诉它大概多少
  --shift  小节头认错了，往后挪几拍"""
import argparse, json
from common import load_audio, die
import numpy as np
from scipy.signal import stft
ap = argparse.ArgumentParser(); ap.add_argument("audio"); ap.add_argument("-o", default="song/beats.json"); ap.add_argument("--bpm", type=float); ap.add_argument("--beats-per-bar", type=int, default=4); ap.add_argument("--shift", type=int, default=0)
a = ap.parse_args(); SR, HOP, N = 22050, 256, 2048
y = load_audio(a.audio, SR); dur = len(y) / SR
f, t, Z = stft(np.r_[np.zeros(N // 2, np.float32), y, np.zeros(N // 2, np.float32)], fs=SR, nperseg=N, noverlap=N - HOP, boundary=None, padded=False)
S = np.log1p(100 * np.abs(Z)); fps = SR / HOP; flux = np.maximum(0, np.diff(S, axis=1)); tt = np.arange(1, S.shape[1]) / fps   # 每列对应的秒数
def norm(x): x = np.maximum(0, x - np.median(x)); return x / (np.percentile(x, 99.5) + 1e-9)
band = lambda lo, hi: norm(flux[(f >= lo) & (f < hi)].sum(0))
env = norm(flux.sum(0)); low, mid, hi = band(30, 180), band(200, 3000), band(5000, 11000)
if env.max() <= 0: die("音频里没有听得出的起音，量不了节拍")
mix = np.convolve(env + .7 * low + .3 * hi, np.hanning(5) / np.hanning(5).sum(), "same")
# 速度：自相关，偏好 120 上下；给了 --bpm 就只在它附近找
x = mix - mix.mean(); ac = np.fft.irfft(np.abs(np.fft.rfft(x, 2 * len(x))) ** 2)[:len(x)]; lagx = np.arange(len(ac))
cand = np.arange(60, 200.01, .1) if not a.bpm else np.arange(a.bpm * .94, a.bpm * 1.06, .02)
sc = np.array([sum(np.interp(60 / b * fps * m, lagx, ac) / m for m in (1, 2, 4)) for b in cand])
if not a.bpm: sc = sc * np.exp(-.5 * (np.log2(cand / 118) / .75) ** 2)
bpm = float(cand[sc.argmax()]); P = 60 / bpm
# 逐拍跟踪（动态规划）：每一拍既要踩在起音上，又要离上一拍差不多一拍
per = P * fps; score = mix.copy(); back = np.full(len(mix), -1)
off = np.arange(-int(round(per * 1.6)), -int(round(per * .6)) + 1); pen = -60 * np.log(-off / per) ** 2
for i in range(-off[-1], len(mix)):
    j = i + off; ok = j >= 0
    if ok.any(): v = score[j[ok]] + pen[ok]; k = v.argmax(); (score.__setitem__(i, mix[i] + v[k]), back.__setitem__(i, j[ok][k])) if v[k] > 0 else None
i = len(mix) - 1 - int(per) + score[-int(per):].argmax(); idx = []
while i >= 0: idx.append(i); i = back[i]
bt = tt[np.array(idx[::-1])]
if len(bt) < 8: die("能跟上的拍子太少，可能是没有鼓点的自由节奏。请人工给出速度，或在方案里不做卡拍。")
# 稳不稳：把拍子拟合成一条直线，看偏离多少
n = np.arange(len(bt)); w = np.interp(bt, tt, mix) + .05; k, c = np.polyfit(n, bt, 1, w=w); res = bt - (k * n + c)
for _ in range(3):
    keep = np.abs(res) < max(.03, 2 * np.median(np.abs(res))); k, c = np.polyfit(n[keep], bt[keep], 1, w=w[keep]); res = bt - (k * n + c)
strong = np.interp(bt, tt, mix) > .25; dev = float(np.percentile(np.abs(res[strong]), 90)) if strong.any() else float(np.percentile(np.abs(res), 90))
steady = dev < .045
if steady:                                            # 稳：用起音强度把拍长和起点再细调一遍，全曲用同一把尺子
    best = (-1, k, c % k)
    for P2 in np.arange(k - .0015, k + .0015, .00005 if dur > 60 else .0001):
        nb = int(dur / P2)
        for ph in np.arange(c % k - .03, c % k + .03, .004):
            s = np.interp(ph + np.arange(nb) * P2, tt, mix).mean()
            if s > best[0]: best = (s, P2, ph)
    _, P, ph = best; r = round(60 / P * 2) / 2                          # 离整数或半数速度很近就取整（大多数编曲软件出的歌都是整数）
    if abs(60 / P - r) < .06:
        P1 = 60 / r; q = [(np.interp(ph2 + np.arange(int(dur / P1)) * P1, tt, mix).mean(), ph2) for ph2 in np.arange(0, P1, .003)]
        if max(q)[0] > best[0] * .96: P, ph = P1, max(q)[1]
    ph = ph % P; beats = ph + np.arange(int((dur - ph) / P) + 1) * P
else: P = float(np.median(np.diff(bt))); beats = bt
# 小节头：低频最重、和声变化最大的那一拍
M = a.beats_per_bar; chg = np.array([np.abs(S[:, min(S.shape[1] - 1, int((b + P * .7) * fps))] - S[:, max(0, int((b - P * .3) * fps))])[(f > 100) & (f < 2000)].mean() for b in beats])
lw = np.array([low[max(0, int(b * fps) - 3): int(b * fps) + 4].max(initial=0) for b in beats]); acc = lw / (lw.mean() + 1e-9) + chg / (chg.mean() + 1e-9)
ps = np.array([acc[p::M].mean() for p in range(M)]); p0 = int(ps.argmax()); conf = float((np.sort(ps)[-1] - np.sort(ps)[-2]) / ps.mean()); p0 = (p0 + a.shift) % M
beats = beats[p0:]
json.dump({"audio": a.audio, "dur": round(dur, 3), "bpm": round(60 / P, 2), "beatP": P, "beat0": float(beats[0]), "beatsPerBar": M, "steady": bool(steady), "beats": [] if steady else [round(float(b), 3) for b in beats], "deviation_ms": round(dev * 1000), "bar_confidence": round(conf, 2)}, open(a.o, "w"), ensure_ascii=False, indent=1)
print(f"时长 {dur:.1f} 秒，速度约 {60 / P:.1f}（每分钟拍数），第一个小节头在 {beats[0]:.2f} 秒")
print(f"速度{'很稳，全曲一把尺子' if steady else '会漂，按逐拍的位置记录'}（九成的拍子偏离不超过 {dev * 1000:.0f} 毫秒）")
if conf < .08: print("！小节头不太确定。样片里如果重击总落在弱拍上，用 --shift 1（或 2、3）重跑。")
alt = [f"{60 / P / 2:.0f}", f"{60 / P * 2:.0f}"]; print(f"如果听着快了一倍或慢了一半，用 --bpm {alt[0]} 或 --bpm {alt[1]} 重跑。"); print("→", a.o)
