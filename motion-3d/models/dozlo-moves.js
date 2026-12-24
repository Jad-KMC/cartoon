// Test moves for 3D Dozlo. dozloMove(name, t) returns a pose; dozloApply(d, pose) puts it on the model from buildDozlo().
window.dozloMove=(name,t)=>{const {sin,cos,PI,max,min,abs}=Math,ss=(x,a,b)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)},w=2*PI
 const p={hip:[0,0,0],hipR:[0,0,0],chest:[0,0,0],head:[0,0,0],tuft:0,tail:0,L:[1.62,-3.22,-.24],R:[-1.62,-3.22,-.24],LP:[.40,-.2,-1],RP:[-.40,-.2,-1],LT:[0,.85,0],RT:[0,-.85,0],curlL:0,curlR:0,spread:0,FL:[.57,0,-.24,0],FR:[-.57,0,-.24,0],KL:[.12,0,1],KR:[-.12,0,1],gx:0,gy:0,lid:0,happy:0,brow:0,tilt:0,open:0,wide:0,breath:sin(t*1.9)}
 const add=(a,b)=>a.forEach((_,i)=>a[i]+=b[i]??0)
 const b=t%3.7;p.lid=ss(b,3.45,3.52)*(1-ss(b,3.58,3.68))
 const talk=(q)=>{const s=[[.0,.0,0],[.14,.55,.2],[.27,.12,.6],[.42,.85,0],[.55,.45,-1],[.70,.80,-1],[.84,.10,.3],[1.0,.7,.5],[1.14,.18,.1],[1.30,.62,-1],[1.46,.75,0],[1.62,.15,.5],[1.80,.5,.4],[1.98,0,0],[2.5,0,0]],u=q%2.5;let i=1;while(u>s[i][0])i++;const k=ss(u,s[i-1][0],s[i][0]);p.open=s[i-1][1]+(s[i][1]-s[i-1][1])*k;p.wide=s[i-1][2]+(s[i][2]-s[i-1][2])*k}
 if(name==='Talk'){talk(t);p.head=[.03*sin(t*5),.10*sin(t*1.3),.05*sin(t*2.1)];p.brow=.35+.35*sin(t*2.4);const g=.5+.5*sin(t*2.2);p.R=[-1.22,-2.72+.25*g,1.02];p.RP=[-1,-.6,-.3];p.RT=[0,.5,0];p.spread=.4}
 if(name==='Wave'){const h=sin(t*7);p.L=[2.24+.08*h,-1.06,.56];p.LP=[1,-1,-.2];p.LT=[0,PI-.35,.24*h];p.spread=.8;p.chest=[0,0,.05];p.head=[0,0,-.09+.02*h];p.open=.32;p.wide=.4;p.brow=.5}
 if(name==='Laugh'){p.LT=[0,.2,0];p.RT=[0,-.2,0];const h=abs(sin(t*6));p.happy=1;p.open=.62+.38*h;p.wide=.12;p.head=[-.12+.05*h,0,.04*sin(t*3)];p.chest=[-.05,0,0];p.hip=[0,-.06*(1-h),0];p.L=[1.05,-2.75+.05*h,.95];p.R=[-1.05,-2.75+.05*h,.95];p.LP=[1,-.4,-.3];p.RP=[-1,-.4,-.3];p.curlL=p.curlR=.35;p.lid=0}
 if(name==='Walk'){const f=t*w*.95;const foot=(q)=>{q=((q%w)+w)%w;const st=q<PI*1.15,u=st?q/(PI*1.15):(q-PI*1.15)/(PI*.85);return st?[.42-.84*u,0,u>.75?(u-.75)*1.4:u<.12?-(.12-u)*2.2:0]:[-.42+.84*ss(u,0,1),.24*sin(PI*u),.35*(1-u)-.26*u]}
  const l=foot(f),r=foot(f+PI);p.FL=[.50,l[1],-.25+l[0],l[2]];p.FR=[-.50,r[1],-.25+r[0],r[2]];const s=sin(f+.5);p.hip=[-.075*s,.045*cos(2*f)-.03,0];p.hipR=[.03,-.07*cos(f),.045*s];p.chest=[.02,.13*cos(f),-.05*s];p.head=[.02*cos(2*f),-.05*cos(f),.03*s]
  p.L=[1.55,-3.12,-.24-.62*cos(f)];p.R=[-1.55,-3.12,-.24+.62*cos(f)];p.tail=.2*sin(2*f);p.tuft=.035*sin(2*f)}
 if(name==='Crouch'){const k=ss(t%4,.2,.9)*(1-ss(t%4,3.0,3.7));p.hip=[0,-.46*k,-.16*k];p.hipR=[.10*k,0,0];p.chest=[.08*k,0,0];p.head=[.10*k,0,0];p.KL=[.12+.75*k,0,1];p.KR=[-.12-.75*k,0,1];p.R=[-1.62+.75*k,-3.22-.02*k,-.24+1.50*k];p.RP=[-.4-.6*k,-.2,-1+.5*k];p.L=[1.62-.2*k,-3.22+.1*k,-.24+.5*k];p.gy=-.9*k;p.curlR=.5*k}
 if(name==='Hold hands'){p.LT=[0,0,0];p.RT=[0,0,0];p.L=[.40,-2.42,1.36];p.R=[-.33,-2.50,1.26];p.LP=[1,-.6,0];p.RP=[-1,-.6,0];p.curlL=p.curlR=.35;p.head=[.05,.12*sin(t*.8),.10];p.gy=-.2;p.brow=.7;p.tilt=.12}
 return p}
window.dozloMix=(a,b,k)=>{const o={};for(const n in b)o[n]=Array.isArray(b[n])?b[n].map((v,i)=>a[n][i]+(v-a[n][i])*k):a[n]+(b[n]-a[n])*k;return o}
window.dozloApply=(d,p)=>{const r=d.userData.rig,A=r.arms,L=r.legs;r.hip.position.set(p.hip[0],-3.72+p.hip[1],-.12+p.hip[2]);r.hip.rotation.set(...p.hipR,'YXZ');r.chest.set(...p.chest,'YXZ');r.head.rotation.set(...p.head,'YXZ');r.tuft.rotation.x=p.tuft;r.tail.rotation.y=p.tail;r.breath=p.breath
 A[1].hand.set(...p.L);A[-1].hand.set(...p.R);A[1].pole.set(...p.LP);A[-1].pole.set(...p.RP);A[1].turn.set(...p.LT,'YXZ');A[-1].turn.set(...p.RT,'YXZ');A[1].curl=p.curlL;A[-1].curl=p.curlR;A[1].spread=A[-1].spread=p.spread
 L[1].foot.set(p.FL[0],p.FL[1],p.FL[2]);L[1].pitch=p.FL[3];L[-1].foot.set(p.FR[0],p.FR[1],p.FR[2]);L[-1].pitch=p.FR[3];L[1].pole.set(...p.KL);L[-1].pole.set(...p.KR)
 d.userData.update();d.userData.setFace({gx:p.gx,gy:p.gy,lid:p.lid,happy:p.happy>.5?1:0,brow:p.brow,browTilt:p.tilt,open:p.open,wide:p.wide})}
