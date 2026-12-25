;(()=>{const {mix,nrm,add,dir,beat}=R2,{redo}=R4,{FIST,TRAY,PINCH}=R3,{sin,cos,PI,max,min}=Math,of=id=>MOVES.find(m=>m.id===id)
// the bark lies across two blocks, so the palm comes up in the gap, right under its middle
const bark={m:TRAY,make:p=>p.bark(),at:{c:[.115,-.046,0],d:[1,0,0],n:[0,.92,-.38]},flat:[0,.92,.38],deep:.62,lean:.05,set:k=>{k.box(-.555,0,.30,.13,.215,.24,0xb59368);k.box(-.245,0,.30,.11,.215,.24,0xb59368)},from:{c:[-.40,.203,.30],d:[-1,0,0],n:[0,.92,.38]},to:{c:[-.27,.50,.36],d:[-1,.04,.16],n:[0,.90,.43]}}
R3.scoop('P3d-bark',false,bark);redo('P3d-bark',{note:'The middle of the bark now rests on his palm. It lies across two blocks, so the hand can come up right under the center.'})
R3.scoop('P4d-bark',true,bark);redo('P4d-bark',{note:'Centered on his palm all the way down, set across the two blocks, and the hand slips out below.'})
// the feather goes between the thumb and the fingers by its edge, the way he holds the picture he hangs with Dippa
{const m=of('P5p'),Y=nrm([-.2,.97,.12]),Z=(()=>{const z=[0,.12,1],q=z[1]*Y[1]+z[2]*Y[2];return nrm(z.map((v,i)=>v-q*Y[i]))})(),X=[Y[1]*Z[2]-Y[2]*Z[1],Y[2]*Z[0]-Y[0]*Z[2],Y[0]*Z[1]-Y[1]*Z[0]],HOLD=[-.026,.070,0]
const at=(P,u)=>P.map((v,i)=>v+X[i]*u[0]+Y[i]*u[1]+Z[i]*u[2])
redo('P5p',{note:'The feather slides in between his thumb and fingers, thumb in front, so nothing goes through it. She lifts her beak clear of it and looks up at him.',
 pose(t,k,b){const a=m.pose(t,k,b),{S,B}=beat(t,k),back=S(3.5,4.6),near=1-S(1.9,2.6),P=[.085,.545,.145],H=at(P,[HOLD[0]-.07*near,HOLD[1]+.045,0]);const up=1-S(3.9,4.8),low=1-S(1.1,1.7),h=a.p.head??[0,0,0];return {p:{...a.p,headK:(a.p.headK??1)*(1-.65*low),head:[h[0]-(.25+.05*low)*up,h[1],h[2]]},d:{...a.d,gripL:{m:PINCH,free:false,c:mix(H,[-.25,.64,.38],back),d:dir(X,[.62,.08,.78],back),n:dir(Z,[-.78,0,.62],back),k:a.d.gripL.k,close:a.d.gripL.close,pole:[.8,-.75,-.3]}}}},
 after(t,k,{f}){if(t<2.85){const c=k.mountAt('p',-1,'stem');R2.lay(k,f,{c:c.toArray(),d:Y,flat:[0,.12,1]},{c:[0,-.045,0]})}else k.carry(f,'d',1,PINCH,{c:HOLD,d:[1,0,0],n:[0,0,1]})}})}
// the twig's tip rests on the side of the boat and pushes; then the boat glides on by itself
{const m=of('P23d'),path=(t,k)=>{const {S,B}=beat(t,k),put=S(.5,1.85),push=S(3.75,4.65),go=S(3.75,5.6),far=.55*push+.45*go;return {C:add(mix([-.34,.47,.40],[-.30,.196,.40],put),[.03*far,.003*B(3.7,3.9,4.1,4.4),.20*far]),a:-.22*far}}
const TIP=.235,touch=q=>add(q.C,[.085*cos(q.a)-.070*sin(q.a),.014,-.085*sin(q.a)-.070*cos(q.a)])
redo('P23d',{note:'The tip of the twig now rests against the side of the boat and pushes it. Then the boat glides on by itself.',
 pose(t,k,b){const {S,B}=beat(t,k),a=m.pose(t,k,b).d,q=path(t,k),up=S(2.35,2.85),on=S(2.7,3.55)*(1-S(4.7,5.6)),D=nrm([-.2,.95,-.3]),d=dir([.15,1,-.1],D,on),T=touch(path(min(t,4.65),k)),c=mix([.33,.50,.27],add(T,D.map(v=>v*TIP)),on);
  return {d:{...a,gripR:{...a.gripR,c:add(q.C,[.115+.05*up,.030+.12*up,0])},gripL:{...a.gripL,c,d,n:mix(a.gripL.n,[0,-.9,.4],on),w:.1,pole:[.9,-.58,-.32]},look:t<5.5?q.C:[.1,1.05,2.8]}}},
 after(t,k,{hull,twig,ring}){const q=path(t,k);hull.position.set(...q.C);hull.rotation.y=PI+q.a;k.carry(twig,'d',1,FIST,{c:[0,.07,0]});ring(t<3.6?t-1.75:t-3.9,q.C[0],q.C[2])}})}
})()
