{const {sin,cos,PI,abs,min,max,exp}=Math
const footprints=(k,P)=>P.map(q=>{const m=k.mesh(new k.T.CircleGeometry(.09,24),0xb79f6c,k.root,q.x,.005,q.z);m.rotation.x=-PI/2;m.scale.set(1.35,1,1);return m})
defineMove({id:'A10d',list:'claude',who:'d',title:'Calm walk',scenes:[2,3,4,10],dur:6.0,
 setup:k=>({w:k.walk({who:'d',path:[[-1.35,-.05],[1.1,.05]],t0:.5,step:.44,stride:.245,yaw0:.55,yaw1:.35,turn:.7})}),cam:{e:[0,1.1,5.2],t:[0,.76,0]},
 pose:(t,k,{w})=>({d:{...k.amble(w,t),look:[2.2,1.0,3.0],headK:.45,lid:k.blinkAt(t,.3,2.7,5.6)}})})
defineMove({id:'A3d',list:'claude',who:'d',title:'Walk, stop and settle',scenes:[2,4,11],dur:4.6,
 setup:k=>({w:k.walk({who:'d',path:[[-.75,0],[.35,.05]],t0:.45,step:.46,stride:.24,yaw0:.8,yaw1:.45,turn:.6})}),cam:{e:[0,1.05,4.8],t:[0,.78,0]},
 pose(t,k,{w}){const b=k.amble(w,t),q=t-w.t1,s=q>0?exp(-q*4.5)*sin(q*9):0;return {d:{...b,hip:[b.hip[0],b.hip[1]-.05*s,b.hip[2]+.05*s],chest:[b.chest[0]+.06*s,b.chest[1],b.chest[2]],headAdd:[.05*s,0,0],L:[b.L[0],b.L[1],b.L[2]+.30*s],R:[b.R[0],b.R[1],b.R[2]+.30*s],tuft:.08*s,look:t<w.t1+.5?[2.4,.9,2.2]:[-.8,.55,2.0],headK:.5,lid:k.blinkAt(t,.3,w.t1+.55)}}}})
// one deliberate step at a time: F = [[side,start,length,x,z,height],...]
const steps=(k,t,F0,F)=>{const f={1:{...F0[1]},[-1]:{...F0[-1]}};let up=0,sd=0;for(const [s,a,d,x,z,h,yaw] of F){const u=k.lin(t,a,a+d);if(t<a)continue;const e=u*u*(3-2*u),g=f[s];f[s]={x:k.lerp(g.x,x,e),z:k.lerp(g.z,z,e),y:u<1?h*Math.pow(sin(PI*u),.8):0,yaw:k.lerp(g.yaw,yaw??g.yaw,e),pitch:u<1?.35*sin(PI*min(1,u*1.6))-.25*sin(PI*max(0,u*2-1)):0};if(u<1){up=sin(PI*u);sd=s}}return {f,up,sd,x:(f[1].x+f[-1].x)/2,z:(f[1].z+f[-1].z)/2}}
window.stepsOf=steps
defineMove({id:'A11d',list:'claude',who:'d',title:'High step over a stone',scenes:[4],dur:5.2,
 setup:k=>({s:k.stone(.04,0,.085)}),cam:{e:[0,1.0,4.6],t:[0,.72,0]},
 pose(t,k){const {ss,bump}=k,yaw=1.05,F0=k.stand('d',-.50,0,yaw),B=k.stand('d',-.215,-.02,yaw),C=k.stand('d',.265,0,yaw);
  const s=steps(k,t,F0,[[1,.5,.42,B[1].x,B[1].z,.06],[-1,.95,.42,B[-1].x,B[-1].z,.06],[1,1.9,.85,C[1].x,C[1].z,.25],[-1,2.95,.85,C[-1].x,C[-1].z,.25],[1,3.9,.35,C[1].x+.04,C[1].z,.04]]),big=bump(t,1.7,2.0,3.7,3.95);
  const lean=s.up*s.sd,x=k.lerp(s.x,s.f[-s.sd||1].x,.35*s.up);return {d:{x,z:s.z,yaw,feet:s.f,hip:[-lean*.16,.05*s.up*big-.03*big,0],hipR:[-.03*big,0,lean*.09],chest:[.04*big,.10*lean*-1,-lean*.05],head:[0,0,0],look:t<3.75?[.05,.1,.05]:[1.8,1.0,2.4],headK:.62,L:[1.62+.35*big,-3.10+.28*big,-.24-.35*lean],R:[-1.62-.35*big,-3.10+.28*big,-.24+.35*lean],spread:.3*big,brow:.3*big,lid:k.blinkAt(t,.3,3.8)}}}})
defineMove({id:'A12d',list:'claude',who:'d',title:'Stop and carefully change sides',scenes:[5],dur:6.2,note:'The boat swings round, so Dozlo walks round to the other side of the bank.',
 setup(k){k.water(0,.42,2.4,.75);const b=k.box(0,.42,0,.01,.01,.01);b.visible=false;const boat=k.mesh(new k.T.SphereGeometry(.16,24,12,0,PI*2,PI/2,PI/2),0x8f6b45,k.root,0,.09,.42);boat.scale.set(1.5,.55,.8);boat.material.side=k.T.DoubleSide;return {boat,w:k.walk({who:'d',path:[[-.62,-.10],[0,-.42],[.62,-.10]],t0:1.5,step:.46,n:7,yaw0:.75,yaw1:-.75,turn:1.0,lift:.07})}},
 cam:{e:[0,1.35,4.7],t:[0,.72,0]},
 pose(t,k,{w}){const {bump}=k,b=k.amble(w,t,.8),e=w.at(t).env;return {d:{...b,L:[b.L[0]+.35*e,b.L[1]+.35*e,b.L[2]],R:[b.R[0]-.35*e,b.R[1]+.35*e,b.R[2]],spread:.35*e,hipR:[b.hipR[0]+.05,b.hipR[1],b.hipR[2]],look:[.12*sin(t*.9),.08,.42],headK:.8,brow:.45*bump(t,.7,.95,1.6,2.0),head:[0,0,.10*bump(t,.7,1.0,1.3,1.6)],lid:k.blinkAt(t,.35,1.35,5.4)}}},
 after(t,k,{boat}){boat.rotation.y=2.6*k.ss(t,.3,4.8)+.05*sin(t*2);boat.position.y=.09+.008*sin(t*2.3)}})
// sitting on something of height h: weight goes back over the seat as he lowers. s 0..1
window.dozloSit=(k,s,h=.25)=>{const m=sin(PI*s);return {hip:[0,(h-.262)/k.SZ*s*1.0-.10*m,-.62*s-.10*m],hipR:[-.03*s+.26*m,0,0],chest:[.10*m,0,0],KL:[.12+.20*s,.35*s,1],KR:[-.12-.20*s,.35*s,1],L:[1.62-.42*s,-3.22+.16*s,-.24+1.02*s+.5*m],R:[-1.62+.42*s,-3.22+.16*s,-.24+1.02*s+.5*m],LT:[0,.85-.55*s,0],RT:[0,-.85+.55*s,0]}}
defineMove({id:'A15d',list:'claude',who:'d',title:'Sit down, then stand up',scenes:[3,10,11],dur:6.0,
 setup:k=>({st:k.stool(0,-.17,.17)}),cam:{e:[2.2,1.05,4.1],t:[0,.70,0]},
 pose(t,k){const s=k.ss(t,.6,1.5)*(1-k.ss(t,4.1,4.95)),q=t-1.5,b=q>0&&t<4?exp(-q*6)*sin(q*14):0,S=dozloSit(k,s,.17),F=k.stand('d',0,0,.35);for(const e of [1,-1]){F[e].x+=.035*sin(.35);F[e].z+=.035*cos(.35);F[e].pitch=-.25*s}
  S.hip[1]-=.05*b;return {d:{yaw:.35,feet:F,...S,look:t<.9?[.9,.2,1.6]:[1.6,1.0,3.4],headK:.6,lid:k.blinkAt(t,.55,1.55,3.2,4.9),gy:0,brow:.2*k.bump(t,4.0,4.3,4.6,5.0),happy:0,head:[-.12*sin(PI*s)*0,0,0]}}}})
defineMove({id:'A17d',list:'claude',who:'d',title:'Crouch, then rise to full height',scenes:[9],dur:5.6,
 setup:k=>({l:k.log(.80,.05,.9,.30)}),cam:{e:[0,1.05,4.7],t:[.15,.72,0]},
 pose(t,k){const s=k.ss(t,.6,1.7)*(1-k.ss(t,3.5,4.9));return {d:{x:-.1,yaw:.55,hip:[0,-.62*s,-.14*s],hipR:[.12*s,0,0],chest:[.06*s,0,0],KL:[.12+.75*s,0,1],KR:[-.12-.75*s,0,1],L:[1.62-.25*s,-3.22+.55*s,-.24+1.2*s],R:[-1.62+.25*s,-3.22+.55*s,-.24+1.2*s],LT:[0,.85-.5*s,0],RT:[0,-.85+.5*s,0],look:[.85,.35+.5*(1-s)*k.ss(t,3.5,4.9),.25],headK:.7,lid:k.blinkAt(t,.4,1.8,3.4,5.1),brow:.3*s}}}})
}
