// Scene 8, "Where's yellow?", in 3D. Timing, sound and captions are those of the approved Breakfast 03; the acting is the approved Episode 1 moves.
window.startScene=async WS=>{
const {T,world,terrain,draw,cam,canvas,R}=WS,E=await makeEngine(WS),{V,ss,lerp,cl,mv,place,toW,toL,tl,k,gp,st,FPS}=E,{sin,cos,PI,min,max,exp,abs,atan2}=Math,rad=PI/180
const TUNE={wrist:-.6,shift:.17,hk:.24,bend:.22,max:1.15,lean:.05,bee:.085,count:[.055,.05]};const LAST=1713,bump=k.bump,lin=k.lin
// ---------- the set: everything here already belongs to the approved clearing ----------
WS.pose(660);for(const a of Object.values(WS.actors))a.root.visible=false;for(const s of Object.values(WS.shadow))s.visible=false;WS.fingertip.visible=WS.rib.visible=WS.pivot.visible=false
WS.sprig.position.copy(WS.homeSprig);WS.twigMesh.renderOrder=1;for(const o of WS.sprig.children)if(o.material){o.material=o.material.clone();o.material.side=T.DoubleSide}
// The red leaf and blue pebble on the log are in Dippa's satchel now (she counts them there), so the log is bare.
const treasures=[];world.traverse(o=>{if(o.isMesh&&abs(o.position.z-1.845)<1e-6&&o.position.x>9&&o.position.x<9.4)treasures.push(o)});for(const o of treasures)o.visible=false
// the big leaf: the clearing's own two painted sides, on a stem that points up like the leaf the moves were made with
const LEAF=.42,leaf=new T.Group();gp.add(leaf);{const inner=new T.Group();inner.rotation.z=-PI/2;leaf.add(inner);leaf.scale.setScalar(LEAF);WS.pivot.children.forEach((s,i)=>{const o=new T.Mesh(s.geometry.clone(),s.material.clone()),q=o.geometry.attributes.position;for(let j=0;j<q.count;j++){const x=-q.getX(j),y=q.getY(j)+.035;q.setZ(j,.10*sin(PI*cl(x))-.55*y*y)}q.needsUpdate=true;o.material.side=i?T.BackSide:T.FrontSide;o.renderOrder=3;o.frustumCulled=false;inner.add(o)})}
const HOME=WS.homeSprig.toArray(),restQ=new T.Quaternion().setFromEuler(new T.Euler(0,0,-.244+PI/2))
// the wattle's bending tip turns about the point where it joins the bush; the bee rides on it
const tip0=WS.wattleTip.position.clone(),base=WS.wattleTip.localToWorld(V(-.18,-.185,-.12)),bloom=WS.flower.clone(),toDuck=V(.62,0,.78).normalize(),axis=V(0,1,0).cross(toDuck).normalize(),tipParent=WS.wattleTip.parent
const bendQ=a=>new T.Quaternion().setFromAxisAngle(axis,a),bent=(p,a)=>p.clone().sub(base).applyQuaternion(bendQ(a)).add(base)
// ---------- when ----------
const s=f=>f/FPS,at=(f0,f)=>(f-f0)/FPS // seconds since frame f0
// from [frame, move second] pairs: where the move is at frame f. Holds are simply two pairs with the same second.
const clock=(f,K)=>{if(f<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(f<=K[i][0])return lerp(K[i-1][1],K[i][1],(f-K[i-1][0])/(K[i][0]-K[i-1][0]));return K[K.length-1][1]}
const mouth=(who,f)=>{for(const m of Object.values(S08_MOUTHS))if(m.who===who){const i=f-m.start,j=Math.floor(i);if(i>=0&&j<m.open.length)return [lerp(m.open[j],m.open[j+1]??0,i-j),lerp(m.round[j],m.round[j+1]??0,i-j)]}return [0,0]}
// where a move is slowed down to fit a line, its blink would slow down too: between these frames she or he blinks at normal speed instead
const BLINK=[['d',978,1018,995],['p',1048,1084,1066],['p',1296,1326,1304],['p',1480,1497,null]]
const say=(who,p,f)=>{const q=BLINK.find(b=>b[0]===who&&f>=b[1]&&f<b[2]);if(q)p={...p,lid:q[3]?k.blinkAt(f/FPS,q[3]/FPS):0};const [o,r]=mouth(who,f);return who==='p'?{...p,jaw:max(o*.82,0)+(p.jaw&&o<.02&&!speaking('p',f)?p.jaw*.5:0)}:{...p,open:o*.72,wide:lerp(p.wide??0,-.45,r*min(1,o*3))}}
const speaking=(who,f)=>Object.values(S08_MOUTHS).some(m=>m.who===who&&f>=m.start-4&&f<=m.start+m.open.length+4)
// ---------- where ----------
const W0=place(0,0,0,.35)                                             // the world itself, for walks
const TREE=[5.16,1.23],TR=.25,HUGYAW=92*rad,hugD=.315+TR,HUGX=.25,HUG=place(TREE[0]-HUGX*cos(HUGYAW)-hugD*sin(HUGYAW),TREE[1]+HUGX*sin(HUGYAW)-hugD*cos(HUGYAW),HUGYAW)
const LOGX=8.86,LOGTOP=.3696+.115+(LOGX-8.63)*.1413+.155,LY=34*rad,BAG=[-.325,.255],[bx,bz]=[BAG[0]*cos(LY)+BAG[1]*sin(LY),-BAG[0]*sin(LY)+BAG[1]*cos(LY)],LOG=place(LOGX-bx,1.82-bz,LY,LOGTOP-.265)
const WAT=place(6.985,2.105,-26*rad)                                   // beside the wattle
const PY=-24*rad,[px,pz]=[-.233*cos(PY)+.075*sin(PY),.233*sin(PY)+.075*cos(PY)],PICK=place(HOME[0]-px,HOME[2]-pz,PY,HOME[1]-.215) // the leaf's stem is where the move expects it
const HELD=place(PICK.x,PICK.z,PY)                                   // the same spot, measured from the ground, once the leaf is in her wing
const DWATCH=[5.72,1.80],DEND=[4.38,2.12]
const eyeP=()=>E.G.p.localToWorld(k.dippaHead()),wDippa=f=>{const g=f<384?w1At('w1',f):f<766?[WAT.x,WAT.z]:f<935?w1At('w2',f):[PICK.x,PICK.z];return [g[0],terrain(...g)+.92,g[1]]},wDozlo=f=>[DEND[0],terrain(...DEND)+1.12,DEND[1]],w1At=(w,f)=>{const m=mv('A1p').pose(f/FPS,{w:S08_WALKS[w]});return [m.x,m.z]}
// ---------- cameras ----------
// [first frame, eye, target, eye at the end, target at the end, lens]
const SHOTS=[
 [0,[4.40,1.42,5.5],[4.80,1.12,1.2],[4.45,1.42,5.25],[4.80,1.14,1.2],26],
 [90,[9.30,1.98,4.45],[8.90,1.03,1.62],[9.24,1.93,4.3],[8.90,1.05,1.62],24.5],
 [114,[9.476,1.627,2.062],[8.875,.86,1.80],[9.476,1.627,2.062],[8.88,.858,1.798],20],
 [170,[9.265,1.95,4.35],[8.90,1.042,1.62],[9.24,1.93,4.3],[8.90,1.05,1.62],24.5],
 [234,[6.62,1.55,8.6],[6.62,1.08,1.9],[6.55,1.5,8.1],[6.55,1.03,1.9],27],
 [384,[6.32,1.32,5.95],[6.62,1.02,1.95],[6.37,1.30,5.8],[6.62,1.02,1.95],28],
 [548,[6.72,1.16,4.95],[6.98,.98,1.95],[6.74,1.15,4.75],[6.96,.99,1.95],20],
 [660,[6.36,1.32,5.85],[6.62,1.02,1.95],[6.36,1.32,5.85],[6.62,1.02,1.95],28],
 [760,[6.05,1.45,7.4],[6.05,1.0,1.95],[5.0,1.38,6.9],[5.0,.98,1.95],26],
 [935,[4.78,1.25,6.1],[4.8,1.07,1.9],[4.79,1.25,5.85],[4.81,1.07,1.9],25],
 [1046,[5.32,1.12,5.4],[5.54,1.04,1.97],[5.35,1.11,5.25],[5.54,1.04,1.97],15.6],
 [1133,[4.80,1.28,5.95],[4.80,1.10,1.95],[4.82,1.26,5.75],[4.82,1.10,1.95],25],
 [1306,[5.68,1.12,5.7],[5.59,1.02,1.95],[5.67,1.11,5.6],[5.59,1.02,1.95],14.8],
 [1498,[4.78,1.24,6.35],[4.78,1.08,1.95],[4.80,1.22,6.1],[4.80,1.08,1.95],24]]
const shotAt=f=>{let i=0;while(i<SHOTS.length-1&&f>=SHOTS[i+1][0])i++;return i}
const camera=f=>{const i=shotAt(f),q=SHOTS[i],end=SHOTS[i+1]?.[0]??LAST+1,u=ss(f,q[0],end-1),m=(a,b)=>a.map((x,j)=>lerp(x,b[j],u));return {e:m(q[1],q[3]),t:m(q[2],q[4]),fov:q[5]}}
const camL=(P,f)=>toL(P,camera(f).e)
// ---------- Dippa ----------
const wob=mv('A1p'),walkP=(w,f)=>{const m=wob.pose(s(f),{w});return {...m}}
{const w1=k.walk({who:'p',path:[[8.42,2.36],[7.7,2.34],[WAT.x,WAT.z]],t0:s(300),step:.25,yaw0:-34*rad,yaw1:-42*rad,turn:.7}),w2=k.walk({who:'p',path:[[WAT.x,WAT.z],[6.3,2.22],[PICK.x,PICK.z]],t0:s(782),step:.27,yaw0:-26*rad,yaw1:-60*rad,turn:.7})
window.S08_WALKS={w1,w2}
// B: she counts her treasures (P21p-check)
tl.p.push({a:0,cut:true,place:LOG,pose:f=>{const t=max(.35,at(77,f)),m=mv('P21p-check').pose(t),g=m.wR.grip,u=1-ss(t,3.1,3.8);return say('p',{...m,look:t<3.1?m.look:camL(LOG,f),wR:{...m.wR,grip:{...g,c:[g.c[0]+TUNE.count[0]*u,g.c[1]+TUNE.count[1]*u,g.c[2]]}}},f)}})
// C: something yellow (H11p, "notices the wattle"), then the walk (A1p)
const look=mv('H11p'),see=f=>[...bloom.toArray()]
tl.p.push({a:234,cut:true,place:W0,pose:f=>{const m=walkP(w1,f),h=look.pose(clock(f,[[234,.1],[252,.5],[290,1.6]]));return say('p',{...m,look:f<256?[8.0,.95,7]:see(f),headK:lerp(.6,.2,ss(f,340,372)),brow:f<330?h.brow:.4*(1-ss(f,340,380)),lid:max(m.lid,h.lid)},f)}})
// D: reaches for the yellow (P1p-wattle), sees the bee, lets it spring back (P4p-release)
const reach=mv('P1p-wattle'),let_=mv('P4p-release')
const beeW=f=>bent(bloom,wattle(f)).add(V(-.05,.11,.05)).toArray()
tl.p.push({a:384,fade:24,place:WAT,pose:f=>{const t=clock(f,[[440,0],[545,3.5]]),m=reach.pose(t),n=at(384,f),L=f<518?bent(bloom,wattle(f)).toArray():beeW(f);return say('p',{...m,look:toL(WAT,L),headK:TUNE.hk,roll:(m.roll??0)+TUNE.lean*ss(f,446,480),brow:max(m.brow??0,.5*bump(f,384,396,455,470),.85*bump(f,520,532,600,630)),cheek:.5*bump(f,390,410,470,500),lid:max(m.lid,k.blinkAt(n,1.0,4.45,6.6)),head:[0,0,-.09*bump(f,520,545,625,650)]},f)}})
tl.p.push({a:636,fade:14,place:WAT,pose:f=>{const t=at(636,f),m=let_.pose(min(t,3.9)),lean=TUNE.lean*(1-ss(t,1.25,2.1)),L=t<2.2?bent(bloom,wattle(f)).toArray():[5.3,.9,5.2];return say('p',{...m,look:toL(WAT,L),headK:TUNE.hk,roll:(m.roll??0)+lean,cheek:.6*bump(t,.9,1.3,3,3.5)},f)}})
// E: the walk to the sprig (A1p), "Oh look, a leaf!"
tl.p.push({a:766,fade:14,place:W0,pose:f=>{const m=walkP(w2,f);return say('p',{...m,look:f<868?[5.0,.85,3.6]:[HOME[0]-.12,HOME[1],HOME[2]],headK:.7,brow:.8*bump(f,870,882,925,940),lid:max(m.lid,k.blinkAt(at(766,f),.3,3.36,5.1))},f)}})
// F: picks the leaf (P3p-green), turns it over and back (P16p)
const pick=mv('P3p-green'),flip=mv('P16p')
const flipT=f=>clock(f,[[1034,.0],[1050,.45],[1096,.80],[1101,.96],[1129,1.81],[1160,2.45],[1172,2.84],[1202,3.81],[1240,4.4],[1262,5.0]])
tl.p.push({a:926,fade:26,place:PICK,pose:f=>{const m=pick.pose(at(932,f));return say('p',m,f)}})
const wide={sh:[-.02,0,.02]}
const hold=f=>{const m=flip.pose(flipT(f));return m}
const heldLook=[-.42,.72,.30]
tl.p.push({a:1031,fade:16,place:HELD,pose:f=>{const m=hold(f),toD=bump(f,1206,1214,1262,1270);return say('p',{...m,look:toD>.5?toL(HELD,wDozlo(f)):heldLook,headK:.55,head:[0,0,m.head[2]*.8],wL:{ab:.06}},f)}})
// G: give it a minute: they both wait (B4p)
const still=mv('B4p'),keep=()=>{const w=hold(1262).wR;return {...w,grip:{...w.grip,body:true}}}
tl.p.push({a:1268,fade:14,place:HELD,pose:f=>{const m=still.pose(clock(f,[[1268,.4],[1312,2.2]]));return say('p',{feet:k.stand('p',0,0,0),look:heldLook,headK:.6,wR:keep(),wL:{ab:.03},brow:m.brow,y:m.y,sq:m.sq,lid:m.lid},f)}})
// H: asks us (H5p), and really waits for the answer
const ask=mv('H5p'),askT=f=>clock(f,[[1308,0],[1344,1.2],[1377,2.3],[1410,2.42],[1478,4.2],[1497,4.75]])
tl.p.push({a:1312,fade:14,place:HELD,pose:f=>{const m=ask.pose(askT(f)),{yaw,feet,look,jaw,...r}=m,y=(m.yaw-.25)*.6+.10;return say('p',{...r,yaw:y,feet:k.stand('p',0,0,.10),look:camL(HELD,f),headK:.85,wR:keep()},f)}})
// I: behind me? over here? (H14p)
const tail=mv('H14p')
tl.p.push({a:1484,fade:14,place:HELD,pose:f=>{const t=at(1482,f),m=tail.pose(min(t,5.6)),e=ss(f,1612,1626),{wR,look,...r}=m;return say('p',{...r,look:e>0?camL(HELD,f):null,headK:.8*e,wR:keep(),cheek:.7*ss(f,1640,1665),happy:0,tail:m.tail+.22*sin(f*.42)*bump(f,1622,1636,1684,1705),lid:max(m.lid,k.blinkAt(at(1482,f),6.75)),brow:m.brow*(1-.5*ss(f,1690,1710))},f)}})
}
// ---------- the wattle's bend, from the approved pull and spring-back ----------
const aRel=t=>k.keys(t,[[0,-.22],[.7,-.22],[1.01,-.275],[1.28,-.25],[1.69,.21],[2.07,.095],[2.39,.143],[2.7,.119]])
function wattle(f){if(f<636){const t=clock(f,[[440,0],[545,3.5]]);return TUNE.bend*ss(t,2.04,2.86)}const t=at(636,f);return t<=1.28?TUNE.bend+(-aRel(t)-.22):-(aRel(t)-.119)*((TUNE.bend+.03)/.369)}
const GRAB=bloom.clone().add(V(.030,-.085,-.018))
// ---------- Dozlo ----------
{const hug=mv('P26d'),slow=mv('E10d'),wait=mv('B4d'),nod=mv('H12d')
const w1=k.walk({who:'d',path:[[4.55,1.75],[5.05,1.92],DWATCH],t0:s(262),step:.42,yaw0:60*rad,yaw1:52*rad}),w2=k.walk({who:'d',path:[DWATCH,[5.1,2.02],DEND],t0:s(768),step:.42,yaw0:52*rad,yaw1:34*rad,turn:1.35})
const stride=(w,f)=>{const t=s(f),m=R4.stride(k,w,t,.69);return m}
// ---- the small movement of a body that is standing: breath, weight going from foot to foot, loose arms that follow late, a hand that helps a line ----
// It is added on top of the approved poses, and it fades out while he walks (the approved walk has its own arm swing).
// [frame, value] pairs; every change starts and ends softly
const soft=(f,K)=>{if(f<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(f<=K[i][0])return lerp(K[i-1][1],K[i][1],ss(f,K[i-1][0],K[i][0]));return K[K.length-1][1]}
// weight: 1 = on his left foot, -1 = on his right
const WEIGHT=[[336,0],[372,.75],[452,.6],[486,-.7],[575,-.55],[612,.35],[676,.45],[712,-.7],[742,-.6],[768,0],[926,0],[958,.7],[1016,.6],[1050,-.45],[1136,-.6],[1172,-.5],[1206,.8],[1258,.65],[1296,-.4],[1490,-.65],[1512,-.6],[1548,.7],[1618,.55],[1656,-.55],[1713,-.4]]
const LEANIN=[[384,0],[404,.4],[470,.3],[500,0],[935,0],[972,.8],[1015,.9],[1060,.4],[1132,.6],[1176,.5],[1204,0],[1540,0],[1575,.5],[1625,.45],[1660,0]] // bends a little toward what she shows him
const TALK=[[388,0],[406,.42],[432,.34],[470,0],[1180,0],[1200,1],[1216,.82],[1230,1],[1246,.86],[1274,0]],TALK0=[[1124,0],[1142,1],[1156,.8],[1184,0],[1556,0],[1584,.5],[1612,.42],[1650,0]] // his right hand on "Give it a minute", his left on "Still green"; smaller ones when he notices something
const LOOKUP=[[386,0],[400,1],[440,.5],[480,0]]
const breathe=f=>sin(f/FPS*1.57),drift=(f,a,b,c)=>.6*sin(f/FPS*a+c)+.4*sin(f/FPS*b+c*2.3)
const body=f=>({w:soft(f,WEIGHT),l:soft(f,LEANIN)})
// the arms hang from the shoulders like two loose ropes: a damped swing, driven by the body, worked out once for every frame
const swingOf=(key,push)=>{const a=new Float32Array(LAST+2),n=4,h=1/FPS/n;let x=0,v=0,p=body(0)[key];for(let f=0;f<=LAST+1;f++){for(let i=0;i<n;i++){const q=body(f+i/n)[key];v+=(-30*x-4.6*v-(q-p)/h*push)*h;x+=v*h;p=q}a[f]=x}return f=>{const i=max(0,min(LAST,Math.floor(f)));return lerp(a[i],a[i+1],cl(f-i))}},swing=swingOf('w',1.5),swingF=swingOf('l',1.3)
// a hand from its joints: how far the upper arm is forward, how far the elbow bends, how far the arm is out (same arm as the approved walk)
const armTo=(q,up,el,out)=>{const b=up+el;return [q*(.76+out*1.05+.10*cos(b)),-1.83-.94*cos(up)-.787*cos(b),-.12+sin(up)+.82*sin(b)]}
const alive=(p,f,env=0)=>{const a=1-env,{w,l}=body(f),b=breathe(f),sw=swing(f),sf=swingF(f),up=soft(f,LOOKUP),add=(x,y)=>x.map((v,i)=>v+(y[i]??0)),o={...p}
 o.hip=add(p.hip??[0,0,0],[TUNE.shift*w,-.02*abs(w)*a+.012*b*a,.05*l]);o.hipR=add(p.hipR??[0,0,0],[.02*l,.05*w,-.035*w])
 o.chest=add(p.chest??[0,0,0],[.075*l-.016*b*a-.03*up,-.03*w+.015*drift(f,.5,.83,1)*a,.065*w])
 o.head=add(p.head??[0,0,0],[-.02*l+.012*breathe(f-9)*a+.012*drift(f,.61,.97,2)*a,.02*drift(f,.43,.71,.4)*a,-.045*soft(f-5,WEIGHT)+.014*drift(f,.37,.89,3)*a])
 for(const [q,n,t,c,r] of [[1,'L',TALK0,'curlL',.4],[-1,'R',TALK,'curlR',2.1]]){const g=soft(f,t),big=q<0?1:.62,late=soft(f-4,t),rest=armTo(q,-.04,.30,.50),d=drift(f,.53,.91,r),e=drift(f-7,.53,.91,r) // the forearm follows the upper arm late
  const U=-.04+a*((q>0?.03:.09)+.045*d+.9*sf)+.16*g*big,B=.30+a*((q>0?.20:.12)+.07*e+.03*b+.7*abs(sf)+.12*up)+.98*late*big,O=.50+a*(.015*b+.02*d)+q*.20*sw+.03*g
  const h=armTo(q,U,B,O),T0=p[n+'T']??[0,q*.85,0];o[n]=add(p[n]??st.D0[n],h.map((v,i)=>v-rest[i]));o[n+'T']=add(T0,[TUNE.wrist*late*big,q*(-.18*a+.05*e*a+.55*late*big),q*.10*sw])
  o[c]=(p[c]??.12)+a*(.12+.07*drift(f-10,.53,.91,r))+(q<0?-.08:-.05)*late}
 for(const [n,F] of [['earL',[408,1002,1262,1586]],['earR',[405,745,1168,1583]]])o[n]=(p[n]??0)+F.reduce((v,x)=>v+.42*bump(f,x,x+3,x+5,x+14),0)+.25*up
 return o}
window.S08_ALIVE={body,swing,swingF}
// A: the long hug (P26d) with the slow contented blink (E10d). The real trunk is thicker than the practice pole, so the palms sit wider on it.
const g=q=>({m:'open',c:[HUGX+q*.205,.70,hugD-.148],d:[q*.42,.18,.86],n:[-q*.80,0,.60],k:1,close:.55,pole:[q,-.5,-.15]})
tl.d.push({a:0,cut:true,place:HUG,pose:f=>{const m=hug.pose(clock(f,[[0,2.35],[90,4.0]])),e=slow.pose(clock(f,[[0,.3],[90,3.9]]));const r=sin(f/FPS*1.25-.6);return say('d',{...m,look:null,gripL:g(1),gripR:g(-1),lid:e.lid,brow:e.brow,wide:.55,hip:[m.hip[0]+.07*r,m.hip[1]+.015*breathe(f),m.hip[2]],hipR:[m.hipR[0],m.hipR[1],m.hipR[2]-.03*r],chest:[m.chest[0]-.03*bump(f,0,20,40,75)-.014*breathe(f),0,.045*r],head:[m.head[0]+.012*breathe(f-8),m.head[1]+.03*sin(f/FPS*1.25-1.2),m.head[2]+.035*sin(f/FPS*1.25-1.1)]},f)}})
tl.d.push({a:90,cut:true,place:W0,pose:f=>{const w=f<700?w1:w2,m=stride(w,f),L=f<700?(f<330?[7.2,1.0,3.2]:wDippa(f)):f<850?[3.7,.75,3.3]:wDippa(f),v=wait.pose((f-90)/FPS%6);return say('d',alive({...m,look:L,headK:.55,headEase:.45,lid:v.lid,wide:.15},f,w.at(s(f)).env),f)}})
// he stands and watches (B4d), looking where the scene needs him to look
const leafW=f=>f<1010?HOME:toW(PICK,[-.36,.72,.16])
tl.d.push({a:935,fade:10,place:place(DEND[0],DEND[1],34*rad),pose:f=>{const P=place(DEND[0],DEND[1],34*rad),m=wait.pose(clock(f,[[935,0],[1115,4.4],[1190,1.95],[1300,5.6],[1498,2.0],[1700,5.8]])),n=nod.pose(clock(f,[[1160,.4],[1205,2.2]]))
 const talk=f>=1130&&f<1172||f>=1186&&f<1270,L=f<1130?leafW(f):f<1172?leafW(f):f<1306?wDippa(f):f<1344?leafW(f):f<1420?wDippa(f):wDippa(f)
 return say('d',alive({...m,yaw:0,look:toL(P,L),headK:.62,headEase:.45,head:[f>1160&&f<1205?n.head[0]*.6:0,0,.05*bump(f,1500,1530,1690,1712)],wide:.30*ss(f,1300,1330)+.25*ss(f,1625,1660),brow:.4*bump(f,1186,1200,1240,1266)+.35*bump(f,1500,1520,1600,1640),lid:m.lid},f),f)}})}
// ---------- props, after both bodies are posed ----------
const checkM=mv('P21p-check',gp);checkM.root.children[0].visible=false // the practice bench: the log takes its place
const pick=mv('P3p-green'),flip=mv('P16p'),q1=new T.Quaternion(),q2=new T.Quaternion()
const handP=()=>k.dippaHold(-1).getWorldPosition(V())
// the approved wing solver, allowed to stretch to 1.15 instead of 1.09 because the real branch is a little farther than the practice one
const wingTo=(target,u)=>{const W=k.duck.userData.rig.wing[-1],s0=W.scale.x;Astra.wing(k,target.toArray(),u,-1,.89);const loc=p=>W.parent.worldToLocal(p.clone()).sub(W.position).length(),r=loc(target)/loc(handP());if(r>1)W.scale.multiplyScalar(1+u*(min(r,TUNE.max/1.09)-1));W.updateMatrixWorld(true)}
function props(f){const P=E.now.p,L=v=>V(...toL(P,v.toArray()))
 checkM.root.visible=f<234;if(f<234)checkM.after(max(.35,at(77,f)))
 // the wing finds the real branch, with the approved reach and release
 if(f>=384&&f<766){const u=f<636?k.ss(clock(f,[[440,0],[545,3.5]]),.62,1.54):1-k.ss(at(636,f),1.31,2.2),t=f<636?f:min(f,636+1.28*FPS);if(u>0)wingTo(L(bent(GRAB,wattle(t))),u)}
 // the leaf: on the sprig, in her wing, turning over
 const q0=q1.setFromAxisAngle(V(0,1,0),-P.yaw).multiply(restQ);leaf.visible=true
 if(f<930){leaf.matrixAutoUpdate=true;leaf.position.copy(L(V(...HOME)));leaf.quaternion.copy(q0)}
 else{const t=at(932,f),{S}=Astra.beat(t,k),contact=S(1.78,1.96),u=S(1.96,3.17),W=k.duck.userData.rig.wing[-1]
  if(f<1031+16){W.scale.setScalar(1+(W.scale.x-1)*k.bump(t,1.16,1.52,1.97,2.31));W.updateMatrixWorld(true)}
  const pos=V(...toL(P,HOME)).lerp(handP(),contact),qt=q0.clone().slerp(q2.setFromEuler(new T.Euler(.13,0,.58)),u)
  const h=ss(f,1031,1047);if(h>0){k.carry(leaf,'p',-1,'stem',{c:[0,-.02,0],d:[0,1,0],n:(b=>[sin(PI*b+(window.PHI??.9)),0,cos(PI*b+(window.PHI??.9))])(k.bump(flipT2(f),.96,1.81,2.84,3.81))});if(h<1){leaf.position.lerpVectors(pos,leaf.position.clone(),h);leaf.quaternion.copy(qt.slerp(leaf.quaternion.clone(),h))}}
  else{leaf.position.copy(pos);leaf.quaternion.copy(qt)}}
 leaf.updateMatrixWorld(true)}
const flipT2=f=>clock(f,[[1034,.0],[1050,.45],[1096,.80],[1101,.96],[1129,1.81],[1160,2.45],[1172,2.84],[1202,3.81],[1240,4.4],[1262,5.0]])
// ---------- one frame ----------
let shaded=false
const show=(f,custom)=>{const c=custom??camera(f);cam.position.set(...c.e);cam.lookAt(...c.t);cam.fov=c.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 WS.animateGarden(f);const a=wattle(f);WS.wattleTip.quaternion.copy(bendQ(a));WS.wattleTip.position.copy(tipParent.worldToLocal(bent(tipParent.localToWorld(tip0.clone()),a)));const q=WS.bee.position;q.x-=TUNE.bee;q.copy(bent(q,a)) // the bee has its breakfast on the far side of the bloom, clear of her cheek
 WS.trunk.visible=WS.garden.visible=true
 // the trees' shade never changes, so it is worked out once; the characters' own shadows are the soft ones on the ground
 if(!shaded){shaded=true;E.group.visible=false;R.shadowMap.needsUpdate=true;draw(0,false,WS.cfg.marks.mode,'honey',true,true);E.group.visible=true;R.shadowMap.autoUpdate=false}
 const eye=c.e,inB=f>=90&&f<234;free=custom;gp.visible=f>=90||!!free;E.gd.visible=!inB||!!free
 E.poseAt('d',f,eye);E.settle('d');E.poseAt('p',f,eye);props(f);E.settle('p')
 R.shadowMap.needsUpdate=false;draw(0,false,WS.cfg.marks.mode,'honey',true,true);return f}
return {E,show,camera,SHOTS,LAST,shotAt,wattle,places:{HUG,LOG,WAT,PICK},TUNE,GRAB,bent,handP}}
