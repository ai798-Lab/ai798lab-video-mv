# 安装

## 放进你的 AI 工具

把整个 `ai798lab-video-mv` 文件夹放进技能目录。Claude Code 的位置是：

```text
~/.claude/skills/ai798lab-video-mv
```

其他能读 `SKILL.md` 的工具，放到它自己的技能目录里。放好以后开一个新对话，说“用这首歌做支 MV”，再把音频和歌词给它。

## 电脑上要有这些

| 要装的 | 用来做什么 | Mac 怎么装 |
|---|---|---|
| Python 3.9 以上 | 量节拍、对时间、检查 | 系统自带或 `brew install python` |
| ffmpeg | 读音频、合成视频 | `brew install ffmpeg` |
| Node 18 以上 | 控制浏览器一帧帧截图 | `brew install node` |
| Google Chrome 或 Edge | 画画面 | 官网下载 |

再装两组依赖，都在技能目录里跑：

```bash
python3 -m pip install -r scripts/requirements.txt
```

```bash
npm install --prefix scripts
```

## 可以不装的

识别歌词时间的工具。装了能省一半功夫，不装就在网页里跟着歌打拍子。

苹果芯片的 Mac：

```bash
python3 -m pip install mlx-whisper pypinyin
```

其他电脑：

```bash
python3 -m pip install faster-whisper pypinyin
```

第一次识别会自动下载模型，大约 1.5 GB。中文歌和其他语言用的模型不同，两种都做就要下两个。

## 检查装好没有

```bash
python3 scripts/doctor.py
```

## 试过哪些电脑

只在苹果芯片的 Mac 上完整跑通过。Windows 和 Linux 的浏览器路径写进去了，没有实测。
