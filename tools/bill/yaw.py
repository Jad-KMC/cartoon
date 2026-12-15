import os
import sys, os, math, numpy as np, cv2, subprocess
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from billlib import *
from scipy.interpolate import RBFInterpolator
from PIL import Image, ImageDraw, ImageFont
L_tL=np.array([(163,645),(154,661),(182,662),(108,682),(237,684),(118,690),(229,691),(175,701),(172,717),(128,668),(212,667)],float)
L_tF=np.array([(625,644),(611,662),(642,662),(560,684),(694,686),(568,690),(686,690),(625,702),(625,718),(585,668),(667,668)],float)
L_s0=np.array([(185,558),(172,575),(197,575),(130,597),(244,598),(132,604),(240,604),(186,614),(186,630),(150,578),(222,580)],float)
def cut(I,box):
    x0,y0,x1,y1=box; m=bill_mask(I[y0:y1,x0:x1]); a=cv2.GaussianBlur(m.astype(np.float32),(0,0),0.7)
    full=np.zeros(I.shape[:2],np.float32); full[y0:y1,x0:x1]=a; return np.dstack([I.astype(np.float32),full[...,None]*255])
def contour(rgba,n=40):
    m=(rgba[...,3]>127).astype(np.uint8); cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); c=max(cs,key=len)[:,0,:].astype(float)
    c=np.roll(c,-np.argmin(c[:,0]),0)
    if cv2.contourArea(c.astype(np.float32),oriented=True)<0: c=np.vstack([c[:1],c[1:][::-1]])
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(np.vstack([c,c[:1]]),axis=0).T))]; t=np.linspace(0,d[-1],n,endpoint=False)
    return np.c_[np.interp(t,d,np.r_[c[:,0],c[0,0]]),np.interp(t,d,np.r_[c[:,1],c[0,1]])]
tL=cut(T,(70,600,290,740)); tF=cut(T,(520,600,740,740))
SM=float(os.environ.get('SM','0'))
A=L_tL; B=L_tF
yaw_inv=RBFInterpolator(A,B,kernel='thin_plate_spline',smoothing=SM)   # tL frame -> tF frame
X=np.c_[L_tF,np.ones(len(L_tF))]; coef,*_=np.linalg.lstsq(X,L_s0,rcond=None)  # tF -> s0 (both frontal)
print('affine residual px',np.abs(X@coef-L_s0).max().round(2))
WIN=(40,600,330,820)
gx,gy=np.meshgrid(np.arange(WIN[0],WIN[2]),np.arange(WIN[1],WIN[3]))
q=np.c_[gx.ravel(),gy.ravel()].astype(float); pF=yaw_inv(q); pS=np.c_[pF,np.ones(len(pF))]@coef
pF=pF.reshape(gy.shape+(2,)); pS=pS.reshape(gy.shape+(2,))
def remap(img,P,dx=0):
    out=cv2.remap(img,(P[...,0]+dx).astype(np.float32),P[...,1].astype(np.float32),cv2.INTER_LINEAR,borderValue=0)
    full=np.zeros(T.shape[:2]+(4,),np.float32); full[WIN[1]:WIN[3],WIN[0]:WIN[2]]=np.clip(out,0,255); return full
SX=[40,400,760,1120]
poses={'rest':tL,'chk_front_turned':remap(tF,pF),'chk_s0_turned':remap(cut(S,(90,520,330,675)),pS)}
for i,nm in [(1,'part'),(2,'open'),(3,'round')]:
    x=SX[i]; poses['raw_'+nm]=remap(cut(S,(x+50,520,x+290,675)),pS,SX[i]-SX[0])
# upper-bill lock: tL above the mouth line (corners + mid, quadratic) replaces the warped upper bill
xs=np.arange(T.shape[1]); p=np.polyfit(L_tL[[5,7,6],0],L_tL[[5,7,6],1],2)
# trace the painted mouth line: darkest row per column near the rough curve, then a smooth fit
_lum=cv2.GaussianBlur(T.astype(np.float32),(0,0),0.8)@np.array([.299,.587,.114])
_tx=np.arange(110,229); _ty=np.array([int(np.polyval(p,x))-9+np.argmin(_lum[int(np.polyval(p,x))-9:int(np.polyval(p,x))+10,x]) for x in _tx],float)
from scipy.ndimage import gaussian_filter1d as _g
_sy=_g(_ty,1.5,mode='nearest'); print('mouth-line trace vs smoothed max px',np.abs(_sy-_ty).max().round(2))
_l=np.polyfit(_tx[:6],_sy[:6],1); _r=np.polyfit(_tx[-6:],_sy[-6:],1)
line=np.where(xs<_tx[0],np.polyval(_l,xs),np.where(xs>_tx[-1],np.polyval(_r,xs),np.interp(xs,_tx,_sy)))
p=np.polyfit(_tx,_sy,4)
yy=np.arange(T.shape[0])[:,None]; above=np.clip((line[None,:]+float(os.environ.get('CUT','1.0'))-yy)/1.0,0,1)   # soft 3px seam
upper=tL.copy()
upper[...,3]*=above
def interior(rgba):
    hsv=cv2.cvtColor(np.clip(rgba[...,:3],0,255).astype(np.uint8),cv2.COLOR_RGB2HSV).astype(int)
    return ((hsv[...,0]<9)|(hsv[...,0]>160))&(hsv[...,1]>70)&(rgba[...,3]>200)
def hstretch(img,cx,k):
    M=np.float32([[k,0,cx*(1-k)],[0,1,0]]); return cv2.warpAffine(img,M,img.shape[1::-1],flags=cv2.INTER_LINEAR,borderValue=0)
def width_at(rgba,y):
    xs=np.nonzero(rgba[int(y),:,3]>127)[0]; return xs.max()-xs.min()
ymid=int(round(np.polyval(p,L_tL[7,0])))
from scipy.ndimage import gaussian_filter1d
La=line.copy()
for nm in ['part','open','round']:
    r=np.clip(poses['raw_'+nm],0,255); I=interior(r)
    H,Wd=r.shape[:2]; shift=np.zeros(Wd)
    for c in range(int(L_tL[5,0])-10,int(L_tL[6,0])+10):
        y0=int(La[c])-25; col=np.nonzero(I[y0:y0+60,c])[0]
        if len(col): shift[c]=max(0.0,La[c]-(y0+col[0])+1)
    shift=gaussian_filter1d(shift,6)
    # per column: move the raw pose down by shift so its mouth opening starts at the turnaround mouth line
    yy_,xx_=np.mgrid[0:H,0:Wd].astype(np.float32)
    sh=cv2.remap(r,xx_,yy_-shift[None,:].astype(np.float32),cv2.INTER_LINEAR,borderValue=0)
    lo=sh.copy(); lo[...,3]*=(above<0.999)
    k=min(1.0,width_at(sh,ymid+8)/width_at(tL,ymid-2)) if nm=='round' else 1.0; up=np.clip(hstretch(upper,L_tL[0,0],k),0,255) if k<0.97 else upper
    xsu=np.nonzero(up[ymid+1,:,3]>60)[0]; xl,xr=xsu.min(),xsu.max()
    band=(np.arange(H)[:,None]<La[None,:]+7)&((np.arange(Wd)[None,:]<xl)|(np.arange(Wd)[None,:]>xr))
    if nm=='round':
        # pucker: hide the raw pose's own upper-lip corners; the narrowed turnaround upper bill covers the seam
        xsu2=np.nonzero(up[ymid-1,:,3]>200)[0]
        cut=(np.arange(H)[:,None]<La[None,:]+9)&((np.arange(Wd)[None,:]<xsu2.min()+6)|(np.arange(Wd)[None,:]>xsu2.max()-6))
        lo[...,3]*=~cut
    a1=up[...,3:4]/255; a0=lo[...,3:4]/255; ao=a1+a0*(1-a1)
    rgb=(up[...,:3]*a1+lo[...,:3]*a0*(1-a1))/np.maximum(ao,1e-6); poses[nm]=np.dstack([rgb,ao*255])
    print(nm,'max jaw drop px',round(shift.max(),1),'upper width scale',round(k,3))
import pickle; pickle.dump({k:v.astype(np.uint8) for k,v in poses.items() if not k.endswith('_meta')},open(os.environ.get('POSES','/tmp/dippa-bill-poses.pkl'),'wb'))
# quick check sheet in sheet space
tiles=[]
for k in ['rest','chk_front_turned','chk_s0_turned','raw_part','part','raw_open','open','raw_round','round']:
    v=poses[k][620:790,70:290]; al=v[...,3:4]/255; im=v[...,:3]*al+np.array([250,228,150])*(1-al)
    t=Image.fromarray(im.astype(np.uint8)).resize((440,340)); ImageDraw.Draw(t).text((6,6),k,fill=(0,0,0)); tiles.append(np.array(t))
rows=[np.concatenate(tiles[i:i+3],1) for i in range(0,9,3)]; Image.fromarray(np.concatenate(rows,0)).save(os.environ.get('CHECK','/tmp/dippa-bill-check.png'))
# round (oo): the open pose narrowed about the bridge, so it stays in the same 3/4 family
o=poses['open']; rr=np.clip(hstretch(o,L_tL[0,0],0.76),0,255)
# shorten the jaw a little: squash rows below the mouth line toward it
H2=rr.shape[0]; yy2,xx2=np.mgrid[0:H2,0:rr.shape[1]].astype(np.float32)
src_y=np.where(yy2>La[None,:],La[None,:]+(yy2-La[None,:])/0.85,yy2).astype(np.float32)
poses['round']=cv2.remap(rr,xx2,src_y,cv2.INTER_LINEAR,borderValue=0)
pickle.dump({k:v.astype(np.uint8) for k,v in poses.items() if not k.endswith('_meta')},open(os.environ.get('POSES','/tmp/dippa-bill-poses.pkl'),'wb'))
