import sys, math, pickle, os, subprocess, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
REPO=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')+'/'
P=pickle.load(open(os.environ.get('POSES','/tmp/dippa-bill-poses.pkl'),'rb'))
Z=3; W,H=300,300; O=np.array([150,200])
def rgba_img(p): return Image.open(p).convert('RGBA')
head=rgba_img(REPO+'rive-projects/duck/assets/head_blank_34.png'); eyes=rgba_img(REPO+'rive-projects/duck/assets/eyes_open.png')
def put(c,img,x,y,s):
    w,h=img.size; im=img.resize((round(w*s*Z),round(h*s*Z)),Image.LANCZOS); c.alpha_composite(im,(round((O[0]+x)*Z-im.width/2),round((O[1]+y)*Z-im.height/2)))
BASE=Image.new('RGBA',(W*Z,H*Z),(243,239,228,255)); put(BASE,head,-8,-68,.86); put(BASE,eyes,-22,-66,.82)
RP=np.array([(-22+(36.89-105.5)*.82,-66+(98.92-69.5)*.82),(-22+(162.73-105.5)*.82,-66+(98.94-69.5)*.82)])
T_P=np.array([(128.7,631.9),(240.4,635.6)]); k=243.38/321.0; R=k*np.eye(2); t=RP.mean(0)-R@T_P.mean(0)
M=np.zeros((2,3)); M[:,:2]=R*Z; M[:,2]=(t+O)*Z
def face(name):
    c=BASE.copy(); out=cv2.warpAffine(P[name].astype(np.float32),M,(W*Z,H*Z),flags=cv2.INTER_LINEAR,borderValue=0)
    c.alpha_composite(Image.fromarray(np.clip(out,0,255).astype(np.uint8),'RGBA')); return c.crop((40*Z,30*Z,260*Z,250*Z)).convert('RGB')
os.makedirs(os.environ.get('FACES','/tmp/dippa-bill-faces'),exist_ok=True)
F={n:face(n) for n in ['rest','part','open','round']}
for n,im in F.items(): im.save(os.environ.get('FACES','/tmp/dippa-bill-faces')+'/%s.png'%n)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',22)
pw,ph=F['rest'].size; s=0.5; tw,th=int(pw*s),int(ph*s)
sheet=Image.new('RGB',(4*tw+80,th+56),(255,255,255))
for i,(n,lab) in enumerate([('rest','Rest (A, turnaround art)'),('part','Talk: part'),('open','Talk: open'),('round','Talk: round (oo)')]):
    x=16+i*(tw+16); sheet.paste(F[n].resize((tw,th),Image.LANCZOS),(x,16)); ImageDraw.Draw(sheet).text((x,th+24),lab,fill=(40,35,30),font=font)
sheet.save(sys.argv[1])
seq='CCCCPPOOOPPRRRPCCCPPOOPPRRRRPCCCCCCPPOOOOPPRCCCCC'*2; m={'C':'rest','P':'part','O':'open','R':'round'}
os.makedirs('/tmp/dippa-bill-seq',exist_ok=True)
for i,ch in enumerate(seq): F[m[ch]].resize((pw*2//3,ph*2//3),Image.LANCZOS).save('/tmp/dippa-bill-seq/%03d.png'%i)
subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate','12','-i','/tmp/dippa-bill-seq/%03d.png','-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-c:v','libx264','-pix_fmt','yuv420p','-crf','18',sys.argv[2]],check=True)
