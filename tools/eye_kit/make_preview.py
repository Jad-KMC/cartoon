#!/usr/bin/env python3
"""Write a self-contained interactive HTML preview of a layered eye kit on the
rig's face: gaze, blinks, brows, expressions, speech beaks, head-turn parallax
and a comparison against the original sprites. 2D preview, not Rive output.

Usage: python3 -I tools/eye_kit/make_preview.py <assets_dir> <kit_dir> <out.html>
"""
import base64
import io
import json
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from render_sheets import PLACE, BEAKS as WARPED  # noqa: E402

BEAKS = ['beak_smile_34', 'beak_ah', 'beak_oh', 'beak_grin', 'beak_worried', 'beak_quack_small']


def uri(img):
    buf = io.BytesIO()
    img.save(buf, 'PNG', optimize=False)
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()


def mask_uri(path):
    m = Image.open(path).convert('L')
    rgba = Image.new('RGBA', m.size, (255, 255, 255, 0))
    rgba.putalpha(m)
    return uri(rgba)


def main():
    assets, kit, out = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
    man = json.loads((kit / 'manifest.json').read_text())
    img = {}
    for name in ['head_blank_34', 'eyes_open', 'eyes_worried', 'eyes_sleepy', 'eyes_giggle']:
        img[name] = uri(Image.open(assets / (name + '.png')).convert('RGBA'))
    beak_place = {}
    for name in BEAKS:  # drawn through the rig's mesh, as Rive does
        b, bx, by, bs = WARPED(assets)[name]
        img[name] = uri(b)
        beak_place[name] = [bx, by, bs]
    kitdata = {}
    for e, rec in man['expressions'].items():
        d = kit / e
        eyes = {}
        for side, info in rec['eyes'].items():
            f = info['files']
            eyes[side] = {
                'white': uri(Image.open(d / f['white'])), 'pupil': uri(Image.open(d / f['pupil'])),
                'rim': uri(Image.open(d / f['rim'])), 'aperture': mask_uri(d / f['aperture']),
                'lidfix': uri(Image.open(d / f['lidfix'])) if 'lidfix' in f else None,
                'lids': [uri(Image.open(d / x)) for x in f['lids']],
                'radii': info['gazeEnvelope']['radiiPx'], 'center': info['pupilCenter'],
                'anat': info['anatomical'],
            }
        brows = {s: {'img': uri(Image.open(d / b['file'])), 'pivot': b['pivot']} for s, b in rec['brows'].items()}
        kitdata[e] = {'canvas': rec['canvas'], 'eyes': eyes, 'brows': brows, 'parity': rec['parity']}
    place = {k: [v[1], v[2], v[3]] for k, v in PLACE.items()}
    place['beaks'] = beak_place
    html = TEMPLATE.replace('__IMG__', json.dumps(img)).replace('__KIT__', json.dumps(kitdata)) \
        .replace('__PLACE__', json.dumps(place)).replace('__SRC__', json.dumps(man.get('sourceRev', '')))
    out.write_text(html)
    print('wrote', out, round(len(html) / 1024), 'KB')


TEMPLATE = r'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dippa layered eyes · preview</title>
<meta name="claude:search" content="An interactive preview of a cartoon duckling's layered eye artwork shown on its actual face. Sliders and buttons move the gaze, close the eyelids, raise and tilt the brows, switch expressions and beak shapes, and compare the result against the original drawing with split, flicker and difference views.">
<style>
:root{--ink:#2d2620;--quiet:#7a6e62;--line:#e4dccf;--bg:#faf7f1;--accent:#c7782a}
*{box-sizing:border-box}body{margin:0;font:14px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;color:var(--ink);background:var(--bg)}
header{padding:16px 24px 8px}h1{font-size:18px;margin:0 0 2px}header p{margin:0;color:var(--quiet)}
main{display:grid;grid-template-columns:minmax(320px,1fr) 360px;gap:20px;padding:12px 24px 32px}
.stage{background:#fff;border:1px solid var(--line);border-radius:10px;padding:12px;display:flex;flex-direction:column;align-items:center;gap:10px}
canvas{max-width:100%;image-rendering:auto;cursor:crosshair;border-radius:8px}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.panel{background:#fff;border:1px solid var(--line);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:12px;align-self:start}
fieldset{border:0;border-top:1px solid var(--line);margin:0;padding:10px 0 0}legend{font-weight:600;padding:0 6px 0 0}
label{display:grid;grid-template-columns:118px 1fr 44px;gap:8px;align-items:center;margin:4px 0;color:var(--quiet)}
label output{color:var(--ink);font-variant-numeric:tabular-nums;text-align:right}
input[type=range]{width:100%;accent-color:var(--accent)}
button,select{font:inherit;padding:5px 10px;border:1px solid var(--line);border-radius:6px;background:#fff;color:var(--ink);cursor:pointer}
button:hover{border-color:var(--accent)}button.on{background:#f6e6d4;border-color:var(--accent)}
.note{color:var(--quiet);font-size:12.5px}.mono{font-family:ui-monospace,Menlo,monospace;font-size:12px}
@media (max-width:860px){main{grid-template-columns:1fr}}
</style></head><body>
<header><h1>Dippa · layered eye kit preview</h1>
<p>Built from the production eye PNGs. Click or drag on the face to set where Dippa looks. This is a 2D preview, not a Rive render.</p></header>
<main>
<section class="stage">
  <canvas id="cv" width="900" height="900"></canvas>
  <div class="row">
    <span class="note">View</span>
    <button data-mode="layered" class="on">Layered</button><button data-mode="original">Original</button>
    <button data-mode="split">Split</button><button data-mode="diff">Difference ×8</button><button data-mode="flicker">Flicker</button>
  </div>
  <div class="row"><span class="note">Size</span>
    <button data-zoom="1">Final size</button><button data-zoom="2">2×</button><button data-zoom="3" class="on">3×</button><button data-zoom="5">5× eyes</button>
  </div>
  <label id="splitRow" style="display:none;width:100%"><span>Split position</span><input id="split" type="range" min="0" max="1" step="0.01" value="0.5"><output></output></label>
  <p class="note" id="status"></p>
</section>
<section class="panel">
  <fieldset><legend>Expression</legend>
    <div class="row" id="exprs"></div>
    <p class="note">Giggle keeps the original closed-eye sprite, so gaze and lids are unavailable there.</p>
  </fieldset>
  <fieldset><legend>Gaze</legend>
    <label><span>Left / right</span><input id="gx" type="range" min="-1" max="1" step="0.01" value="0"><output></output></label>
    <label><span>Up / down</span><input id="gy" type="range" min="-1" max="1" step="0.01" value="0"><output></output></label>
    <div class="row"><button id="viewer">Look at viewer</button><button id="centre">Centre</button><button id="idle">Idle glances</button></div>
  </fieldset>
  <fieldset><legend>Lids</legend>
    <label><span>Both</span><input id="lb" type="range" min="0" max="1" step="0.05" value="0"><output></output></label>
    <label><span>Near (her left)</span><input id="ln" type="range" min="0" max="1" step="0.05" value="0"><output></output></label>
    <label><span>Far (her right)</span><input id="lf" type="range" min="0" max="1" step="0.05" value="0"><output></output></label>
    <div class="row"><button id="blink">Blink</button><button id="step12">Step at 12 Hz</button></div>
  </fieldset>
  <fieldset><legend>Brows</legend>
    <label><span>Raise near</span><input id="brn" type="range" min="-6" max="8" step="0.5" value="0"><output></output></label>
    <label><span>Tilt near</span><input id="btn" type="range" min="-18" max="18" step="1" value="0"><output></output></label>
    <label><span>Raise far</span><input id="brf" type="range" min="-6" max="8" step="0.5" value="0"><output></output></label>
    <label><span>Tilt far</span><input id="btf" type="range" min="-18" max="18" step="1" value="0"><output></output></label>
    <div class="row"><button id="link" class="on">Link both brows</button><button id="browReset">Reset</button></div>
    <p class="note">Positive tilt lifts the inner end (toward the beak): a worried shape.</p>
  </fieldset>
  <fieldset><legend>Head and beak</legend>
    <label><span>headTurn (parallax)</span><input id="turn" type="range" min="-1" max="1" step="0.01" value="0"><output></output></label>
    <div class="row"><select id="beak"></select><button id="talk">Talk</button></div>
    <p class="note">headTurn moves each feature by its depth (bill most, far eye least) and narrows or widens each eye about its pupil. Gaze stays independent: it is applied inside each eye first. This is a 2D proposal for Astra's head turn, not the rig.</p>
  </fieldset>
  <fieldset><legend>Kit facts</legend><div id="facts" class="note mono"></div></fieldset>
</section>
</main>
<script>
const IMG=__IMG__, KIT=__KIT__, PLACE=__PLACE__, SRC=__SRC__;
const load=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=s});
const st={expr:'open',gx:0,gy:0,ln:0,lf:0,brn:0,btn:0,brf:0,btf:0,turn:0,beak:'beak_smile_34',mode:'layered',zoom:3,split:.5,step12:false,link:true};
const cv=document.getElementById('cv'),cx=cv.getContext('2d');
let I={},K={};
async function init(){
  for(const[k,v]of Object.entries(IMG))I[k]=await load(v);
  for(const[e,rec]of Object.entries(KIT)){K[e]={eyes:{},brows:{}};
    for(const[s,eye]of Object.entries(rec.eyes)){const o={radii:eye.radii,center:eye.center,lids:[]};
      for(const k of['white','pupil','rim','aperture','lidfix'])o[k]=eye[k]?await load(eye[k]):null;
      for(const l of eye.lids)o.lids.push(await load(l));K[e].eyes[s]=o}
    for(const[s,b]of Object.entries(rec.brows))K[e].brows[s]={img:await load(b.img),pivot:b.pivot}}
  const ex=document.getElementById('exprs');
  for(const e of[...Object.keys(KIT),'giggle']){const b=document.createElement('button');b.textContent=e;b.dataset.expr=e;if(e===st.expr)b.classList.add('on');ex.appendChild(b)}
  const bs=document.getElementById('beak');
  for(const k of Object.keys(IMG).filter(k=>k.startsWith('beak'))){const o=document.createElement('option');o.value=k;o.textContent=k.replace('beak_','beak: ').replace('_34','');bs.appendChild(o)}
  facts();draw()}
function offset(radii,gx,gy){let r=Math.hypot(gx,gy);if(r<1e-6)return[0,0];r=Math.min(r,1);
  let a=Math.atan2(gy,gx);if(a<0)a+=2*Math.PI;const n=radii.length,k=a/(2*Math.PI)*n,i0=Math.floor(k)%n,i1=(i0+1)%n,t=k-Math.floor(k);
  const rad=radii[i0]*(1-t)+radii[i1]*t;return[Math.cos(a)*rad*r,Math.sin(a)*rad*r]}
function eyesCanvas(expr){
  const rec=KIT[expr],k=K[expr],[w,h]=rec.canvas,c=new OffscreenCanvas(w,h),g=c.getContext('2d');
  for(const side of['far','near']){const e=k.eyes[side];g.drawImage(e.white,0,0);
    const lid=side==='near'?st.ln:st.lf;
    const t=new OffscreenCanvas(w,h),tg=t.getContext('2d');const[dx,dy]=offset(e.radii,st.gx,st.gy);
    tg.drawImage(e.pupil,dx,dy);const step=Math.round(lid*20);if(step>0)tg.drawImage(e.lids[step-1],0,0);
    tg.globalCompositeOperation='destination-in';tg.drawImage(e.aperture,0,0);g.drawImage(t,0,0);
    if(e.lidfix)g.drawImage(e.lidfix,0,0);g.drawImage(e.rim,0,0)}
  for(const side of['far','near']){const b=k.brows[side],[px,py]=b.pivot;
    const raise=side==='near'?st.brn:st.brf,tilt=(side==='near'?st.btn:st.btf)*Math.PI/180;
    // inner end is toward the beak (screen left) for both eyes on this three-quarter face
    g.save();g.translate(px,py-raise);g.rotate(side==='near'?tilt:-tilt*0.8);g.drawImage(b.img,-px,-py);g.restore()}
  return c}
// headTurn parallax: one control moves every feature by its depth in front of the
// head's turn axis (head-local units at headTurn = 1) and foreshortens each eye about
// its pupil centre. Gaze is applied inside each eye first, so it stays independent.
const PARALLAX={far:{dx:5,sx:0.12},near:{dx:8,sx:-0.06},beak:{dx:11}};
const KITRAW=KIT,MID=(KIT.open.eyes.far.center[0]+KIT.open.eyes.near.center[0])/2;
function half(img,side){const c=new OffscreenCanvas(img.width,img.height),g=c.getContext('2d');
  g.beginPath();side==='far'?g.rect(0,0,MID,img.height):g.rect(MID,0,img.width-MID,img.height);g.clip();g.drawImage(img,0,0);return c}
function face(useOriginal){
  const c=new OffscreenCanvas(300,300),g=c.getContext('2d');g.imageSmoothingQuality='high';
  const O=[150,200],put=(img,[x,y,s],dx=0)=>{const w=img.width*s,h=img.height*s;g.drawImage(img,O[0]+x+dx-w/2,O[1]+y-h/2,w,h)};
  const putEye=(img,[x,y,s],dx,sx,cx)=>{const w=img.width*s,h=img.height*s,left=O[0]+x-w/2,pivot=left+cx*s;
    g.save();g.translate(pivot+dx,0);g.scale(1+sx,1);g.translate(-pivot,0);g.drawImage(img,left,O[1]+y-h/2,w,h);g.restore()};
  const T=st.turn;
  put(I.head_blank_34,PLACE.head);
  const eyes=st.expr==='giggle'?I.eyes_giggle:useOriginal?I['eyes_'+st.expr]:eyesCanvas(st.expr);
  const place=st.expr==='giggle'?PLACE.eyes_giggle:PLACE.eyes;
  for(const side of['far','near']){const e=KITRAW.open.eyes[side];
    putEye(half(eyes,side),place,T*PARALLAX[side].dx,T*PARALLAX[side].sx,e.center[0])}
  put(I[st.beak],PLACE.beaks[st.beak],T*PARALLAX.beak.dx);return c}
let flick=0;
function draw(){
  const z=st.zoom,eyesZoom=z===5,S=eyesZoom?5:z,W=eyesZoom?560:300*z,H=eyesZoom?300:300*z;
  cv.width=W;cv.height=H;cx.fillStyle='#f3efe4';cx.fillRect(0,0,W,H);cx.imageSmoothingQuality='high';
  const src=(c)=>{if(eyesZoom)cx.drawImage(c,94,77,112,60,0,0,W,H);else cx.drawImage(c,0,0,W,H)};
  const L=face(false),Or=face(true);
  if(st.mode==='layered')src(L);else if(st.mode==='original')src(Or);
  else if(st.mode==='flicker')src(flick%2?Or:L);
  else if(st.mode==='split'){src(Or);cx.save();cx.beginPath();cx.rect(W*st.split,0,W,H);cx.clip();src(L);cx.restore();
    cx.strokeStyle='#c7782a';cx.lineWidth=2;cx.beginPath();cx.moveTo(W*st.split,0);cx.lineTo(W*st.split,H);cx.stroke()}
  else{const a=new OffscreenCanvas(W,H),b=new OffscreenCanvas(W,H);const ag=a.getContext('2d'),bg=b.getContext('2d');
    const d=(g,c)=>{g.fillStyle='#f3efe4';g.fillRect(0,0,W,H);if(eyesZoom)g.drawImage(c,94,77,112,60,0,0,W,H);else g.drawImage(c,0,0,W,H)};
    d(ag,L);d(bg,Or);const A=ag.getImageData(0,0,W,H),B=bg.getImageData(0,0,W,H),D=cx.createImageData(W,H);let mx=0;
    for(let i=0;i<A.data.length;i+=4){const v=Math.max(Math.abs(A.data[i]-B.data[i]),Math.abs(A.data[i+1]-B.data[i+1]),Math.abs(A.data[i+2]-B.data[i+2]));mx=Math.max(mx,v);
      const q=Math.min(255,v*8);D.data[i]=q;D.data[i+1]=q;D.data[i+2]=q;D.data[i+3]=255}
    cx.putImageData(D,0,0);status('Largest difference from the original: '+mx+' of 255 (scaled sizes)');return}
  status(st.expr==='giggle'?'Giggle: original closed-eye sprite':'Gaze '+st.gx.toFixed(2)+', '+st.gy.toFixed(2)+' · lids '+st.ln.toFixed(2)+' / '+st.lf.toFixed(2))}
function status(t){document.getElementById('status').textContent=t}
function facts(){const p=KIT[st.expr]?KIT[st.expr]:null;let h='Source: '+SRC+'<br>';
  if(p){h+='Neutral parity vs original sprite: '+p.parity.pixelsOver2+' px differ by more than 2/255 (max '+p.parity.maxAbsDiff+')<br>';
    for(const s of['near','far']){const r=KIT[st.expr].eyes[s].radii;h+=s+' eye pupil travel (px, source scale): right '+r[0]+', down '+r[6]+', left '+r[12]+', up '+r[18]+'<br>'}}
  h+='Layers per eye: white, pupil (clipped), lid (clipped, 20 steps), fixed lid, rim; brows separate.';document.getElementById('facts').innerHTML=h}
function bind(id,key,fn){const el=document.getElementById(id),out=el.parentElement.querySelector('output');
  const set=()=>{out.textContent=(+el.value).toFixed(el.step<1?2:0);};set();
  el.addEventListener('input',()=>{st[key]=+el.value;set();fn&&fn(+el.value);draw()})}
function setVal(id,v){const el=document.getElementById(id);el.value=v;el.dispatchEvent(new Event('input'))}
bind('gx','gx');bind('gy','gy');bind('ln','ln');bind('lf','lf');
bind('lb','lb',v=>{setVal('ln',v);setVal('lf',v)});
bind('brn','brn',v=>{if(st.link&&+document.getElementById('brf').value!==v)setVal('brf',v)});
bind('brf','brf',v=>{if(st.link&&+document.getElementById('brn').value!==v)setVal('brn',v)});
bind('btn','btn',v=>{if(st.link&&+document.getElementById('btf').value!==v)setVal('btf',v)});
bind('btf','btf',v=>{if(st.link&&+document.getElementById('btn').value!==v)setVal('btn',v)});
bind('turn','turn');bind('split','split');
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.mode){st.mode=b.dataset.mode;document.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('on',x===b));
    document.getElementById('splitRow').style.display=st.mode==='split'?'grid':'none';draw()}
  if(b.dataset.zoom){st.zoom=+b.dataset.zoom;document.querySelectorAll('[data-zoom]').forEach(x=>x.classList.toggle('on',x===b));draw()}
  if(b.dataset.expr){st.expr=b.dataset.expr;document.querySelectorAll('[data-expr]').forEach(x=>x.classList.toggle('on',x===b));facts();draw()}});
document.getElementById('beak').addEventListener('change',e=>{st.beak=e.target.value;draw()});
document.getElementById('viewer').onclick=()=>{setVal('gx',0.35);setVal('gy',0)};
document.getElementById('centre').onclick=()=>{setVal('gx',0);setVal('gy',0)};
document.getElementById('link').onclick=e=>{st.link=!st.link;e.target.classList.toggle('on',st.link)};
document.getElementById('browReset').onclick=()=>{['brn','btn','brf','btf'].forEach(k=>setVal(k,0))};
document.getElementById('step12').onclick=e=>{st.step12=!st.step12;e.target.classList.toggle('on',st.step12)};
let blinking=false;
function blink(){if(blinking||st.expr==='giggle')return;blinking=true;const base=[st.ln,st.lf],t0=performance.now();
  const curve=t=>t<120?t/120:t<180?1:t<330?1-(t-180)/150:0;
  const tick=now=>{let t=now-t0;if(st.step12)t=Math.floor(t/83.33)*83.33;const c=curve(t);
    st.ln=Math.max(base[0],c);st.lf=Math.max(base[1],c);draw();if(now-t0<360)requestAnimationFrame(tick);else{st.ln=base[0];st.lf=base[1];blinking=false;draw()}};
  requestAnimationFrame(tick)}
document.getElementById('blink').onclick=blink;
let idle=null;document.getElementById('idle').onclick=e=>{if(idle){clearInterval(idle);idle=null;e.target.classList.remove('on');return}
  e.target.classList.add('on');let seed=4821;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
  idle=setInterval(()=>{const r=rnd();if(r<0.25)blink();else if(r<0.75){setVal('gx',(rnd()*2-1)*0.8);setVal('gy',(rnd()*2-1)*0.5)}else{setVal('gx',0.35);setVal('gy',0)}},900)};
let talk=null;document.getElementById('talk').onclick=e=>{if(talk){clearInterval(talk);talk=null;e.target.classList.remove('on');st.beak=document.getElementById('beak').value;draw();return}
  e.target.classList.add('on');const seq=['beak_ah','beak_oh','beak_smile_34','beak_grin','beak_ah','beak_quack_small'];let i=0;
  talk=setInterval(()=>{st.beak=seq[i++%seq.length];draw()},110)};
setInterval(()=>{if(st.mode==='flicker'){flick++;draw()}},450);
let drag=false;const look=e=>{const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  // eyes sit around 39%-63% across and 37%-43% down the face canvas
  const ex=0.5,ey=st.zoom===5?0.5:0.45;setVal('gx',Math.max(-1,Math.min(1,(x-ex)*3)));setVal('gy',Math.max(-1,Math.min(1,(y-ey)*3)))};
cv.addEventListener('pointerdown',e=>{drag=true;look(e)});cv.addEventListener('pointermove',e=>{if(drag)look(e)});addEventListener('pointerup',()=>drag=false);
init();
</script></body></html>'''

if __name__ == '__main__':
    main()
