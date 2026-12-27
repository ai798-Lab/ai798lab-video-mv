#!/usr/bin/env python3
"""给一首歌建工程：把引擎、字体、风格复制过去，工程自己就是完整的，以后 skill 升级也不影响它。
用法：python3 new_project.py <工程目录> --audio 歌.mp3 --lyrics 歌词.txt [--styles zine,papercut] [--title 歌名 --artist 歌手]"""
import argparse, json, os, shutil
from common import die, read_lyrics, load_audio, units
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); ALL = ["typecard", "papercut", "zine", "geometry"]
ap = argparse.ArgumentParser(); ap.add_argument("dir"); ap.add_argument("--audio", required=True); ap.add_argument("--lyrics", required=True); ap.add_argument("--styles", default=",".join(ALL)); ap.add_argument("--title", default=""); ap.add_argument("--artist", default="")
a = ap.parse_args(); styles = [s.strip() for s in a.styles.split(",") if s.strip()]
for s in styles:
    if s not in ALL: die(f"没有这个风格：{s}。可用：{'、'.join(ALL)}")
if os.path.exists(os.path.join(a.dir, "song")): die(f"{a.dir} 里已经有一个工程了，换个目录，别覆盖它。")
lines = read_lyrics(a.lyrics); load_audio(a.audio, 8000)
os.makedirs(os.path.join(a.dir, "song"), exist_ok=True); os.makedirs(os.path.join(a.dir, "out"), exist_ok=True)
for d in ["engine", "fonts"]: shutil.copytree(os.path.join(ROOT, d), os.path.join(a.dir, d), dirs_exist_ok=True)
for s in styles: shutil.copytree(os.path.join(ROOT, "styles", s), os.path.join(a.dir, "styles", s), dirs_exist_ok=True)
audio = "song/audio" + os.path.splitext(a.audio)[1].lower(); shutil.copy(a.audio, os.path.join(a.dir, audio)); shutil.copy(a.lyrics, os.path.join(a.dir, "song/lyrics.txt"))
json.dump({"title": a.title, "artist": a.artist, "audio": audio, "styles": styles}, open(os.path.join(a.dir, "project.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
open(os.path.join(a.dir, "motifs.js"), "w", encoding="utf-8").write("""/* 这首歌自己的画面零件。自带的 33 件不够用时在这里画，画法见 references/engine.md 的“画一个新零件”。
MOTIF('kite', { w: 600, h: 700, keys: ['风筝', 'kite'], parts: [
  { d: 'M300 20L560 300L300 640L40 300Z', role: 'main', move: { type: 'sway', pv: [300, 640], amp: 6, every: 4 } },
  { d: 'M300 20L300 640M40 300L560 300', role: 'line', move: { type: 'sway', pv: [300, 640], amp: 6, every: 4 } },
] }); */
""")
open(os.path.join(a.dir, "board.js"), "w", encoding="utf-8").write("""/* 分镜。空着就全部自动排；想指定哪一行，就写哪一行，没写的照样自动。写法见 references/storyboard.md。
window.BOARD = {
  1: { motif: 'bus' },                         // 第 1 行歌词，画面零件用公交车
  '3.2': { motif: ['lamp', 'road'] },          // 第 3 行第 2 个短句（只在这一行被拆成几个镜头时有用）
  end: { motif: 'orange' },                    // 落版
  zine: { 1: { layout: 'flyer' } },            // 只给某一种风格的，写在风格名下面。版式名各风格不同，都要写在这里
}; */
window.BOARD = {};
""")
long = [p for l in lines for p in l["phrases"] if len(units(p)) > 12]
print(f"工程建好了：{a.dir}\n  歌：{audio}　歌词：{len(lines)} 行、{sum(len(l['phrases']) for l in lines)} 个短句　风格：{'、'.join(styles)}\n" + (f"！这几句太长，字会排得很小。在该换气的地方加空格，再重新建工程：{'；'.join(long[:5])}\n" if long else "") + f"下面的命令都在工程目录里跑（SKILL 是这个 skill 的目录）：")
print(f"  python3 $SKILL/scripts/analyze_beats.py {audio}\n  python3 $SKILL/scripts/transcribe.py {audio} song/lyrics.txt --lang zh\n  python3 $SKILL/scripts/review.py")
