/* 画面零件库：每个零件只画一次形状，颜色和材质由各风格自己决定。
 * MOTIF(名字, { w, h, keys:[歌词里出现这些词就会用它], parts:[{ d:路径, role, move? }] })
 * role：main 主体 / second 次要块面 / accent 点睛色 / light 会发光的部分 / cut 镂空或细节 / line 只描边
 * move：{ type, pv:[轴点 x,y], amp, every(几拍一轮), ph(相位 0~1) }，type 有
 *   spin 一直转 / sway 来回摆 / bob 每拍沉一下 / slide 横向来回 / blink 隔拍明灭 / swell 每拍胀一下 / rise 慢慢往上飘再回来 */
'use strict';
const MOTIFS = {};
const MOTIF = (name, m) => { MOTIFS[name] = Object.assign({ name, keys: [] }, m); };
const mR = (x, y, w, h, r = 0) => r ? `M${x + r} ${y}L${x + w - r} ${y}Q${x + w} ${y} ${x + w} ${y + r}L${x + w} ${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}L${x + r} ${y + h}Q${x} ${y + h} ${x} ${y + h - r}L${x} ${y + r}Q${x} ${y} ${x + r} ${y}Z` : `M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`;
const mC = (x, y, r) => `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`;
const mE = (x, y, a, b) => `M${x - a} ${y}A${a} ${b} 0 1 1 ${x + a} ${y}A${a} ${b} 0 1 1 ${x - a} ${y}Z`;
const mP = pts => 'M' + pts.map(p => p.join(' ')).join('L') + 'Z';
const mStar = (x, y, r, n = 5, k = .42, rot = -90) => mP([...Array(n * 2)].map((_, i) => { const a = (rot + i * 180 / n) * Math.PI / 180, q = i % 2 ? r * k : r; return [+(x + Math.cos(a) * q).toFixed(1), +(y + Math.sin(a) * q).toFixed(1)]; }));
const mRot = (d, n, cx, cy, rot0 = 0) => { let o = ''; for (let i = 0; i < n; i++) { const a = (rot0 + i * 360 / n) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); o += d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${(cx + x * c - y * s).toFixed(1)} ${(cy + x * s + y * c).toFixed(1)}`); } return o; };

/* —— 路上 —— */
MOTIF('bus', { w: 1000, h: 520, keys: ['车', '車', '巴士', '公交', '司机', 'バス', 'bus', 'driver'], parts: [
  { d: mR(20, 40, 960, 380, 54), role: 'main', move: { type: 'bob', amp: 7, every: 1 } },
  { d: mR(20, 318, 960, 40), role: 'accent', move: { type: 'bob', amp: 7, every: 1 } },
  { d: [0, 1, 2, 3].map(i => mR(70 + i * 168, 92, 148, 170, 16)).join('') + mR(870, 92, 90, 190, 16), role: 'light', move: { type: 'bob', amp: 7, every: 1 } },
  { d: mR(744, 92, 104, 306, 12), role: 'second', move: { type: 'bob', amp: 7, every: 1 } }, { d: 'M796 92L796 398', role: 'line', move: { type: 'bob', amp: 7, every: 1 } },
  { d: mC(230, 420, 78) + mC(720, 420, 78), role: 'second' }, { d: mC(230, 420, 34), role: 'cut' }, { d: mC(720, 420, 34), role: 'cut' },
  { d: 'M230 352L230 386M230 454L230 488M162 420L196 420M264 420L298 420', role: 'line', move: { type: 'spin', pv: [230, 420], every: 2 } }, { d: 'M720 352L720 386M720 454L720 488M652 420L686 420M754 420L788 420', role: 'line', move: { type: 'spin', pv: [720, 420], every: 2 } },
  { d: mE(960, 350, 20, 28), role: 'light', move: { type: 'blink', every: 2 } }] });
MOTIF('train', { w: 1200, h: 420, keys: ['站', '列车', '地铁', '火车', '铁轨', '電車', '駅', 'train', 'station', 'subway'], parts: [
  { d: `M60 60L1010 60Q1130 70 1176 230L1180 330L60 330Z`, role: 'main', move: { type: 'bob', amp: 4, every: 1 } },
  { d: [0, 1, 2, 3, 4].map(i => mR(100 + i * 170, 104, 130, 104, 12)).join('') + 'M972 104L1040 104Q1092 116 1114 208L972 208Z', role: 'light', move: { type: 'bob', amp: 4, every: 1 } },
  { d: mR(60, 244, 1118, 26), role: 'accent', move: { type: 'bob', amp: 4, every: 1 } }, { d: [150, 260, 560, 670, 940, 1050].map(x => mC(x, 344, 34)).join(''), role: 'second' }, { d: 'M0 384L1200 384', role: 'line' }] });
MOTIF('road', { w: 1200, h: 700, keys: ['路', '街', '走', '远方', '回家', '道', '帰', 'road', 'street', 'way', 'walk'], parts: [
  { d: 'M520 40L680 40L1200 700L0 700Z', role: 'main' }, { d: 'M592 60L608 60L612 120L588 120Z', role: 'light', move: { type: 'blink', every: 2 } }, { d: 'M584 170L616 170L624 270L576 270Z', role: 'light', move: { type: 'blink', every: 2, ph: .33 } }, { d: 'M570 350L630 350L646 690L554 690Z', role: 'light', move: { type: 'blink', every: 2, ph: .66 } }] });
MOTIF('lamp', { w: 480, h: 960, keys: ['灯', '亮', '灯火', '街灯', 'light', 'lamp', '灯り'], parts: [
  { d: 'M236 214L444 214L480 560L190 560Z', role: 'light', move: { type: 'blink', every: 4, amp: .25 } }, { d: 'M66 940L66 170Q66 30 200 30L352 30L352 62L200 62Q98 62 98 170L98 940Z', role: 'main' }, { d: mR(12, 922, 140, 28, 8), role: 'main' }, { d: 'M226 206Q232 72 340 64Q448 72 454 206Z', role: 'main' }, { d: mE(340, 208, 84, 20), role: 'accent' }] });
MOTIF('busstop', { w: 460, h: 900, keys: ['站', '站牌', '车站', 'bus stop'], parts: [
  { d: mR(208, 250, 44, 610), role: 'second' }, { d: mR(110, 852, 240, 38, 8), role: 'second' },
  { d: mC(230, 150, 130), role: 'main', move: { type: 'sway', pv: [230, 280], amp: 4, every: 4 } }, { d: mR(160, 86, 140, 104, 18), role: 'cut', move: { type: 'sway', pv: [230, 280], amp: 4, every: 4 } }, { d: mC(190, 204, 14) + mC(270, 204, 14), role: 'cut', move: { type: 'sway', pv: [230, 280], amp: 4, every: 4 } },
  { d: mR(90, 330, 280, 310, 12), role: 'main' }, { d: mR(130, 378, 200, 20) + mR(130, 434, 160, 20) + mR(130, 490, 184, 20), role: 'cut' }, { d: mR(130, 556, 130, 44), role: 'accent', move: { type: 'blink', every: 2, amp: .5 } }] });
MOTIF('city', { w: 1400, h: 640, keys: ['城', '楼', '霓虹', '都市', '夜市', '町', 'city', 'town', 'downtown'], parts: [
  { d: mP([[0, 640], [0, 330], [130, 330], [130, 220], [260, 220], [260, 400], [330, 400], [330, 120], [390, 120], [390, 60], [410, 60], [410, 120], [480, 120], [480, 360], [600, 360], [600, 250], [740, 250], [740, 430], [820, 430], [820, 160], [960, 160], [960, 380], [1080, 380], [1080, 280], [1230, 280], [1230, 420], [1400, 420], [1400, 640]]), role: 'main' },
  { d: mP([[60, 640], [60, 470], [210, 470], [210, 520], [440, 520], [440, 460], [560, 460], [560, 540], [780, 540], [780, 480], [900, 480], [900, 540], [1160, 540], [1160, 470], [1310, 470], [1310, 640]]), role: 'second' },
  ...[0, 1, 2].map(g => ({ d: [[150, 250], [200, 250], [150, 300], [350, 150], [430, 150], [350, 210], [430, 270], [620, 280], [690, 280], [620, 330], [840, 190], [910, 190], [840, 250], [910, 310], [1100, 310], [1170, 310], [1100, 360], [30, 370], [90, 420], [1260, 450]].filter((_, i) => i % 3 === g).map(p => mR(p[0], p[1], 28, 28)).join(''), role: 'light', move: { type: 'blink', every: 4, ph: g / 3, amp: .6 } }))] });
MOTIF('boat', { w: 900, h: 720, keys: ['船', '帆', '港', '舟', 'boat', 'ship', 'sail'], parts: [
  { d: 'M450 40L450 480L150 480Q330 300 450 40Z', role: 'light', move: { type: 'sway', pv: [450, 600], amp: 3, every: 4 } }, { d: 'M480 120L760 480L480 480Z', role: 'accent', move: { type: 'sway', pv: [450, 600], amp: 3, every: 4 } }, { d: 'M60 520L840 520Q790 660 660 670L240 670Q110 660 60 520Z', role: 'main', move: { type: 'sway', pv: [450, 600], amp: 3, every: 4 } }, { d: 'M0 690Q112 650 225 690Q337 730 450 690Q562 650 675 690Q787 730 900 690', role: 'line', move: { type: 'slide', amp: 26, every: 4 } }] });
/* —— 天上 —— */
MOTIF('moon', { w: 600, h: 600, keys: ['月', '夜', '晚', '睡', '梦', '夢', 'moon', 'night', 'sleep', 'dream'], parts: [
  { d: mC(300, 300, 270), role: 'light', move: { type: 'swell', pv: [300, 300], amp: .02, every: 2 } }, { d: mC(220, 220, 46) + mC(380, 350, 66) + mC(250, 420, 30) + mC(400, 190, 24), role: 'cut' }] });
MOTIF('sun', { w: 640, h: 640, keys: ['太阳', '日出', '天亮', '早晨', '朝', '清晨', 'sun', 'morning', 'dawn'], parts: [
  { d: mC(320, 320, 200), role: 'light', move: { type: 'swell', pv: [320, 320], amp: .03, every: 1 } }, { d: mC(320, 320, 250), role: 'line', move: { type: 'swell', pv: [320, 320], amp: .04, every: 2 } }, { d: mC(320, 320, 300), role: 'line', move: { type: 'swell', pv: [320, 320], amp: .05, every: 4 } }, { d: mR(60, 470, 520, 22, 11) + mR(140, 530, 360, 18, 9), role: 'cut', move: { type: 'slide', amp: 24, every: 4 } }] });
MOTIF('star', { w: 700, h: 500, keys: ['星', '闪', '愿望', '梦', '夢', '宇宙', 'star', 'dream', 'wish'], parts: [
  { d: mStar(350, 230, 170), role: 'light', move: { type: 'sway', pv: [350, 230], amp: 9, every: 4 } }, { d: mStar(110, 120, 56) + mStar(600, 380, 66), role: 'accent', move: { type: 'blink', every: 2, amp: .6 } }, { d: mStar(590, 90, 42) + mStar(130, 400, 40), role: 'main', move: { type: 'blink', every: 2, ph: .5, amp: .6 } }] });
MOTIF('cloud', { w: 800, h: 420, keys: ['云', '雲', '风', '風', '天空', '飞', 'cloud', 'sky', 'wind'], parts: [
  { d: 'M150 360Q20 350 40 250Q60 170 160 180Q190 60 320 60Q430 60 470 150Q560 100 640 170Q700 220 680 260Q780 270 770 330Q750 365 660 360Z', role: 'main', move: { type: 'slide', amp: 26, every: 8 } }, { d: 'M220 300Q210 230 290 230M430 300Q440 210 530 220', role: 'line', move: { type: 'slide', amp: 26, every: 8 } }] });
MOTIF('rain', { w: 800, h: 700, keys: ['雨', '泪', '淋', '涙', 'rain', 'tear', 'cry'], parts: [0, 1, 2].map(g => ({ d: [...Array(8)].map((_, i) => { const x = 60 + i * 96 + g * 30, y = 40 + ((i * 53 + g * 90) % 200) + g * 170; return `M${x} ${y}Q${x - 26} ${y + 72} ${x} ${y + 82}Q${x + 26} ${y + 72} ${x} ${y}Z`; }).join(''), role: ['light', 'accent', 'main'][g], move: { type: 'fall', amp: 60, every: 1, ph: g / 3 } })) });
MOTIF('bird', { w: 900, h: 560, keys: ['鸟', '飞', '翅膀', '自由', '鳥', '翼', 'bird', 'fly', 'wing', 'free'], parts: [
  { d: 'M430 300Q560 250 600 60Q700 180 640 330Q560 380 460 350Z', role: 'second', move: { type: 'sway', pv: [520, 330], amp: 20, every: 1 } }, { d: 'M60 330Q200 300 320 300Q470 260 600 300Q700 270 760 290Q800 296 860 330L770 344Q700 430 540 440Q340 450 230 390L50 420L130 366Z', role: 'main' }, { d: 'M360 320Q400 120 300 30Q200 180 270 330Q310 380 380 360Z', role: 'main', move: { type: 'sway', pv: [330, 340], amp: -24, every: 1 } }, { d: mC(760, 318, 9), role: 'light' }, { d: 'M800 306L868 330L800 340Z', role: 'accent' }] });
MOTIF('mountain', { w: 1300, h: 620, keys: ['山', '远', '高', '岭', '峰', 'mountain', 'hill', 'far'], parts: [
  { d: 'M0 620L250 240L380 400L620 60L860 380L960 270L1300 620Z', role: 'second' }, { d: 'M620 60L716 188L660 230L610 180L560 236L526 193Z', role: 'light' }, { d: 'M0 620L180 440L400 560L640 350L880 540L1060 430L1300 620Z', role: 'main' }] });
MOTIF('wave', { w: 1400, h: 520, keys: ['海', '浪', '河', '水', '潮', '波', 'sea', 'ocean', 'wave', 'river', 'water'], parts: [0, 1, 2].map(g => { let d = `M-200 ${150 + g * 120}`; for (let i = 0; i < 9; i++) d += `Q${-100 + i * 200} ${(i % 2 ? 210 : 70) + g * 120} ${i * 200} ${150 + g * 120}`; return { d: d + 'L1600 620L-200 620Z', role: ['second', 'accent', 'main'][g], move: { type: 'slide', amp: (g % 2 ? -1 : 1) * 60, every: 4, ph: g * .2 } }; }) });
/* —— 屋里 —— */
MOTIF('window', { w: 620, h: 760, keys: ['窗', '玻璃', '屋', '家', '房间', '窓', '部屋', 'window', 'glass', 'home', 'room'], parts: [
  { d: mR(20, 20, 580, 680, 10), role: 'main' }, { d: mR(60, 60, 235, 280) + mR(325, 60, 235, 280) + mR(60, 372, 235, 290) + mR(325, 372, 235, 290), role: 'light', move: { type: 'blink', every: 8, amp: .2 } }, { d: 'M60 60Q190 200 60 420Z', role: 'accent', move: { type: 'sway', pv: [60, 60], amp: 5, every: 4 } }, { d: 'M560 60Q430 200 560 420Z', role: 'accent', move: { type: 'sway', pv: [560, 60], amp: -5, every: 4 } }, { d: mR(0, 700, 620, 40, 8), role: 'second' }] });
MOTIF('door', { w: 560, h: 860, keys: ['门', '開', '开', '关', '锁', '離', '离开', '門', '扉', 'door', 'open', 'leave'], parts: [
  { d: mR(20, 20, 520, 820), role: 'main' }, { d: mR(70, 74, 420, 766), role: 'light' }, { d: 'M70 74L340 130L340 800L70 840Z', role: 'second' }, { d: 'M110 160L300 192L300 430L110 430ZM110 490L300 490L300 740L110 770Z', role: 'cut' }, { d: mC(312, 470, 13), role: 'accent' }] });
MOTIF('clock', { w: 600, h: 600, keys: ['时间', '等', '分钟', '点', '以前', '時', '秒', '待', 'time', 'clock', 'wait', 'hour'], parts: [
  { d: mC(300, 300, 280), role: 'main' }, { d: mC(300, 300, 232), role: 'light' }, { d: mRot('M-6 -216L6 -216L6 -180L-6 -180Z', 12, 300, 300), role: 'main' }, { d: 'M288 320L288 170L312 170L312 320Z', role: 'main', move: { type: 'spin', pv: [300, 300], every: 48 } }, { d: 'M293 340L293 96L307 96L307 340Z', role: 'accent', move: { type: 'tick', pv: [300, 300], every: 12 } }, { d: mC(300, 300, 20), role: 'main' }] });
MOTIF('cup', { w: 640, h: 700, keys: ['茶', '咖啡', '酒', '杯', '汤', '面', '喝', 'コーヒー', 'coffee', 'tea', 'wine', 'drink', 'cup'], parts: [
  { d: 'M210 250Q170 190 210 140Q250 90 210 40', role: 'line', move: { type: 'sway', pv: [210, 250], amp: 6, every: 4 } }, { d: 'M320 250Q280 190 320 140Q360 90 320 40', role: 'line', move: { type: 'sway', pv: [320, 250], amp: -6, every: 4 } }, { d: 'M480 350Q610 340 600 440Q590 540 450 540L460 500Q550 500 556 440Q560 390 478 394Z', role: 'second' }, { d: 'M80 300L500 300Q500 560 380 620L200 620Q80 560 80 300Z', role: 'main' }, { d: mE(290, 300, 210, 36), role: 'light' }, { d: mR(120, 640, 340, 26, 13), role: 'accent' }] });
MOTIF('phone', { w: 440, h: 820, keys: ['手机', '电话', '消息', '短信', '号码', '電話', 'phone', 'call', 'message', 'text'], parts: [
  { d: mR(20, 20, 400, 780, 56), role: 'main' }, { d: mR(48, 90, 344, 610, 10), role: 'light', move: { type: 'blink', every: 4, amp: .2 } }, { d: mR(80, 150, 200, 74, 24) + mR(80, 350, 160, 74, 24), role: 'second' }, { d: mR(170, 250, 190, 74, 24), role: 'accent', move: { type: 'swell', pv: [360, 287], amp: .05, every: 1 } }, { d: mC(220, 750, 20), role: 'cut' }] });
MOTIF('letter', { w: 800, h: 560, keys: ['信', '写', '纸', '字', '诗', '手紙', 'letter', 'write', 'paper', 'word'], parts: [
  { d: mR(20, 60, 760, 480, 14), role: 'main' }, { d: 'M20 70L400 350L780 70', role: 'line' }, { d: 'M20 530L300 290M780 530L500 290', role: 'line' }, { d: mC(400, 330, 54), role: 'accent', move: { type: 'swell', pv: [400, 330], amp: .06, every: 1 } }] });
MOTIF('candle', { w: 360, h: 760, keys: ['火', '烛', '生日', '燃', '炎', 'fire', 'candle', 'burn', 'flame'], parts: [
  { d: 'M180 40Q270 150 232 230Q180 290 128 230Q90 150 180 40Z', role: 'light', move: { type: 'sway', pv: [180, 270], amp: 7, every: 1 } }, { d: 'M180 130Q222 190 202 232Q180 262 158 232Q138 190 180 130Z', role: 'accent', move: { type: 'sway', pv: [180, 270], amp: -5, every: 1 } }, { d: mR(120, 290, 120, 380, 10), role: 'main' }, { d: mR(60, 670, 240, 50, 20), role: 'second' }] });
/* —— 手边的东西 —— */
MOTIF('orange', { w: 900, h: 600, keys: ['橘', '橙', '果', '甜', '剥', 'みかん', 'orange', 'fruit', 'sweet'], parts: [
  { d: mC(290, 330, 230), role: 'accent', move: { type: 'sway', pv: [290, 330], amp: 6, every: 4 } }, { d: 'M290 106Q330 20 440 40Q400 120 290 106Z', role: 'second', move: { type: 'sway', pv: [290, 106], amp: 8, every: 2 } }, { d: mC(200, 260, 8) + mC(240, 420, 8) + mC(350, 260, 8) + mC(390, 380, 8) + mC(290, 340, 8) + mC(170, 360, 8), role: 'cut' },
  { d: mC(670, 400, 180), role: 'accent', move: { type: 'spin', pv: [670, 400], every: 16 } }, { d: mC(670, 400, 156), role: 'light', move: { type: 'spin', pv: [670, 400], every: 16 } }, { d: mRot('M0 -18Q44 -90 30 -136Q0 -152 -30 -136Q-44 -90 0 -18Z', 8, 670, 400), role: 'accent', move: { type: 'spin', pv: [670, 400], every: 16 } }] });
MOTIF('bag', { w: 560, h: 720, keys: ['袋', '包', '行李', '背包', '带走', '荷物', 'bag', 'luggage', 'carry'], parts: [
  { d: 'M170 250Q160 40 280 40Q400 40 390 250L350 250Q356 86 280 86Q204 86 210 250Z', role: 'second' }, { d: 'M60 240L500 240L540 660Q540 690 510 690L50 690Q20 690 20 660Z', role: 'main', move: { type: 'sway', pv: [280, 240], amp: 3, every: 2 } }, { d: 'M100 300L460 300', role: 'line', move: { type: 'sway', pv: [280, 240], amp: 3, every: 2 } }, { d: mC(210, 480, 62) + mC(340, 470, 62) + mC(276, 580, 62), role: 'accent', move: { type: 'sway', pv: [280, 240], amp: 3, every: 2 } }] });
MOTIF('umbrella', { w: 820, h: 800, keys: ['伞', '傘', 'umbrella', 'shelter'], parts: [
  { d: mR(400, 60, 20, 640) + 'M400 690Q400 780 320 780Q250 780 250 710L276 710Q276 752 320 752Q376 752 376 690Z', role: 'second' }, { d: 'M20 400Q60 80 410 70Q760 80 800 400Q735 340 670 400Q605 340 540 400Q475 340 410 400Q345 340 280 400Q215 340 150 400Q85 340 20 400Z', role: 'main', move: { type: 'sway', pv: [410, 700], amp: 3, every: 4 } }, { d: 'M410 70Q290 200 280 400Q345 340 410 400Q475 340 540 400Q530 200 410 70Z', role: 'accent', move: { type: 'sway', pv: [410, 700], amp: 3, every: 4 } }] });
MOTIF('flower', { w: 560, h: 860, keys: ['花', '春', '开花', '玫瑰', '樱', '桜', 'flower', 'rose', 'spring', 'bloom'], parts: [
  { d: 'M268 330L292 330L296 850L264 850Z', role: 'second' }, { d: 'M290 640Q400 520 500 560Q440 690 290 690Z', role: 'second', move: { type: 'sway', pv: [290, 670], amp: 5, every: 2 } }, { d: 'M270 720Q170 610 60 640Q120 770 270 770Z', role: 'second', move: { type: 'sway', pv: [270, 750], amp: -5, every: 2 } }, { d: mRot('M0 -30Q110 -110 74 -214Q0 -268 -74 -214Q-110 -110 0 -30Z', 6, 280, 270), role: 'main', move: { type: 'sway', pv: [280, 270], amp: 10, every: 4 } }, { d: mC(280, 270, 62), role: 'accent', move: { type: 'swell', pv: [280, 270], amp: .08, every: 1 } }] });
MOTIF('tree', { w: 700, h: 860, keys: ['树', '叶', '森林', '秋', '木', '葉', 'tree', 'leaf', 'forest', 'autumn'], parts: [
  { d: 'M320 860L336 480L230 360L250 346L342 430L346 300L366 300L368 420L470 320L488 338L376 480L392 860Z', role: 'second' }, { d: mC(350, 210, 170) + mC(200, 330, 130) + mC(505, 320, 136), role: 'main', move: { type: 'sway', pv: [350, 700], amp: 2.5, every: 4 } }, { d: mE(260, 240, 24, 12) + mE(420, 190, 24, 12) + mE(520, 330, 24, 12) + mE(190, 350, 24, 12), role: 'accent', move: { type: 'sway', pv: [350, 700], amp: 2.5, every: 4 } }] });
MOTIF('heart', { w: 700, h: 640, keys: ['爱', '心', '喜欢', '想你', '愛', '恋', 'love', 'heart', 'miss you'], parts: [
  { d: 'M350 620Q30 400 40 210Q50 40 200 40Q310 40 350 150Q390 40 500 40Q650 40 660 210Q670 400 350 620Z', role: 'accent', move: { type: 'swell', pv: [350, 330], amp: .09, every: 1 } }, { d: 'M130 210Q136 130 206 126', role: 'line', move: { type: 'swell', pv: [350, 330], amp: .09, every: 1 } }] });
MOTIF('note', { w: 640, h: 720, keys: ['歌', '唱', '音乐', '旋律', '听', '跳舞', '音楽', 'song', 'sing', 'music', 'dance'], parts: [
  { d: 'M200 120L560 40L560 180L200 260Z', role: 'accent', move: { type: 'bob', amp: 14, every: 1 } }, { d: mR(200, 130, 28, 430) + mR(532, 60, 28, 420), role: 'main', move: { type: 'bob', amp: 14, every: 1 } }, { d: mE(150, 560, 84, 62) + mE(482, 480, 84, 62), role: 'main', move: { type: 'bob', amp: 14, every: 1 } }] });
/* —— 活的 —— */
MOTIF('person', { w: 460, h: 960, keys: ['我', '你', '他', '她', '一个人', '人', '谁', '陌生', '僕', '君', '私', 'someone', 'alone', 'stranger', 'lonely'], parts: [
  { d: 'M160 640L222 640L216 930L140 930Q132 912 164 900Z', role: 'second', move: { type: 'sway', pv: [196, 640], amp: 4, every: 2 } }, { d: 'M240 640L302 640L298 900Q330 912 322 930L246 930Z', role: 'second', move: { type: 'sway', pv: [266, 640], amp: -4, every: 2 } },
  { d: 'M96 300Q64 440 70 590Q84 612 108 592Q112 460 140 350Z', role: 'main', move: { type: 'sway', pv: [120, 300], amp: 4, every: 2 } }, { d: 'M364 300Q396 440 390 590Q376 612 352 592Q348 460 320 350Z', role: 'main', move: { type: 'sway', pv: [340, 300], amp: -4, every: 2 } },
  { d: 'M230 236Q330 236 364 300Q376 480 384 700Q230 730 76 700Q84 480 96 300Q130 236 230 236Z', role: 'main' }, { d: 'M230 260L230 712', role: 'line' }, { d: 'M176 240Q230 290 284 240L292 206L168 206Z', role: 'accent' }, { d: 'M230 40Q318 40 320 134Q318 226 230 228Q142 226 140 134Q142 40 230 40Z', role: 'main', move: { type: 'sway', pv: [230, 230], amp: 3, every: 2 } }] });
MOTIF('cat', { w: 560, h: 720, keys: ['猫', '喵', 'cat', 'kitten'], parts: [
  { d: 'M400 620Q540 600 520 470Q508 400 550 360L520 336Q450 390 470 480Q480 560 390 560Z', role: 'main', move: { type: 'sway', pv: [400, 600], amp: 9, every: 2 } }, { d: 'M250 250Q400 280 430 480Q446 640 420 680L90 680Q60 640 78 480Q104 280 250 250Z', role: 'main' }, { d: 'M130 60L200 116Q254 100 308 116L378 60L388 200Q380 300 254 304Q128 300 120 200Z', role: 'main', move: { type: 'sway', pv: [254, 290], amp: 5, every: 4 } }, { d: 'M96 330Q254 392 412 330L416 360Q254 424 92 360Z', role: 'accent' }] });
MOTIF('fish', { w: 820, h: 460, keys: ['鱼', '魚', '游', 'fish', 'swim'], parts: [
  { d: 'M560 230L790 70Q740 230 790 390Z', role: 'second', move: { type: 'sway', pv: [590, 230], amp: 10, every: 1 } }, { d: 'M30 230Q180 50 390 60Q540 80 620 230Q540 380 390 400Q180 410 30 230Z', role: 'main' }, { d: 'M300 90Q240 230 300 370M400 80Q340 230 400 384M490 110Q440 230 490 350', role: 'line' }, { d: mC(150, 200, 20), role: 'light' }, { d: 'M330 60Q390 0 480 20L470 92Z', role: 'accent' }] });
MOTIF('eye', { w: 900, h: 480, keys: ['眼', '看', '望', '醒', '目', '見', 'eye', 'see', 'look', 'awake'], parts: [
  { d: 'M20 250Q230 30 450 30Q670 30 880 250Q670 450 450 450Q230 450 20 250Z', role: 'light' }, { d: mC(450, 240, 160), role: 'second', move: { type: 'slide', amp: 40, every: 8 } }, { d: mC(450, 240, 76), role: 'main', move: { type: 'slide', amp: 40, every: 8 } }, { d: mC(400, 190, 26), role: 'light', move: { type: 'slide', amp: 40, every: 8 } }, { d: 'M20 250Q230 30 450 30Q670 30 880 250Q670 90 450 90Q230 90 20 250Z', role: 'main' }] });

/* 把零件画出来。paint(role, part, i) 返回 {attr:'fill="…"', before?:'额外的svg', skip?:true}；o.w 指定宽或 o.h 指定高。
 * 返回 {e, w, h, tick(t, 幅度)}：e 用 tf() 摆位置，每帧调一次 tick 让零件自己动 */
let _mid = 0;
const mkMotif = (parent, name, paint, o = {}) => {
  const m = MOTIFS[name], s = o.w ? o.w / m.w : (o.h || m.h) / m.h, w = m.w * s, h = m.h * s, id = 'm' + (++_mid);
  let inner = '';
  m.parts.forEach((p, i) => { const q = paint(p.role, p, i, { id: id + '_' + i, s, m }); if (q.skip) return; inner += `<g data-i="${i}">${q.before || ''}<path d="${p.d}" ${/fill-rule/.test(q.attr) ? '' : 'fill-rule="evenodd"'} ${q.attr}/>${q.after || ''}</g>`; });
  /* o.edges：垫在下面的轮廓（剪纸的白边、硬投影），跟着各部分一起动 */
  const under = (o.edges || []).map(ed => `<g transform="translate(${ed.dx || 0} ${ed.dy || 0})">` + m.parts.map((p, i) => `<g data-i="${i}" data-k="1"><path d="${p.d}" ${p.role === 'line' ? ed.attr.replace(/fill="[^"]*"/, 'fill="none"') : ed.attr}/></g>`).join('') + '</g>').join('');
  const e = spr(parent, { width: w + 'px', height: h + 'px' });
  e.innerHTML = `<svg xmlns="${SVGNS}" viewBox="0 0 ${m.w} ${m.h}" width="${w}" height="${h}" style="display:block;overflow:visible">${o.under || ''}${under}${inner}${o.over || ''}</svg>`;
  const gs = [...e.querySelectorAll('g[data-i]')].map(g => ({ g, mv: m.parts[+g.dataset.i].move })).filter(x => x.mv && !(x.g.dataset.k && x.mv.type === 'blink'));
  const tick = (t, k = 1) => { const b = beatOf(t); for (const { g, mv } of gs) {
    const u = b / (mv.every || 1) + (mv.ph || 0), pv = mv.pv || [m.w / 2, m.h / 2], a = mv.amp || 0, sn = Math.sin(u * Math.PI * 2), pu = Math.exp(-fract(u) * (mv.every || 1) * 5); let tr = '';
    if (mv.type === 'spin') tr = `rotate(${(u * 360).toFixed(2)} ${pv[0]} ${pv[1]})`;
    else if (mv.type === 'tick') { const n = Math.floor(b), q = ease.outBack(clamp((b - n) * 3)); tr = `rotate(${((n - 1 + q) * 360 / (mv.every || 12)).toFixed(2)} ${pv[0]} ${pv[1]})`; }
    else if (mv.type === 'sway') tr = `rotate(${(sn * a * k).toFixed(2)} ${pv[0]} ${pv[1]})`;
    else if (mv.type === 'bob') tr = `translate(0 ${(pu * a * k).toFixed(2)})`;
    else if (mv.type === 'slide') tr = `translate(${(sn * a * k).toFixed(2)} 0)`;
    else if (mv.type === 'fall') { const q = fract(u); tr = `translate(${(-q * a * .3).toFixed(1)} ${(q * a).toFixed(1)})`; g.style.opacity = (1 - q * q * .8).toFixed(3); }
    else if (mv.type === 'swell') { const z = 1 + pu * a * k; tr = `translate(${pv[0]} ${pv[1]}) scale(${z.toFixed(4)}) translate(${-pv[0]} ${-pv[1]})`; }
    else if (mv.type === 'blink') g.style.opacity = fract(u) < .5 ? 1 : (1 - (a || .7)).toFixed(2);
    if (tr) g.setAttribute('transform', tr);
  } };
  return { e, w, h, m, tick, name };
};
