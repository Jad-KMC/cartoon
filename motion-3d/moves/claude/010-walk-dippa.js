{const {sin,cos,PI,abs,min,max,exp}=Math
defineMove({id:'A2p',list:'claude',who:'p',title:'Quick patter',scenes:[1,3,4],dur:3.6,
 setup:k=>({w:k.walk({who:'p',path:[[-1.5,-.1],[1.25,.1]],t0:.45,step:.115,stride:.15,ease:.10,yaw0:.7,yaw1:.5})}),
 cam:{e:[0,.95,4.9],t:[0,.55,0]},
 pose(t,k,{w}){const {ss,bump}=k,b=k.waddle(w,t,.75),run=bump(t,.35,.6,w.t1-.15,w.t1+.1),skid=bump(t,w.t1-.12,w.t1,w.t1+.05,w.t1+.4)
  return {p:{...b,lean:b.lean+.16*run-.20*skid,look:[2.6,.70,1.6],headK:.7,wL:{ab:.22+.55*run+.10*sin(t*26)*run,fwd:-.35*run},wR:{ab:.22+.55*run-.10*sin(t*26)*run,fwd:-.35*run},jaw:.18*run,brow:.35*run,tail:.35*run*sin(t*27),sq:-.05*skid,lid:k.blinkAt(t,.25,w.t1+.5)}}}})
defineMove({id:'A3p',list:'claude',who:'p',title:'Two steps back and stop',scenes:[6],dur:3.4,note:'Dippa backs away to see the top of the tall spoon.',
 setup:k=>({w:k.walk({who:'p',path:[[.25,.15],[-.18,-.12]],t0:.7,step:.30,n:4,face:.75,first:-1})}),
 cam:{e:[-.2,.95,4.2],t:[.1,.58,0]},
 pose(t,k,{w}){const {ss,bump}=k,b=k.waddle(w,t,.8),up=ss(t,.5,1.9);return {p:{...b,lean:-.10*up,look:[1.15,.6+1.5*up,.9],headK:.95,brow:.8*up,jaw:.22*bump(t,1.9,2.1,2.7,3.0),wL:{ab:.10+.18*up},wR:{ab:.10+.18*up},lid:k.blinkAt(t,.35,2.35)}}}})
defineMove({id:'A4p',list:'claude',who:'p',title:'Patter past, stop and double back',scenes:[1],dur:5.0,note:'Dippa passes the round door, notices us, and comes back.',
 setup(k){k.door(-.35,-.75);return {a:k.walk({who:'p',path:[[-1.75,0],[1.05,0]],t0:.15,step:.12,stride:.155,ease:.08,yaw0:1.4,yaw1:1.35}),b:k.walk({who:'p',path:[[1.05,0],[.35,.25]],t0:2.55,step:.17,n:5,yaw0:-.25,yaw1:0,turn:.3,first:-1}),
  turn:k.walk({who:'p',path:[[1.05,0],[1.051,0]],t0:2.0,step:.14,n:4,yaw0:1.35,yaw1:-.6,turn:.5})}},
 cam:{e:[0,1.0,5.6],t:[0,.72,0]},
 pose(t,k,{a,b,turn}){const {ss,bump}=k,run=bump(t,.05,.25,a.t1-.12,a.t1+.08),skid=bump(t,a.t1-.12,a.t1,a.t1+.08,a.t1+.35),B=t<2.0?k.waddle(a,t,.75):t<2.56?k.waddle(turn,t,.6):k.waddle(b,t,.9),see=ss(t,1.93,2.02)
  return {p:{...B,lean:B.lean+.15*run-.22*skid,look:t<1.93?[3,.7,.4]:[0,1.0,5.6],headK:t<1.93?.6:.9,wL:{ab:.14+.5*run},wR:{ab:.14+.5*run},brow:.9*bump(t,1.95,2.05,3.4,4),jaw:.30*bump(t,1.98,2.1,2.3,2.6)+.42*bump(t,3.6,3.8,4.2,4.6),cheek:ss(t,3.5,3.9),tail:.4*bump(t,3.5,3.7,4.5,4.9)*sin(t*22),lid:k.blinkAt(t,1.8,3.2)}}}})
defineMove({id:'A5p',list:'claude',who:'p',title:'Little shuffle, then half a little back',scenes:[3],dur:4.4,
 setup(k){k.cushion(0,0,.13,1.15);return {a:k.walk({who:'p',path:[[-.20,.02],[.20,.02]],t0:.6,step:.21,n:5,face:.12,lift:.03}),b:k.walk({who:'p',path:[[.20,.02],[.10,.02]],t0:2.6,step:.20,n:2,face:.12,lift:.03})}},
 cam:{e:[0,.95,3.9],t:[0,.65,0]},
 pose(t,k,{a,b}){const B=k.waddle(t<2.5?a:b,t,.9),F=B.feet;for(const s of [1,-1])F[s].y+=.125;return {p:{...B,floor:.125,feet:F,y:B.y,look:[-1.6,.8,2.6],headK:.7,wL:{ab:.12},wR:{ab:.12},head:[0,0,.05*k.bump(t,1.7,1.9,2.3,2.5)],brow:.4*k.bump(t,2.2,2.4,3.0,3.3),lid:k.blinkAt(t,.3,1.9,3.6)}}}})
defineMove({id:'A6p',list:'claude',who:'p',title:'Turn in a full circle',scenes:[4],dur:4.0,note:'Dippa hunts for the leaf that is sitting on the head.',
 setup:k=>({lf:k.leaf(0xd6525c,.24)}),cam:{e:[0,.98,4.1],t:[0,.62,0]},
 pose(t,k){const {ss,bump}=k,t0=.7,dt=.21,n=11,yaw=q=>2*PI*k.lin(q,t0,t0+n*dt),feet={},ph=(t-t0)/dt,e=ss(t,t0,t0+.2)*(1-ss(t,t0+n*dt-.2,t0+n*dt+.1)),w=e*sin(PI*ph)
  for(const s of [1,-1]){const at=a=>k.stand('p',0,0,a)[s];let from=at(0),to=from,u=1;for(let i=0;i<=n;i++){if((i%2?1:-1)!==s)continue;const a=t0+i*dt;if(t<a)break;from=to;to=at(i>=n-1?2*PI:yaw(a+dt*1.5));u=k.lin(t,a,a+dt*.93)}const q=u*u*(3-2*u);feet[s]={x:k.lerp(from.x,to.x,q),z:k.lerp(from.z,to.z,q),y:u<1?.055*sin(PI*u):0,yaw:from.yaw+(to.yaw-from.yaw)*q,pitch:u<1?.3*sin(PI*min(1,u*1.6)):0}}
  return {p:{x:0,z:0,yaw:yaw(t),feet,sway:-w*.10,roll:w*.10,y:.08*e*abs(sin(PI*ph)),lean:-.06*e,head:[-.42*bump(t,.3,.7,3.1,3.5),.38*e,0],wL:{ab:.1+.4*e},wR:{ab:.1+.4*e},jaw:.12*e,brow:.5*e,lid:k.blinkAt(t,.25,3.5)}}},
 after(t,k,b){b.lf.position.copy(k.duck.userData.rig.head.localToWorld(k.V(.05,1.42,.25)));b.lf.quaternion.copy(k.duck.userData.rig.head.getWorldQuaternion(new k.T.Quaternion())).multiply(new k.T.Quaternion().setFromEuler(new k.T.Euler(-1.35,0,.5)))}})
defineMove({id:'A7p',list:'claude',who:'p',title:'Waddle through shallow water',scenes:[5,7],dur:4.8,
 setup:k=>({w:k.walk({who:'p',path:[[-1.15,-.1],[-.1,.05],[.85,.02]],t0:.5,step:.33,stride:.16,lift:.11,yaw0:1.0,yaw1:.35}),a:k.water(0,0,3.4,1.5,.085),r:[0,1,2,3,4,5].map(()=>{const m=k.mesh(new k.T.RingGeometry(.44,.5,40),0xffffff,k.root,0,.088,0);m.rotation.x=-PI/2;m.material.transparent=true;m.renderOrder=7;return m})}),
 cam:{e:[0,1.1,4.5],t:[0,.52,0]},
 pose(t,k,{w}){const b=k.waddle(w,t,1.15);return {p:{...b,shadow:.35,look:[1.5,.1,1.2],headK:.5,wL:{ab:.35+.12*sin(t*9)*w.at(t).env,fwd:-.1},wR:{ab:.35-.12*sin(t*9)*w.at(t).env,fwd:-.1},jaw:.12,lid:k.blinkAt(t,.3,2.6,4.4)}}},
 after(t,k,{w,r}){const P=w.prints.filter(q=>q.t<=t).slice(-6);r.forEach((m,i)=>{const q=P[i],u=q?(t-q.t)/1.1:2;m.visible=u<1&&u>=0;if(m.visible){m.position.set(q.at.x,.088,q.at.z);m.scale.setScalar(.15+.55*u);m.material.opacity=.65*(1-u)}})}})
const hopY=(t,a,d,h)=>{const u=(t-a)/d;return u>0&&u<1?4*h*u*(1-u):0}
// a hop: crouch before, stretch in the air, squash on landing
const hop=(k,t,a,d,h,big=1)=>{const {bump}=k,pre=bump(t,a-.22,a-.05,a-.03,a+.05),y=hopY(t,a,d,h),u=(t-a)/d,land=t>a+d?exp(-(t-a-d)*8)*cos((t-a-d)*17):0,air=y>0?1:0;return {hop:y,y:-.20*pre*big-.14*land*big,sq:-.07*pre*big+(air?.05*Math.abs(cos(PI*u)):0)*big-.06*land*big,wing:bump(t,a-.02,a+.08,a+d*.6,a+d+.12)}}
window.hopOf=hop
defineMove({id:'A8p',list:'claude',who:'p',title:'Hop, hop, and one extra little hop',scenes:[2,4],dur:3.8,
 cam:{e:[0,.95,4.4],t:[0,.62,0]},
 pose(t,k){const h=[hop(k,t,.6,.36,.17),hop(k,t,1.3,.36,.17),hop(k,t,2.45,.22,.06,.55)],x=-.35+.35*k.lin(t,.6,.96)+.35*k.lin(t,1.3,1.66)+.04*k.lin(t,2.45,2.67),s=f=>h.reduce((a,q)=>a+q[f],0),w=s('wing'),joy=k.bump(t,.6,.8,1.9,2.2);return {p:{x,yaw:.35,hop:s('hop'),y:s('y'),sq:s('sq'),wL:{ab:.08+.95*w},wR:{ab:.08+.95*w},look:[1.0,.8,3.2],jaw:.45*w,happy:joy>.9?1:0,cheek:joy,brow:.5*joy+.5*k.bump(t,2.4,2.5,2.9,3.2),tail:.35*k.bump(t,2.6,2.7,3.1,3.4)*sin(t*24),lid:k.blinkAt(t,.25,2.2,3.35)}}}})
defineMove({id:'A9p',list:'claude',who:'p',title:'Hop up onto the log',scenes:[9],dur:3.8,
 setup:k=>({l:k.log(.45,0,1.3,.34)}),cam:{e:[0,1.0,4.5],t:[.05,.66,0]},
 pose(t,k){const {ss,lin,bump}=k,a=1.15,d=.44,H=.34,u=lin(t,a,a+d),up=k.lerp(0,H,ss(u,0,.55)),fl=u>=1?H:0,arc=.17*4*u*(1-u)+(u<1?H*ss(u,0,.7):0),q=hop(k,t,a,d,0,1.2),h2=hop(k,t,2.3,.22,.05,.5),x=k.lerp(-.62,.45,u),wob=t>a+d?exp(-(t-a-d)*3)*sin((t-a-d)*13):0,w=q.wing+.5*bump(t,1.55,1.65,1.8,2.2);
  return {p:{x,yaw:k.lerp(1.25,.45,ss(t,1.7,2.15)),floor:fl,hop:arc*(u<1?1:0)+h2.hop,y:q.y*1.2+h2.y,sq:q.sq+h2.sq,lean:.16*bump(t,.75,1.05,1.15,1.3)-.12*bump(u,.5,.8,.9,1)*(u<1?1:0),roll:.10*wob,wL:{ab:.08+1.1*w+.15*wob},wR:{ab:.08+1.1*w-.15*wob},look:t<1.75?[.6,.30,.1]:[.9,1.0,3.4],jaw:.35*bump(t,1.6,1.7,2.0,2.3)+.3*h2.wing,brow:.6*bump(t,1.0,1.15,1.7,2.4),cheek:ss(t,1.8,2.1),lid:k.blinkAt(t,.4,1.95,3.3),...(u>=1&&t<1.7+.45?{feet:k.stand('p',x,0,k.lerp(1.25,.45,ss(t,1.7,2.15)),H)}:{})}}}})
defineMove({id:'A14p',list:'claude',who:'p',title:'Step exactly where Dozlo stepped',scenes:[4],dur:5.4,note:'The marks are Dozlo\'s footprints.',
 setup(k){const P=[];for(let i=0;i<6;i++){const s=i%2?-1:1,x=-.88+i*.24,z=s*.11,g=new k.T.CircleGeometry(.075,24),m=k.mesh(g,0xb79f6c,k.root,x,.006,z);m.rotation.x=-PI/2;m.scale.set(1.5,1,1);P.push({x,z,s})}return {P}},
 cam:{e:[.0,1.15,4.4],t:[0,.55,0]},
 pose(t,k,{P}){const {ss,lerp,lin}=k,T0=.7,D=.60,yaw=PI/2-.12,F0=k.stand('p',-1.18,0,yaw),f={1:{...F0[1]},[-1]:{...F0[-1]}};let up=0,sd=0;P.forEach((q,i)=>{const s=q.s>0?-1:1,a=T0+i*D,u=lin(t,a,a+D*.72);if(t<a)return;const from=f[s],e=u*u*(3-2*u);f[s]={x:lerp(from.x,q.x,e),z:lerp(from.z,q.z,e),y:u<1?.10*sin(PI*u):0,yaw:yaw,pitch:u<1?.4*sin(PI*min(1,u*1.5))-.25*sin(PI*max(0,u*2-1)):0};if(u<1){up=sin(PI*u);sd=s}})
  const x=(f[1].x+f[-1].x)/2,nx=P[max(0,min(5,Math.floor((t-T0)/D+.25)))];
  return {p:{x,z:0,yaw,feet:f,sway:-sd*up*.22,roll:sd*up*.13,y:.05*up,lean:.12*k.bump(t,.3,.7,4.2,4.5),look:t<4.45?[nx.x+.12,0,nx.z]:[1.4,1.1,1.6],headK:.62,wL:{ab:.35+.25*up*(sd>0?1:.4)},wR:{ab:.35+.25*up*(sd<0?1:.4)},brow:-.3*k.bump(t,.6,.9,4.2,4.4)+.5*ss(t,4.5,4.7),lid:k.blinkAt(t,.3,2.3,4.45)}}}})
}
