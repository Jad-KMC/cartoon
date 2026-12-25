// The motion stage: both models on plain ground, one move at a time. See READY.md.
// World units: x right, y up, z toward the camera. Ground is y=0. Dippa is 1.19 tall, Dozlo 1.55. A yaw of 0 faces the camera.
// Every frame depends only on t, so frames can be made in any order.
window.MOVES=window.MOVES||[];window.defineMove=m=>{const i=MOVES.findIndex(x=>x.id===m.id);if(i<0)MOVES.push(m);else MOVES[i]=m}
window.makeStage=async(T,canvas,opt={})=>{
const {sin,cos,PI,abs,min,max,exp,sqrt,atan2,asin,hypot,floor}=Math,rad=PI/180
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),vec=p=>p.isVector3?p.clone():V(...p),lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>min(b,max(a,x))
const lin=(t,a,b)=>cl((t-a)/(b-a)),ss=(t,a,b)=>{t=lin(t,a,b);return t*t*(3-2*t)},bump=(t,a,b,c,d)=>ss(t,a,b)*(1-ss(t,c,d)),wrap=a=>atan2(sin(a),cos(a))
// settles past 1 and back, for landings and stops
const spring=(t,t0,len=.5)=>{const x=(t-t0)/len;return x<=0?0:1-exp(-4.2*x)*(cos(7*x)+.6*sin(7*x))}
// keys(t,[[time,value],...]) eases between values; a value may be a number or an array
const keys=(t,k)=>{if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<=k[i][0]){const u=ss(t,k[i-1][0],k[i][0]),a=k[i-1][1],b=k[i][1];return Array.isArray(a)?a.map((x,j)=>lerp(x,b[j],u)):lerp(a,b,u)}return k[k.length-1][1]}
const blinkAt=(t,...at)=>at.reduce((m,x)=>max(m,ss(t,x-.08,x-.01)*(1-ss(t,x+.05,x+.15))),0)
// a made-up murmur for a talking mouth, 0..1, silent outside [a,b]
const talk=(t,a,b,size=1)=>{if(t<a||t>b)return 0;const p=t-a,n=floor(p/.17),u=p/.17-n;return size*[.42,.75,.28,.9,.5,.2,.68,1,.38,.6,.85,.25][n%12]*sin(PI*u)**.7*(1-ss(t,b-.1,b))}

const R=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:!!opt.capture});R.setPixelRatio(opt.ratio??1)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(26,16/9,.05,60);scene.background=new T.Color(opt.bg??0xf6edd6);scene.fog=new T.Fog(opt.bg??0xf6edd6,9,22)
scene.add(new T.HemisphereLight(0xfff6e4,0xc9b98c,1.65));{const l=new T.DirectionalLight(0xffecca,1.7);l.position.set(-4,8,7);scene.add(l)}
{const g=new T.Mesh(new T.CircleGeometry(30,64),new T.MeshBasicMaterial({color:0xeadfbe}));g.rotation.x=-PI/2;scene.add(g)
 // marks every half unit, so a sliding foot is easy to see
 const p=[];for(let i=-24;i<=24;i++)for(let j=-10;j<=6;j++)p.push(i*.5,.003,j*.5);const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(p,3));scene.add(new T.Points(b,new T.PointsMaterial({color:0xc9b88c,size:.035})))}
const duck=await buildDippa(T,opt.art??ART,{jointed:true}),koala=await buildDozlo(T,{},{jointed:true})
const r=duck.userData.rig,S=1.1856/duck.userData.height,SZ=1.552/6.464,za=koala.userData.rig.arms,GROUND=koala.userData.rig.GROUND
duck.scale.setScalar(S);koala.scale.setScalar(SZ);scene.add(duck,koala);for(const g of [duck,koala])g.traverse(o=>{o.frustumCulled=false})
for(const g of [r.hip,r.head,r.tail,r.scarf,r.bag,r.crown,r.jaw,r.wing[1],r.wing[-1],r.legs[1].foot,r.legs[-1].foot])g.rotation.order='YXZ'
const headY=r.head.position.y,WING0={1:r.wing[1].position.clone(),[-1]:r.wing[-1].position.clone()},HELD={p:duck.userData.satchel.held.position.clone(),q:duck.userData.satchel.held.quaternion.clone()},bagHome=duck.userData.satchel.group.parent
const blob=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,6,64,64,63);g.addColorStop(0,'rgba(70,50,14,.5)');g.addColorStop(.55,'rgba(70,50,14,.24)');g.addColorStop(1,'rgba(70,50,14,0)');x.fillStyle=g;x.fillRect(0,0,128,128);const t=new T.CanvasTexture(c)
 return ()=>{const o=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));o.rotation.order='YXZ';o.rotation.x=-PI/2;o.renderOrder=6;scene.add(o);return o}})()
const shP=[blob(),blob(),blob()],shD=[blob(),blob(),blob()]
const lay=(o,x,y,z,w,h,yaw,a)=>{o.position.set(x,y+.008,z);o.scale.set(w,h,1);o.rotation.y=yaw;o.material.opacity=a;o.visible=a>.01}

// ---------- walking ----------
// walk({who:'p'|'d',path:[[x,z],...],t0,step,n?,yaw0?,yaw1?,face?}) plans planted footsteps. step = seconds per step.
// Returns {t0,t1,n,at(t)->{x,z,yaw,feet,env,ph,w}}. face: a fixed yaw, for sideways or backward steps.
const STR={p:.155,d:.20},HALF={p:.60*S,d:.56*SZ},TOE={p:20*rad,d:7*rad},BACK={p:0,d:-.24*SZ}
const walk=o=>{const who=o.who,pts=o.path.map(p=>V(p[0],0,p[1])),curve=pts.length>2?new T.CatmullRomCurve3(pts,false,'centripetal'):new T.LineCurve3(pts[0],pts[1]),D=curve.getLength(),n=o.n??max(2,Math.ceil(D/(o.stride??STR[who]))),dt=o.step??(who==='p'?.22:.40),t0=o.t0??0,t1=t0+n*dt,k=o.ease??.14
 const trap=u=>{u=cl(u);const a=1/(1-k);return u<k?a*u*u/(2*k):u>1-k?1-a*(1-u)**2/(2*k):a*(u-k/2)}
 const head=u=>{const d=curve.getTangentAt(cl(u,.001,.999));return atan2(d.x,d.z)},turn=o.turn??.45
 const y0=o.yaw0??head(0),y1=o.yaw1??head(1)
 const C=t=>curve.getPointAt(trap((t-t0)/(t1-t0)))
 const Y=t=>{if(o.face!=null)return o.face;const u=trap((t-t0)/(t1-t0));let y=y0+wrap(head(u)-y0)*ss(t,t0-.15,t0+turn);return y+wrap(y1-y)*ss(t,t1-turn,t1+.12)}
 const first=o.first??1,st=[];for(let i=0;i<=n;i++){const a=t0+i*dt-.02;st.push([i%2?-first:first,a,a+dt*.93,i>=n-1?t1+.2:t0+(i+1.55)*dt])}
 const lift=o.lift??(who==='p'?.40*S:.24*SZ)
 const feet=t=>{const out={};for(const s of [-1,1]){const at=q=>{const c=C(q),a=Y(q),w=s*HALF[who],b=BACK[who];return {x:c.x+w*cos(a)+b*sin(a),z:c.z-w*sin(a)+b*cos(a),a:a+s*TOE[who]}}
  let from=at(t0-1),to=from,u=1,over=0;for(const [q,a,b,w] of st){if(q!==s||t<a)continue;from=to;to=at(w);u=lin(t,a,b);over=o.over?.(to,s)??0}
  const e=u*u*(3-2*u),far=cl(hypot(to.x-from.x,to.z-from.z)/(who==='p'?.13:.12),.25,1)
  out[s]={x:lerp(from.x,to.x,e),z:lerp(from.z,to.z,e),y:u<1?(far*lift+over)*sin(PI*Math.pow(u,.85)):0,yaw:from.a+wrap(to.a-from.a)*e,pitch:u<1?far*(who==='p'?.62*sin(PI*cl(u*1.7))-.30*sin(PI*cl((u-.45)/.55)):.40*sin(PI*cl(u*1.6))-.26*sin(PI*cl((u-.4)/.6))):0,air:u<1}}return out}
 return {t0,t1,n,dt,first,prints:st.map(([s,a,b,w])=>({s,t:b,at:feet(b+.001)[s]})),at(t){const c=C(t),ph=(t-t0)/dt,env=ss(t,t0-.05,t0+.25)*(1-ss(t,t1-.2,t1+.12));return {x:c.x,z:c.z,yaw:Y(t),feet:feet(t),env,ph,w:env*sin(PI*ph)*-first}}}}
// body motion that belongs to a walk; spread it into a pose and override what the move needs
const waddle=(w,t,k=1)=>{const a=w.at(t),e=a.env*k;return {x:a.x,z:a.z,yaw:a.yaw+a.w*6*rad*k,feet:a.feet,sway:a.w*.15*k,roll:-a.w*8.5*rad*k,lean:e*6*rad,y:.10*e*abs(sin(PI*a.ph))-.05*e,wL:{ab:.05+e*(.24-.10*a.w),fwd:-e*.2*a.w},wR:{ab:.05+e*(.24+.10*a.w),fwd:e*.2*a.w},tail:a.w*.38*k}}
// arms swing from the shoulder: the elbow leads and stays soft, the forearm and wrist trail a beat behind
const swing=(s,a,drag,e)=>{const up=.50*a*e-.04,el=.30+e*(.24+.34*max(0,a)+.16*(drag-a)),q=up+el;return {hand:[s*(.76+.52+.30*cos(el)),-1.83-1.00*cos(up)*.90-.82*cos(q)*.93,-.12+1.00*sin(up)+.82*sin(q)],turn:[-.30*e*(drag-a)+.10*e*drag,s*(.85-.10*e),s*.05*e]}}
const amble=(w,t,k=1)=>{const a=w.at(t),e=a.env*k,c=cos(PI*a.ph),f=-w.first,g=cos(PI*(a.ph-.24))*f,l=cos(PI*(a.ph-.46))*f,A=swing(1,g,l,e*.8),B=swing(-1,-g,-l,e*.8);return {x:a.x,z:a.z,yaw:a.yaw,feet:a.feet,hip:[a.w*.085*k,.045*e*cos(2*PI*a.ph)-.02*e,0],hipR:[.03*e,.07*e*c*f,-.05*a.w*k],chest:[0,-.13*e*c*f,.05*a.w*k],headAdd:[.02*e*cos(2*PI*a.ph),0,.03*a.w*k],L:A.hand,R:B.hand,LT:A.turn,RT:B.turn,curlL:.22+.10*l*e,curlR:.22-.10*l*e,tail:.2*e*sin(2*PI*a.ph),tuft:.035*e*sin(2*PI*a.ph)}}
// both feet flat under a character standing at x,z facing yaw
const stand=(who,x,z,yaw,y=0)=>{const o={};for(const s of [-1,1]){const w=s*HALF[who],b=BACK[who];o[s]={x:x+w*cos(yaw)+b*sin(yaw),z:z-w*sin(yaw)+b*cos(yaw),y,yaw:yaw+s*TOE[who],pitch:0}}return o}

// ---------- grips ----------
// Found by searching for places where each kind of prop touches fingers and thumb without cutting into either.
// Written for the right hand (mirrored for the left), in hand or wing space. c = holding point, d = the way the prop runs from there
// (into the sheet, along the rod, or toward the eraser), n = the sheet's flat side, or the palm for rods.
const GRIP={d:{board:{c:[.188,-.308,-.119],d:[.535,.079,-.841],n:[.059,.990,.130],curl:.6,spread:.5},bark:{c:[.182,-.342,-.145],d:[.589,-.165,-.791],n:[.002,-.979,.205],curl:.3,spread:1},
  rod:{c:[-.069,-.152,-.277],d:[.863,-.351,.363],n:[0,0,-1],curl:.6,spread:.5},pencil:{c:[.280,-.406,-.118],d:[.510,.395,.764],n:[0,0,-1],curl:.2,spread:.5},stem:{c:[.217,-.335,-.146],d:[-.504,.143,-.852],n:[0,0,-1],curl:.6,spread:0},
  open:{c:[.02,-.36,-.08],d:[0,-1,0],n:[0,0,-1],curl:.12,spread:.2},point:{c:[.17,-.68,-.05],d:[0,-1,0],n:[0,0,-1],curls:[0,1.2,1.2,.9,.1],curl:.12,spread:0}},
 p:{board:{c:[-.357,-1.668,.243],d:[.419,-.827,.376],n:[.897,.440,-.032],close:.3,open:1},clasp:{c:[-.348,-1.365,.429],d:[.800,-.592,-.094],n:[.598,.777,.195],close:.7,open:1},pebble:{c:[-.327,-1.265,.577],d:[.596,.566,-.570],n:[1,0,0],close:.7,open:1},
  clasp2:{c:[-.410,-1.458,1.083],d:[.784,-.596,.173],n:[.598,.800,.046],close:.6,open:1},
  stem:{c:[-.520,-1.571,.287],d:[.635,-.722,.275],n:[1,0,0],close:.5,open:.5},open:{c:[-.42,-1.50,.45],d:[0,-1,0],n:[1,0,0],close:0,open:.25},tip:{c:[-.389,-1.583,.888],d:[0,-1,0],n:[1,0,0],close:0,open:0},
  point:{c:[-.42,-1.72,.70],d:[0,-1,0],n:[1,0,0],point:1,close:0,open:0}}}
const mir=(v,s)=>s<0?V(...v):V(-v[0],v[1],v[2])
const frame=(d,n)=>{d=d.clone().normalize();n=n.clone().addScaledVector(d,-n.dot(d)).normalize();return new T.Matrix4().makeBasis(d,n,d.clone().cross(n))}
// a rod can turn in the hand: n is then only a wish for where the palm looks, weighed against a straight wrist (fore = the forearm's direction)
const rollQ=(m,s,d,n,fore,w=.7)=>{d=d.clone().normalize();const q=gripQ(m,s,d,n??V(.3,.5,.8)),x=V(0,-1,0).applyQuaternion(q),y=fore.clone(),p=V(0,0,-1).applyQuaternion(q),f=v=>v.addScaledVector(d,-v.dot(d));f(x);f(y);f(p);let A=x.dot(y),B=x.clone().cross(y).dot(d);if(n){const h=f(n.clone().normalize());A+=w*p.dot(h);B+=w*p.clone().cross(h).dot(d)}return q.premultiply(new T.Quaternion().setFromAxisAngle(d,atan2(B,A)))}
const gripQ=(m,s,d,n)=>new T.Quaternion().setFromRotationMatrix(frame(d,n).multiply(frame(mir(m.d,s),mir(m.n,s)).transpose()))
const mountOf=(who,m)=>typeof m==='string'?GRIP[who][m]:m
// ---------- posing Dippa ----------
const q1=new T.Quaternion(),q2=new T.Quaternion(),E=new T.Euler(),aim=(from,to,inv)=>{const a=to.clone().sub(from).normalize().applyQuaternion(inv);return [atan2(a.x,a.z),-asin(cl(a.y,-1,1))]}
const P0={x:0,z:0,y:0,floor:0,hop:0,yaw:0,lean:0,roll:0,sway:0,sq:0,crouch:0,head:[0,0,0],look:null,headK:.75,gx:0,gy:0,jaw:0,lid:0,happy:0,brow:0,browTilt:0,cheek:0,tail:0,tailUp:0,wL:{},wR:{},crown:[0,0,0],bag:{},handL:{},handR:{},legsIn:0}
// p: this moment, a: .09 s ago, b: .16 s ago (for the parts that trail), camW: camera position
const poseDippa=(p,a,b,t,camW)=>{duck.position.set(0,0,0);const v=(p.y+p.hop/S-a.y-a.hop/S+(p.floor-a.floor)/S)/.09,dy=wrap(p.yaw-b.yaw),br=sin(t*2*PI/2.6),fw=V(sin(p.yaw),0,cos(p.yaw)),sd=V(cos(p.yaw),0,-sin(p.yaw))
 r.hip.position.set(p.x/S,0,p.z/S).addScaledVector(fw,-.50*sin(max(0,p.lean))*p.crouch).addScaledVector(sd,p.sway)
 r.hip.position.y=r.HIP+p.floor/S+p.hop/S+p.y-.52*p.crouch+.012*br
 const sq=p.sq+.006*br;r.hip.rotation.set(p.lean+.012*br,p.yaw,p.roll);r.hip.scale.set(1-sq*.55,1+sq,1-sq*.55);duck.updateMatrixWorld(true)
 const F=p.feet??stand('p',p.x,p.z,p.yaw,p.floor)
 for(const s of [-1,1]){const q=F[s],L=r.legs[s];L.foot.position.set(q.x/S,q.y/S+p.hop/S*.92,q.z/S);L.foot.rotation.set(q.pitch+(p.hop>0?.55*cl(p.hop/S/.3):0),q.yaw,0);L.foot.updateMatrix()
  const A=V(0,.15,.035).applyMatrix4(L.foot.matrix),H=V(s*.50,.02,-.05).applyQuaternion(r.hip.quaternion).add(r.hip.position),D=A.clone().sub(H),n=D.length(),bend=sqrt(max(0,.72*.72-n*n/4)),k=V(sin(q.yaw),0,cos(q.yaw));k.addScaledVector(D,-k.dot(D)/(n*n)).normalize();L.fit(H,H.clone().lerp(A,.52).addScaledVector(k,bend*.9),A)}
 // eyes go straight to p.look; the head follows where the eyes were .12 s ago
 const hw=r.hip.getWorldQuaternion(q1).clone().invert(),hp=r.head.getWorldPosition(V()).add(V(0,.17,0));let hy=p.head[1],hx=p.head[0],gx=p.gx,gy=p.gy
 if(p.look){const e=aim(hp,vec(p.look),hw),h=p.headEase?p.headEase(L=>aim(hp,vec(L),hw)):aim(hp,vec(a.look??p.look),hw);hy=cl(p.head[1]+h[0]*p.headK,-1.2,1.2);hx=cl(p.head[0]+h[1]*.65*p.headK/.75,-.8,.6);gx=cl(p.gx+wrap(e[0]-hy)/.42,-1,1);gy=cl(p.gy+(e[1]-hx)/.5,-1,1)}
 r.head.rotation.set(hx-.025*cl(v,-6,6),hy,-p.roll*.75+p.head[2]);r.head.position.y=headY-cl(v*.03,-.09,.09)
 r.crown.rotation.set(cl(-v*.05,-.35,.35)+.02*sin(t*3)+p.crown[0],p.crown[1],cl(dy*.8,-.4,.4)-.4*p.head[2]+p.crown[2])
 r.tail.rotation.set(cl(v*.05,-.4,.4)+p.tailUp,p.tail,-dy*.5);r.scarf.rotation.set(cl(v*.07,-.5,.5),cl(-dy,-.5,.5),.05*sin(t*2.1)+p.sway*.6)
 const sat=duck.userData.satchel;sat.held.position.copy(HELD.p);sat.held.quaternion.copy(HELD.q);if(sat.group.parent!==bagHome)bagHome.add(sat.group);
 // bag.at = a world point for the middle of the bag once it is off, bag.yaw = which way it faces; bag.k = how far it has gone from her hands to there
 if(p.bag.at){const k=p.bag.k??1;sat.held.position.lerp(r.hip.worldToLocal(vec(p.bag.at)),k);sat.held.quaternion.slerp(r.hip.getWorldQuaternion(new T.Quaternion()).invert().multiply(new T.Quaternion().setFromEuler(new T.Euler(0,p.bag.yaw??p.yaw,0))),k)}
 Object.assign(sat,{slide:0,lift:0,grip:0,open:0,off:0,reach:0,held:sat.held,ground:0,hands:true,free:false},{slide:57*p.crouch,lift:.40*p.crouch},p.bag);r.bag.rotation.set(p.lean*-.45+cl(-v*.02,-.1,.1)+(p.bag.swing??0),0,-p.roll*.8+(p.bag.tilt??0));if(p.bag.free!==true)sat.group.visible=p.bag.hide?false:true
 for(const [s,h,w] of [[1,p.handL,p.wL],[-1,p.handR,p.wR]]){const g=w.grip,m=g&&mountOf('p',g.m),c=g?(g.close??g.k??1):0;Object.assign(duck.userData.hands[s],{open:0,close:0,point:0,bend:0,reach:0},g?{open:m.open*c,close:m.close*c,point:(m.point??0)*c}:null,h)}
 // wings: ab = out to the side, fwd = forward, tw = twist (radians). reach = a world point for the wing tip, k = how much
 for(const [s,w] of [[1,p.wL],[-1,p.wR]]){const W=r.wing[s];W.quaternion.setFromEuler(E.set(-(w.fwd??0),(w.tw??0)*s,s*((w.ab??.05)+.02*br*.5+cl(-v*.06,-.05,.55)),'YXZ'));W.scale.setScalar(1)
  // sh=[out,up,forward] (world units): the shoulder slides with a raised wing, so its root stays inside the body and it needn't stretch
  W.position.copy(WING0[s]);if(w.sh){const q=w.grip?.k??1;W.position.add(V(w.sh[0]*s,w.sh[1],w.sh[2]).multiplyScalar(q/S))}
  // what reaches is the point between the thumb feather and the wing tips (or the very tip, with tip:true). The wing then turns about its own length
  // so its broad side faces `face` (body space), never its thin edge.
  if(w.reach&&(w.k??1)>0){const k=w.k??1,Q=W.quaternion.clone(),rest=r.wingRest[s];let pt;if(w.tip)pt=rest.clone().multiplyScalar(.95);else{duck.userData.setFace(camW,{});duck.updateMatrixWorld(true);pt=W.worldToLocal(duck.userData.hands[s].hold.getWorldPosition(V()))}
   const u=r.hip.worldToLocal(vec(w.reach)).sub(W.position),n=u.length();u.normalize();q2.setFromUnitVectors(pt.clone().normalize(),u)
   const flat=x=>x.addScaledVector(u,-x.dot(u)).normalize(),nb=flat(V(s,.08,.1).applyQuaternion(q2)),to=flat(vec(w.face??[s*.15,.35,1])),phi=atan2(nb.clone().cross(to).dot(u),nb.dot(to))+(w.spin??0);q2.premultiply(new T.Quaternion().setFromAxisAngle(u,phi*(w.roll??.8)))
   kit.reach[s]=n/pt.length();W.quaternion.copy(Q).slerp(q2,k);W.scale.setScalar(lerp(1,cl(kit.reach[s],.85,w.max??1.35),k))}}
 r.jaw.rotation.x=.8*p.jaw
 duck.updateMatrixWorld(true);duck.userData.setFace(camW,{gx,gy,lid:p.happy>.5?0:p.lid>.5?(p.lid>.85?1:.6):p.lid>.12?.32:p.lid,happy:p.happy,brow:p.brow,browTilt:p.browTilt,cheek:p.cheek});duck.updateMatrixWorld(true)
 // w.grip={m:mount,c:world point,inside:[..] way the inside of the wing faces (world),k}: the wing turns about its shoulder until the holding point is there
 for(const [s,w] of [[1,p.wL],[-1,p.wR]])if(w.grip&&(w.grip.k??1)>0){const g=w.grip,k=g.k??1,m=mountOf('p',g.m),W=r.wing[s],Pq=W.parent.getWorldQuaternion(new T.Quaternion()).invert(),gc=typeof g.c==='function'?g.c():g.c,gb=g.body?x=>V(x[0]/S,x[1]/S-r.HIP,x[2]/S):0,b=(gb?gb(gc):W.parent.worldToLocal(vec(gc))).sub(W.position),a=mir(m.c,s),u=b.clone().normalize(),q=new T.Quaternion().setFromUnitVectors(a.clone().normalize(),u)
  let A=0,B=0;for(const [l,to] of [[V(-s,0,0),g.inside??(g.n?null:[-s,0,0])],[mir(m.n,s),g.n],[mir(m.d,s),g.d]])if(to){const x=l.applyQuaternion(q),y=vec(to).normalize();if(!g.body)y.applyQuaternion(Pq);x.addScaledVector(u,-x.dot(u));y.addScaledVector(u,-y.dot(u));A+=x.dot(y);B+=x.clone().cross(y).dot(u)}const phi=atan2(B,A);q.premultiply(new T.Quaternion().setFromAxisAngle(u,phi));kit.reach[s]=b.length()/a.length()
  W.quaternion.slerp(q,k);W.scale.setScalar(lerp(W.scale.x,cl(kit.reach[s],.80,g.max??1.14),k));W.updateMatrixWorld(true)}
 const up=p.hop/.35;lay(shP[0],r.hip.position.x*S+fw.x*.15*sin(p.lean),p.floor,r.hip.position.z*S+fw.z*.15*sin(p.lean),.62,.52,p.yaw,(p.shadow??1)*.95*(1-cl(up)*.55));[-1,1].forEach((s,i)=>{const q=F[s];lay(shP[1+i],q.x+.06*sin(q.yaw),p.floor,q.z+.06*cos(q.yaw),.26,.30,q.yaw,(p.shadow??1)*.9*(1-cl((q.y-p.floor+p.hop)/.12)))})}

// ---------- posing Dozlo ----------
// hands L and R are in his chest's space, in his own units (origin = middle of the skull, +x = his left). reachL / reachR = a world point for where thumb and finger meet.
const D0={x:0,z:0,y:0,yaw:0,hip:[0,0,0],hipR:[0,0,0],chest:[0,0,0],head:[0,0,0],headAdd:[0,0,0],look:null,headK:.75,tuft:0,tail:0,L:[1.62,-3.22,-.24],R:[-1.62,-3.22,-.24],LP:[.40,-.2,-1],RP:[-.40,-.2,-1],LT:[0,.85,0],RT:[0,-.85,0],curlL:.12,curlR:.12,spread:0,KL:[.12,0,1],KR:[-.12,0,1],gx:0,gy:0,lid:0,happy:0,brow:0,tilt:0,open:0,wide:0,reachL:null,reachR:null,gripL:null,gripR:null,curlsL:null,curlsR:null,kL:1,kR:1,earL:0,earR:0,nose:0}
// ears: earL / earR 1 = lifted, -1 = drooped
const ears=[];koala.traverse(o=>{if(o.type==='Group'&&o.children.length>2&&abs(abs(o.rotation.y)-32*rad)<1e-6&&abs(o.position.x)>1)ears.push({o,s:Math.sign(o.position.x),y:o.position.y,x:o.position.x})});if(ears.length!==2)console.error('ears not found',ears.length)
// one eye at a time (lidL / lidR override lid), and a nose twitch. The eyes redraw through their own painted textures.
const eyesOf=root=>{const e=[];root.traverse(o=>{const d=o.material?.map?.userData?.draw;if(d)e.push(d)});return e},eyeD=eyesOf(koala),eyeP=eyesOf(duck);if(eyeD.length!==2||eyeP.length!==2)console.error('eyes not found',eyeD.length,eyeP.length)
const noseBits=(()=>{koala.updateMatrixWorld(true);const h=new T.Raycaster(V(0,1.05,3),V(0,0,-1)).intersectObject(koala,true)[0]?.object,g=h?.parent.children??[],i=g.indexOf(h),b=[h];for(const j of [i+1,i-1]){const q=g[j]?.geometry;if(!q)continue;q.computeBoundingSphere();h.geometry.computeBoundingSphere();if(q.boundingSphere.center.distanceTo(h.geometry.boundingSphere.center)<.12&&abs(q.boundingSphere.radius-h.geometry.boundingSphere.radius)<.12)b.push(g[j])}return b.filter(Boolean)})();noseBits.forEach(o=>o.geometry.computeBoundingSphere())
const twitch=k=>noseBits.forEach(o=>{const c=o.geometry.boundingSphere.center;o.scale.set(1+.05*k,1-.07*k,1);o.position.set(-c.x*.05*k,c.y*.07*k+.05*k,0)})
const gripOf=s=>{const p=za[s].H.children[0].geometry.attributes.position,g=i=>V(p.getX(i),p.getY(i),p.getZ(i));return za[s].H.localToWorld(g(874).lerp(g(2569),.5))}
// from one hand turn to another: the roll about the forearm always goes the same way round, so it can't flip halfway
const turnTo=(from,to,k,s)=>{const q=from.clone().invert().multiply(to);let f=wrap(2*atan2(q.y,q.w));const Y=V(0,1,0),sw=q.multiply(new T.Quaternion().setFromAxisAngle(Y,-f));if(sw.w<0)sw.set(-sw.x,-sw.y,-sw.z,-sw.w);if(f*s>2.2)f-=2*PI*s;return from.clone().multiply(new T.Quaternion().slerp(sw,k)).multiply(new T.Quaternion().setFromAxisAngle(Y,f*k))}
const poseDozlo=(p,a,b,t,camW)=>{koala.position.set(p.x,p.y,p.z);koala.rotation.y=p.yaw;koala.updateMatrixWorld(true)
 const o={...p,breath:sin(t*1.57),head:p.head.map((x,i)=>x+p.headAdd[i]),L:[...p.L],R:[...p.R]},F=p.feet??stand('d',p.x,p.z,p.yaw,p.y)
 for(const [s,n] of [[1,'FL'],[-1,'FR']]){const q=F[s],l=koala.worldToLocal(V(q.x,q.y,q.z));o[n]=[l.x,l.y,l.z,q.pitch];koala.userData.rig.legs[s].yaw=wrap(q.yaw-p.yaw)}
 if(p.look){dozloApply(koala,o);koala.updateMatrixWorld(true);const G=koala.userData.rig.head,hp=G.getWorldPosition(V()).add(V(0,.05,0)),inv=G.parent.getWorldQuaternion(q1).clone().invert(),e=aim(hp,vec(p.look),inv),h=p.headEase?p.headEase(L=>aim(hp,vec(L),inv)):aim(hp,vec(a.look??p.look),inv),hy=cl(o.head[1]+h[0]*p.headK,-1.1,1.1),hx=cl(o.head[0]+h[1]*.65*p.headK/.75,-.5,.6);o.head=[hx,hy,o.head[2]];o.gx=cl(p.gx+wrap(e[0]-hy)/.42,-1,1);o.gy=-cl((e[1]-hx)/.5,-1,1)+p.gy}
 for(const e of ears){const k=e.s>0?p.earL:p.earR;e.o.position.y=e.y+.20*k;e.o.position.x=e.x-e.s*.06*max(0,k);e.o.rotation.z=e.s*.20*k}
 dozloApply(koala,o);koala.updateMatrixWorld(true)
 for(const [s,n,w,k] of [[1,'L',p.reachL,p.kL],[-1,'R',p.reachR,p.kR]])if(w&&k>0){const cj=za[s].H.parent,goal=cj.worldToLocal(vec(w)),g=goal.clone().add(V(0,.3,-.4)),rest=[...o[n]];for(let i=0;i<8;i++){o[n]=g.toArray();dozloApply(koala,o);koala.updateMatrixWorld(true);g.add(goal.clone().sub(cj.worldToLocal(gripOf(s))).multiplyScalar(.65))}
  o[n]=rest.map((x,i)=>lerp(x,g.getComponent(i),k));dozloApply(koala,o);koala.updateMatrixWorld(true)}
 // a wing grip may also use body:true, then c and the directions move with her body, in stage units as if she stood at the origin
 // gripL / gripR={m:mount,c:world point,d:world way the prop runs,n:world flat side or palm,k,close}: wrist and fingers are both solved, so the prop sits in the hand
 for(const [s,n,w,tn,pn] of [[1,'L',p.gripL,'LT','LP'],[-1,'R',p.gripR,'RT','RP']]){za[s].curls=p['curls'+n]??null;if(!w||(w.k??1)<=0)continue;const k=w.k??1,c=w.close??k,m=mountOf('d',w.m),H=za[s].H,cj=H.parent,cq=cj.getWorldQuaternion(new T.Quaternion()),ci=cq.clone().invert(),free=w.free??['rod','pencil','stem'].includes(w.m),c0=cj.worldToLocal(vec(w.c));let Q=ci.clone().multiply(gripQ(m,s,vec(w.d),vec(w.n??[0,0,-1])));const rest=V(...o[n]),t0=new T.Quaternion().setFromEuler(E.set(...o[tn],'YXZ')),pole=w.pole??[s*.9,-.58,-.32]
  o[pn]=o[pn].map((x,i)=>lerp(x,pole[i],k))
  if(free){const keep=o[n];for(let i=0;i<3;i++){o[n]=c0.clone().sub(mir(m.c,s).applyQuaternion(Q)).toArray();dozloApply(koala,o);Q=ci.clone().multiply(rollQ(m,s,vec(w.d),w.n?vec(w.n):null,za[s].end.t.clone().applyQuaternion(cq),w.w))}o[n]=keep}
  const goal=c0.clone().sub(mir(m.c,s).applyQuaternion(Q));o[n]=rest.lerp(goal,k).toArray();o['curl'+n]=lerp(o['curl'+n],m.curl,c);o.spread=max(o.spread,lerp(o.spread,m.spread,c));if(m.curls)za[s].curls=m.curls.map((x,i)=>i<4?lerp(o['curl'+n],x,c):x*c)
  dozloApply(koala,o);const base=H.quaternion.clone().multiply(new T.Quaternion().setFromEuler(E.set(...o[tn],'YXZ')).invert()),e=new T.Euler().setFromQuaternion(turnTo(t0,base.invert().multiply(Q),k,s),'YXZ');o[tn]=[e.x,e.y,e.z];dozloApply(koala,o);koala.updateMatrixWorld(true)
  const A=za[s];kit.wrist[s]=Math.acos(cl(V(0,-1,0).applyQuaternion(H.quaternion).dot(A.end.t.clone().normalize()),-1,1))/rad;kit.miss[s]=k>.99?H.localToWorld(mir(m.c,s)).distanceTo(vec(w.c)):0}
 twitch(p.nose);if(p.lidL!=null)eyeD[1](o.gx,o.gy,p.lidL,0);if(p.lidR!=null)eyeD[0](o.gx,o.gy,p.lidR,0)
 lay(shD[0],p.x,p.y,p.z,.95,.76,p.yaw,(p.shadow??1)*.95);[-1,1].forEach((s,i)=>{const q=F[s];lay(shD[1+i],q.x,p.y,q.z+.02,.32,.40,q.yaw,(p.shadow??1)*.95*(1-cl((q.y-p.y)/.12)))})}

// ---------- the kit every move gets ----------
const kit={reach:{},wrist:{},miss:{},GRIP,T,V,rad,scene,cam,duck,koala,S,SZ,lerp,cl,lin,ss,bump,wrap,spring,keys,blinkAt,talk,walk,waddle,amble,stand,
 mesh(geo,color,parent,x=0,y=0,z=0){const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:1}));m.position.set(x,y,z);parent?.add(m);m.frustumCulled=false;return m},
 // world positions, valid once that character is posed (in after(), or in a pose given as a function)
 dippaTip:s=>r.wing[s].localToWorld(r.wingRest[s].clone().multiplyScalar(.95)), // s: 1 = her left wing, -1 = her right
 dippaBill:(f=0)=>r.head.localToWorld(V(0,.67,2.61+f)),dippaHead:()=>r.head.getWorldPosition(V()).add(V(0,.17,0)),
 dozloGrip:gripOf,dozloHead:()=>koala.userData.rig.head.getWorldPosition(V()),
 dozloCrown:()=>koala.userData.rig.head.localToWorld(V(0,2.40,.25)),dippaCrown:()=>r.head.localToWorld(V(0,2.90,.1)),dippaHold:s=>duck.userData.hands[s].hold,
 mountAt:(who,s,m)=>(who==='p'?r.wing[s]:za[s].H).localToWorld(mir(mountOf(who,m).c,s)),
 // put a prop in a hand: at = {c,d,n} in the prop's own space, matched to the grip's holding point, run and flat side; turn = radians about the flat side
 carry(o,who,s,m,at={},turn=0){m=mountOf(who,m);const G=who==='p'?r.wing[s]:za[s].H,q=G.getWorldQuaternion(new T.Quaternion()),d=mir(m.d,s).applyQuaternion(q),n=at.up?vec(at.up):mir(m.n,s).applyQuaternion(q),c=G.localToWorld(mir(m.c,s)),R=frame(d,n);if(turn)R.multiply(new T.Matrix4().makeRotationY(turn));o.quaternion.setFromRotationMatrix(R.multiply(frame(vec(at.d??[0,1,0]),vec(at.n??[0,0,1])).transpose()));o.position.copy(c).sub(vec(at.c??[0,0,0]).multiply(o.scale).applyQuaternion(o.quaternion));o.updateMatrixWorld(true);return o}}
Object.assign(kit,window.stageProps?.(kit)??{})
let now=null,bits=null,root=null
const full=(base,p)=>p?{...base,...p}:null
const open=m=>{if(root){scene.remove(root);root.traverse(o=>{o.geometry?.dispose();for(const q of [o.material].flat())q?.dispose?.()})}root=new T.Group();scene.add(root);kit.root=root;kit.renderer=R;now=m;bits=m.setup?.(kit)??{}}
// view: {yaw,pitch,zoom} turns the camera around the move's own camera target
kit.now={};
const draw=(m,t,view)=>{if(now!==m)open(m);const {T:_,...k}=kit,A=m.pose(t,kit,bits),B=m.pose(t-.09,kit,bits),C=m.pose(t-.16,kit,bits),H=m.pose(t-.12,kit,bits)
 const c=typeof m.cam==='function'?m.cam(t,kit,bits):m.cam??{},at=vec(c.t??[0,.62,0]),e=vec(c.e??[0,1.0,4.6]).sub(at);if(view){e.applyAxisAngle(V(0,1,0),(view.yaw??0)*rad);const ax=V(e.z,0,-e.x).normalize();e.applyAxisAngle(ax,-(view.pitch??0)*rad).divideScalar(view.zoom??1)}
 cam.position.copy(at).add(e);cam.position.y=max(.06,cam.position.y);cam.fov=(c.fov??26)*(cam.aspect<1.3?min(2,1.3/cam.aspect):1);cam.updateProjectionMatrix();cam.lookAt(at);cam.updateMatrixWorld(true)
 koala.visible=!!A.d;duck.visible=!!A.p;for(const s of shD)s.visible=!!A.d;for(const s of shP)s.visible=!!A.p
 const res=(x,n)=>full(n,typeof x==='function'?x():x),eye=cam.position
 if(kit.dry){kit.now={d:A.d&&res(A.d,D0),p:A.p&&res(A.p,P0)};return}
 // headEase (seconds): the head glides to a new look instead of jumping there; the eyes still go first
 const glide=(x,key,n)=>{const T0=x.headEase;if(!T0||typeof T0==='function')return x;const L=[];let W=0;const dT=T0/12,j0=Math.floor((t-.04)/dT);for(let i=0;i<=12;i++){const w=sin(PI*cl((t-.04-(j0-i)*dT)/T0,0,1));if(w<1e-6)continue;const q=res(m.pose((j0-i)*dT,kit,bits)[key],n);L.push([q.look??x.look,w]);W+=w}return {...x,headEase:f=>{let a=0,b=0;for(const [q,w] of L){const h=f(q);a+=h[0]*w;b+=h[1]*w}return [a/W,b/W]}}}
 const doD=()=>{if(A.d){const a=glide(res(A.d,D0),'d',D0),h=res(H.d,D0);kit.now.d=a;poseDozlo(a,{...h},a,t,eye)}},doP=()=>{if(A.p){const a=glide(res(A.p,P0),'p',P0),b=res(B.p,P0),q=res(C.p,P0),h=res(H.p,P0);kit.now.p=a;poseDippa(a,{...b,look:h.look},q,t,eye)}}
 if(typeof A.d==='function'){doP();doD()}else{doD();doP()}
 m.after?.(t,kit,bits,A);scene.updateMatrixWorld(true);R.render(scene,cam)}
return {draw,kit,renderer:R,size(w,h){R.setSize(w,h,false);cam.aspect=w/h}}}
