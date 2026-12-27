"""各脚本共用的小工具。只依赖 numpy、scipy 和命令行 ffmpeg。"""
import importlib.util, json, os, re, subprocess, sys, shutil
_miss = [p for m, p in (("numpy", "numpy"), ("scipy", "scipy"), ("PIL", "pillow")) if importlib.util.find_spec(m) is None]
if _miss: print("✗ 缺 Python 库：" + "、".join(_miss) + "\n  装一下：python3 -m pip install " + " ".join(_miss) + "\n  全部要装什么，跑 doctor.py 看"); sys.exit(1)
import numpy as np

def die(msg):
    print("✗ " + msg); sys.exit(1)

def need(cmd):
    if not shutil.which(cmd): die(f"没找到 {cmd}。先跑 scripts/doctor.py 看缺什么、怎么装。")

def load_audio(path, sr=22050):
    need("ffmpeg")
    if not os.path.exists(path): die(f"没有这个音频：{path}")
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True)
    y = np.frombuffer(r.stdout, np.float32)
    if len(y) < sr: die("音频读不出来，或者不到 1 秒：" + r.stderr.decode(errors="ignore")[:200])
    return y

def read_js(path, var="TIMING"):
    s = open(path, encoding="utf-8").read(); i = s.index("{", s.index("window." + var))
    return json.loads(s[i:s.rindex("}") + 1])

LATIN = re.compile(r"[A-Za-z0-9\u00c0-\u024f]+(?:['’\-][A-Za-z0-9\u00c0-\u024f]+)*")
PUNCT = "，。、！？；：,.!?;:…—～~·\"“”‘’「」『』（）()《》"

def units(phrase):
    """一句拆成一个个单位：汉字、假名一个字一个；英文一个词一个。返回 [(字, 前面有没有空格)]，标点不要。"""
    out, i, gap = [], 0, False
    while i < len(phrase):
        c = phrase[i]
        if c.isspace(): gap = bool(out); i += 1; continue
        if c in PUNCT: i += 1; continue
        m = LATIN.match(phrase, i)
        if m: out.append((m.group(0), gap or (bool(out) and bool(LATIN.fullmatch(out[-1][0]))))); i = m.end()
        else: out.append((c, gap)); i += 1
        gap = False
    return out

def split_phrases(text):
    """一行歌词拆成短句：先按空格和标点（中日文），英文按标点；都没有就整行一句。"""
    if re.search(r"[\u3040-\u30ff\u3400-\u9fff]", text):
        parts = [p for p in re.split(r"[\s　" + re.escape(PUNCT) + r"]+", text) if p]
        out = []                                      # 中英混排时，相邻的英文词并回一句
        for p in parts:
            if out and LATIN.fullmatch(p) and LATIN.fullmatch(out[-1].split(" ")[-1]): out[-1] += " " + p
            else: out.append(p)
        return out
    parts = [p.strip() for p in re.split(r"[,;.!?，。；！？]+|\s{2,}", text) if p.strip()]
    out = []
    for p in parts:                                   # 英文一句超过 7 个词就对半拆
        w = p.split()
        while len(w) > 7: k = 4 if len(w) < 12 else 5; out.append(" ".join(w[:k])); w = w[k:]
        if w: out.append(" ".join(w))
    return out

def read_lyrics(path):
    """歌词文件：一行一句；空格分短句；「| 」后面是翻译（可以没有）；[副歌] 这样的方括号行是段落名；# 开头是注释。"""
    if not os.path.exists(path): die(f"没有歌词文件：{path}")
    lines, sec = [], ""
    for raw in open(path, encoding="utf-8-sig"):
        s = raw.strip()
        if not s or s.startswith("#"): continue
        m = re.fullmatch(r"[\[【](.+?)[\]】]", s)
        if m: sec = m.group(1); continue
        a, _, b = s.partition("|"); ph = split_phrases(a.strip())
        if not ph: continue
        tr = [x for x in re.split(r"\s*/\s*", b.strip()) if x] if b.strip() else []
        subs = tr if len(tr) == len(ph) else ([b.strip(" /")] + [""] * (len(ph) - 1) if b.strip() else [""] * len(ph))
        lines.append({"text": a.strip(), "sub": " ".join(tr), "sec": sec, "phrases": ph, "subs": subs})
    if not lines: die("歌词文件是空的")
    return lines
