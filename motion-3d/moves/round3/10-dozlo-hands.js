;(()=>{const {mix,nrm,add,dir,beat,idleL}=R2,{redo}=R3,{sin,cos,PI,max,min}=Math,of=id=>MOVES.find(m=>m.id===id)
// a hand's natural turn when it reaches forward: palm toward the middle or up, thumb up or out. Never past palm up.
const FIST={c:[-.069,-.152,-.277],d:[.863,-.351,.363],n:[0,0,-1],curls:[.95,.95,.95,-.7],curl:.8,spread:.15}           // a stem or rod through the closed hand, coming out on the thumb side
const TRAY={c:[.02,-.36,-.085],d:[1,0,0],n:[0,0,-1],curl:.42,spread:.25}                          // something lying across the open palm, fingers and thumb round it
const PINCH={c:[.06,-.36,-.150],d:[0,-1,0],n:[0,0,-1],curls:[.06,.06,.06,-.9],curl:.06,spread:.2}                         // a flat edge between the thumb and the fingers
Object.assign(R3,{FIST,TRAY,PINCH})
const bend=u=>({hip:[0,-.70*u,-.10*u],hipR:[.10*u,0,0],chest:[.05*u,0,0],KL:[.12+.62*u,0,1],KR:[-.12-.62*u,0,1]})
// picking up from underneath: the hand comes in low, palm up, and lifts. down = the same path backwards
const scoop=(id,down,o)=>{const D=down?5.0:4.6,clock=t=>down?4.6-t+.2:t
 const path=(t,k)=>{const q=clock(t),{S,B}=beat(q,k),u=S(1.95,3.05),far=1-S(.75,1.45);return {a:S(.35,1.15),grip:S(1.45,1.8),u,low:B(.35,1.25,1.95,3.0),track:S(.05,.5)*(1-S(3.2,3.8)),c:add(mix(o.from.c,o.to.c,u),q<1.9?[.05*far,-.07*far,-.06*far]:[0,.03*sin(PI*u),0]),d:dir(o.from.d,o.to.d,u),n:dir(o.from.n,o.to.n,u),held:q>1.62}}
 redo(id,{dur:D,note:o.note,cam:o.cam??{e:[-1.15,1.35,3.75],t:[-.13,.70,.08]},setup:k=>{const p=Astra.props(k);o.set(k);return {o:o.make(p)}},
  pose(t,k){const p=path(t,k),{blink}=beat(t,k);return {d:{...idleL(t,p.low),...bend(p.low*o.deep),hipR:[.10*p.low*o.deep+(o.lean??0)*p.low,0,.03*p.low],gripR:{m:o.m,c:p.c,d:p.d,n:p.n,k:p.a,close:p.grip,w:o.w,free:o.free??false,pole:[-.9,-.75,-.4]},look:mix([0,1,2.6],p.c,p.track),headEase:.3,headK:.7,head:[0,0,.05*p.low],lid:down?blink(.5,3.6):blink(.42,3.35),brow:.25*p.track}}},
  after(t,k,{o:x}){const p=path(t,k);if(p.held)k.carry(x,'d',-1,o.m,o.at);else{x.position.set(0,0,0);R2.lay(k,x,{...o.from,flat:o.flat},o.at)}}})}
R3.scoop=scoop
const bark={m:TRAY,make:p=>p.bark(),at:{c:[-.06,-.034,0],d:[1,0,0],n:[0,.92,-.38]},flat:[0,.92,.38],deep:.62,lean:.05,set:k=>k.box(-.62,0,.30,.36,.215,.34,0xb59368),from:{c:[-.345,.215,.30],d:[-1,0,0],n:[0,.92,.38]},to:{c:[-.24,.50,.36],d:[-1,.05,.18],n:[0,.90,.43]}}
scoop('P3d-bark',false,{...bark,note:'The hand slides in under the end of the bark, palm up, and lifts it. The wrist stays straight.'})
scoop('P4d-bark',true,{...bark,note:'Palm up under the bark all the way down, then the hand slips out from underneath.'})
scoop('P3d-net',false,{m:'rod',free:true,w:1.2,make:p=>p.net(),at:{c:[.05,0,0],d:[1,0,0],n:[0,1,0],up:[0,1,0]},flat:[0,1,0],deep:.42,set:k=>{k.box(-.44,0,.36,.16,.35,.36,0x589793);k.box(-1.02,0,.36,.30,.23,.36,0x589793)},from:{c:[-.26,.371,.36],d:[-1,0,0],n:[0,1,.1]},to:{c:[-.26,.56,.37],d:[-1,-.10,.12],n:[0,1,.1]},cam:{e:[-1.3,1.4,4.1],t:[-.3,.68,.08]},note:'He takes the handle from underneath, palm up.'})
{const m=of('P6d-leaves');redo('P6d-leaves',{note:'The palm faces the middle of his body, thumb up, and the leaves stand up out of his hand.',
 pose(t,k,b){const a=m.pose(t,k,b).d,{S,B}=beat(t,k),u=S(2.35,3.6),nod=B(1,1.45,1.5,2.05);return {d:{...a,gripR:{m:FIST,free:true,w:1,c:mix([-.24,.60+.02*nod,.38],[-.37,.44,.24],u),d:dir([-.10,.95,.10],[-.15,.80,.45],u),n:dir([.95,0,-.25],[.95,0,-.1],u)}}}},
 after(t,k,{a,b}){k.carry(a,'d',-1,FIST,{c:[0,-.015,0]},.28);k.carry(b,'d',-1,FIST,{c:[0,-.015,.006]},-.30)}})}
// the thumb folds in over the bent fingers
const POINT={c:[.17,-.68,-.05],d:[0,-1,0],n:[0,0,-1],curls:[0,1.2,1.2,-1.3,.1],curl:.12,spread:0};R3.POINT=POINT
for(const id of ['P8d','P25d']){const m=of(id);redo(id,{note:'One finger points; the thumb folds in with the others.',pose(t,k,b){const a=m.pose(t,k,b).d;return {d:{...a,gripR:{...a.gripR,m:POINT}}}}})}
// taking the feather: thumb on top, palm toward us
{const m=of('P5p');redo('P5p',{note:'Dozlo takes the feather with his thumb up and his palm turned in, a little above her wing.',
 pose(t,k,b){const a=m.pose(t,k,b),{S}=beat(t,k),back=S(3.5,4.6),H=[.070,.635,.150];return {p:a.p,d:{...a.d,gripL:{m:FIST,free:true,w:1,c:mix(H,[-.30,.66,.38],back),d:dir([-.2,.97,.12],[-.05,.98,.15],back),n:dir([-.35,0,.95],[-.95,0,.2],back),k:a.d.gripL.k,close:a.d.gripL.close}}}},
 after(t,k,{f}){const up=[0,.12,1];if(t<2.85){const c=k.mountAt('p',-1,'stem');R2.lay(k,f,{c:c.toArray(),d:[-.2,.97,.12],flat:up},{c:[0,-.045,0]})}else{const s=k.ss(t,3.5,4.6),c=k.mountAt('d',1,FIST);R2.lay(k,f,{c:c.toArray(),d:dir([-.2,.97,.12],[-.05,.98,.15],s),flat:up},{c:[.003,.043,0]})}}})}
{const m=of('P20p');redo('P20p',{note:'Dozlo holds his edge with the fingers behind the picture and the thumb in front.',
 pose(t,k,b){const a=m.pose(t,k,b),c=R2.hang(t,k),g=a.d.gripL;return {p:{...a.p,x:.55,z:.10},d:{...a.d,x:-.74,z:.13,yaw:.50,gripL:{...g,m:PINCH,c:add(c,[-.205-.05*(1-g.close),0,-.012*g.close]),d:[1,.05,-.10],n:[.10,0,1],pole:[.5,-1,-.3]}}}}})}
{const face=of('P23d');redo('P23d',{note:'He holds the boat from above, knuckles up and fingers forward, sets it down and lets go. The other hand holds the twig in a closed fist, thumb up.',after(t,k,b){face.after(t,k,b);k.carry(b.twig,'d',1,FIST,{c:[0,.07,0]})},
 pose(t,k,b){const a=face.pose(t,k,b).d,{S}=beat(t,k),h=S(2.2,2.45),up=S(2.35,2.85),q=R3.boat(t,k);return {d:{...a,gripL:{...a.gripL,m:FIST,free:true,w:1,n:[-.95,-.1,.25]},gripR:{m:TRAY,free:false,c:add(q,[.115+.05*up,.030+.12*up,0]),d:[1,0,0],n:[0,-1,0],k:1-S(2.8,3.7),close:1-h,pole:[-1,-.3,-.5]}}}}})}
R3.boat=(t,k)=>{const {S,B}=beat(t,k),put=S(.5,1.85),sail=S(3.7,5.3);return add(mix([-.40,.47,.40],[-.36,.196,.40],put),[.20*sail,.003*B(3.7,3.9,4.1,4.4),.16*sail])}
// arms round the trunk, a palm on each side of it
{const m=of('P26d');redo('P26d',{note:'Both palms lie on the trunk and face each other.',
 pose(t,k){const {ss,bump}=k,a=m.pose(t,k).d,o=ss(t,.7,1.4),h=ss(t,1.35,2.1)*(1-ss(t,4.7,5.3)),dn=1-ss(t,5.2,5.9),sq=bump(t,2.2,2.7,3.6,4.2),g=s=>({m:'open',c:[.175+s*(.36-.267*h),.655+.04*sq,.41+.03*h],d:[-s*.38*h,.12,1],n:[-s,0,-.30*h],k:o*dn,close:h,pole:[s,-.55,-.1]});return {d:{...a,reachL:null,reachR:null,LT:[0,.85,0],RT:[0,-.85,0],gripL:g(1),gripR:g(-1),spread:.15*h}}}})}
})()
