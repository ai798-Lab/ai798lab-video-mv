---
name: ai798lab-video-mv
description: 给一首歌做动态歌词 MV。用户给出歌的音频和歌词，本技能量节拍、给每个字对上起唱时间，用代码画出 1080p 成片，字跟着歌声出现，切镜头落在拍子上。自带四种风格：民俗纸艺（剪纸、皮影台）、字卡闪切（红白黑、竖排宋体大字）、纯图形（粗黑体加几何块）、朋克复印拼贴（黑白复印件、荧光色、剪报字）。先出约 30 秒样片给人挑，再做整首。用户说“用这首歌做支 MV”“给歌配个视频”“动态歌词视频”“歌词 MV”“音乐可视化”“lyric video”“music video”，或者丢来一个音频文件加一份歌词，都用它。不负责写歌、生成歌曲、真人拍摄剪辑，也不负责给口播视频加字幕。
---

# 给一首歌做 MV

一首歌加一份歌词进来，出一支歌词 MV。画面全部由代码按时间算出来，所以同一帧每次渲染都一样，改一处不影响别处。

下文的 `$SKILL` 指本文件所在的目录，先设好：`SKILL=/本文件所在的目录`。除了看环境和建工程，其余命令都在工程目录里跑。

## 先弄清楚四件事

1. **音频**：wav 或 mp3，要有人声。
2. **歌词原文**：要用户给，或者请用户确认。别拿识别结果当歌词，识别会写错字。
3. **风格**：没指定就四种各出一条样片，让用户看着挑。各自长什么样见 [references/styles.md](references/styles.md)。
4. **不想看到什么**：问一句，记下来。

歌词翻译、歌名、歌手名可以没有。

## 第一步：看环境

```bash
python3 $SKILL/scripts/doctor.py
```

缺什么它会写怎么装。装东西之前先跟用户说一声。

## 第二步：建工程

把歌词存成文本文件，一行一句。空格表示换气，画面会按它分成短句。竖线后面放翻译：

```text
[主歌]
末班车 晃啊晃 | The last bus / swaying on
[副歌]
坐过站 坐过站 | Missed my stop / missed my stop
```

```bash
python3 $SKILL/scripts/new_project.py 工程目录 --audio 歌.mp3 --lyrics 歌词.txt --title 歌名 --artist 歌手
```

一个短句最好不超过 8 个字。脚本提醒太长时，在该换气的地方加空格。只加空格，不改字。

工程里带了引擎、字体和风格的副本，以后这个技能升级，旧工程不受影响。

## 第三步：量节拍，给歌词对时间

```bash
python3 $SKILL/scripts/analyze_beats.py song/audio.mp3
python3 $SKILL/scripts/transcribe.py song/audio.mp3 song/lyrics.txt --lang zh
python3 $SKILL/scripts/review.py
```

音频文件的后缀以建工程时打印的为准，给的是 wav 就写 `song/audio.wav`。

`--lang` 填歌词的语言：zh、ja、en。

- 速度快了一倍或慢了一半很常见，快歌尤其容易量成一半。看脚本给的提示，用 `--bpm` 重跑。
- 忽快忽慢的歌，脚本会提醒，改用逐拍的时间。
- 脚本说“小节头不太确定”时，先用默认值往下做，并把这句话转告用户。用户听出重击落在弱拍上，再用 `--shift 1`（或 2、3）重跑。

**这一步必须有人听。** `review.py` 会打开一个网页，请用户边听边校：字和歌声有没有一起亮，每小节第一拍对不对。你听不到声音，不能替用户说“对上了”。

- 每句都偏早或偏晚一点：点几下“整首晚一点”或“整首早一点”。
- 有的早有的晚、差得还多：换个模型重跑，`transcribe.py` 加 `--model turbo` 或 `--model medium`。
- 识别不出来，或者没装识别工具：点“跟唱打点”，每句开头按一下空格。

`review.py` 会一直开着，请放到后台运行，用户说校完了再停。不想让它自己弹浏览器就加 `--no-open`。用户想先看样子的话，可以没校完就出样片，但要说清楚时间还没校。

## 第四步：出样片

```bash
python3 $SKILL/scripts/make_timing.py --sample 32
```

它挑一段约 32 秒、有静有动的，多半不含开头和片名。想自己定，用 `--from 0 --to 32`。歌本来就不到一分钟，直接不带参数做整首。

每种风格先看分镜和抽帧，再出片：

```bash
node $SKILL/scripts/render.mjs styles/zine/index.html --plan
node $SKILL/scripts/render.mjs styles/zine/index.html --every 12 --dir out/zine_frames --scale 0.5
python3 $SKILL/scripts/contact_sheet.py out/zine_frames out/zine_sheet.jpg
```

**打开总览图自己看。** 对照 [references/pitfalls.md](references/pitfalls.md) 里的画面自查表，有问题先改 `board.js` 再出片，写法见 [references/storyboard.md](references/storyboard.md)。总览图是缩小的，可疑的画面单独抽大图看：`--stills 120,480 --dir out/big`。

```bash
node $SKILL/scripts/check_lyrics.mjs styles/zine/index.html
node $SKILL/scripts/render.mjs styles/zine/index.html --out out/zine.mp4
python3 $SKILL/scripts/check_video.py out/zine.mp4
```

出片命令放后台跑。四种风格不要同时渲染，两两一组。

朋克和纸艺的原片一条有五六十兆，发给用户前先用第六步的 `share.py` 压小。

把样片给用户，停下来等他挑风格、提意见。**没有用户点头，不做整首。**

## 第五步：做整首

1. 时间表换成整首：`python3 $SKILL/scripts/make_timing.py`，不带参数。有没校过的句子，脚本会列出来，先请用户校完。
2. 自动排的分镜撑得住 30 秒，撑不住三分钟。按 [references/storyboard.md](references/storyboard.md) 给整首设计一遍：哪几段安静、哪里最热闹、哪个形象从头贯到尾。
3. 词里有自带 33 个零件都不合适的东西，就按 [references/engine.md](references/engine.md) 画新的。一首歌至少该有三五个只属于它的零件。
4. 用 `--plan` 打印分镜表，**给用户确认**。
5. 分段抽帧看，全部看过再出整片。
6. 跑第四步那三个检查命令。

## 第六步：交付

```bash
python3 $SKILL/scripts/share.py out/zine.mp4 --mb 25 --label "AI 生成"
```

这条命令压一个方便转发的小体积版，并在画面角上写明标识。歌或画面是 AI 生成的，发到国内平台要标；都不是就去掉 `--label`。

交付时说清楚三件事：文件在哪；机器查过什么；还有什么没人看过或听过。`check_video.py` 通过只代表规格、切点、闪烁没问题，好不好看要用户看。

## 几条规矩

- 歌词照原文上屏，一个字不改。
- 第一帧就要有画面，不要黑场开头。
- 不做放射条纹加中心圆、白底正红实心圆，容易被看成军旗和国旗。
- 不照搬别人 MV 的配色、版式和人物。参考只学玩法。
- 歌、歌词、图片的权利由用户负责。用户拿来的是别人的歌，提醒一句公开发布要有授权。

## 文件在哪

| 路径 | 是什么 |
|---|---|
| `references/styles.md` | 四种风格的样子、适合什么歌、各自的版式 |
| `references/storyboard.md` | 怎么指定分镜，怎么从样片做到整首 |
| `references/engine.md` | 怎么画新零件、写新版式 |
| `references/pitfalls.md` | 踩过的坑和画面自查表 |
| `INSTALL.md` | 安装 |
