# 示例：《坐过站》

一首 55 秒的短歌，讲末班车上睡过了站。歌由 AI 生成，许可见 [NOTICE](../../NOTICE.md)。

| 文件 | 是什么 |
|---|---|
| `song.mp3`、`lyrics.txt` | 歌和歌词 |
| `beats.json`、`lyrics_timing.json` | 量好的节拍，每个字的起唱时间 |
| `board.js` | 分镜：哪一句用什么版式、画什么 |
| `motifs.js` | 只属于这首歌的四个零件：打瞌睡的人、方向盘、剥开的橘子、空座位 |
| 四个 mp4 | 四种风格的成片，压到 720p |

## 重出一遍

在技能目录里建工程，再把校好的文件放进去：

```bash
python3 scripts/new_project.py ~/zuoguozhan --audio examples/zuoguozhan/song.mp3 --lyrics examples/zuoguozhan/lyrics.txt --title 坐过站 --artist "ai798 Lab"
```

```bash
cp examples/zuoguozhan/board.js examples/zuoguozhan/motifs.js ~/zuoguozhan/ && cp examples/zuoguozhan/beats.json examples/zuoguozhan/lyrics_timing.json ~/zuoguozhan/song/
```

然后进工程目录出片。`SKILL` 换成你的技能目录：

```bash
SKILL=~/.claude/skills/ai798lab-video-mv
```

```bash
cd ~/zuoguozhan && python3 $SKILL/scripts/make_timing.py && node $SKILL/scripts/render.mjs styles/zine/index.html --out out/zine.mp4
```

把 `zine` 换成 `papercut`、`typecard`、`geometry`，就是另外三种。

## 可以先改这里

打开工程里的 `board.js`，改一行，再加 `--every 24 --dir out/look --scale 0.5` 抽几帧看看变化。写法见[分镜说明](../../references/storyboard.md)。
