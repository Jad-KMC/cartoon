#!/usr/bin/env python3
"""Write a self-contained interactive HTML preview of Dozlo's layered eye kit on
his actual face: gaze (with the approved look-at-viewer value), lids,
brows, expressions, closed laugh arcs, mouths, and a comparison against the
original sprites. Placement is HeadUpright-local from the koala scene.rml.
2D preview, not a Rive render.

Usage: python3 -I tools/eye_kit/make_koala_preview.py <assets_dir> <kit_dir> <out.html>
"""
import base64
import io
import json
import sys
from pathlib import Path

from PIL import Image

# production/milo 0795ce1 rive-projects/koala/scene.rml, HeadUpright children:
# (x, y, scaleX, scaleY), images placed by their centre
PLACE = {
    'head': (2, -82, 0.86, 0.86),
    'eyes': (42, -62, 1.00, 0.96),
    'mouth': (43, 2, 0.62, 0.62),
}
MOUTHS = ['mouth_smile', 'mouth_ah', 'mouth_oh', 'mouth_ee', 'mouth_frown', 'mouth_blow']


def uri(img):
    buf = io.BytesIO()
    img.save(buf, 'PNG', optimize=False)
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()


def open_uri(p):
    return uri(Image.open(p).convert('RGBA'))


def mask_uri(path):
    m = Image.open(path).convert('L')
    rgba = Image.new('RGBA', m.size, (255, 255, 255, 0))
    rgba.putalpha(m)
    return uri(rgba)


def main():
    assets, kit, out = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
    man = json.loads((kit / 'manifest.json').read_text())
    aps = json.loads((kit / 'apertures.json').read_text())['expressions']
    viewer = json.loads((kit / 'reference' / 'reference.json').read_text())['viewerCandidate']
    img = {n: open_uri(assets / (n + '.png')) for n in ['head_blank_34', 'eyes_open', 'eyes_worried',
                                                          'eyes_sleepy', 'eyes_laugh'] + MOUTHS}
    kitdata = {}
    for e, rec in man['expressions'].items():
        d = kit / e
        eyes = {}
        for side, info in rec['eyes'].items():
            f = info['files']
            eyes[side] = {
                'white': open_uri(d / f['white']), 'pupil': open_uri(d / f['pupil']),
                'rim': open_uri(d / f['rim']), 'aperture': mask_uri(d / f['aperture']),
                'lidfix': open_uri(d / f['lidfix']) if 'lidfix' in f else None,
                'lids': [open_uri(d / x) for x in f['lids']],
                'radii': info['gazeEnvelope']['radiiPx'], 'center': info['pupilCenter'],
                'clipPath': aps[e]['eyes'][side]['path'],  # the vector clip Rive uses (canvas px)
            }
        pl = kit / 'painted_lids' / e
        if (kit / 'painted_lids' / 'lids.json').exists() and pl.is_dir():
            pj = json.loads((kit / 'painted_lids' / 'lids.json').read_text())['expressions'].get(e)
            if pj:
                for side in eyes:
                    eyes[side]['plids'] = [open_uri(pl / x) for x in pj['eyes'][side]['files']]
        brows = {s: {'img': open_uri(d / b['file']), 'pivot': b['pivot']} for s, b in rec['brows'].items()}
        kitdata[e] = {'canvas': rec['canvas'], 'eyes': eyes, 'brows': brows, 'parity': rec['parity']}
    closed = {}
    for e, rec in man.get('closed', {}).items():
        d = kit / e
        closed[e] = {'canvas': rec['canvas'],
                     'arcs': {s: open_uri(d / a['file']) for s, a in rec['arcs'].items()},
                     'brows': {s: {'img': open_uri(d / b['file']), 'pivot': b['pivot']} for s, b in rec['brows'].items()}}
    html = (TEMPLATE.replace('__IMG__', json.dumps(img)).replace('__KIT__', json.dumps(kitdata))
            .replace('__CLOSED__', json.dumps(closed)).replace('__PLACE__', json.dumps(PLACE))
            .replace('__VIEWER__', json.dumps(viewer)).replace('__SRC__', json.dumps(man.get('sourceRev', ''))))
    out.write_text(html)
    print('wrote', out, round(len(html) / 1024), 'KB')


TEMPLATE = r'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dozlo layered eyes · preview</title>
<meta name="claude:search" content="An interactive preview of a cartoon koala's layered eye artwork shown on its actual face, including the approved look-at-viewer gaze. Sliders and buttons move the gaze, close the eyelids, raise and tilt the brows, switch expressions and mouths, and compare against the original drawing.">
<style>
:root{--ink:#2d2620;--quiet:#7a6e62;--line:#e4dccf;--bg:#faf7f1;--accent:#5f7f8c}
*{box-sizing:border-box}body{margin:0;font:14px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;color:var(--ink);background:var(--bg)}
header{padding:16px 24px 8px}h1{font-size:18px;margin:0 0 2px}header p{margin:0;color:var(--quiet)}
main{display:grid;grid-template-columns:minmax(320px,1fr) 360px;gap:20px;padding:12px 24px 32px}
.stage{background:#fff;border:1px solid var(--line);border-radius:10px;padding:12px;display:flex;flex-direction:column;align-items:center;gap:10px}
canvas{max-width:100%;cursor:crosshair;border-radius:8px}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.panel{background:#fff;border:1px solid var(--line);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:12px;align-self:start}
fieldset{border:0;border-top:1px solid var(--line);margin:0;padding:10px 0 0}legend{font-weight:600;padding:0 6px 0 0}
label{display:grid;grid-template-columns:118px 1fr 44px;gap:8px;align-items:center;margin:4px 0;color:var(--quiet)}
label output{color:var(--ink);font-variant-numeric:tabular-nums;text-align:right}
input[type=range]{width:100%;accent-color:var(--accent)}
button,select{font:inherit;padding:5px 10px;border:1px solid var(--line);border-radius:6px;background:#fff;color:var(--ink);cursor:pointer}
button:hover{border-color:var(--accent)}button.on{background:#e3edf0;border-color:var(--accent)}
.note{color:var(--quiet);font-size:12.5px}.mono{font-family:ui-monospace,Menlo,monospace;font-size:12px}
.cand{border:1px dashed #b58a3c;background:#fbf3e4;border-radius:8px;padding:8px 10px}
@media (max-width:860px){main{grid-template-columns:1fr}}
</style></head><body>
<header><h1>Dozlo · layered eye kit preview</h1>
<p>Built from the production eye PNGs on Dozlo's 3/4 head. Click or drag on the face to set where he looks. This is a 2D preview, not a Rive render.</p></header>
<main>
<section class="stage">
  <canvas id="cv" width="900" height="900"></canvas>
  <div class="row"><span class="note">View</span>
    <button data-mode="layered" class="on">Layered</button><button data-mode="original">Original</button>
    <button data-mode="split">Split</button><button data-mode="flicker">Flicker</button><button data-mode="ab">Rest ↔ viewer</button>
  </div>
  <div class="row"><span class="note">Size</span>
    <button data-zoom="1">Final size</button><button data-zoom="2">2×</button><button data-zoom="3" class="on">3×</button><button data-zoom="5">5× eyes</button>
  </div>
  <label id="splitRow" style="display:none;width:100%"><span>Split position</span><input id="split" type="range" min="0" max="1" step="0.01" value="0.5"><output></output></label>
  <p class="note" id="status"></p>
</section>
<section class="panel">
  <div class="cand"><b>Look-at-viewer</b> <span class="mono" id="vval"></span><br>
    <span class="note"><span id="vstatus"></span>. Derived from Dippa's approved (0.35, 0) as the same share of each eye opening, mirrored because Dozlo faces screen right. Per eye: near <span id="vn"></span>, far <span id="vf"></span>.</span>
    <div class="row" style="margin-top:6px"><button id="viewer">Look at viewer</button><button id="centre">Centre</button></div></div>
  <fieldset><legend>Expression</legend><div class="row" id="exprs"></div>
    <p class="note">Laugh uses the closed arcs cut from the laugh sprite, with their own brows.</p></fieldset>
  <fieldset><legend>Gaze</legend>
    <label><span>Left / right</span><input id="gx" type="range" min="-1" max="1" step="0.01" value="0"><output></output></label>
    <label><span>Up / down</span><input id="gy" type="range" min="-1" max="1" step="0.01" value="0"><output></output></label>
  </fieldset>
  <fieldset><legend>Lids</legend>
    <label><span>Both</span><input id="lb" type="range" min="0" max="1" step="0.05" value="0"><output></output></label>
    <label><span>Near (his right)</span><input id="ln" type="range" min="0" max="1" step="0.05" value="0"><output></output></label>
    <label><span>Far (his left)</span><input id="lf" type="range" min="0" max="1" step="0.05" value="0"><output></output></label>
    <div class="row"><button id="blink">Blink</button><button id="painted" class="on">Painted lids</button><button id="scrub">Slow scrub</button></div>
    <p class="note">Painted lids: Astra's painted keys (quarter, half, closed) with every step between drawn from the same paint, so the fur never slides. Turn it off to compare the old flat lids.</p>
  </fieldset>
  <fieldset><legend>Brows</legend>
    <label><span>Raise</span><input id="br" type="range" min="-6" max="8" step="0.5" value="0"><output></output></label>
    <label><span>Tilt</span><input id="bt" type="range" min="-18" max="18" step="1" value="0"><output></output></label>
    <p class="note">Positive tilt lifts the inner ends (toward the nose).</p>
  </fieldset>
  <fieldset><legend>Mouth</legend><div class="row"><select id="mouth"></select><button id="talk">Talk</button></div></fieldset>
  <fieldset><legend>Kit facts</legend><div id="facts" class="note mono"></div></fieldset>
</section>
</main>
<script>
const IMG=__IMG__,KIT=__KIT__,CLOSED=__CLOSED__,PLACE=__PLACE__,VIEWER=__VIEWER__,SRC=__SRC__;
const load=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=s});
const st={painted:true,expr:'open',gx:0,gy:0,ln:0,lf:0,br:0,bt:0,mouth:'mouth_smile',mode:'layered',zoom:3,split:.5};
const cv=document.getElementById('cv'),cx=cv.getContext('2d');let I={},K={},C={};
async function init(){
  for(const[k,v]of Object.entries(IMG))I[k]=await load(v);
  for(const[e,rec]of Object.entries(KIT)){K[e]={eyes:{},brows:{}};
    for(const[s,eye]of Object.entries(rec.eyes)){const o={radii:eye.radii,lids:[],clip:new Path2D(eye.clipPath)};
      for(const k of['white','pupil','rim','aperture','lidfix'])o[k]=eye[k]?await load(eye[k]):null;
      for(const l of eye.lids)o.lids.push(await load(l));
      if(eye.plids){o.plids=[];for(const l of eye.plids)o.plids.push(await load(l))}K[e].eyes[s]=o}
    for(const[s,b]of Object.entries(rec.brows))K[e].brows[s]={img:await load(b.img),pivot:b.pivot}}
  for(const[e,rec]of Object.entries(CLOSED)){C[e]={arcs:{},brows:{}};
    for(const[s,a]of Object.entries(rec.arcs))C[e].arcs[s]=await load(a);
    for(const[s,b]of Object.entries(rec.brows))C[e].brows[s]={img:await load(b.img),pivot:b.pivot}}
  const ex=document.getElementById('exprs');
  for(const e of[...Object.keys(KIT),...Object.keys(CLOSED)]){const b=document.createElement('button');b.textContent=e;b.dataset.expr=e;if(e===st.expr)b.classList.add('on');ex.appendChild(b)}
  const ms=document.getElementById('mouth');for(const k of Object.keys(IMG).filter(k=>k.startsWith('mouth_'))){const o=document.createElement('option');o.value=k;o.textContent=k.replace('mouth_','');ms.appendChild(o)}
  document.getElementById('vstatus').textContent=VIEWER.status.startsWith('approved')?'Approved by Todd (Dec 15)':'Not approved';
  document.getElementById('vval').textContent='gazeX '+VIEWER.gazeX+', gazeY '+VIEWER.gazeY;
  document.getElementById('vn').textContent=VIEWER.derivedFrom.perEye.near.gazeX;document.getElementById('vf').textContent=VIEWER.derivedFrom.perEye.far.gazeX;
  facts();draw()}
function offset(radii,gx,gy){let r=Math.hypot(gx,gy);if(r<1e-6)return[0,0];r=Math.min(r,1);
  let a=Math.atan2(gy,gx);if(a<0)a+=2*Math.PI;const n=radii.length,k=a/(2*Math.PI)*n,i0=Math.floor(k)%n,i1=(i0+1)%n,t=k-Math.floor(k);
  const rad=radii[i0]*(1-t)+radii[i1]*t;return[Math.cos(a)*rad*r,Math.sin(a)*rad*r]}
function brows(g,set){for(const side of['far','near']){const b=set[side],[px,py]=b.pivot,t=st.bt*Math.PI/180;
  // inner end = toward the nose, i.e. between the eyes: screen right for the near eye, screen left for the far eye
  g.save();g.translate(px,py-st.br);g.rotate(side==='near'?t:-t);g.drawImage(b.img,-px,-py);g.restore()}}
function eyesCanvas(expr,s){
  if(CLOSED[expr]){const[w,h]=CLOSED[expr].canvas,c=new OffscreenCanvas(w,h),g=c.getContext('2d');
    for(const side of['far','near'])g.drawImage(C[expr].arcs[side],0,0);brows(g,C[expr].brows);return c}
  const rec=KIT[expr],k=K[expr],[w,h]=rec.canvas,c=new OffscreenCanvas(w,h),g=c.getContext('2d');
  for(const side of['far','near']){const e=k.eyes[side];const lid=side==='near'?s.ln:s.lf;const step=Math.round(lid*20);
    const painted=st.painted&&e.plids;
    // painted lids: at full closure the white and pupil are hidden outright (no bleed at the widened clip)
    const shut=painted&&step===20;if(!shut)g.drawImage(e.white,0,0);
    const t=new OffscreenCanvas(w,h),tg=t.getContext('2d');tg.imageSmoothingQuality='high';const[dx,dy]=offset(e.radii,s.gx,s.gy);
    if(!shut)tg.drawImage(e.pupil,dx,dy);
    if(step>0){if(painted)tg.drawImage(e.plids[step-1],0,0,w,h);else tg.drawImage(e.lids[step-1],0,0)}
    // vector clip, anti-aliased like Rive's ClippingShape (the PNG mask is only a pixel reference)
    g.save();g.clip(e.clip);g.drawImage(t,0,0);g.restore();
    if(e.lidfix)g.drawImage(e.lidfix,0,0);g.drawImage(e.rim,0,0)}
  brows(g,k.brows);return c}
const FW=400,FH=300,O=[200,225];
function face(useOriginal,s){s=s||st;
  const c=new OffscreenCanvas(FW,FH),g=c.getContext('2d');g.imageSmoothingQuality='high';
  const put=(img,[x,y,sx,sy])=>{const w=img.width*sx,h=img.height*sy;g.drawImage(img,O[0]+x-w/2,O[1]+y-h/2,w,h)};
  put(I.head_blank_34,PLACE.head);
  put(useOriginal?I['eyes_'+st.expr]:eyesCanvas(st.expr,s),PLACE.eyes);
  put(I[st.mouth],PLACE.mouth);return c}
let flick=0;
function draw(){
  const z=st.zoom,ez=z===5,W=ez?600:FW*z,H=ez?400:FH*z;cv.width=W;cv.height=H;cx.fillStyle='#e9eef0';cx.fillRect(0,0,W,H);cx.imageSmoothingQuality='high';
  const [ex,ey,ew,eh]=[O[0]+PLACE.eyes[0]-90,O[1]+PLACE.eyes[1]-60,180,120];
  const src=c=>{if(ez)cx.drawImage(c,ex,ey,ew,eh,0,0,W,H);else cx.drawImage(c,0,0,W,H)};
  if(st.mode==='original')src(face(true));
  else if(st.mode==='flicker')src(flick%2?face(true):face(false));
  else if(st.mode==='ab'){const v={...st,gx:flick%2?VIEWER.gazeX:0,gy:flick%2?VIEWER.gazeY:0};src(face(false,v));
    status(flick%2?'Look at viewer ('+VIEWER.gazeX+', '+VIEWER.gazeY+')':'Rest (0, 0)');return}
  else if(st.mode==='split'){src(face(true));cx.save();cx.beginPath();cx.rect(W*st.split,0,W,H);cx.clip();src(face(false));cx.restore();
    cx.strokeStyle='#5f7f8c';cx.lineWidth=2;cx.beginPath();cx.moveTo(W*st.split,0);cx.lineTo(W*st.split,H);cx.stroke()}
  else src(face(false));
  status(CLOSED[st.expr]?'Laugh: closed arcs':'Gaze '+st.gx.toFixed(2)+', '+st.gy.toFixed(2)+(Math.abs(st.gx-VIEWER.gazeX)<0.005&&Math.abs(st.gy-VIEWER.gazeY)<0.005?' (look at viewer)':'')+' · lids '+st.ln.toFixed(2)+' / '+st.lf.toFixed(2))}
function status(t){document.getElementById('status').textContent=t}
function facts(){const p=KIT[st.expr];let h='Source: '+SRC+'<br>';
  if(p){h+='Neutral parity vs original sprite: '+p.parity.pixelsOver2+' px differ by more than 2/255 (max '+p.parity.maxAbsDiff+')<br>';
    for(const s of['near','far']){const r=KIT[st.expr].eyes[s].radii;h+=s+' eye pupil travel (px): right '+r[0]+', down '+r[6]+', left '+r[12]+', up '+r[18]+'<br>'}}
  h+='Dozlo faces screen right: the screen-left eye is the near eye (his right).';document.getElementById('facts').innerHTML=h}
function bind(id,key,fn){const el=document.getElementById(id),out=el.parentElement.querySelector('output');
  const set=()=>{out.textContent=(+el.value).toFixed(el.step<1?2:0)};set();
  el.addEventListener('input',()=>{st[key]=+el.value;set();fn&&fn(+el.value);draw()})}
function setVal(id,v){const el=document.getElementById(id);el.value=v;el.dispatchEvent(new Event('input'))}
bind('gx','gx');bind('gy','gy');bind('ln','ln');bind('lf','lf');bind('lb','lb',v=>{setVal('ln',v);setVal('lf',v)});
bind('br','br');bind('bt','bt');bind('split','split');
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.mode){st.mode=b.dataset.mode;document.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('on',x===b));
    document.getElementById('splitRow').style.display=st.mode==='split'?'grid':'none';draw()}
  if(b.dataset.zoom){st.zoom=+b.dataset.zoom;document.querySelectorAll('[data-zoom]').forEach(x=>x.classList.toggle('on',x===b));draw()}
  if(b.dataset.expr){st.expr=b.dataset.expr;document.querySelectorAll('[data-expr]').forEach(x=>x.classList.toggle('on',x===b));facts();draw()}});
document.getElementById('mouth').addEventListener('change',e=>{st.mouth=e.target.value;draw()});
document.getElementById('viewer').onclick=()=>{setVal('gx',VIEWER.gazeX);setVal('gy',VIEWER.gazeY)};
document.getElementById('centre').onclick=()=>{setVal('gx',0);setVal('gy',0)};
let blinking=false;document.getElementById('blink').onclick=()=>{if(blinking||CLOSED[st.expr])return;blinking=true;const base=[st.ln,st.lf],t0=performance.now();
  const curve=t=>t<120?t/120:t<180?1:t<330?1-(t-180)/150:0;
  const tick=now=>{const c=curve(now-t0);st.ln=Math.max(base[0],c);st.lf=Math.max(base[1],c);draw();if(now-t0<360)requestAnimationFrame(tick);else{st.ln=base[0];st.lf=base[1];blinking=false;draw()}};
  requestAnimationFrame(tick)};
document.getElementById('painted').onclick=e=>{st.painted=!st.painted;e.target.classList.toggle('on',st.painted);draw()};
let scrub=null;document.getElementById('scrub').onclick=e=>{if(scrub){clearInterval(scrub);scrub=null;e.target.classList.remove('on');return}
  e.target.classList.add('on');let i=0;scrub=setInterval(()=>{const k=i++%44,v=k<=20?k:k<22?20:k<=42?42-k:0;setVal('lb',v/20)},160)};
let talk=null;document.getElementById('talk').onclick=e=>{if(talk){clearInterval(talk);talk=null;e.target.classList.remove('on');st.mouth=document.getElementById('mouth').value;draw();return}
  e.target.classList.add('on');const seq=['mouth_ah','mouth_oh','mouth_smile','mouth_ee','mouth_ah','mouth_frown'];let i=0;talk=setInterval(()=>{st.mouth=seq[i++%seq.length];draw()},110)};
setInterval(()=>{if(st.mode==='flicker'||st.mode==='ab'){flick++;draw()}},st.mode==='ab'?900:700);
let drag=false;const look=e=>{const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  const ex=st.zoom===5?0.5:(O[0]+PLACE.eyes[0])/FW,ey=st.zoom===5?0.5:(O[1]+PLACE.eyes[1])/FH;
  setVal('gx',Math.max(-1,Math.min(1,(x-ex)*3)));setVal('gy',Math.max(-1,Math.min(1,(y-ey)*3)))};
cv.addEventListener('pointerdown',e=>{drag=true;look(e)});cv.addEventListener('pointermove',e=>{if(drag)look(e)});addEventListener('pointerup',()=>drag=false);
init();
</script></body></html>'''

if __name__ == '__main__':
    main()
