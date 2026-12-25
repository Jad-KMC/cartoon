#!/usr/bin/env python3
"""Builds Studio.html: the approved Breakfast 03 World Studio page with the 3D Dozlo and Dippa and the approved moves inside.
python3 build.py <approved Studio.html> <motion-3d folder> <out Studio.html> [guide.m4a]. The approved page is only read.
With a guide recording given, the sound is packed into the page, so the page works on its own."""
import sys,json,pathlib
H=pathlib.Path(__file__).resolve().parent;sys.path.insert(0,str(H/'scene'))
from importlib import import_module
patch=import_module('stage-patch').patch
src,M,out=map(pathlib.Path,sys.argv[1:4]);s=src.read_text()
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]);s=s.replace(a,b)
a=s.index("document.title='World Studio · '+(spec.title");b=s.index("})().catch(e=>{document.getElementById('stamp')",a)
s=s[:a]+"await runStudio({world,T,cam,canvas,terrain,draw,R,V,trunk,log,garden,wattleTip,gold,bee,sprig,pivot,rib,twigMesh,actors,shadow,fingertip,animateGarden,pose,flower,homeSprig,cfg})\n"+s[b:]
data=dict(title='Where’s yellow? · 3D',fps=30,frames=1714,home=[5.3247627416520205,0.4824461713454832,1.952],lane=1.95,camera=dict(wideX=6.29,y=.965,rise=.31,wideDistance=8.2,fov=27),environmentStart=0)
R('<script src="tracks.js"></script>','<script>window.walkData='+json.dumps(dict(scene=data,rows=[{}]))+'</script>')
files=['models/dozlo.js','models/dozlo-moves.js','models/dippa-art.js','models/dippa.js','props.js','stage.js']+[str(p.relative_to(M)) for d in('claude','astra','final','round2','round3','round4','round5') for p in sorted((M/'moves'/d).glob('*.js'))]
js=[]
for f in files:
    t=(M/f).read_text();js.append((f,patch(t) if f=='stage.js' else t))
js+=[(f,(H/'scene'/f).read_text()) for f in('mouths.js','engine.js','scene08.js','player.js')]
R('<div id="mast">',''.join('<script>/* '+f+' */\n'+t.replace('</script','<\\/script')+'\n</script>\n' for f,t in js)+'<div id="mast">')
R('<strong>The walk to the sprig</strong>','<strong>Where’s yellow? · 3D</strong>')
if len(sys.argv)>4:
    import base64
    R("new Audio('Guide.wav')","new Audio('data:audio/mp4;base64,"+base64.b64encode(pathlib.Path(sys.argv[4]).read_bytes()).decode()+"')")
out.write_text(s);print(out,len(s)//1000,'kB')
