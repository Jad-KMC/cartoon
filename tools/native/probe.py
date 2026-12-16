"""Build disposable native probe projects from accepted rigs, never edit the originals."""
import sys,math,json,shutil,subprocess,hashlib
import xml.etree.ElementTree as E
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'speech'))
from cues import STUDIO,cue_at
root=Path('build/native')
kit=Path('art/eye_kit/duck')
pins={'duck':'c214db2524b245544069ba2f28b8a00a31d4e6c1','koala':'0795ce1ad829ec120603ed6c20d71fb21eac468b'}
def add(p,tag,**kw):
    return E.SubElement(p,tag,{k:str(v) for k,v in kw.items()})
def curve(t,a,b):
    u=min(1,max(0,(t-a)/(b-a)))
    return u*u*(3-2*u)
def envelope(r,x,y):
    k=math.atan2(y,x)*len(r)/(2*math.pi)%len(r)
    i=int(k)%len(r)
    d=r[i]+(r[(i+1)%len(r)]-r[i])*(k-int(k))
    return [v*d/max(1,math.hypot(x,y)) for v in (x,y)]

class Rig:
    def __init__(self,actor,mode,correct=True):
        self.actor=actor
        self.path=root/(actor+'-'+mode)
        self.path.mkdir(parents=True,exist_ok=True)
        base='rive-projects/'+actor
        data=subprocess.check_output(['git','archive',pins[actor],base])
        subprocess.run(['tar','-xf','-','--strip-components','2','-C',self.path],input=data,check=True)
        self.xml=E.parse(self.path/'scene.rml')
        self.tree=self.xml.getroot()
        self.vm=self.tree.find('.//ViewModel')
        self.inst=self.vm.find('ViewModelInstance')
        self.ids={e.get('id'):e for e in self.tree.iter() if e.get('id')}
        self.params={}
        self.n=99000
        if actor=='duck' and correct:
            from bill import install
            install(self)
    def uid(self):
        self.n+=1
        return '0:'+str(self.n)
    def get(self,n):return self.ids['0:'+str(n)]
    def bind(self,node,key,name,default=0):
        if name not in self.params:
            i=self.uid()
            self.params[name]=i
            self.vm.insert(0,E.Element('ViewModelPropertyNumber',name=name,id=i))
            add(self.inst,'ViewModelInstanceNumber',propertyValue=default,viewModelPropertyId=i)
        add(node,'DataBindContext',sourcePathIds='0:40-'+self.params[name],propertyKey=key)
    def image(self,parent,path):
        asset=self.uid()
        file='assets/'+path.parent.name+'_'+path.name
        shutil.copyfile(path,self.path/file)
        self.tree.insert(0,E.Element('ImageAsset',file=file,name=path.parent.name+'_'+path.stem,id=asset))
        return add(parent,'Image',assetId=asset,name=path.stem)
    def head(self):
        aim=add(self.get(232),'Node',id=self.uid(),name='HeadAim',x=0,y=0)
        self.bind(aim,15,'headTiltRad')
        for c in self.tree.iter():
            if c.get('targetId')=='0:232' and c.get('name','').startswith('Head'):
                c.set('targetId',aim.get('id'))
        duck=self.actor=='duck'
        kit=Path('art/eye_kit')/self.actor
        if duck:self.bind(self.get(340),13,'billShift')
        aps=json.loads((kit/'apertures.json').read_text())['expressions']
        for expr,num in [('open',331),('worried',333),('sleepy',334)]:
            node=self.get(num if duck else num+30)
            node.tag='Node'
            del node.attrib['assetId']
            for side in ['far','near']:
                src=kit/expr
                group=add(node,'Node',name=side+'Face')
                self.bind(group,13,side+'Shift')
                self.bind(group,16,side+'Scale',1)
                self.image(group,src/('brow_'+side+'.png'))
                blink=add(group,'Node',name=side+'Closure')
                self.bind(blink,18,side+'Closed')
                if duck:
                    m=add(group,'Shape',name=side+'BlinkMask',id=self.uid())
                    add(m,'Rectangle',width=103,height=72,x=-52 if side=='far' else 52,y=36)
                    add(blink,'ClippingShape',sourceId=m.get('id'))
                    add(blink,'Image',assetId='0:116',y=2/.82)
                else:
                    self.image(blink,kit/'laugh'/(side+'_arc.png'))
                group=add(group,'Node',name=side+'Interior')
                self.bind(group,18,side+'Visible',1)
                self.image(group,src/(side+'_rim.png'))
                for level in (range(5,101,5) if duck else []):
                    lid=self.image(group,src/(side+f'_lid_{level:03}.png'))
                    self.bind(lid,18,side+'Lid'+str(level))
                if expr=='sleepy':self.image(group,src/(side+'_lidfix.png'))
                mask=add(group,'Shape',name=side+'Opening',id=self.uid())
                path=add(mask,'PointsPath',isClosed='true')
                for x,y in aps[expr]['eyes'][side]['imageLocal']:
                    add(path,'StraightVertex',x=x,y=y)
                clip=add(group,'Node',name=side+'Clipped')
                add(clip,'ClippingShape',sourceId=mask.get('id'))
                pupil=self.image(clip,src/(side+'_pupil.png'))
                for key,axis in [(13,'X'),(14,'Y')]:self.bind(pupil,key,side+'Pupil'+axis)
                self.image(group,src/(side+'_white.png'))
    def reach(self):
        for side,num in [('L',222),('R',223)]:
            old=self.get(num)
            parent=next(p for p in self.tree.iter() if old in list(p))
            tar=add(parent,'Node',id=self.uid(),name='ReachTarget'+side)
            for key,dim in [(13,'X'),(14,'Y')]:
                self.bind(tar,key,'reach'+side+dim,old.get(dim.lower()))
            self.bind(add(old,'TranslationConstraint',targetId=tar.get('id'),strength=0),172,'reach'+side+'Weight')
    def save(self):
        self.xml.write(self.path/'scene.rml',encoding='utf-8')
        self.call(['rive','.','--verify'])
        info=json.loads(self.call(['rive','inspect','.','--summary']))
        assert not info['problems'],info['problems']
        (self.path/'inspection.json').write_text(json.dumps(info,indent=2))
    def call(self,args):
        res=subprocess.run(args,cwd=self.path,capture_output=True,text=True)
        if res.returncode or any(l.startswith('err ') for l in res.stdout.splitlines()):
            raise RuntimeError((res.stdout+res.stderr)[-1600:])
        return res.stdout
    def capture(self,frames,prefix='f',fps=12,warmup=0):
        log=[];last=0;prev={}
        for i,d in enumerate(frames):
            ms=round(i*1000/fps)
            if ms!=last: log.append(f'advance {ms-last}ms')
            last=ms
            for k,v in d.items():
                if prev.get(k)!=v:log.append(f'data {k}={v:.6f}')
            if d!=prev:log.append('advance 0ms')
            prev=d.copy()
            if i == 0:
                # Prime the renderer without advancing Rive time.
                log.extend(f'screenshot warmup{j}.png' for j in range(warmup))
            log.append(f'screenshot {prefix}{i:03}.png')
        (self.path/'commands.txt').write_text('\n'.join(log)+'\n')
        (self.path/'trace.json').write_text(json.dumps(frames,indent=1))
        (self.path/'render.log').write_text(self.call(['rive','.','--commands=commands.txt']))

def attention(qa,actor):
    duck=actor=='duck'
    rig=Rig(actor,'attention')
    rig.head()
    rig.save()
    kit=Path('art/eye_kit')/actor
    manifest=json.loads((kit/'manifest.json').read_text())['expressions']
    cues=json.loads((qa/'out'/f'{actor}.json').read_text())['mouthCues']
    phon=STUDIO[actor]  # shared with remotion-studio/src/lib/rhubarb.ts (PR 16 had A/B swapped for duck)
    frames=[]
    for i in range(48):
        t=i/12
        wave=1 if 9<=i<26 else 0
        emotion=2 if 25<=i<35 else 0
        v=phon[cue_at(cues,t-1)]
        turn=curve(i,5,11)*-.64+curve(i,16,22)*1.22-curve(i,29,36)*.58
        data=dict(locomotionState=wave*(7 if duck else 3),emotionState=emotion,headTiltRad=.18*turn)
        data['beakPhoneme' if duck else 'mouthPhoneme']=v
        gx=(-.95*curve(i,3,6)+1.75*curve(i,14,17)-.45*curve(i,30,35))*(1 if duck else -1)
        gy=.52*curve(i,5,8)-.85*curve(i,13,17)+.33*curve(i,29,34)
        if duck:data['billShift']=11*turn
        for side in ['far','near']:
            eye=manifest['worried' if emotion else 'open']['eyes'][side]
            x,y=envelope(eye['gazeEnvelope']['radiiPx'],gx,gy)
            scale=1+turn*(.12 if side=='far' else -.06) if duck else 1
            shift=turn*(5 if side=='far' else 8)/.82+(1-scale)*(eye['pupilCenter'][0]-105.5) if duck else 0
            data.update({side+'PupilX':x,side+'PupilY':y,side+'Shift':shift,side+'Scale':scale})
            if duck:
                lid={10:50,12:50,27:50,29:50}.get(i,0)
                for level in range(5,101,5):data[side+'Lid'+str(level)]=int(lid==level)
            data[side+'Closed']=int(i in (11,28))
            data[side+'Visible']=1-data[side+'Closed']
        frames.append(data)
    rig.capture(frames)
if __name__=='__main__':
    for a in pins:attention(Path(sys.argv[1]),a)
