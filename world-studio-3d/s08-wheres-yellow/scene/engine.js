// Plays the approved 3D moves (motion-3d) inside World Studio.
// A move is written for a character standing at the origin of a flat stage. A "place" puts that small stage somewhere in the real world:
// {x,z,yaw,y0}. The character is posed at the origin by the approved code, its feet are set on the real ground, and then the whole stage is moved to its place.
// Every frame depends only on its number, so frames can be shown in any order.
window.makeEngine=async(WS,opt={})=>{
const {T,world,cam,R,terrain}=WS,{sin,cos,PI,min,max,atan2,floor,abs}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),lerp=(a,b,u)=>a+(b-a)*u,cl=(x,a=0,b=1)=>min(b,max(a,x)),ss=(t,a,b)=>{t=cl((t-a)/(b-a));return t*t*(3-2*t)},wrap=a=>atan2(sin(a),cos(a))
const FPS=30,group=new T.Group(),gp=new T.Group(),gd=new T.Group();group.add(gp,gd);world.add(group);const G={p:gp,d:gd}
for(const g of [gp,gd])g.matrixAutoUpdate=false
// ---------- places ----------
const place=(x=0,z=0,yaw=0,y0)=>({x,z,yaw,y0:y0??terrain(x,z)})
const out=(P,x,z)=>[P.x+x*cos(P.yaw)+z*sin(P.yaw),P.z-x*sin(P.yaw)+z*cos(P.yaw)] // stage to world
const into=(P,X,Z)=>{const a=X-P.x,b=Z-P.z;return [a*cos(P.yaw)-b*sin(P.yaw),a*sin(P.yaw)+b*cos(P.yaw)]}
const toW=(P,p)=>{const [x,z]=out(P,p[0],p[2]);return [x,p[1]+P.y0,z]},toL=(P,p)=>{const [x,z]=into(P,p[0],p[2]);return [x,p[1]-P.y0,z]}
const dirL=(P,p)=>{const c=cos(P.yaw),s=sin(P.yaw);return [p[0]*c-p[2]*s,p[1],p[0]*s+p[2]*c]}
const height=(P,x,z)=>{const [X,Z]=out(P,x,z);return terrain(X,Z)-P.y0}
const now={p:place(),d:place()}
const matrix=P=>new T.Matrix4().makeRotationY(P.yaw).setPosition(P.x,P.y0,P.z)
// a soft shadow, laid on the real ground
const lay=(o,x,y,z,w,h,yaw,a)=>{const P=now[o.parent===gp?'p':'d'],q=o.geometry.attributes.position,c=cos(yaw),s=sin(yaw);if(o.rotation.x){o.rotation.set(0,0,0);o.position.set(0,0,0);o.scale.set(1,1,1)}
 for(let j=0;j<=10;j++)for(let i=0;i<=10;i++){const u=(i/10-.5)*w,v=(j/10-.5)*h,X=x+u*c+v*s,Z=z-u*s+v*c;q.setXYZ(j*11+i,X,height(P,X,Z)+.012,Z)}q.needsUpdate=true;o.material.opacity=a;o.visible=a>.01}
const st=await makeStage(T,null,{art:ART,host:{R,cam,group,gp,gd,lay}}),k=st.kit
// ---------- approved moves ----------
const loaded={},shelf=new T.Group()
// mv('A1p') = the move's pose function with its own setup. Its stand-in props go on a shelf that is never drawn, unless a parent is given.
const mv=(id,parent)=>{const m=MOVES.find(m=>m.id===id);if(!m)throw Error('no move '+id);if(loaded[id])return loaded[id];const root=new T.Group();(parent??shelf).add(root);const keep=k.root;k.root=root;const b=m.setup?.(k)??{};k.root=keep;const who=m.who?.length===1?m.who:id.split('-')[0].slice(-1)
 return loaded[id]={m,root,b,pose:(t,bits)=>m.pose(t,k,bits??b)[who],after:t=>{const keep=k.root;k.root=root;m.after?.(t,k,b,m.pose(t,k,b));k.root=keep}}}
// ---------- mixing two poses (only used where both are close to a plain stand) ----------
const isN=x=>typeof x==='number',isA=Array.isArray
const mixV=(a,b,u)=>a===undefined?b:b===undefined?a:isN(a)&&isN(b)?lerp(a,b,u):isA(a)&&isA(b)&&a.length===b.length?a.map((x,i)=>mixV(x,b[i],u)):u<.5?a:b
const wing=(a={},b={},u)=>{const o={};for(const q of new Set([...Object.keys(a),...Object.keys(b)])){if(q==='grip'||q==='k'||q==='reach')continue;const d=q==='ab'?.05:0;o[q]=q==='sh'?mixV(a.sh??[0,0,0],b.sh??[0,0,0],u):isN(a[q]??b[q])?lerp(a[q]??d,b[q]??d,u):b[q]??a[q]}
 if(a.reach||b.reach){o.reach=a.reach&&b.reach?mixV(a.reach,b.reach,u):a.reach??b.reach;o.k=lerp(a.reach?a.k??1:0,b.reach?b.k??1:b.grip?a.k??1:0,u);for(const q of ['max','face','roll','tip'])o[q]=(b.reach?b:a)[q]}
 if(a.grip||b.grip){const A=a.grip,B=b.grip,g=B??A;o.grip={...g,k:lerp(A?A.k??1:0,B?B.k??1:0,u),close:lerp(A?A.close??A.k??1:0,B?B.close??B.k??1:0,u)};if(A&&B&&isA(A.c)&&isA(B.c))o.grip.c=mixV(A.c,B.c,u)}return o}
const blend=(who,a,b,u)=>{const D=who==='p'?st.P0:st.D0,o={};for(const q of new Set([...Object.keys(a),...Object.keys(b)])){const x=a[q],y=b[q],d=D[q]
  if(q==='yaw')o.yaw=(x??0)+wrap((y??0)-(x??0))*u
  else if(q==='feet')continue
  else if(q==='wL'||q==='wR')o[q]=wing(x,y,u)
  else if(q==='gripL'||q==='gripR'){const g=y??x;o[q]=g?{...g,k:lerp(x?x.k??1:0,y?y.k??1:0,u),close:lerp(x?x.close??x.k??1:0,y?y.close??y.k??1:0,u)}:null}
  else if(q==='handL'||q==='handR'||q==='bag'){const own=(p,v)=>{const g=q==='bag'?null:p[q==='handL'?'wL':'wR']?.grip,m=g&&(typeof g.m==='string'?k.GRIP[g.m]??k.GRIP.p?.[g.m]:g.m),c=g?g.close??g.k??1:0;return m?{open:(m.open??0)*c,close:(m.close??0)*c,point:(m.point??0)*c,...v}:v??{}},A=own(a,x),B=own(b,y);o[q]={};for(const r of new Set([...Object.keys(A),...Object.keys(B)]))o[q][r]=isN(A[r]??B[r])?lerp(A[r]??0,B[r]??0,u):B[r]??A[r]}
  else if(q==='look')o.look=x&&y?mixV(x,y,u):y??x
  else o[q]=mixV(x===undefined?d:x,y===undefined?d:y,u)}
 // feet: from one stand to another in small steps, never a slide
 const F=(p)=>p.feet??k.stand(who,p.x??0,p.z??0,p.yaw??0,0),A=F(a),B=F(b);o.feet={};for(const [i,s] of [[0,1],[1,-1]]){const v=ss(u,i*.42,i*.42+.55),f=A[s],g=B[s],far=cl((Math.hypot(f.x-g.x,f.z-g.z)+abs(wrap(f.yaw-g.yaw))*.10)/.06);o.feet[s]={x:lerp(f.x,g.x,v),z:lerp(f.z,g.z,v),y:lerp(f.y??0,g.y??0,v)+.035*far*sin(PI*v),yaw:f.yaw+wrap(g.yaw-f.yaw)*v,pitch:lerp(f.pitch??0,g.pitch??0,v)}}
 return o}
// the same pose, written for another place
const rebase=(who,p,A,B)=>{if(A===B)return p;const w=q=>toL(B,toW(A,q)),o={...p},[x,z]=into(B,...out(A,p.x??0,p.z??0)),dy=A.yaw-B.yaw;o.x=x;o.z=z;o.yaw=(p.yaw??0)+dy
 const F=p.feet??k.stand(who,p.x??0,p.z??0,p.yaw??0,0);o.feet={};for(const s of [1,-1]){const f=F[s],[a,b]=into(B,...out(A,f.x,f.z));o.feet[s]={...f,x:a,z:b,yaw:f.yaw+dy}}
 if(p.look)o.look=w(p.look)
 for(const q of ['wL','wR']){const v=p[q];if(!v)continue;const n=o[q]={...v};if(v.reach)n.reach=w(v.reach);if(v.grip&&!v.grip.body&&isA(v.grip.c))n.grip={...v.grip,c:w(v.grip.c)}}return o}
// ---------- the timeline ----------
// seg = {a: first frame, place, pose(f) -> pose, fade: frames to mix in from the segment before, cut: true when the picture cuts here}
const tl={p:[],d:[]}
const segAt=(who,f)=>{const L=tl[who];let i=0;while(i<L.length-1&&f>=L[i+1].a)i++;return i}
const raw=(who,f)=>{const L=tl[who],i=segAt(who,f),s=L[i];let p=s.pose(f);if(i&&s.fade&&f<s.a+s.fade)p=blend(who,rebase(who,L[i-1].pose(f),L[i-1].place,s.place),p,ss(f,s.a,s.a+s.fade));return [p,s]}
// earlier moments (for parts that trail) never reach back past a cut
const start=(who,f)=>{const L=tl[who];let i=segAt(who,f);while(i&&!L[i].cut)i--;return L[i].a}
const ground=(who,p,P)=>{const x=p.x??0,z=p.z??0,h=height(P,x,z),F=p.feet??k.stand(who,x,z,p.yaw??0,0),o={...p,feet:{}};for(const s of [1,-1])o.feet[s]={...F[s],y:(F[s].y??0)+height(P,F[s].x,F[s].z)};if(who==='p')o.floor=(p.floor??0)+h;else o.y=(p.y??0)+h;return o}
const full=(who,f,P)=>{const [p,s]=raw(who,f);return {...(who==='p'?st.P0:st.D0),...ground(who,rebase(who,p,s.place,P),P)}}
const poseAt=(who,f,eyeW)=>{const [,s]=raw(who,f),P=s.place,f0=start(who,f),back=d=>max(f0,f-d*FPS);now[who]=P
 const g=G[who];g.matrix.identity();g.matrixWorldNeedsUpdate=true;g.updateMatrixWorld(true)
 const A=full(who,f,P),h=full(who,back(.12),P),q=full(who,back(.16),P),b=full(who,back(.09),P);const eye=V(...toL(P,eyeW))
 // the head glides to a new look instead of jumping there; the eyes still go first (same rule as the motion stage)
 const T0=A.headEase??.35;if(A.look){const L=[];let W=0;for(let i=0;i<=12;i++){const w=sin(PI*(i+.5)/13),e=full(who,max(f0,f-(.04+T0*(i+.5)/13)*FPS),P);L.push([e.look??A.look,w]);W+=w}A.headEase=F=>{let a=0,c=0;for(const [l,w] of L){const n=F(l);a+=n[0]*w;c+=n[1]*w}return [a/W,c/W]}}
 st.kit.now[who]=A;if(who==='p')st.poseDippa(A,{...b,look:h.look},q,f/FPS,eye);else st.poseDozlo(A,{...h},A,f/FPS,eye);return P}
const settle=who=>{const g=G[who];g.matrix.copy(matrix(now[who]));g.matrixWorldNeedsUpdate=true;g.updateMatrixWorld(true)}
return {T,V,FPS,st,k,group,gp,gd,G,tl,place,toW,toL,dirL,height,into,out,mv,poseAt,settle,ss,lerp,cl,wrap,now,matrix,blend,raw,full,terrain,start}}
