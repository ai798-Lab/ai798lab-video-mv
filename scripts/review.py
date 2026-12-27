#!/usr/bin/env python3
"""对时间：打开一个网页，人听着歌校每一句的起唱时间，也能校节拍。改动自动存回 song/ 里的两个文件。
用法（在工程目录里）：python3 review.py [--port 8798] [--no-open]
没有识别结果也能用：会先把歌词匀着排开，再由人跟着歌按空格，一句一下。"""
import argparse, http.server, json, os, re, sys, threading, webbrowser
from common import read_lyrics, units, die
ap = argparse.ArgumentParser(); ap.add_argument("--port", type=int, default=8798); ap.add_argument("--no-open", action="store_true"); a = ap.parse_args()
if not os.path.exists("song/beats.json"): die("先跑 analyze_beats.py，并且要在工程目录里运行。")
BJ = json.load(open("song/beats.json", encoding="utf-8")); F = "song/lyrics_timing.json"
if not os.path.exists(F):
    lines = read_lyrics("song/lyrics.txt"); ph = [(li, p, l["subs"][i], l["sec"]) for li, l in enumerate(lines) for i, p in enumerate(l["phrases"])]; st = BJ["dur"] / (len(ph) + 1); out = []
    for i, (li, p, s, sec) in enumerate(ph): u = units(p); t0 = st * (i + .5); out.append({"line": li, "text": p, "sub": s, "sec": sec, "t0": round(t0, 3), "t1": round(t0 + st * .8, 3), "chars": [{"c": c, "t": round(t0 + st * .8 * j / len(u), 3), **({"gap": 1} if g else {})} for j, (c, g) in enumerate(u)], "match": 0, "checked": False})
    json.dump({"audio": BJ["audio"], "lines": [{k: l[k] for k in ("text", "sub", "sec")} for l in lines], "phrases": out}, open(F, "w", encoding="utf-8"), ensure_ascii=False, indent=1); print("没有识别结果，歌词先匀着排开了，进页面后用“跟唱打点”。")
PAGE = r"""<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>对时间</title><style>
*{box-sizing:border-box}body{margin:0;font:16px/1.6 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;background:#fafafa;color:#171717}header{position:sticky;top:0;background:#fff;border-bottom:1px solid #e5e5e5;padding:14px 20px;z-index:2}main{max-width:960px;margin:0 auto;padding:16px 20px 120px}
button{font:inherit;font-size:14px;padding:6px 12px;border:1px solid #d4d4d4;border-radius:8px;background:#fff;cursor:pointer}button:hover{background:#f5f5f5}button.on{background:#171717;color:#fff;border-color:#171717}audio{width:100%;height:36px;margin:8px 0}.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.now{font-size:30px;font-weight:700;min-height:46px}.now i{font-style:normal;color:#c4c4c4}.now i.s{color:#171717}.p{display:grid;grid-template-columns:44px 90px 1fr auto;gap:10px;align-items:center;padding:8px 10px;border-radius:10px;border:1px solid transparent}.p.cur{background:#fff;border-color:#171717}.p.bad .x{color:#b91c1c}.p .n{color:#a3a3a3;font-size:13px}.p .t{font-variant-numeric:tabular-nums;color:#525252}.p.ok .x::after{content:" ✓";color:#15803d}.tip{color:#737373;font-size:14px}#beat{display:inline-block;width:14px;height:14px;border-radius:50%;background:#e5e5e5}#beat.b{background:#a3a3a3}#beat.h{background:#171717}
@media(max-width:600px){.p{grid-template-columns:30px 70px 1fr}.p .row{grid-column:1/-1}}</style>
<header><div class="now" id="now"></div><audio id="au" controls src="/audio"></audio><div class="row"><button id="tap">跟唱打点</button><button data-all="-.05">整首早一点</button><button data-all=".05">整首晚一点</button><button id="clk">听节拍</button><span id="beat"></span><button id="sh">小节头往后挪一拍</button><button id="half">速度减半</button><button id="dbl">速度翻倍</button><button id="all">我全部听过了，都对</button><span class="tip" id="st"></span></div>
<div class="tip" id="tip">先听一遍：上面的字应该和歌声一起亮。如果每句都早一点，先点几下“整首晚一点”。剩下哪句不准，点“听这句”，再用 −／＋ 挪。</div></header><main id="ls"></main><script>
let D,B,tapping=0,ti=0,clicking=0,lastB=-1;const $=i=>document.getElementById(i),au=$('au'),esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const save=async()=>{const r=await fetch('/save',{method:'POST',body:JSON.stringify({D,B})});$('st').textContent=r.ok?'已保存 '+new Date().toLocaleTimeString():'没存上！'};
const shift=(p,d)=>{p.t0=+(p.t0+d).toFixed(3);p.t1=+(p.t1+d).toFixed(3);p.chars.forEach(c=>c.t=+(c.t+d).toFixed(3))};
const bt=n=>B.beats&&B.beats.length?B.beats[Math.max(0,Math.min(B.beats.length-1,n))]:B.beat0+n*B.beatP;const bAt=t=>{if(B.beats&&B.beats.length){let i=B.beats.findIndex(x=>x>t);return(i<0?B.beats.length:i)-1}return Math.floor((t-B.beat0)/B.beatP)};
const draw=()=>{$('ls').innerHTML=D.phrases.map((p,i)=>`<div class="p ${p.checked?'ok':p.match<.6?'bad':''}" id="p${i}"><span class="n">${i+1}</span><span class="t">${p.t0.toFixed(2)} 秒</span><span class="x">${esc(p.text)}${p.sub?` <span class="tip">${esc(p.sub)}</span>`:''}</span><span class="row"><button data-a="play" data-i="${i}">听这句</button><button data-a="-.1" data-i="${i}">−0.1</button><button data-a="-.03" data-i="${i}">−0.03</button><button data-a=".03" data-i="${i}">+0.03</button><button data-a=".1" data-i="${i}">+0.1</button><button data-a="ok" data-i="${i}">对了</button></span></div>`).join('')};
let stopAt=1e9;$('ls').onclick=e=>{const b=e.target.closest('button');if(!b)return;const p=D.phrases[+b.dataset.i],a=b.dataset.a;if(a==='ok'){p.checked=!p.checked}else{if(a!=='play')shift(p,+a);au.currentTime=Math.max(0,p.t0-.6);stopAt=p.t1+.4;au.play()}draw();save()};
$('tap').onclick=e=>{tapping=!tapping;e.target.classList.toggle('on',tapping);e.target.blur();if(tapping){ti=0;stopAt=1e9;au.currentTime=0;au.play();$('tip').textContent='听到每一句的第一个字，就按一下空格。按错了点“跟唱打点”重来。'}else{au.pause()}};
const tapNow=()=>{const p=D.phrases[ti];if(!p)return;const t=au.currentTime-.06,q=D.phrases[ti-1];shift(p,t-p.t0);if(q&&q.t1>t){const k=(t-.02-q.t0)/(q.t1-q.t0);q.chars.forEach(c=>c.t=+(q.t0+(c.t-q.t0)*k).toFixed(3));q.t1=+(t-.02).toFixed(3)}p.checked=true;ti++;draw();save();if(ti>=D.phrases.length){tapping=0;$('tap').classList.remove('on');$('tip').textContent='打完了。从头听一遍，看字和歌声是不是一起亮。'}};
addEventListener('keydown',e=>{if(e.code!=='Space')return;e.preventDefault();if(tapping)tapNow();else{stopAt=1e9;au.paused?au.play():au.pause()}});
document.querySelectorAll('[data-all]').forEach(b=>b.onclick=()=>{D.phrases.forEach(p=>shift(p,+b.dataset.all));b.blur();draw();save()});
$('clk').onclick=e=>{clicking=!clicking;e.target.classList.toggle('on',clicking);e.target.blur()};$('all').onclick=()=>{D.phrases.forEach(p=>p.checked=true);draw();save()};
$('sh').onclick=()=>{if(B.beats&&B.beats.length)B.beats.shift();else B.beat0=(B.beat0+B.beatP)%(B.beatP*B.beatsPerBar);save()};
$('dbl').onclick=()=>{if(B.beats&&B.beats.length)B.beats=B.beats.flatMap((x,i,a)=>i<a.length-1?[x,(x+a[i+1])/2]:[x]);B.beatP/=2;B.bpm*=2;save()};$('half').onclick=()=>{if(B.beats&&B.beats.length)B.beats=B.beats.filter((_,i)=>!(i%2));B.beatP*=2;B.bpm/=2;save()};
let ac;const tick=h=>{ac=ac||new AudioContext();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=h?1600:1000;g.gain.setValueAtTime(.35,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.05);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.06)};
const loop=()=>{if(D){const t=au.currentTime;if(!au.paused&&t>stopAt){au.pause();stopAt=1e9}let c=-1;D.phrases.forEach((p,i)=>{if(t>=p.t0-.05)c=i});const p=D.phrases[tapping?ti:c];$('now').innerHTML=p?p.chars.map(x=>`<i class="${!tapping&&t>=x.t?'s':''}">${x.gap?' ':''}${esc(x.c)}</i>`).join(''):'';document.querySelectorAll('.p.cur').forEach(e=>e.id!=='p'+c&&e.classList.remove('cur'));if(c>=0&&$('p'+c)&&!$('p'+c).classList.contains('cur')){$('p'+c).classList.add('cur');if(!au.paused)$('p'+c).scrollIntoView({block:'center',behavior:'smooth'})}
const n=bAt(t),h=((n%B.beatsPerBar)+B.beatsPerBar)%B.beatsPerBar===0;$('beat').className=t-bt(n)<.1?(h?'h':'b'):'';if(!au.paused&&clicking&&n!==lastB&&t-bt(n)<.12)tick(h);lastB=n}requestAnimationFrame(loop)};
fetch('/data').then(r=>r.json()).then(x=>{D=x.D;B=x.B;draw();loop()});</script></html>"""
MIME = {".mp3": "audio/mpeg", ".wav": "audio/wav", ".m4a": "audio/mp4", ".flac": "audio/flac", ".ogg": "audio/ogg", ".aac": "audio/aac"}
class Hd(http.server.BaseHTTPRequestHandler):
    def log_message(self, *_): pass
    def out(self, code, body, ct, extra=()):
        self.send_response(code); self.send_header("Content-Type", ct); self.send_header("Content-Length", str(len(body))); self.send_header("Cache-Control", "no-store"); [self.send_header(*x) for x in extra]; self.end_headers()
        try: self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError): pass
    def local(self):                                       # 只接受本机页面的请求，别的网站发来的不理
        o = self.headers.get("Origin"); return self.headers.get("Host", "") in HOSTS and (o is None or o in {"http://" + h for h in HOSTS})
    def do_GET(self):
        if not self.local(): return self.out(403, b"", "text/plain")
        if self.path == "/": return self.out(200, PAGE.encode(), "text/html; charset=utf-8")
        if self.path == "/data": return self.out(200, json.dumps({"D": json.load(open(F, encoding="utf-8")), "B": json.load(open("song/beats.json", encoding="utf-8"))}, ensure_ascii=False).encode(), "application/json")
        if self.path == "/audio":
            b = open(BJ["audio"], "rb").read(); ct = MIME.get(os.path.splitext(BJ["audio"])[1].lower(), "application/octet-stream"); m = re.match(r"bytes=(\d*)-(\d*)$", self.headers.get("Range") or "")
            if not m or not (m[1] or m[2]): return self.out(200, b, ct, [("Accept-Ranges", "bytes")])
            s, e = (int(m[1]), int(m[2]) if m[2] else len(b) - 1) if m[1] else (max(0, len(b) - int(m[2])), len(b) - 1); e = min(e, len(b) - 1)
            if s > e: return self.out(416, b"", ct, [("Content-Range", f"bytes */{len(b)}")])
            return self.out(206, b[s:e + 1], ct, [("Accept-Ranges", "bytes"), ("Content-Range", f"bytes {s}-{e}/{len(b)}")])
        self.out(404, b"", "text/plain")
    def do_POST(self):
        if not self.local() or self.path != "/save": return self.out(403, b"", "text/plain")
        x = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        for p, v in ((F, x["D"]), ("song/beats.json", x["B"])):
            json.dump(v, open(p + ".tmp", "w", encoding="utf-8"), ensure_ascii=False, indent=1); os.replace(p + ".tmp", p)
        self.out(200, b"ok", "text/plain")
srv = None
for port in range(a.port, a.port + 10):                    # 端口被别的程序占了就往后找一个
    try: srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), Hd); break
    except OSError: pass
if not srv: die(f"{a.port} 到 {a.port + 9} 的端口都被占用了，换一个：--port {a.port + 100}")
HOSTS = {f"127.0.0.1:{port}", f"localhost:{port}"}
u = f"http://127.0.0.1:{port}/"; print("在浏览器里打开：", u, "\n校完回来按 Ctrl+C 结束。改动会自动保存。", flush=True)
if not a.no_open: threading.Timer(.4, webbrowser.open, [u]).start()
try: srv.serve_forever()
except KeyboardInterrupt: print("\n结束。接着跑 make_timing.py。")
