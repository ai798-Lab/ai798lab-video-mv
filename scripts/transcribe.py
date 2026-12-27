#!/usr/bin/env python3
"""识别每个字是什么时候唱的，再对回歌词原文。文字以歌词文件为准，识别结果只拿来取时间。
用法：python3 transcribe.py <音频> song/lyrics.txt -o song/lyrics_timing.json --lang zh [--model medium] [--words 已有的识别结果.json]
会自动挑本机装了的识别工具：mlx-whisper（苹果芯片最快）→ faster-whisper → openai-whisper。"""
import argparse, json, importlib.util, os, unicodedata
from common import read_lyrics, units, die, load_audio
import numpy as np
ap = argparse.ArgumentParser(); ap.add_argument("audio"); ap.add_argument("lyrics"); ap.add_argument("-o", default="song/lyrics_timing.json"); ap.add_argument("--lang", default="zh"); ap.add_argument("--model", help="turbo / medium / small；不写就中文用 medium、其他语言用 turbo"); ap.add_argument("--words"); ap.add_argument("--backend"); ap.add_argument("--shift", type=float, default=0, help="整首一起往后挪多少秒")
a = ap.parse_args(); a.model = a.model or ("medium" if a.lang.startswith("zh") else "turbo"); lines = read_lyrics(a.lyrics); has = lambda m: importlib.util.find_spec(m) is not None
prompt = None                                          # 不把歌词喂给模型：喂了它会照着念，时间反而不可信
def run():
    b = a.backend or next((m for m in ("mlx_whisper", "faster_whisper", "whisper") if has(m)), None)
    if not b: die("本机没有识别工具。装一个：pip install faster-whisper（或苹果芯片用 mlx-whisper）。也可以跳过这步，直接用 review.py 让人打拍子标时间。")
    print("识别工具：", b, "模型：", a.model)
    if b == "mlx_whisper":
        import mlx_whisper; repo = {"turbo": "mlx-community/whisper-large-v3-turbo", "medium": "mlx-community/whisper-medium-mlx", "small": "mlx-community/whisper-small-mlx"}.get(a.model, a.model)
        r = mlx_whisper.transcribe(a.audio, path_or_hf_repo=repo, language=a.lang, word_timestamps=True, condition_on_previous_text=False, temperature=0.0)
        return [(w["word"], w["start"], w["end"]) for s in r["segments"] for w in s.get("words", [])]
    if b == "faster_whisper":
        from faster_whisper import WhisperModel; m = WhisperModel({"turbo": "large-v3-turbo"}.get(a.model, a.model), compute_type="int8")
        return [(w.word, w.start, w.end) for s in m.transcribe(a.audio, language=a.lang, word_timestamps=True, condition_on_previous_text=False)[0] for w in (s.words or [])]
    import whisper; r = whisper.load_model(a.model).transcribe(a.audio, language=a.lang, word_timestamps=True, condition_on_previous_text=False, temperature=0.0)
    return [(w["word"], w["start"], w["end"]) for s in r["segments"] for w in s.get("words", [])]
words = json.load(open(a.words, encoding="utf-8")) if a.words else run()
json.dump(words, open(os.path.join(os.path.dirname(a.o) or ".", "words_raw.json"), "w"), ensure_ascii=False)
if not words: die("一个字都没识别出来。确认这首歌有人声，或者直接用 review.py 人工标。")
nf = lambda c: unicodedata.normalize("NFKC", c).lower()
def key(c):                                            # 繁简、同音不同字：有 pypinyin 就按拼音比，没有就按字比
    if has("pypinyin") and a.lang.startswith("zh") and "\u3400" <= c <= "\u9fff":
        from pypinyin import lazy_pinyin; return lazy_pinyin(c)[0]
    return nf(c)
heard = []
for w, s, e in words:
    u = units(w); [heard.append((key(c), nf(c), s + (e - s) * i / len(u), s + (e - s) * (i + 1) / len(u))) for i, (c, _) in enumerate(u)]
want = [(li, pi, ci, key(c), nf(c)) for li, l in enumerate(lines) for pi, p in enumerate(l["phrases"]) for ci, (c, _) in enumerate(units(p))]
A, Bn = len(want), len(heard); D = np.zeros((A + 1, Bn + 1)); D[:, 0] = np.arange(A + 1); D[0, :] = np.arange(Bn + 1) * .6; T = np.zeros((A + 1, Bn + 1), int); T[:, 0] = 1; T[0, :] = 2
for i in range(1, A + 1):
    for j in range(1, Bn + 1):
        s = 0 if want[i - 1][4] == heard[j - 1][1] else .15 if want[i - 1][3] == heard[j - 1][0] else 1.1
        c = (D[i - 1, j - 1] + s, D[i - 1, j] + 1, D[i, j - 1] + .6); k = int(np.argmin(c)); D[i, j] = c[k]; T[i, j] = k
t0 = [None] * A; t1 = [None] * A; good = [0] * A; i, j = A, Bn
while i > 0 or j > 0:
    k = T[i, j]
    if k == 0:
        i -= 1; j -= 1; ex = want[i][3] == heard[j][0] or want[i][4] == heard[j][1]; good[i] = int(ex)
        if ex: t0[i], t1[i] = heard[j][2], heard[j][3]
    elif k == 1: i -= 1
    else: j -= 1
kn = [i for i in range(A) if t0[i] is not None]
if len(kn) < max(3, A * .15): die(f"识别结果和歌词几乎对不上（{A} 个字只对上 {len(kn)} 个）。检查 --lang 和歌词文件，或者直接用 review.py 人工标。识别原文在 words_raw.json。")
for i in range(A):                                     # 没对上的字：夹在前后两个对上的字之间匀着放，标成要人看
    if t0[i] is None:
        p = max([x for x in kn if x < i], default=None); n = min([x for x in kn if x > i], default=None)
        if p is None: t0[i] = max(0, t0[n] - .28 * (n - i))
        elif n is None: t0[i] = t0[p] + .28 * (i - p)
        else: t0[i] = min(t1[p] + (t0[n] - t1[p]) * (i - p - 1) / max(1, n - p - 1), t0[n] - .02) if n - p > 1 else t0[p]
for i in range(1, A): t0[i] = max(t0[i], t0[i - 1] + .03)
# 停顿后的第一个字常被识别拉长到停顿里，亮得太早：离第二个字远得反常，就往第二个字靠
at, starts = 0, []
for l in lines:
    for p in l["phrases"]: m = len(units(p)); starts.append((at, m)); at += m
gaps = [t0[k + 1] - t0[k] for s, m in starts for k in range(s, s + m - 1)]
if gaps:
    med = float(np.median(gaps)); g, r = (.6, 2) if a.lang.startswith("zh") else (.8, 2.5)
    for s, m in starts:
        if m > 1 and t0[s + 1] - t0[s] > max(g, r * med): t0[s] = t0[s + 1] - min(1.5 * med, .4)
t0 = [max(0, x + a.shift) for x in t0]; t1 = [None if x is None else x + a.shift for x in t1]
out = []; at = 0
for li, l in enumerate(lines):
    for pi, p in enumerate(l["phrases"]):
        u = units(p); m = len(u); ts = t0[at:at + m]; ends = t1[at + m - 1] or ts[-1] + .3; g = sum(good[at:at + m]) / m; nxt = t0[at + m] if at + m < A else 1e9; at += m
        out.append({"line": li, "text": p, "sub": l["subs"][pi], "sec": l["sec"], "t0": round(ts[0], 3), "t1": round(min(max(ends, ts[-1] + .12), nxt), 3), "chars": [{"c": c, "t": round(x, 3), **({"gap": 1} if gp else {})} for (c, gp), x in zip(u, ts)], "match": round(g, 2), "checked": False})
json.dump({"audio": a.audio, "lines": [{"text": l["text"], "sub": l["sub"], "sec": l["sec"]} for l in lines], "phrases": out}, open(a.o, "w"), ensure_ascii=False, indent=1)
print(f"歌词 {A} 个字，识别结果对上 {sum(good)} 个（{100 * sum(good) / A:.0f}%）")
for i, x in enumerate(out): print(f"  {i + 1:>3}  {x['t0']:7.2f} 秒  {x['text']}" + ("" if x["match"] >= .6 else "   ← 对得不好，人要重点听这句"))
print("→", a.o); print("识别出来的时间常常整首偏早或偏晚 0.1~0.3 秒（每首歌不一样），在对时间页面里先用“整首早一点／晚一点”挪准，再一句句校。")
print("下一步必须有人听着校一遍：python3 scripts/review.py")
