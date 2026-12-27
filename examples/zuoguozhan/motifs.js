/* 《坐过站》自己的四个零件。画法见 references/engine.md 的“画一个新零件” */

// 靠着车窗睡着的人：窗外是月亮，头跟着车一下一下点
MOTIF('doze', { w: 960, h: 640, keys: [], parts: [
  { d: mR(20, 20, 920, 600, 70), role: 'main' }, { d: mR(74, 74, 812, 492, 40), role: 'light' },
  { d: mC(250, 220, 74), role: 'accent', move: { type: 'slide', amp: 26, every: 16 } },
  { d: 'M420 566Q430 404 590 392Q748 404 780 566Z', role: 'second' },
  { d: mC(566, 292, 104), role: 'main', move: { type: 'sway', pv: [590, 410], amp: 7, every: 4 } },
  { d: 'M500 376Q590 446 684 378L692 414Q590 486 490 412Z', role: 'accent' }] });

// 方向盘
MOTIF('steer', { w: 640, h: 640, keys: [], parts: [
  { d: mC(320, 320, 300) + mC(320, 320, 238), role: 'main', move: { type: 'sway', pv: [320, 320], amp: 14, every: 4 } },
  { d: 'M88 282L552 282L552 344L88 344ZM290 344L350 344L350 552L290 552Z', role: 'second', move: { type: 'sway', pv: [320, 320], amp: 14, every: 4 } },
  { d: mC(320, 314, 84), role: 'accent', move: { type: 'sway', pv: [320, 320], amp: 14, every: 4 } }] });

// 剥到一半的橘子，皮拖成一长条
MOTIF('peel', { w: 860, h: 820, keys: [], parts: [
  { d: 'M556 420Q706 470 640 580Q560 690 420 650Q300 620 280 700Q276 780 420 782L420 816Q214 822 218 690Q236 560 420 576Q540 590 560 520Q566 470 500 460Z', role: 'accent', move: { type: 'sway', pv: [540, 430], amp: 4, every: 2 } },
  { d: mC(380, 290, 250), role: 'accent' }, { d: mC(400, 280, 190), role: 'light' },
  { d: mRot('M0 -20Q52 -104 36 -164Q0 -182 -36 -164Q-52 -104 0 -20Z', 9, 400, 280), role: 'accent' },
  { d: 'M330 50Q350 -10 440 10Q420 70 330 50Z', role: 'second', move: { type: 'sway', pv: [330, 50], amp: 8, every: 2 } }] });

// 空座位，袋子放在上面，一个橘子滚了出来
MOTIF('seat', { w: 900, h: 760, keys: [], parts: [
  { d: mR(60, 40, 190, 560, 60), role: 'main' }, { d: mR(60, 470, 780, 150, 50), role: 'main' }, { d: mR(130, 620, 44, 130) + mR(720, 620, 44, 130), role: 'second' },
  { d: 'M330 250Q330 130 410 130Q490 130 490 250L460 250Q460 160 410 160Q360 160 360 250Z', role: 'second' }, { d: 'M290 240L530 240L556 470L264 470Z', role: 'light' },
  { d: mC(690, 408, 62), role: 'accent', move: { type: 'slide', amp: 34, every: 4 } }] });
