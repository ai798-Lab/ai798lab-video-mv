<p align="center"><a href="docs/reel.mp4"><img width="100%" src="docs/cover.jpg" alt="同一首歌的四种画面：民俗纸艺、字卡闪切、纯图形、朋克复印拼贴"></a></p>

<h1 align="center">给一首歌做 MV</h1>

<p align="center">一首歌加一份歌词进去，出来一支歌词 MV。字跟着歌声出现，镜头落在拍子上。</p>

<p align="center"><b>简体中文</b> · <a href="README.en.md">English</a>　｜　<a href="docs/reel.mp4">看 23 秒合集</a>　·　<a href="INSTALL.md">安装</a>　·　<a href="references/styles.md">四种风格</a>　·　<a href="SKILL.md">制作流程</a></p>

这是一个给 AI 助手用的技能包（skill）。你不用会写代码，也不用会剪辑，跟 Claude Code 这类助手说一句话就能开工。画面全部由代码画，不用生图，不花积分。

## 四种风格

同一首歌，同一份歌词，换四种画法。点图看 55 秒整首。

| 民俗纸艺 | 字卡闪切 |
|---|---|
| [![民俗纸艺](docs/papercut.webp)](examples/zuoguozhan/papercut.mp4) | [![字卡闪切](docs/typecard.webp)](examples/zuoguozhan/typecard.mp4) |
| 剪纸、皮影台、纸片叠出来的影子。有故事、有角色的歌。 | 红白黑三色，竖排宋体大字，一拍一张。快歌、有劲的歌。 |
| **纯图形** | **朋克复印拼贴** |
| [![纯图形](docs/geometry.webp)](examples/zuoguozhan/geometry.mp4) | [![朋克复印拼贴](docs/zine.webp)](examples/zuoguozhan/zine.mp4) |
| 粗黑体加几何块，字自己当主角。电子、流行、说唱。 | 黑白复印件、荧光色、剪报字。摇滚、朋克、乐队现场。 |

## 三步出第一条样片

1. 按[安装说明](INSTALL.md)装好。懒得看就把这个仓库的地址发给助手，让它替你装。
2. 准备一个音频文件和一份歌词。歌词一行一句，换气的地方打个空格。
3. 对助手说：

> 用 `ai798lab-video-mv` 给这首歌做 MV。歌是 我的歌.mp3，歌词在 歌词.txt。四种风格各出一条 30 秒样片给我挑。

中间有一步要你自己来：助手会打开一个网页，你听着歌，看字亮得准不准，不准就点两下。机器听出来的时间常常差零点几秒，这一步省不掉。

挑中一种以后，再让它把整首做完。

## 它怎么做

```mermaid
flowchart LR
  A[歌和歌词] --> B[量节拍]
  B --> C[给每个字<br>对上起唱时间]
  C --> D[你听着校一遍]
  D --> E[四种风格<br>各出 30 秒]
  E --> F[你挑一种]
  F --> G[设计整首分镜]
  G --> H[出片，机器检查]
```

画面是一帧一帧算出来的。同一帧不管出多少遍都一样，改第三句不会动到第十句。

自带 25 种版式、33 个画面零件。每个零件在四种风格里都能用，会自己换画法。

![33 个画面零件：公交车、列车、月亮、信封、雨伞、猫等](docs/motifs.jpg)

零件不够用，助手会照着[说明](references/engine.md)画新的。示例歌里靠窗睡着的人、方向盘、剥开的橘子，就是单独为它画的。

<details>
<summary>我们踩过的坑</summary>

这个包是从四支完整 MV 里拆出来的，做的时候返工过很多次。挑几条：

- 速度量错。四首歌里有两首，机器量成了一半或两倍。
- 对得上拍，对不上歌。整首错开一拍，检查脚本照样通过，人一听就不对。
- 画面塞太满。每一镜都想好看，连着看就累，也显得假。

全部记录在[踩过的坑](references/pitfalls.md)。

</details>

## 照着示例做一遍

手边没有歌，就用包里的《坐过站》。歌、歌词、校好的时间和分镜都在 [examples/zuoguozhan](examples/zuoguozhan/README.md)，几条命令就能重出上面的四支片子。

## 做不到什么

- 不写歌，也不生成歌。歌要你自己准备。
- 不拍真人，不做三维动画。
- 自动排的分镜撑得住 30 秒，撑不住三分钟。整首要你和助手一起设计。
- 只在苹果芯片的 Mac 上完整跑通过。Windows 和 Linux 没有实测。

## 许可和说明

代码、文档和四套风格用 [MIT](LICENSE) 许可，可以改，可以商用。字体来自开源字体，单独的许可见[字体说明](fonts/README.md)。示例歌的说明见 [NOTICE](NOTICE.md)。

示例歌《坐过站》的词和曲都由 AI 生成，词经 ai798 Lab 确认。

你拿别人的歌做视频公开发布，要先有授权。发到国内平台，AI 生成的内容要标出来，`share.py` 可以在画面角上加标识。

由 ai798 Lab 开源。
