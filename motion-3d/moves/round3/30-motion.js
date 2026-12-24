;(()=>{const {redo,stride}=R3,{sin,cos,PI,abs,max,min,exp}=Math
redo('A1p',{note:'She only walks now: the head wobbles with the steps and stays on where she is going. Looking around is left for its own move.',
 pose(t,k,{w}){const b=k.waddle(w,t),a=w.at(t),e=a.env,lag=sin(PI*(a.ph-.28))*-w.first*e;return {p:{...b,look:null,head:[.02+.05*e*cos(2*PI*(a.ph-.2)),.05*lag,-.10*lag],lid:k.blinkAt(t,.3,2.3,w.t1+.4)}}}})
redo('A10d',{note:'The elbows bend and the arms now swing with the opposite leg, timed from measurements of people walking.',
 pose:(t,k,{w})=>({d:{...stride(k,w,t),look:[2.2,1.0,3.0],headK:.45,headEase:.35,lid:k.blinkAt(t,.3,2.7,5.6)}})})
redo('A3d',{note:'Same new arms: bent elbows, opposite leg. When he stops they swing on for a moment and settle.',
 pose(t,k,{w}){const b=stride(k,w,t),q=t-w.t1,E=(d,f,h)=>q>h?exp(-(q-h)*d)*sin((q-h)*f):0,s=E(4.5,9,0),a=E(2.6,6.2,.02),f=E(2.6,6.2,.14),n=v=>[v[0],v[1]+.14*abs(f),v[2]+.36*a];return {d:{...b,hip:[b.hip[0],b.hip[1]-.05*s,b.hip[2]+.05*s],chest:[b.chest[0]+.06*s,b.chest[1],b.chest[2]],headAdd:[.05*s,0,0],L:n(b.L),R:n(b.R),tuft:.08*s,look:t<w.t1+.5?[2.4,.9,2.2]:[-.8,.65,2.0],headK:.5,headEase:.45,lid:k.blinkAt(t,.3,w.t1+.48)}}}})
redo('A12d',{note:'He stands upright over his feet; only the eyes and a small nod look down.',
 pose(t,k,{w}){const {bump}=k,b=stride(k,w,t,.8),e=w.at(t).env;return {d:{...b,L:[b.L[0]+.30*e,b.L[1]+.10*e,b.L[2]*(1-.35*e)],R:[b.R[0]-.30*e,b.R[1]+.10*e,b.R[2]*(1-.35*e)],spread:.35*e,hipR:[-.05*e,b.hipR[1],b.hipR[2]],chest:[-.03*e,b.chest[1],b.chest[2]],look:[.12*sin(t*.9),.62,1.3],gy:-.55,headK:.55,headEase:.4,brow:.45*bump(t,.7,.95,1.6,2.0),head:[0,0,.10*bump(t,.7,1.0,1.3,1.6)],lid:k.blinkAt(t,.35,1.35,5.4)}}}})
{const m=MOVES.find(m=>m.id==='B6p'),wet=t=>t<2.35?0:t-1.32;redo('B6p',{dur:6.4,note:'Coming up, the head is heavy: the body rises first, the head hangs behind and then swings up last.',
 after:(t,k,b)=>m.after(t,k,b),
 pose(t,k,b){const {ss}=k,a=m.pose(min(t,4.2),k,b).p,up=ss(t,4.15,5.05),hd=ss(t,4.62,5.62),q=t-5.5,o=q>0?exp(-q*4)*sin(q*9):0,n=k.bump(t,2.6,2.8,3.9,4.1);if(t<=4.15)return {p:{...a,lid:t>2.2?1:a.lid}}
  return {p:{...a,lean:2.15*(1-up)+.05*sin(PI*up)-.03*o,y:.38*(1-up),crouch:.22*sin(PI*up),head:[.10*(1-up)+.85*(up-hd)*1.0-.10*o,0,.05*sin(PI*hd)],gy:.5*(1-hd),wL:{ab:.31-.25*up+.18*sin(PI*up),fwd:-.2*(1-up)},wR:{ab:.31-.25*up+.18*sin(PI*up),fwd:-.2*(1-up)},tailUp:.35*(1-up),tail:.5*k.bump(t,5.5,5.65,5.9,6.2)*sin(t*22),lid:max(1-ss(t,5.25,5.45),k.blinkAt(t,5.95)),jaw:.25*k.bump(t,5.55,5.7,6.0,6.3),crown:[.35*(up-hd),0,0]}}}})}
})()
