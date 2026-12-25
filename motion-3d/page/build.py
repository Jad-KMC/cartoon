#!/usr/bin/env python3
"""Builds the critique page into out/page from this folder, the stage and both move folders.
Usage: python3 page/build.py   (run film.cjs first with: sheet all 1 1 w=192 label=0 file=thumbs)"""
import json,re,shutil,pathlib,subprocess
from PIL import Image
R=pathlib.Path(__file__).resolve().parent.parent;O=R/'out/page'
if O.exists():shutil.rmtree(O)
O.mkdir(parents=True)
src=['models/dozlo.js','models/dozlo-moves.js','models/dippa-art.js','models/dippa.js','props.js','stage.js']+[str(p.relative_to(R)) for d in('claude','astra','final','round2','round3','round4','round5') for p in sorted((R/'moves'/d).glob('*.js'))]
for s in src+['models/three.module.min.js']:(O/s).parent.mkdir(parents=True,exist_ok=True);shutil.copy(R/s,O/s)
shutil.copy(R/'page/index.html',O/'index.html')
rows={i:(t,u) for i,_,t,u in re.findall(r'^\| (\w+) \| (\w+[^|]*) \| ([^|]+) \| (.+) \|$',(R/'LISTS.md').read_text(),re.M) if i[0] in 'ABEHP' and i[-1] in 'dp'}
ms=json.loads((R/'out/moves.json').read_text());checks=json.loads((R/'page/checks.json').read_text()) if (R/'page/checks.json').exists() else {}
n={m['id']:i for i,m in enumerate(ms)}
key=lambda m:('ABHEP'.index(m['id'][0]),int(re.match(r'.(\d+)',m['id'])[1]),m['id'])
out=[dict(id=m['id'],n=n[m['id']],title=m['title'],dur=m['dur'],list=m.get('list'),who=m.get('who') or m['id'].split('-')[0][-1],scenes=m.get('scenes') or [],note=m.get('note') or '',used=re.sub(r'(\d+), (\d+:\d+): ',r'scene \1 at \2, ',rows.get(m['id'].split('-')[0],('',''))[1]),check='' if (m.get('round') or 1)>1 else checks.get(m['id'],''),round=m.get('round') or 1,later=m['id']=='P18d') for m in sorted(ms,key=key)]
missing=sorted(set(rows)-{m['id'].split('-')[0] for m in ms})
(O/'data.js').write_text('window.PAGE='+json.dumps(dict(total=len(rows),moves=out,scripts=[[s,(R/s).stat().st_size] for s in src]),ensure_ascii=False).replace('<','\\u003c'))
im=Image.open(R/'out/thumbs.jpg');N=len(ms);h=im.height//N;sp=Image.new('RGB',(192*12,108*-(-N//12)))
for i in range(N):sp.paste(im.crop((0,i*h,192,i*h+h)).resize((192,108)),((i%12)*192,(i//12)*108))
sp.save(O/'thumbs.jpg',quality=82);print(len(ms),'films;',len(rows),'moves; missing:',' '.join(missing) or 'none')
