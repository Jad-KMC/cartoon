{const {sin,cos,PI,abs,min,max,exp}=Math
// Dippa sitting on the ground, s 0..1. Spread it into a pose; h = height of what she sits on.
window.dippaSit=(k,s,x,z,yaw,h=0)=>{const m=sin(PI*s),f=k.stand('p',x,z,yaw,h),a=.165*s;for(const e of [1,-1]){f[e].x+=a*sin(yaw)+.035*e*s*cos(yaw);f[e].z+=a*cos(yaw)-.035*e*s*sin(yaw);f[e].y+=.012*s+.04*m*(e>0?1:.3);f[e].pitch=-.42*s}return {x,z,yaw,floor:h,y:-1.02*s,lean:.30*m-.06*s,feet:f}}
defineMove({id:'A16p',list:'claude',who:'p',title:'Sit down on the ground, then get up',scenes:[10,11],dur:5.6,
 cam:{e:[1.6,.95,3.6],t:[0,.52,0]},
 pose(t,k){const s=k.ss(t,.7,1.3)*(1-k.ss(t,3.9,4.5)),q=t-1.3,b=q>0&&t<3.9?exp(-q*7)*sin(q*16):0,m=sin(PI*s),S=dippaSit(k,s,0,0,.35);S.y-=.06*b;return {p:{...S,sq:-.05*b,wL:{ab:.05+.75*m+.10*s},wR:{ab:.05+.75*m+.10*s},look:t<1.0||t>3.8&&t<4.3?[.4,0,1.0]:[1.2,.75,3.2],tail:.3*k.bump(t,1.6,1.75,2.1,2.4)*sin(t*22),brow:.4*m,jaw:.18*k.bump(t,1.2,1.3,1.4,1.7),lid:k.blinkAt(t,.4,1.32,2.9,4.55)}}}})
defineMove({id:'B1p',list:'claude',who:'p',title:'Lean closer to look at the creek',scenes:[5],dur:4.4,
 setup:k=>({w:k.water(.72,.25,1.1,.9)}),cam:{e:[0,.98,4.0],t:[.15,.52,0]},
 pose(t,k){const s=k.ss(t,.7,1.5)*(1-k.ss(t,3.2,3.8)),more=k.bump(t,1.9,2.2,3.1,3.4);return {p:{x:-.15,yaw:1.0,lean:.42*s+.20*more,crouch:.25*s+.15*more,wL:{ab:.10+.35*s,fwd:-.55*s},wR:{ab:.10+.35*s,fwd:-.55*s},look:[.75,.0,.3],headK:.75,tailUp:-.25*s,brow:.5*more,jaw:.16*k.bump(t,2.2,2.4,2.9,3.2),lid:k.blinkAt(t,.35,1.7,3.75)}}}})
defineMove({id:'B2p',list:'claude',who:'p',title:'Bend down to check both feet',scenes:[3],dur:4.6,
 setup:k=>({c:k.cushion(0,0,.13,1.15)}),cam:{e:[0,.95,3.9],t:[0,.6,0]},
 pose(t,k){const s=k.ss(t,.7,1.35)*(1-k.ss(t,3.4,3.9)),F=k.stand('p',0,0,.45,.125),wig=k.bump(t,2.3,2.4,2.9,3.0);F[1].pitch=-.30*wig*max(0,sin((t-2.3)*18));F[-1].pitch=-.30*k.bump(t,1.6,1.7,2.1,2.2)*max(0,sin((t-1.6)*18));const l=t<2.2?F[-1]:F[1];return {p:{yaw:.45,floor:.125,feet:F,lean:.36*s,crouch:.10*s,wL:{ab:.10+.55*s,fwd:-.75*s},wR:{ab:.10+.55*s,fwd:-.75*s},look:t<.62||t>3.45?[-1.2,.9,3]:[l.x+.05,.12,l.z+.05],head:[.05*s,0,.12*s*(2*k.ss(t,2.1,2.45)-1)*k.ss(t,1.2,1.6)],tailUp:.35*s,brow:.4*s,lid:k.blinkAt(t,.3,2.2,3.7)}}}})
defineMove({id:'B3p',list:'claude',who:'p',title:'Tap one foot, then park the other foot on it',scenes:[12],dur:5.4,
 setup:k=>({c:k.cushion(0,0,.13,1.15)}),cam:{e:[0,.85,3.5],t:[0,.55,0]},
 pose(t,k){const {ss,bump,lerp}=k,F=k.stand('p',0,0,.15,.125),tap=bump(t,.8,.95,2.0,2.1),u=ss(t,2.5,2.95),d=F[1],o=F[-1];d.pitch=-.42*tap*(.5-.5*cos((t-.8)*PI*2/.30));
  o.x=lerp(o.x,d.x-.015,u);o.z=lerp(o.z,d.z+.055,u);o.y+=.036*u+.05*sin(PI*k.lin(t,2.5,2.95));o.yaw=lerp(o.yaw,d.yaw-.25,u);const w=t>2.95?exp(-(t-2.95)*1.6)*sin((t-2.95)*8):0,strain=ss(t,2.9,3.2);
  return {p:{yaw:.15,floor:.125,feet:F,sway:.20*u+.05*w,roll:-.05*u-.05*w,wL:{ab:.06+.28*u+.18*w},wR:{ab:.06+.28*u-.18*w},look:t>1.3&&t<1.9||t>2.35&&t<3.2?[.1,.12,.35]:[-1.1,.85,3],headK:.6,brow:.7*strain,browTilt:.10*strain,jaw:.03,lid:k.blinkAt(t,.4,2.1,4.3),tail:.12*tap*sin(t*20)}}}})
defineMove({id:'B4p',list:'claude',who:'p',title:'Hold very still on purpose',scenes:[3,8,9,13],dur:6.0,note:'Only breath, blinks and eyes. The eyes sneak one look down at the feet.',
 setup:k=>({c:k.cushion(0,0,.13,1.15)}),cam:{e:[0,.95,3.7],t:[0,.62,0]},
 pose(t,k){const {ss,bump}=k,up=ss(t,.5,.8),pk=bump(t,3.2,3.28,3.9,3.98);return {p:{yaw:.25,floor:.125,feet:k.stand('p',0,0,.25,.125),y:.07*up,sq:.02*up,wL:{ab:.02},wR:{ab:.02},gx:-.45*(1-pk)*up,gy:.95*pk,head:[-.05*up,-.18*up,0],brow:.6*up,lid:k.blinkAt(t,.35,2.1,2.3,4.7)}}}})
defineMove({id:'B4d',list:'claude',who:'d',title:'Stand quietly and wait',scenes:[8,13],dur:6.0,note:'Breath, two slow blinks and one small look.',
 cam:{e:[0,1.05,4.5],t:[0,.78,0]},
 pose(t,k){const g=k.bump(t,2.4,2.7,4.0,4.3);return {d:{yaw:.25,look:[1.0-1.9*g,.95-.25*g,2.6],headK:.55,lid:Math.max(k.ss(t,1.2,1.45)*(1-k.ss(t,1.6,1.9)),k.blinkAt(t,4.6)),hip:[.03*sin(t*.9),0,0]}}}})
defineMove({id:'B5p',list:'claude',who:'p',title:'One mighty shake',scenes:[7],dur:4.4,
 setup(k){const D=[];for(let i=0;i<46;i++){const a=i*2.399,m=k.mesh(new k.T.SphereGeometry(.013+.010*((i*7)%5)/5,10,8),0x86c5dc,k.root);D.push({m,a,t0:1.25+.95*((i*13)%46)/46,v:.75+.55*((i*5)%7)/7,u:1.0+.9*((i*3)%8)/8,h:.35+.55*((i*11)%9)/9})}return {D,w:k.water(0,.05,1.0,.6)}},
 cam:{e:[0,.95,4.1],t:[0,.6,0]},
 pose(t,k){const {bump}=k,pre=bump(t,.55,.95,1.05,1.2),a=bump(t,1.12,1.3,1.95,2.45),s=sin((t-1.1)*2*PI*6.2),b=sin((t-1.17)*2*PI*6.2),h=sin((t-1.05)*2*PI*6.2),set=t>2.45?exp(-(t-2.45)*6)*sin((t-2.45)*15):0;return {p:{yaw:.25+.26*a*s,feet:k.stand('p',0,0,.25),roll:.09*a*b,crouch:.28*pre+.10*a,y:-.05*set,sq:-.04*pre+.05*a-.03*set,head:[.16*pre-.05*a,-.42*a*h,.20*a*b],wL:{ab:.05+.95*a+.25*a*s},wR:{ab:.05+.95*a-.25*a*s},tail:.9*a*b,crown:[0,0,.35*a*b],lid:t>.8&&t<2.5?1:k.blinkAt(t,.35,3.4),jaw:.25*bump(t,2.7,2.85,3.4,3.8),cheek:k.ss(t,2.6,2.9),brow:.6*k.ss(t,2.5,2.8),bag:{tilt:.25*a*s,swing:.15*a*b},look:[.9,.85,3.2]}}},
 after(t,k,{D}){for(const d of D){const q=t-d.t0,y=d.h+d.u*q-3.6*q*q;d.m.visible=q>0&&y>0;d.m.position.set((.18+d.v*q)*cos(d.a),y,(.18+d.v*q)*sin(d.a)*.8)}}})
defineMove({id:'B6p',list:'claude',who:'p',title:'Dabble, tail up and beak down',scenes:[5,7],dur:4.6,
 setup:k=>({w:(()=>{const m=k.mesh(new k.T.CylinderGeometry(1.15,1.25,.40,64),0x9cc4bd,k.root,.15,.20,0);m.scale.z=.62;const r=k.mesh(new k.T.TorusGeometry(1.18,.05,12,72),0xb9ad94,k.root,.15,.39,0);r.rotation.x=PI/2;r.scale.y=.62;return m})(),r:[0,1,2].map(()=>{const m=k.mesh(new k.T.RingGeometry(.45,.5,40),0xffffff,k.root,.22,.405,.08);m.rotation.x=-PI/2;m.material.transparent=true;m.renderOrder=7;return m})}),
 cam:{e:[0,1.35,4.4],t:[.1,.62,0]},
 pose(t,k){const {ss,bump}=k,s=k.keys(t,[[.7,0],[1.15,1],[3.0,1],[3.45,0]]),n=bump(t,1.3,1.5,2.7,2.9),Y=.20+.012*sin(t*2.2),F=k.stand('p',0,0,1.15,Y);return {p:{feet:F,yaw:1.15,shadow:0,floor:.20+.012*sin(t*2.2),lean:2.05*s+.06*n*sin(t*9),crouch:0,y:.38*s,head:[.10*s+.08*n*sin(t*9+1),.10*n*sin(t*6),0],look:null,gy:.5*s,wL:{ab:.06+.25*s,fwd:-.2*s},wR:{ab:.06+.25*s,fwd:-.2*s},tailUp:.35*s,tail:.75*n*sin(t*2*PI*4),lid:t>1.0&&t<3.1?1:k.blinkAt(t,.4,4.0),jaw:.2*bump(t,3.5,3.65,4.0,4.3)}}},
 after(t,k,{r}){r.forEach((m,i)=>{const u=(t-1.1-i*.55)/1.4;m.visible=u>0&&u<1;if(m.visible){m.scale.setScalar(.2+.7*u);m.material.opacity=.7*(1-u)}})}})
defineMove({id:'B7p',list:'claude',who:'p',title:'Three tiny flutters, then a burst',scenes:[9,11,12],dur:5.6,note:'First "one, two, three" for the butterfly, then the delighted burst from the ending.',
 cam:{e:[0,.95,4.1],t:[0,.64,0]},
 pose(t,k){const {bump}=k;let f=0;for(const a of [.7,1.2,1.7])f+=1.3*bump(t,a,a+.09,a+.13,a+.30);const J=bump(t,2.8,3.0,4.3,4.7),q=J*(.5+.5*sin((t-2.8)*2*PI*5.5)),hy=t>2.95&&t<4.35?.07*abs(sin((t-2.95)*PI/.35)):0;return {p:{yaw:.2,hop:hy,y:.05*f-.08*J*(hy<.012?1:0),sq:.02*f,wL:{ab:.06+.55*f+.25*J+1.0*q},wR:{ab:.06+.55*f+.25*J+1.0*q},look:t<2.6?[1.0,.95,1.8]:[0,.95,4.1],jaw:.12*f+.5*J,happy:J>.6?1:0,cheek:J,brow:.35*f+.6*J,tail:.5*J*sin(t*26),head:[-.08*J,0,.07*J*sin((t-2.8)*9)],lid:k.blinkAt(t,.4,2.5,5.0)}}}})
defineMove({id:'B8p',list:'claude',who:'p',title:'Copy the butterfly, open and close',scenes:[9],dur:7.0,
 setup:k=>({l:k.log(.78,0,.9,.42),b:k.butterfly(.17)}),cam:{e:[0,1.0,3.7],t:[.18,.62,0]},
 pose(t,k){const f=u=>.5-.5*cos(2*PI*k.lin(u,0,1)),w=f((t-2.2)/1.7)+f((t-4.3)/1.7);return {p:{x:-.12,yaw:.45,wL:{ab:.06+1.30*w,tw:.1*w},wR:{ab:.06+1.30*w,tw:.1*w},y:.06*w,look:[.62,.52,.03],headK:.7,head:[0,0,.10*k.bump(t,.9,1.3,2.0,2.4)],brow:.5*k.ss(t,.6,1.2),jaw:.12*k.bump(t,4.2,4.5,5.7,6),cheek:k.ss(t,4,5),lid:k.blinkAt(t,.5,2.1,6.3)}}},
 after(t,k,{b}){const f=u=>.5-.5*cos(2*PI*k.lin(u,0,1));b.position.set(.62,.44,.03);b.rotation.set(-.9,-.6,0,'YXZ');b.userData.flap(1-.95*(f((t-1.2)/1.7)+f((t-3.3)/1.7)+f((t-5.4)/1.5))) }})
defineMove({id:'B9p',list:'claude',who:'p',title:'Giggle',scenes:[7,9,12],dur:4.0,
 cam:{e:[0,.95,3.7],t:[0,.66,0]},
 pose(t,k){const J=k.bump(t,.6,.8,2.5,3.1),g=abs(sin((t-.6)*2*PI*2.1));return {p:{yaw:.25,happy:J>.55?1:0,jaw:J*(.28+.38*g),cheek:J,y:-.07*J*(1-g),sq:-.02*J*(1-g),lean:-.05*J+.10*k.bump(t,1.6,1.9,2.2,2.6),head:[-.10*J+.06*J*g,.0,.10*J*sin((t-.6)*4.4)],wL:{ab:.10+.10*J*g},wR:{reach:[-.09,.70,.31],k:.9*k.bump(t,1.4,1.8,2.5,3.0),face:[-.2,.2,1]},tail:.3*J*sin(t*18),brow:.4*J,look:[0,.95,3.7],lid:k.blinkAt(t,.35,3.4)}}}})
defineMove({id:'B10p',list:'claude',who:'p',title:'Sway, asleep on both feet',scenes:[13],dur:7.0,
 cam:{e:[0,.95,3.9],t:[0,.62,0]},
 pose(t,k){const a=k.ss(t,.4,1.8),w=sin((t-.4)*2*PI/3.1)*a,cat=k.bump(t,4.55,4.75,4.95,5.5);return {p:{yaw:.15,sway:.10*w,roll:-.10*w*(1-cat),lean:.06*a+.04*sin(t*1.4)*a,head:[.26*a-.24*cat,0,-.12*w],y:-.07*a,wL:{ab:.04+.12*cat},wR:{ab:.04+.12*cat},lid:a>.5&&!(cat>.6)?1:cat>.6?.6:.6*k.ss(t,.2,.8),jaw:.05*a*(.5+.5*sin(t*2*PI/2.6)),crown:[0,0,.10*w]}}}})
}
