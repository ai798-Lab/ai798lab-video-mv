/* 《坐过站》分镜。贯穿的东西是那袋橘子：抱着上车，睡着时滚出来一个，最后剥开。
 * 外层四种风格共用；BOARD.papercut 这样的格子只管那一种风格。 */
window.BOARD = {
  title: { motif: ['bus', 'moon'] },
  gap: { motif: ['bag', 'busstop', 'lamp'] },
  1: { motif: ['bus', 'lamp', 'busstop'] },              // 末班车 晃啊晃
  2: { motif: ['window', 'moon', 'city'] },              // 玻璃上 贴着月亮
  3: { motif: ['person', 'bag', 'orange'] },             // 我抱着 一袋橘子
  4: { motif: ['doze', 'busstop', 'moon'] },             // 一路睡 过了三站
  5: { motif: ['steer', 'busstop', 'bus'] },             // 司机说 到头了
  6: { motif: ['person', 'road', 'lamp'] },              // 我说 那就到头吧
  7: { motif: ['busstop', 'bus', 'orange'] },            // 坐过站 坐过站
  8: { motif: ['road', 'lamp', 'city'] },                // 没去过的街 灯还亮着
  9: { motif: ['bus', 'seat', 'busstop'] },              // 坐过站 坐过站
  10: { motif: ['peel', 'city', 'moon'] },               // 剥个橘子 给陌生的晚上
  11: { motif: ['sun', 'bus', 'road'] },                 // 天亮再 坐回来
  papercut: { 1: { layout: 'window' }, 2: { layout: 'hills', tone: 1 }, 3: { layout: 'stage' }, 4: { layout: 'rip' }, 5: { layout: 'stage' }, 6: { layout: 'line' }, 7.1: { layout: 'wheel' }, 7.2: { layout: 'rip' }, 8: { layout: 'window' }, 9: { layout: 'stage', motif: ['seat', 'bus'] }, 10: { layout: 'rip' }, 11.1: { layout: 'window', tone: 0 }, 11.2: { layout: 'hills', tone: 2 } },
  zine: { 1: { layout: 'banner' }, 2: { layout: 'punch' }, 3: { layout: 'flyer' }, 4: { layout: 'scan' }, 5: { layout: 'flyer' }, 6: { layout: 'punch' }, 7.1: { layout: 'wall' }, 7.2: { layout: 'banner', motif: 'bus' }, 8: { layout: 'flyer' }, 9: { layout: 'punch' }, 10: { layout: 'flyer' }, 11.1: { layout: 'scan' }, 11.2: { layout: 'banner', motif: 'bus' } },
  typecard: { 1: { layout: 'rain' }, 2: { layout: 'room' }, 3: { layout: 'plan' }, 4: { layout: 'slit' }, 5: { layout: 'ring' }, 6: { layout: 'flash' }, 7.1: { layout: 'news' }, 7.2: { layout: 'flash' }, 8: { layout: 'plan', tone: 3 }, 9: { layout: 'news' }, 10: { layout: 'slit' }, 11.1: { layout: 'flash' }, 11.2: { layout: 'plan', motif: 'bus' } },
  geometry: { 1: { layout: 'giant', tone: 1 }, 2: { layout: 'align' }, 3: { layout: 'slam' }, 4: { layout: 'giant' }, 5: { layout: 'grid' }, 6: { layout: 'slam' }, 7.1: { layout: 'march' }, 7.2: { layout: 'slam', motif: 'bus' }, 8: { layout: 'tunnel' }, 9: { layout: 'march', motif: 'bus' }, 10: { layout: 'grid' }, 11.1: { layout: 'giant', tone: 2 }, 11.2: { layout: 'slam', motif: 'bus' } },
};
