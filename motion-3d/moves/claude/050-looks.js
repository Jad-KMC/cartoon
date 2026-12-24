{const {sin,cos,PI,abs,min,max,exp}=Math
const near={e:[0,.98,3.1],t:[0,.72,0]},nearD={e:[0,1.1,3.7],t:[0,.92,0]}
defineMove({id:'H5p',list:'claude',who:'p',title:'Look at us and ask',scenes:[1,4,6,8,10,11,12],dur:5.0,note:'Dippa turns to us, asks, then waits for an answer with a real pause.',
 cam:near,
 pose(t,k){const {ss,bump}=k,c=[0,.98,3.1],q=k.talk(t,1.2,2.3,.55);return {p:{yaw:.55-.30*ss(t,.7,1.1),feet:k.stand('p',0,0,.4),look:t<.6?[1.7,.6,1.6]:c,headK:.85,jaw:q,brow:.75*bump(t,1.7,2.0,4.2,4.6),head:[0,0,.16*ss(t,2.1,2.5)*(1-ss(t,4.4,4.8))],lean:.07*bump(t,2.3,2.7,4.2,4.6),wL:{ab:.06},wR:{ab:.06+.25*bump(t,1.3,1.6,2.2,2.6)},cheek:.5*ss(t,2,2.6),lid:k.blinkAt(t,.62,2.75,4.5)}}}})
defineMove({id:'H6d',list:'claude',who:'d',title:'Glance at us',scenes:[3,9,13],dur:4.4,
 cam:nearD,
 pose(t,k){const {ss,bump}=k,a=t>.9&&t<3.1;return {d:{yaw:.45,look:a?[0,1.1,3.7]:[1.7,.6,1.7],headK:.72,brow:.45*bump(t,1.3,1.6,2.7,3.1),wide:.35*bump(t,1.5,1.9,2.8,3.2),lid:k.blinkAt(t,.92,2.3,3.12)}}}})
defineMove({id:'H7p',list:'claude',who:'pd',title:'Look up at Dozlo and stay locked on',scenes:[11],dur:5.6,note:'From the water to Dozlo. The eyes stay on each other for the whole exchange.',
 setup:k=>({w:k.water(-.75,.55,.9,.6)}),cam:{e:[0,1.0,4.3],t:[0,.72,0]},
 pose(t,k){const {bump,ss}=k,up=t>.9;return {p:{x:-.40,z:.12,yaw:.35,look:up?[.42,1.12,.22]:[-.7,0,.6],headK:.85,jaw:k.talk(t,1.4,2.7,.7),brow:.85*bump(t,.9,1.1,3.0,3.6),cheek:ss(t,1.2,1.6),wL:{ab:.06+.3*bump(t,1.4,1.7,2.5,2.9)},wR:{ab:.06+.3*bump(t,1.4,1.7,2.5,2.9)},lid:k.blinkAt(t,.88,3.1,4.9),tail:.3*bump(t,1.5,1.7,2.6,3)*sin(t*22)},
  d:{x:.36,yaw:-.40,look:t>1.6?[-.38,.86,.35]:[-.2,.4,2.4],headK:.75,brow:.4*bump(t,1.8,2.1,3,3.5),open:.35*k.talk(t,3.3,3.8),wide:.35*ss(t,4,4.4),lid:max(k.blinkAt(t,1.58,2.9),bump(t,4.3,4.5,4.6,4.9))}}}})
defineMove({id:'H11d',list:'claude',who:'d',title:'Look up, look down, look past',scenes:[3,9,11,12],dur:6.6,note:'Up at the ceiling on purpose, down at the board, then past Dippa to the water.',
 cam:nearD,
 pose(t,k){const L=t<.6?[.4,1.0,3]:t<2.4?[.35,3.0,1.5]:t<4.2?[.25,.25,.9]:[2.0,.05,1.4];return {d:{yaw:.15,look:L,headK:.85,brow:.5*k.bump(t,.7,1.0,2.2,2.5),chest:[-.05*k.bump(t,.7,1.2,2.3,2.7)+.05*k.bump(t,2.5,2.9,4.1,4.5),.14*k.ss(t,4.3,4.8),0],lid:k.blinkAt(t,.58,2.38,4.18,5.8)}}}})
defineMove({id:'H11p',list:'claude',who:'p',title:'Look at things: window, picture, branch, under a wing',scenes:[3,4,5,6,8,9,10,11],dur:8.0,
 cam:{e:[0,1.0,3.6],t:[0,.66,0]},
 pose(t,k){const {bump,ss}=k,W=bump(t,5.6,6.0,7.0,7.5),L=t<.5?[0,.9,3]:t<1.9?[1.9,1.25,1.2]:t<3.4?[.35,.30,.9]:t<5.2?[-.9,2.6,1.3]:t<7.1?[-.55,.42,.25]:[0,1,3.6];return {p:{yaw:.1,look:L,headK:.8,brow:.5*bump(t,.6,.8,1.7,1.9)+.6*bump(t,3.6,3.9,5.0,5.3),lean:.08*bump(t,2.0,2.3,3.2,3.5)-.06*bump(t,3.5,3.9,5.0,5.3)+.05*W,jaw:.12*bump(t,3.9,4.1,4.9,5.2),wR:{ab:.05+1.25*W,fwd:.1*W},wL:{ab:.06},lid:k.blinkAt(t,.48,1.88,3.38,5.18,7.08)}}}})
defineMove({id:'H12d',list:'claude',who:'d',title:'One small nod',scenes:[6],dur:3.6,
 cam:nearD,pose(t,k){const n=k.keys(t,[[1.0,0],[1.25,-.05],[1.6,.20],[2.05,0]]);return {d:{yaw:.25,look:[-.5,.8,2.2],headK:.7,head:[n,0,0],lid:max(k.blinkAt(t,.4),k.bump(t,1.3,1.5,1.7,1.95)),wide:.25*k.ss(t,1.9,2.3),brow:.35*k.bump(t,.5,.8,1.2,1.6)}}}})
defineMove({id:'H13d',list:'claude',who:'d',title:'Tiny shake of the head',scenes:[3],dur:3.8,note:'After sniffing the wrong leaf.',
 cam:nearD,pose(t,k){const e=k.bump(t,.95,1.1,1.75,2.15);return {d:{yaw:.25,look:t<2.4?[.45,.55,1.6]:[1.0,.6,1.7],headK:.7,head:[.03*e,.15*e*sin((t-.95)*2*PI*1.7),0],lid:max(.45*e,k.blinkAt(t,.45,2.38)),wide:-.35*e,brow:-.2*e,tilt:.05*e}}}})
defineMove({id:'H14p',list:'claude',who:'p',title:'Look over one shoulder, then the other',scenes:[8],dur:5.6,note:'Dippa hunts for the yellow that is his or her own tail.',
 cam:{e:[0,.98,3.7],t:[0,.62,0]},
 pose(t,k){const a=k.bump(t,.7,1.15,2.1,2.5),b=k.bump(t,2.6,3.05,4.1,4.5),w=a-b;return {p:{yaw:.55*w,feet:k.stand('p',0,0,0),roll:.05*w,lean:-.04*(a+b),head:[.20*(a+b),1.05*w,.10*w],gx:.9*w,gy:.55*(a+b),tail:-.55*w+.25*(a+b)*sin(t*13),wL:{ab:.06+.30*a},wR:{ab:.06+.30*b},look:null,brow:.5*(a+b)+.5*k.ss(t,4.6,4.9),jaw:.15*k.bump(t,4.6,4.8,5.1,5.4),lid:k.blinkAt(t,.65,2.52,4.55)}}}})
defineMove({id:'H15d',list:'claude',who:'d',title:'Track a boat sailing past',scenes:[4,5],dur:5.4,
 setup(k){k.water(0,.75,5,.7);const b=k.mesh(new k.T.SphereGeometry(.17,24,12,0,PI*2,PI/2,PI/2),0x8f6b45,k.root);b.scale.set(1.5,.55,.8);b.material.side=k.T.DoubleSide;return {b,at:t=>[-1.5+3.0*k.lin(t,.6,4.6),.10+.01*sin(t*3),.75]}},
 cam:{e:[0,1.25,4.5],t:[0,.72,0]},
 pose(t,k,{at}){const p=at(t),x=p[0];return {d:{look:[p[0],p[1]+.05,p[2]],headK:.85,chest:[.03,.18*x/1.5,0],hipR:[0,.10*x/1.5,0],brow:.35*k.bump(t,1.5,2,4,4.6),open:.25*k.bump(t,2.6,2.8,3.0,3.3),lid:k.blinkAt(t,.5,4.9)}}},
 after(t,k,{b,at}){b.position.set(...at(t));b.rotation.y=.3*sin(t*.8)}})
defineMove({id:'H15p',list:'claude',who:'p',title:'Track the butterfly all the way round',scenes:[3,4,5,9,11],dur:6.2,
 setup:k=>({b:k.butterfly(.15),at:t=>{const u=k.lin(t,.4,5.4),a=.9-u*2*PI*1.15,r=.78-.1*sin(u*9);return [r*sin(a)*1.05,.92+.30*sin(u*7.5)+.04*sin(t*9),r*cos(a)*.95]}}),
 cam:{e:[0,1.1,4.3],t:[0,.74,0]},
 pose(t,k,{at}){const p=at(t),n=11,dt=5.2/n,ang=q=>{const u=k.lin(q-.15,.4,5.4);return .55-u*2*PI*1.15},t0=.5,f={};for(const s of [1,-1]){const A=a=>k.stand('p',0,0,a)[s];let from=A(ang(0)),to=from,u=1;for(let i=0;i<=n;i++){if((i%2?1:-1)!==s)continue;const a=t0+i*dt;if(t<a)break;from=to;to=A(ang(a+dt*1.5));u=k.lin(t,a,a+dt*.8)}const e=u*u*(3-2*u);f[s]={x:k.lerp(from.x,to.x,e),z:k.lerp(from.z,to.z,e),y:u<1?.05*sin(PI*u):0,yaw:from.yaw+(to.yaw-from.yaw)*e,pitch:0}}
  const J=k.bump(t,1.2,1.6,4.8,5.4);return {p:{yaw:ang(t),feet:f,look:p,headK:.75,roll:.04*sin(PI*(t-t0)/dt)*J,brow:.7*J,jaw:.22*J,cheek:J,wL:{ab:.15+.3*J},wR:{ab:.15+.3*J},lid:k.blinkAt(t,.35,3.1,5.7)}}},
 after(t,k,{b,at}){const p=at(t),q=at(t+.03);b.position.set(...p);b.rotation.set(-.5,Math.atan2(q[0]-p[0],q[2]-p[2])+PI,0,'YXZ');b.userData.flap(.5+.5*sin(t*2*PI*4.5))}})
defineMove({id:'H17d',list:'claude',who:'d',title:'Sight along the pencil with one eye',scenes:[3],dur:5.0,
 setup(k){const g=new k.T.Group();k.root.add(g);k.mesh(new k.T.CylinderGeometry(.017,.017,.25,10),0xe0b050,g,0,.085,0);k.mesh(new k.T.ConeGeometry(.017,.04,10),0xf0d9b0,g,0,.23,0);k.mesh(new k.T.SphereGeometry(.007,8,6),0x40332a,g,0,.247,0);k.table(.0,.62,.36);return {g}},
 cam:{e:[-1.0,1.12,3.6],t:[0,.88,0]},
 pose(t,k){const {ss,bump}=k,u=ss(t,.6,1.3)*(1-ss(t,4.0,4.6)),q=bump(t,1.3,1.5,3.8,4.0),P=[-.17+.03*bump(t,2.4,2.7,3.0,3.3),.86,.66];return {d:{yaw:-.10,reachR:P,kR:u,RP:[-.8,-.7,-.4],RT:[0,-.85+1.3*u,0],curlR:.12+.6*u,look:[-1.0,1.05,3.4],headK:.5,head:[0,0,.14*u],lidL:.96*q,lidR:max(.12*q,k.blinkAt(t,.5,2.15,4.3)),lid:k.blinkAt(t,.5,4.3),brow:.25*u,wide:-.3*q,chest:[.03*u,0,.03*u]}}},
 after(t,k,{g}){g.position.copy(k.dozloGrip(-1));g.rotation.set(0,0,.02)}})
defineMove({id:'H18p',list:'claude',who:'pd',title:'Peer down at the face underneath',scenes:[9,11],dur:5.4,note:'"How did you get up here?"',
 cam:{e:[0,1.7,5.6],t:[0,1.45,0]},
 pose(t,k){const s=k.ss(t,.8,1.6)*(1-k.ss(t,4.2,4.8));return {d:{yaw:.05,look:t>1.6&&t<4.5?null:[0,1.2,5],gy:t>1.6&&t<4.5?-.95:0,headK:.4,lid:k.blinkAt(t,1.58,3.2),brow:.35*s},
  p:()=>{const c=k.dozloCrown(),y=c.y-.035;return {x:c.x,z:c.z-.03,yaw:.05,floor:y,feet:k.stand('p',c.x,c.z-.03,.05,y),shadow:0,lean:.42*s,crouch:.35*s,head:[.18*s,0,.22*k.bump(t,2.2,2.6,3.8,4.3)],look:s>.3?[.0,1.05,.75]:[0,2.0,4],headK:.5,brow:.6*s,browTilt:.06*s,jaw:k.talk(t,2.5,3.5,.45),wL:{ab:.08+.35*s,fwd:-.3*s},wR:{ab:.08+.35*s,fwd:-.3*s},tailUp:.3*s,lid:k.blinkAt(t,.7,2.1,4.4)}}}}})
}
