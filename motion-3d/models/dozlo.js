// Dozlo, whole. Head: round 2, approved. Shape from the original turnaround (reference-sheets/koala_turnaround_master.jpg); paint, fur and eyes use the method of Dippa's approved head.
// Units: 325 px of the turnaround at 4x = 1. Origin = middle of the skull, +z forward, +x Dozlo's left.
window.buildDozlo=async function(T,art,opt={}){
const LIT=!!opt.jointed,GLOW=(opt.glow??.42).toFixed(3),GAIN=(opt.gain??1).toFixed(3),NEUTRAL=(opt.neutral??.75).toFixed(3)
const {sin,cos,PI,abs,pow,sqrt,min,max,exp,atan2,asin,floor,sign}=Math,rad=PI/180,lerp=(a,b,t)=>a+(b-a)*t
const V=(x,y,z)=>new T.Vector3(x,y,z),cl=x=>min(1,max(0,x))
const ss=(x,a,b)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)}
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
const table=k=>y=>{if(y<=k[0][0])return k[0].slice(1);for(let i=1;i<k.length;i++)if(y<=k[i][0]){
 const g=j=>k[min(k.length-1,max(0,j))],p0=g(i-2),p1=k[i-1],p2=k[i],p3=g(i+1),t=(y-p1[0])/(p2[0]-p1[0])
 return p1.slice(1).map((_,n)=>{n++;const m1=(p2[n]-p0[n])/((p2[0]-p0[0])||1)*(p2[0]-p1[0]),m2=(p3[n]-p1[n])/((p3[0]-p1[0])||1)*(p2[0]-p1[0]),a=t*t,b=a*t
 return (2*b-3*a+1)*p1[n]+(b-2*a+t)*m1+(-2*b+3*a)*p2[n]+(b-a)*m2})}return k[k.length-1].slice(1)}
// smooth value noise in 3D, for paint
const h3=(x,y,z)=>{const s=sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-floor(s)}
const noise=(x,y,z)=>{const X=floor(x),Y=floor(y),Z=floor(z),f=t=>t*t*(3-2*t),a=f(x-X),b=f(y-Y),c=f(z-Z)
 const L=(k)=>lerp(lerp(h3(X,Y,Z+k),h3(X+1,Y,Z+k),a),lerp(h3(X,Y+1,Z+k),h3(X+1,Y+1,Z+k),a),b);return lerp(L(0),L(1),c)}
const skull=new T.Group(),tuftG=new T.Group(),jawG=new T.Group();let root=skull // root = the part being built
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
const texture=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}

// ---------- materials: painted light, fixed to the viewer like the drawings ----------
const DARK=[1,1,1]
// how bright the scene makes the paint: 1 in the still head, the body's own light sum when jointed
const lightPars=LIT?`#include <common>
#include <lights_pars_begin>
vec3 sceneLight(vec3 N){vec3 e=ambientLightColor;
#if NUM_HEMI_LIGHTS>0
for(int i=0;i<NUM_HEMI_LIGHTS;i++)e+=mix(hemisphereLights[i].groundColor,hemisphereLights[i].skyColor,.58+.25*dot(N,hemisphereLights[i].direction));
#endif
#if NUM_DIR_LIGHTS>0
for(int i=0;i<NUM_DIR_LIGHTS;i++)e+=directionalLights[i].color*mix(.42,max(0.,dot(N,directionalLights[i].direction)),.5);
#endif
// the clearing's sun is very orange: keep its brightness, take most of its color out, so the approved yellow survives
 e=mix(e,vec3(dot(e,vec3(.30,.59,.11))),${NEUTRAL});return (vec3(${GLOW})+e*RECIPROCAL_PI)*${GAIN};}`:'vec3 sceneLight(vec3 N){return vec3(1.);}'
const litU=u=>LIT?Object.assign(T.UniformsUtils.clone(T.UniformsLib.lights),u):u
const mo={value:0.5} // fixed: how much the face falls away beside the nose. It never changes with the camera
const blushU={value:[V(0,0,0),V(0,0,0)]}
function paint(map,{lo=[.87,.86,.895],hi=[1.05,1.05,1.035],edge=[.80,.78,.84],amt=.5,blush=false,side=T.FrontSide,tone="fur",ao="",shine=1}={}){
 const v=a=>`vec3(${a.map(x=>x.toFixed(3))})`
 const m=new T.ShaderMaterial({side,lights:LIT,uniforms:Object.assign(litU({map:{value:map},bl:blushU}),{mo}),
 vertexShader:`attribute float dz;uniform float mo;varying vec2 u;varying vec3 n,p,N0;void main(){u=uv;p=position;n=normalMatrix*normal;N0=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy,position.z+mo*dz,1.);}`,
 fragmentShader:`${lightPars}
 uniform sampler2D map;uniform vec3 bl[2];varying vec2 u;varying vec3 n,p,N0;
 float g(vec3 q){return sin(q.x*61.+sin(q.y*23.)*2.)*sin(q.y*47.+q.x*19.)*sin(q.z*53.+q.y*11.);}
 void main(){vec3 c=texture2D(map,u).rgb;c=pow(c,vec3(1./2.2));vec3 N=normalize(n);
 ${tone==='wool'?'c=mix(c,vec3(dot(c,vec3(.30,.59,.11))),.24)*vec3(1.045,1.0,.955);':''}
 ${blush?`for(int i=0;i<2;i++){vec3 d=p-bl[i];d.y*=1.22;float r=length(d)/.56;float b=pow(smoothstep(1.,.0,r+.11*g(p*1.6)+.06*g(p*4.)),1.25);c=mix(c,vec3(.905,.655,.635),b*.50);}`:''}
 float l=dot(N,normalize(vec3(-.42,.62,.60)));l=smoothstep(-.55,.85,l+.03*g(p*.6));
 c*=mix(${v(lo)},${v(hi)},l);c=mix(c,min(vec3(1.),c*vec3(1.05,1.05,1.04)),smoothstep(.72,1.,dot(N,normalize(vec3(-.45,.6,.66))))*${(.75*shine).toFixed(2)});
 ${ao?`c*=mix(vec3(1.),vec3(.67,.65,.66),clamp(${ao},0.,1.));`:""}
 float f=pow(1.-clamp(N.z,0.,1.),2.6);c*=mix(vec3(1.),${v(edge)},f*${amt.toFixed(3)});
 gl_FragColor=vec4(pow(c*vec3(DARK),vec3(2.2))*sceneLight(N),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`.replace('DARK',DARK.join())});return m}
function inkMat(col,side=T.BackSide){const c=new T.Color(col).convertLinearToSRGB();return new T.ShaderMaterial({side,uniforms:{c:{value:V(c.r,c.g,c.b)},mo},
 vertexShader:`attribute float dz;uniform float mo;varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy,position.z+mo*dz,1.);}`,
 fragmentShader:`uniform vec3 c;varying vec3 p;void main(){float k=sin(p.x*31.+p.y*17.)*sin(p.y*43.-p.z*29.)+.6*sin(p.x*140.+p.y*170.+p.z*150.);gl_FragColor=vec4(pow(c*(1.+.09*k),vec3(2.2)),1.);
 #include <colorspace_fragment>
 }`})}
const HEADINK=0x6d645f

// ---------- geometry helpers ----------
function grid(nu,nv,fn,closeU,normals){
 const pos=[],uv=[],idx=[],w=nu+1
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){pos.push(...fn(i/nu,j/nv));uv.push(i/nu,1-j/nv)}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*w+i;idx.push(a,a+w,a+1,a+1,a+w,a+w+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 const n=g.attributes.normal
 if(closeU)for(let j=0;j<=nv;j++){const a=j*w,b=a+nu,v=V(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,...v);n.setXYZ(b,...v)}
 for(const j of [0,nv]){const s=V(0,0,0),p=V(pos[j*w*3],pos[j*w*3+1],pos[j*w*3+2]);let pole=true
  for(let i=0;i<=nu;i++){const k=j*w+i;s.add(V(n.getX(k),n.getY(k),n.getZ(k)));if(p.distanceTo(V(pos[k*3],pos[k*3+1],pos[k*3+2]))>1e-5)pole=false}
  if(pole){s.normalize();for(let i=0;i<=nu;i++)n.setXYZ(j*w+i,...s)}}
 return g}
const pencil=(x,y,z)=>1+.26*sin(x*4.3+y*3.1+z*2.2)+.16*sin(y*11-z*9+x*7)
function hull(g,col,width){const h=g.clone(),p=h.attributes.position,n=h.attributes.normal
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=width*pencil(x,y,z);p.setXYZ(i,x+w*n.getX(i),y+w*n.getY(i),z+w*n.getZ(i))}
 const o=new T.Mesh(h,inkMat(col));root.add(o);return o}
const add=(g,m)=>{const o=new T.Mesh(g,m);root.add(o);return o}

// ---------- HEAD: half width, front depth, back depth by height ----------
const HX=.90,HYS=1,HZ=.90 // the whole skull is drawn at these shares of the first model: width, height, depth
const HY=1.47,FU=.045 // nose, mouth and blush sit this much above the drawing; the eyes have their own height in LOOK
const prof=table([[-1.47,2.10,2.14,1.46],[-1.32,2.11,2.08,1.41],[-1.14,2.05,1.89,1.33],[-.86,1.93,1.65,1.31],[-.55,1.79,1.53,1.36],[-.25,1.66,1.48,1.41],[0,1.58,1.45,1.45],[.55,1.51,1.41,1.48],[.98,1.55,1.34,1.48],[1.23,1.63,1.30,1.47],[1.47,1.69,1.28,1.47]])
// the face is a soft plane with corners at the temples, not a ball: 2 = round, higher = flatter front
const FACE={sq:1.25,brow:.06,cheek:.12,muz:.22,socket:.05,squash:.25,...(opt.face??{})}
const pq=y=>2+FACE.sq*(1-.65*ss(y,.45,1.30))
// place on the front view (as a share of the half width) -> angle round the head
const azOf=(q,y)=>{const p=pq(y),a=min(1,abs(q));return a>=1?sign(q)*PI/2:sign(q)*atan2(a,pow(1-pow(a,p),1/p))}
// seen from the side, the drawing's face falls away from the nose sooner, so the eye stays wide. SIDE is that shape: the front view is identical,
// only depths change. sideZ = how far a point of the face moves back; shaders mix it in by the camera's angle (uniform mo).
const SIDE=opt.side??1.5
const onP=(x,y,p,f,c,a)=>{const q=min(1,abs(x)/(a*c));return f*c*pow(max(0,1-pow(q,p)),1/p)}
const sideZ=(x,y,z)=>{y=max(-HY,min(HY,y));const c=sqrt(max(1e-4,1-(y/HY)**2)),[a,f]=prof(y),t=atan2(x/a,z/f),p=pq(y);if(cos(t)<=0)return 0
 // measured where the point's direction meets the skin, so outlines, feathers and stickers all move with the skin under them
 const r=pow(pow(abs(sin(t)),p)+pow(cos(t),p),-1/p),X=a*c*r*sin(t),Z=f*c*r*cos(t);return ss(Z,-.1,1.25)*(onP(X,y,SIDE-.34*exp(-pow((y+.92)/.34,2)),f,c,a)-Z)*(1-ss(y,.75,1.35))}
const withSide=g=>{const p=g.attributes.position;let d=g.attributes.dz;if(!d){d=new T.BufferAttribute(new Float32Array(p.count),1);g.setAttribute('dz',d)}for(let i=0;i<p.count;i++)d.array[i]=sideZ(p.getX(i),p.getY(i),p.getZ(i));d.needsUpdate=true;return g}
const moves=m=>{m.onBeforeCompile=s=>{s.uniforms.mo=mo;s.vertexShader='attribute float dz;uniform float mo;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.z+=mo*dz;')};return m}
function headP(az,el,off=0){
 const y=HY*sin(el),c=cos(el),[a,f,b]=prof(y),s=sin(az),k=cos(az),p=pq(y),t=k>0?pow(pow(abs(s),p)+pow(k,p),-1/p):1
 let x=a*c*s*t,z=(k>0?f:b)*c*k*t
 // a shallow dip beside the brow and a full cheek under it, so the far side has a profile
 const q=ss(abs(x),.62,1.45)*ss(k,-.05,.55);z+=q*(FACE.cheek*exp(-pow((y+.78)/.50,2))-FACE.brow*exp(-pow((y-.10)/.42,2)))
 if(z>0)z+=FACE.muz*exp(-pow(x/.60,2))*exp(-pow((y+.95-FU)/.50,2)) // the muzzle
 if(z>0)z-=FACE.socket*exp(-pow(pow((abs(x)-.76)/.40,2)+pow((y+.04)/.42,2),1.6)) // the eyes sit in shallow hollows
 const o=1+off/1.5;return [x*o,(y-FACE.squash*ss(y,.15,1.47))*o,z*o]}
// the skin at a place on the front view
const surf=(x,y,off=0)=>{const el=asin(max(-1,min(1,y/HY)));return V(...headP(azOf(x/(prof(y)[0]*cos(el)),y),el,off))}
const HU=128,HV=112,headG=grid(HU,HV,(u,v)=>headP((u-.5)*2*PI,(.5-v)*PI),true)
// colored-pencil fur
function dabs(x,W,H,n,wrapX=true){for(let i=0;i<n;i++){const a=rnd()*W,b=rnd()*H,r=40+rnd()*120,k=rnd()<.5?'206,206,202':'150,147,162';for(const o of wrapX?[-W,0,W]:[0]){const q=x.createRadialGradient(a+o,b,0,a+o,b,r);q.addColorStop(0,`rgba(${k},.20)`);q.addColorStop(1,`rgba(${k},0)`);x.fillStyle=q;x.fillRect(a+o-r,b-r,2*r,2*r)}}}
function grain(x,W,H,k0=9){const d=x.getImageData(0,0,W,H),D=d.data;for(let i=0;i<D.length;i+=4){const k=(rnd()-.5)*k0;D[i]+=k;D[i+1]+=k;D[i+2]+=k}x.putImageData(d,0,0)}
const uvOf=(az,y,W,H)=>[(az/(2*PI)+.5)*W,(.5-asin(max(-1,min(1,y/HY)))/PI)*H]
const at=(px,py,W,H)=>{const y=(620-py)/325,X=(px-862)/325,el=asin(max(-1,min(1,y/HY)));return uvOf(azOf(X/(prof(y)[0]*max(.05,cos(el))),y),y,W,H)}
const headTex=(()=>{const W=2048,H=1024,c=canvas(W,H),x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,H)
 for(const [a,b] of [[0,'#b9b9b8'],[.5,'#b5b5b5'],[.8,'#afaeb0'],[1,'#a3a1a6']])g.addColorStop(a,b);x.fillStyle=g;x.fillRect(0,0,W,H);dabs(x,W,H,110);x.lineCap='round'
 for(let i=0;i<5200;i++){const el=asin(1-2*rnd()),u=rnd(),ce=max(.12,cos(el)),b=(.5-el/PI)*H,a=u*W,az=(u-.5)*2*PI,lean=.35*sin(az)+(rnd()-.5)*.4,r=rnd(),l=8+20*rnd(),front=(el<.2?1:0)*(1-ss(abs(az),.7,1.5))
  x.strokeStyle=r<.45?`rgba(222,222,217,${(.10+.20*rnd())*(1-.4*front)})`:`rgba(126,122,138,${(.05+.10*rnd())*(1-.5*front)})`;x.lineWidth=1+1.5*rnd()
  for(let k=0;k<1+(rnd()*4|0);k++)for(const o of [-W,0,W]){const a0=a+k*4.4/ce+o;if(a0<-60||a0>W+60)continue;x.beginPath();x.moveTo(a0,b);x.quadraticCurveTo(a0+lean*l*.2/ce,b+l*.5,a0+lean*l/ce,b+l);x.stroke()}}
 // pencil speckles high on both sides
 for(let i=0;i<330;i++){const s=rnd()<.5?-1:1,az=s*(.35+1.5*rnd()),y=.55+.8*rnd(),[a,b]=uvOf(az,y,W,H);x.fillStyle=`rgba(98,94,104,${.12+.3*rnd()})`;x.beginPath();x.ellipse(a,b,1.2+2.6*rnd(),1+1.6*rnd(),.5,0,7);x.fill()}
 // white hair marks fanning up from the nose, as drawn
 for(const [px,py] of [[738,280],[765,330],[800,315],[708,365],[842,285],[845,345],[884,285],[882,390],[850,425],[808,375],[912,350],[935,280],[975,260],[985,295],[938,440],[968,445],[765,440],[822,455],[862,485],[885,480],[912,500],[760,490],[790,490],[840,505],[878,545],[850,550],[798,560],[930,560],[820,555],[905,545]]){
  const y0=(620-py)/325,[a,b]=at(px,py-325*FU*(1-.75*ss(y0,.25,1.1)),W,H),d=(px-862)/300,L=17+9*rnd();x.strokeStyle='rgba(236,235,230,.62)';x.lineWidth=2.7;x.beginPath();x.moveTo(a+d*L*.6,b-L*.6);x.lineTo(a-d*L*.4,b+L*.6);x.stroke()}
 for(const [px,py] of [[830,500],[868,505],[848,540],[890,545],[915,530],[805,545],[860,520],[882,520]]){const [a,b]=at(px,py-325*FU,W,H);x.strokeStyle='rgba(122,120,140,.5)';x.lineWidth=4;x.beginPath();x.moveTo(a,b-11);x.lineTo(a,b+11);x.stroke()}
 // cream muzzle with a soft pencil edge
 const ring=(k,col)=>{x.fillStyle=col;x.beginPath();for(let i=0;i<=80;i++){const q=i/80*2*PI,w=1+.006*sin(q*17)+.005*sin(q*29);x.lineTo(...at(862+193*k*w*(sin(q)>0?Math.sign(cos(q))*pow(abs(cos(q)),.78):cos(q)),938+ (sin(q)>0?146:140)*k*w*sin(q)-325*FU,W,H))}x.fill()}
 for(let i=0;i<9;i++)ring(1.05-.013*i,'rgba(222,213,204,.26)');ring(.93,'#dfd6cd')
 for(let i=0;i<420;i++){const q=rnd()*2*PI,r=pow(rnd(),.5)*.93,[a,b]=at(862+193*r*cos(q),938-325*FU+143*r*sin(q),W,H);x.strokeStyle=rnd()<.6?'rgba(245,240,233,.4)':'rgba(186,172,166,.26)';x.lineWidth=1.3;x.beginPath();x.moveTo(a,b);x.lineTo(a+rnd()*6-3,b+8+8*rnd());x.stroke()}
 {const [a,b]=at(862,905-325*FU,W,H),q=x.createRadialGradient(a,b,4,a,b,30);q.addColorStop(0,'rgba(140,122,116,.30)');q.addColorStop(1,'rgba(140,122,116,0)');x.save();x.translate(a,b);x.scale(1.2,.55);x.translate(-a,-b);x.fillStyle=q;x.fillRect(a-90,b-90,180,180);x.restore()}
 for(const s of [-1,1]){const [a,b]=at(862+s*247,640,W,H);x.save();x.translate(a,b);x.scale(1,.86);const q=x.createRadialGradient(0,0,40,0,0,120);q.addColorStop(0,'rgba(104,98,114,.09)');q.addColorStop(.45,'rgba(104,98,114,.06)');q.addColorStop(1,'rgba(104,98,114,0)');x.fillStyle=q;x.fillRect(-130,-130,260,260);x.restore()}
 grain(x,W,H);return texture(c)})()
const SOFT={lo:[.915,.912,.925],hi:[1.02,1.02,1.015],edge:[.82,.81,.84],amt:.5},headMat=paint(headTex,{blush:true,...SOFT,ao:'(1.-smoothstep(-1.42,-.80,p.y))*.50'})
add(headG,headMat);hull(headG,HEADINK,.030)
// feather tips: real little blades, painted with the head's own paint and shading so they melt into the
// plumage face-on; their pencil line shows where they break the outline
{const pos=[],nor=[],uv=[],out=[],hp=[],idx=[],nu=10,nv=9
 const headN=(az,el)=>{const e=.01,A=V(...headP(az-e,el)),B=V(...headP(az+e,el)),C=V(...headP(az,el-e)),D=V(...headP(az,el+e));return B.sub(A).cross(D.sub(C)).normalize()}
 const one=(az,y,len,lift,w,th,lean,ink)=>{const at=(yy,off,da)=>{const el=asin(max(-.999,min(.999,yy/HY))),p=V(...headP(az+da,el));return p.addScaledVector(headN(az+da,el),off)}
  const L=lean/max(.3,cos(asin(y/HY))),cv=new T.CatmullRomCurve3([at(y+len,-.035,0),at(y+len*.45,lift*.18-.01,L*.3),at(y+len*.12,lift*.68,L*.75),at(y-.01,lift,L)]),el0=asin(y/HY),o=headN(az,asin((y+len*.3)/HY))
  const g=grid(nu,nv,(u,v)=>{const c=cv.getPoint(v),t=cv.getTangent(v),n=o.clone().addScaledVector(t,-o.dot(t)).normalize(),q=t.clone().cross(n),a=u*2*PI
   const k=(v<.35?lerp(.8,1,v/.35):pow(max(0,1-pow((v-.35)/.65,1.9)),.82))+1e-4;return c.addScaledVector(q,w*k*cos(a)).addScaledVector(n,th*k*sin(a)).toArray()},true)
  const b=pos.length/3,P=g.attributes.position,N=g.attributes.normal
  for(let i=0;i<P.count;i++){const x=P.getX(i),yy=P.getY(i),z=P.getZ(i),W=ink*pencil(x,yy,z)*ss(floor(i/(nu+1))/nv,.30,.55);pos.push(x,yy,z);hp.push(x+W*N.getX(i),yy+W*N.getY(i),z+W*N.getZ(i))
   const A=atan2(x,z),E=asin(max(-1,min(1,yy/HY))),hn=headN(A,max(-1.45,min(1.45,E)));hn.multiplyScalar(.85).add(V(N.getX(i),N.getY(i),N.getZ(i)).multiplyScalar(.15)).normalize();nor.push(...hn)
   let U=A/(2*PI)+.5;const U0=az/(2*PI)+.5;if(U-U0>.5)U-=1;if(U0-U>.5)U+=1;uv.push(U,E/PI+.5);out.push(...o)}
  for(const i of g.index.array)idx.push(i+b)}
 const FT=opt.ftips??[78,78,76],row=(y,n,ph,a0,len,lift,w,th,ink)=>{for(let i=0;i<n;i++){const f=(i+ph)/n,k=h3(i,y*7,3),q=h3(i,y*5,9),az=atan2(sin(f*2*PI),cos(f*2*PI));if(abs(az)<a0*rad)continue
  one(az,y-.05*(k-.5),len*(.85+.3*q),lift*.8*(.8+.35*k)*lerp(.05,1,ss(abs(az),76*rad,96*rad)),w*(.85+.3*q),th,sign(az)*(.05+.05*k),ink)}}
 row(-.34,21,.5,FT[0],.50,.12,.14,.05,.026);row(-.66,22,.0,FT[1],.46,.14,.135,.05,.026);row(-.93,21,.5,FT[2],.40,.11,.12,.05,.024)
 row(-1.14,16,.2,66,.24,.03,.10,.03,.018)
 const G=(p)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('o',new T.Float32BufferAttribute(out,3));g.setIndex(idx);return g}
 headTex.wrapS=T.RepeatWrapping
 add(G(pos),headMat);const m=inkMat(HEADINK);m.vertexShader=`attribute vec3 o;varying float f;`+m.vertexShader.replace('p=position;','p=position;f=normalize(normalMatrix*o).z;');m.fragmentShader='varying float f;'+m.fragmentShader.replace('float k=','if(abs(f)>.29)discard;float k=')
 add(G(hp),m)}

// ---------- EARS: one solid shape each. The outline and the cream inside are traced from the front drawing ----------
const EO=[[560,225],[545,170],[505,112],[462,84],[474,128],[440,98],[390,62],[325,43],[347,80],[275,67],[205,84],[150,125],[205,129],[135,163],[78,214],[45,271],[90,258],[52,312],[26,370],[20,420],[37,466],[63,430],[56,490],[66,552],[88,600],[117,629],[121,592],[148,636],[187,676],[238,698],[236,676],[285,693],[345,692],[420,650],[480,560],[530,440],[560,320]]
const EI=[[248,234],[300,217],[352,230],[396,264],[426,310],[440,360],[425,430],[395,500],[372,560],[352,603],[322,607],[272,592],[262,560],[264,596],[214,562],[205,530],[208,562],[183,505],[177,462],[172,482],[152,440],[153,395],[172,335],[204,318],[165,328],[190,275],[235,232]]
const earRoot=new T.Group();earRoot.scale.set(.90/HX,.90/HYS,.90/HZ);skull.add(earRoot) // ears keep their own round shape
const earG={},EX=1.68,EYY=.55,EZ=-.74,ES=1.06,EA=32*rad,CX=1000,CY=1200
const earC=([a,b])=>[(a-290)/325*500+CX/2,(b-400)/325*500+CY/2]
const earTex=back=>{const c=canvas(CX,CY),x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,CY);g.addColorStop(0,'#c0c0bd');g.addColorStop(.45,'#b3b3b2');g.addColorStop(1,'#a09ea5');x.fillStyle=g;x.fillRect(0,0,CX,CY);dabs(x,CX,CY,40,false);x.lineCap='round'
 const hair=(n,f)=>{for(let i=0;i<n;i++){const a=rnd()*CX,b=rnd()*CY,dx=a-CX*.62,dy=b-CY*.45,L=Math.hypot(dx,dy)||1;f(a,b,dx/L,dy/L)}}
 hair(2600,(a,b,p,q)=>{const l=10+24*rnd(),d=.35;x.strokeStyle=rnd()<.45?`rgba(224,224,219,${.12+.25*rnd()})`:`rgba(122,118,136,${.08+.18*rnd()})`;x.lineWidth=1.2+1.8*rnd();x.beginPath();x.moveTo(a,b);x.lineTo(a+(p-q*d)*l,b+(q+.5)*l);x.stroke()})
 if(!back)for(let i=0;i<30;i++){const t=PI*(.98+.62*(i+rnd()*.7)/30),R=.70+.15*rnd(),a=CX*.47+cos(t)*430*R/.8,b=CY*.47+sin(t)*430*R/.8,l=15+10*rnd();x.strokeStyle='rgba(238,238,233,.62)';x.lineWidth=3.4;x.beginPath();x.moveTo(a-sin(t+.35)*l*-1,b+cos(t+.35)*l*-1);x.lineTo(a-sin(t+.35)*l,b+cos(t+.35)*l);x.stroke()}
 if(back){grain(x,CX,CY);return texture(c)}
 const path=()=>{x.beginPath();EI.forEach((p,i)=>{const q=earC(p),n=earC(EI[(i+1)%EI.length]);i?x.quadraticCurveTo(...q,(q[0]+n[0])/2,(q[1]+n[1])/2):x.moveTo((q[0]+n[0])/2,(q[1]+n[1])/2)});x.closePath()}
 path();x.save();x.shadowColor='rgba(96,88,100,.55)';x.shadowBlur=22;x.fillStyle='#ecdcc6';x.fill();x.restore();x.save();path();x.clip()
 let r=x.createRadialGradient(...earC([400,275]),10,...earC([380,300]),330);r.addColorStop(0,'rgba(158,116,88,.95)');r.addColorStop(.35,'rgba(178,140,110,.7)');r.addColorStop(.75,'rgba(206,176,146,.25)');r.addColorStop(1,'rgba(206,176,146,0)');x.fillStyle=r;x.fillRect(0,0,CX,CY)
 const o=earC([430,330]);for(let i=0;i<620;i++){const t=PI*(.45+.85*rnd()),R=120+430*rnd(),l=40+60*rnd(),a=o[0]+cos(t)*R,b=o[1]+sin(t)*R*.95;x.strokeStyle=rnd()<.62?`rgba(252,243,228,${.2+.4*rnd()})`:`rgba(196,160,128,${.12+.22*rnd()})`;x.lineWidth=1.5+2.5*rnd();x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+cos(t)*l*.5+6,b+sin(t)*l*.5-4,a+cos(t)*l,b+sin(t)*l+6);x.stroke()}
 x.restore()
 // pencil line and shade under the top rim
 const arc=[[250,234],[300,218],[352,229],[396,263],[426,309],[440,362]].map(earC);x.strokeStyle='#75665f';x.lineWidth=11;x.beginPath();x.moveTo(...arc[0]);for(let i=1;i<arc.length-1;i++)x.quadraticCurveTo(...arc[i],(arc[i][0]+arc[i+1][0])/2,(arc[i][1]+arc[i+1][1])/2);x.stroke()
 grain(x,CX,CY);return texture(c)}
const earMat=paint(earTex(false),{...SOFT}),earBack=paint(earTex(true),{...SOFT})
{const sharp=new T.CatmullRomCurve3(EO.map(([a,b])=>V((a-290)/325,(400-b)/325,0)),true,'centripetal');sharp.arcLengthDivisions=900
 const NU=300,out=[];for(let i=0;i<NU;i++)out.push(sharp.getPointAt(i/NU))
 const soft=out.map((_,i)=>{const s=V(0,0,0);for(let k=-24;k<=24;k++)s.add(out[(i+k+NU)%NU]);return s.multiplyScalar(1/49)})
 {const r=out.map((_,i)=>{const q=V(0,0,0);let n=0;for(let k=-5;k<=5;k++){const w=6-abs(k);q.addScaledVector(out[(i+k+NU)%NU],w);n+=w}return q.multiplyScalar(1/n)});for(let i=0;i<NU;i++)out[i].copy(r[i])} // plush, rounded fur edge
 const PF=new T.CatmullRomCurve3([[0,-.10],[.35,-.09],[.58,-.03],[.72,.10],[.86,.155],[.95,.10],[1.0,0],[.95,-.10],[.80,-.24],[.5,-.36],[0,-.40]].map(p=>V(p[0],p[1],0)))
 for(const s of [-1,1]){const G=new T.Group();G.position.set(s*EX*HX/.90,EYY*HYS/.90,EZ*HZ/.90);G.rotation.y=s*EA;G.scale.setScalar(ES);earRoot.add(G);earG[s]=G;const keep=root;root=G
  const NV=44,P=(u,v)=>{const i=Math.round((s<0?1-u:u)*NU)%NU,q=PF.getPoint(v),k=max(0,q.x),h=ss(k,.88,.99),a=soft[i].clone().multiplyScalar(k*1.04).lerp(out[i].clone().multiplyScalar(k),h);return [-s*a.x*1.12,a.y,q.y]}
  // outline points run counterclockwise in the drawing, so the left ear reads them backwards
  const g=grid(NU,NV,(u,v)=>P(1-u,v),true),uv=g.attributes.uv,p=g.attributes.position
  for(let i=0;i<p.count;i++)uv.setXY(i,(-s*p.getX(i)/1.12*500+CX/2)/CX,1-(-p.getY(i)*500+CY/2)/CY)
  const I=g.index.array,A=[],B=[];for(let q=0;q<I.length;q+=6)(~~(q/6/NU)<NV*.56?A:B).push(...I.slice(q,q+6))
  for(const [x,m] of [[A,earMat],[B,earBack]]){const h=g.clone();h.setIndex(x);add(h,m)}
  // its pencil line shows only where the rim is the ear's edge, never across the rim
  const o=hull(g,HEADINK,.030),q=o.geometry.attributes.position,d=[];for(let i=0;i<q.count;i++){const v=V(q.getX(i)/.80,(q.getY(i))/.98,0).normalize();d.push(v.x,v.y,v.z)}
  o.geometry.setAttribute('o',new T.Float32BufferAttribute(d,3));const m=o.material;m.vertexShader='attribute vec3 o;varying float f;'+m.vertexShader.replace('p=position;','p=position;f=(normalMatrix*o).z;')
  m.fragmentShader='varying float f;'+m.fragmentShader.replace('float k=','if(f>.76)discard;float k=');root=keep}}
const tuftTex=(()=>{const c=canvas(128,256),x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#aaa9ac');g.addColorStop(1,'#bdbdba');x.fillStyle=g;x.fillRect(0,0,128,256);x.lineCap='round'
 for(let i=0;i<110;i++){const a=rnd()*128,b=rnd()*230;x.strokeStyle=rnd()<.6?'rgba(226,226,221,.35)':'rgba(130,126,140,.25)';x.lineWidth=1+rnd()*1.5;x.beginPath();x.moveTo(a,b);x.lineTo(a+rnd()*4-2,b+22+rnd()*26);x.stroke()}return texture(c)})()
const tuftMat=paint(tuftTex,{...SOFT,amt:.3})
// one crown feather: broad where it grows out, a soft belly, then a taper to a small soft point, and flatter than it is wide
const LEAF=table([[0,1.30],[.18,1.24],[.40,1.10],[.60,.86],[.78,.56],[.91,.29],[.975,.13],[1,.0]])
function plume(pts,W,ink=.022,round=0){const cv=new T.CatmullRomCurve3(pts.map(p=>V(...p)))
 const g=grid(20,36,(u,v)=>{v=1-pow(1-v,1.35);const c=cv.getPoint(v),t=cv.getTangent(v),o=V(.30,.15,1),n=o.addScaledVector(t,-o.dot(t)).normalize(),s=t.clone().cross(n),a=u*2*PI,w=W*max(0,(round?pow(max(0,1-pow(v,3.2)),.55):LEAF(v)[0]))+1e-5
  return c.addScaledVector(s,w*cos(a)).addScaledVector(n,w*.62*sin(a)).toArray()},true)
 add(g,tuftMat);hull(g,HEADINK,ink)}
// little locks of head fur over the inside of each ear
for(const s of [-1,1])for(const [x0,y0,x1,y1,w] of [[430,405,352,350,.075],[425,450,330,425,.075],[425,480,342,492,.062]]){
 const X=a=>s*(862-a)/325,Y=b=>(620-b)/325-.09;plume([[X(x0+70),Y(y0),-.32],[X(x0+10),Y(y0-8),-.38],[X((x0+x1)/2),Y((y0+y1)/2-6),-.47],[X(x1),Y(y1),-.59]],w*1.12,.018,1)}
root=tuftG
plume([[-.30,1.26,-.05],[-.17,1.46,.06],[-.02,1.59,.22],[.16,1.70,.42]],.125)
plume([[-.10,1.28,.18],[.04,1.45,.34],[.20,1.53,.52],[.43,1.53,.70]],.120)
plume([[.02,1.22,.38],[.13,1.375,.54],[.26,1.385,.68],[.39,1.27,.80]],.095,.019)
root=skull
// ---------- NOSE ----------
const noseTex=(()=>{const W=1024,H=512,c=canvas(W,H),x=c.getContext('2d');x.fillStyle='#403937';x.fillRect(0,0,W,H)
 const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(82,73,69,.9)');g.addColorStop(.5,'rgba(72,63,60,.5)');g.addColorStop(.78,'rgba(40,35,33,.9)');g.addColorStop(1,'rgba(30,26,25,1)');x.fillStyle=g;x.fillRect(0,0,W,H)
 const blob=(az,el,rx,ry,col,rot=0)=>{x.save();x.translate((az/(2*PI)+.5)*W,(.5-el/PI)*H);x.rotate(rot);x.scale(rx,ry);const q=x.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,`rgba(${col})`);q.addColorStop(1,`rgba(${col.replace(/[^,]+$/,'0')})`);x.fillStyle=q;x.fillRect(-1,-1,2,2);x.restore()}
 blob(.0,.05,120,120,'98,86,81,.75');blob(.12,.62,150,80,'132,116,108,.42')
 blob(.30,.42,70,60,'158,142,132,.20')
 // leathery pebbles, larger on the top and finer toward the edges, each lit from above
 for(let i=0;i<9000;i++){const a=rnd()*W,el=asin(1-2*rnd()),b=(.5-el/PI)*H,q=1/max(.25,cos(el)),r=2.2+3.4*rnd()*rnd()+1.2*max(0,sin(el)),k=.35+.65*rnd();x.fillStyle=`rgba(18,13,12,${.26*k})`;x.beginPath();x.ellipse(a,b+r*.45,r*q,r*.85,0,0,7);x.fill();x.fillStyle=`rgba(${134+30*rnd()|0},${118+26*rnd()|0},${108+24*rnd()|0},${.20*k})`;x.beginPath();x.ellipse(a,b,r*.72*q,r*.60,0,0,7);x.fill()}
 // a few soft pencil strokes following the round of the nose
 x.lineCap='round';for(let i=0;i<650;i++){const a=rnd()*W,b=H*(.12+.62*rnd()),l=8+16*rnd();x.strokeStyle=rnd()<.6?`rgba(176,158,146,${.05+.10*rnd()})`:`rgba(16,12,11,${.08+.12*rnd()})`;x.lineWidth=1.4+1.4*rnd();x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+3*(rnd()-.5),b+l*.5,a+5*(rnd()-.5),b+l);x.stroke()}
 for(const s of [-1,1]){const X=(s*.66/(2*PI)+.5)*W,Y=(.5+.66/PI)*H;x.save();x.translate(X,Y);x.rotate(s*-.42);x.fillStyle='#1b1514';x.beginPath();x.ellipse(0,0,34,19,0,0,7);x.fill();x.strokeStyle='rgba(134,100,90,.75)';x.lineWidth=5;x.beginPath();x.ellipse(0,3,33,20,0,.25,PI-.25);x.stroke();x.restore()}
 return texture(c)})()
{const cy=-.405+FU,g=grid(56,44,(u,v)=>{const az=(u-.5)*2*PI,el=(.5-v)*PI,s=sin(el),c=pow(cos(el),.80),w=.388*(1-.12*s-.05*s*s);return [w*c*sin(az),cy+.432*s,1.520-.045*s*s+.02*(s<0?s:-s)+(cos(az)>0?.285*(1-.10*s):.26)*c*cos(az)]},true)
 add(g,paint(noseTex,{lo:[.88,.86,.86],hi:[1.06,1.05,1.04],edge:[.80,.76,.75],amt:.5,shine:0}));}
// ---------- SMILE: one pencil line on the skin ----------
const LINE=moves(new T.MeshBasicMaterial({color:0x4c423e,side:T.DoubleSide}))
function pen(P,r){const c=new T.CatmullRomCurve3(P.map(([a,b])=>surf((a-862)/325,(620-b)/325+FU)));const L=[];for(let i=0;i<=40;i++){const q=c.getPoint(i/40);L.push(surf(q.x,q.y,.006))}const k=new T.CatmullRomCurve3(L)
 return add(grid(8,90,(u,v)=>{const q=k.getPoint(v),t=k.getTangent(v),n=q.clone().normalize().addScaledVector(t,-t.dot(q)/q.length()).normalize(),b=t.clone().cross(n),w=r(v)*(1+(P.length>5?.1:0)*sin(v*31)),a=u*2*PI;return q.addScaledVector(n,w*.5*cos(a)).addScaledVector(b,w*sin(a)).toArray()},true),LINE)}
const taper=v=>.0190*pow(max(0,min(1,min(v,1-v)*9)),.5)+.001
pen([[724,904],[744,926],[776,945],[812,953],[844,951],[862,944],[880,951],[912,953],[948,945],[980,926],[1000,904]],taper)
pen([[862,890],[862,916],[862,944]],v=>.012)
for(const s of [-1,1])pen([[862+s*150,913],[862+s*141,904],[862+s*130,899]],taper)
// ---------- EYES: painted flush into the head's surface, fixed to the head ----------
const EW=.72,EH=.73,ew=.625,eh=.649
function eyeTex(s,happyArt){const S=640,c=canvas(S*EW/EH|0,S),x=c.getContext('2d'),k=S/EH,X=c.width/2-s*.013*k,Y=S/2+.009*k,OA=.3083,OB=.3284,OT=-s*.4556,OV=d=>{x.beginPath();x.ellipse(X,Y,(OA-d)*k,(OB-d)*k,OT,0,2*PI)},t=texture(c),E=(a,b,w,h)=>{x.beginPath();x.ellipse(X+a*k,Y-b*k,w*k/2,h*k/2,0,0,2*PI)}
 let last=''
 const draw=(gx=0,gy=0,lid=0,happy=0)=>{const key=[gx,gy,lid,happy].map(v=>v.toFixed(3)).join();if(key===last)return;last=key;x.clearRect(0,0,c.width,S);t.needsUpdate=true
 if(happy>.5&&happyArt){const q=ew*k/60/4,w=happyArt.width*q*1.08,h=happyArt.height*q*1.08;x.drawImage(happyArt,X-w/2,Y-h/2+.05*k,w,h);return}
 x.save();OV(.010);x.clip()
 x.fillStyle='#fefdfb';x.fillRect(0,0,c.width,S)
 let g=x.createRadialGradient(X-s*.06*k*-1,Y+.05*k,.16*k,X,Y,.40*k);g.addColorStop(0,'rgba(236,224,206,0)');g.addColorStop(.65,'rgba(226,222,218,.12)');g.addColorStop(1,'rgba(196,190,186,.5)');x.fillStyle=g;x.fillRect(0,0,c.width,S)
 g=x.createLinearGradient(0,Y-.38*k,0,Y-.16*k);g.addColorStop(0,'rgba(140,134,134,.34)');g.addColorStop(1,'rgba(140,134,134,0)');x.fillStyle=g;x.fillRect(0,0,c.width,S)
 // pupil, set toward the bill
 const px=-s*.040+.085*gx,py=-.022-.08*gy;E(px,py,.43,.47);x.fillStyle='#120b07';x.fill()
 x.save();E(px,py,.40,.44);x.clip();g=x.createRadialGradient(X+px*k,Y-(py-.10)*k,.01*k,X+px*k,Y-(py-.06)*k,.24*k);g.addColorStop(0,'rgba(62,54,48,.8)');g.addColorStop(.6,'rgba(42,36,32,.5)');g.addColorStop(1,'rgba(24,15,10,0)');x.fillStyle=g;x.fillRect(0,0,c.width,S)
 x.restore()
 E(px+.066,py+.098,.095,.112);x.fillStyle='#fffefb';x.fill()
 x.restore()
 // rim: pencil, heavier along the upper lid
 x.fillStyle='#7b7371';x.beginPath();const n=120,rim=(i,t)=>{const a=i/n*2*PI,p=(OA-t)*cos(a),q=(OB-t)*sin(a);return[X+(p*cos(OT)-q*sin(OT))*k,Y+(p*sin(OT)+q*cos(OT))*k]};for(let i=0;i<=n;i++)x.lineTo(...rim(i,0))
 for(let i=n;i>=0;i--){const up=(Y-rim(i,0)[1])/k/OB;x.lineTo(...rim(i,.010+.018*pow(max(0,up),.7)+.002*sin(i/n*44)))}x.fill('evenodd')
 // eyelid: wipes the eye away from the top so the real plumage shows, then draws the lash line
 if(lid>.01){const m=Y+lerp(-.40,.20,lid)*eh*k,e=m+eh*.13*(1-lid)*k-.02*k,q=m-eh*.78*(1-lid)*k+eh*.24*lid*k,A=ew*.5*sqrt(max(.05,1-pow((e-Y)/(eh*.5*k),2)))*k,curve=()=>{x.moveTo(X-A,e);x.quadraticCurveTo(X,q,X+A,e)}
  x.globalCompositeOperation='destination-out';x.beginPath();x.moveTo(-9,e);x.lineTo(X-A,e);x.quadraticCurveTo(X,q,X+A,e);x.lineTo(c.width+9,e);x.lineTo(c.width+9,-9);x.lineTo(-9,-9);x.closePath();x.fill();if(lid>.93)x.fillRect(0,0,c.width,S)
  x.globalCompositeOperation='source-over';x.strokeStyle='#4d4643';x.lineWidth=lerp(.026,.036,lid)*k;x.lineCap='round';x.beginPath();curve();x.stroke()}}
 draw();t.userData={draw};return t}
function browTex(s){const c=canvas(256,128),x=c.getContext('2d');x.fillStyle='#5d5552';const P=t=>{const u=1-t,X=s<0?t:1-t;return[24+208*X,(u*u*100+2*u*t*12+t*t*36)]};x.beginPath()
 const up=[],dn=[];for(let i=0;i<=30;i++){const t=i/30,p=P(t),w=22*pow(sin(PI*(.03+.94*t)),.6);up.push([p[0],p[1]-w]);dn.push([p[0],p[1]+w])}
 for(const q of up.concat(dn.reverse()))x.lineTo(...q);x.lineJoin='round';x.fill();return texture(c)}
const MASK=v=>moves(new T.MeshBasicMaterial({map:v,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}))
// eyes and brows are laid straight on from the front, so the head never stretches them
const XA=(az,y)=>{const p=pq(y),s=abs(sin(az)),c=cos(az);return prof(y)[0]*cos(asin(y/HY))*sign(az)*s*pow(pow(s,p)+pow(max(0,c),p),-1/p)}
function sticker(tex,w,h,dome,order){const n=56,g=grid(n,n,(u,v)=>[u-.5,.5-v,0]),o=new T.Mesh(g,MASK(tex));o.renderOrder=order;root.add(o);o.frustumCulled=false
 return(az,y0,z=1,rot=0,sw=1)=>{const p=g.attributes.position;for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const a0=(i/n-.5)*w*z*sw,b0=(.5-j/n)*h*z,a=a0*cos(rot)-b0*sin(rot),b=a0*sin(rot)+b0*cos(rot),y=y0+b,el=asin(y/HY),q=4*((a/w/z)**2+(b/h/z)**2)*1.22
  p.setXYZ(j*(n+1)+i,...headP(azOf((XA(az,y0)+a)/(prof(y)[0]*max(.05,cos(el))),y),el,.004+dome*sqrt(max(0,1-q))))}p.needsUpdate=true;withSide(g)}}
const happyArc=(()=>{const c=canvas(240,120),x=c.getContext('2d');x.strokeStyle='#4d4643';x.lineCap='round';x.lineWidth=13;x.beginPath();x.moveTo(28,92);x.quadraticCurveTo(120,-18,212,92);x.stroke();return c})()
const eyes=[eyeTex(-1,happyArc),eyeTex(1,happyArc)]
const face=[-1,1].map((s,i)=>({s,i,eye:sticker(eyes[i],EW,EH,0,3),brow:sticker(browTex(s),.37,.20,0,4)}))
const group=new T.Group();group.add(skull)
// where the eyes and brows sit: up = how far above the drawing, w and h = size against the drawing (wider, because the curve of the head narrows them)
const LOOK={up:.080,w:.97*.90/HX,h:1.01*.90/HYS,brow:.03,x:.765},EYE=[0,0],BROW=[0,0],setLook=o=>{Object.assign(LOOK,o);const y=-.155+LOOK.up,b=.50+LOOK.up-LOOK.brow;EYE[0]=azOf(LOOK.x/(prof(y)[0]*cos(asin(y/HY))),y);EYE[1]=y;BROW[0]=azOf((LOOK.x+.05)/(prof(b)[0]*cos(asin(b/HY))),b);BROW[1]=b;for(const f of face){f.eye(f.s*EYE[0],y,LOOK.h,0,LOOK.w/LOOK.h);f.brow(f.s*BROW[0],b)}}
setLook({})
const CHEEK=[1.03,-.71+FU]
for(const f of face){blushU.value[f.i].copy(surf(f.s*CHEEK[0],CHEEK[1]))}
// the lock of hair tips from its roots, so it can't slide over the head
const ROOTS=V(.02,1.30,.16);tuftG.position.copy(ROOTS);tuftG.position.y-=FACE.squash*.9;for(const o of tuftG.children)o.position.sub(ROOTS)
skull.add(tuftG)
group.userData={parts:{skull,tuft:tuftG},setFace({gx=0,gy=0,lid=0}={}){for(const e of eyes)e.userData.draw(gx,gy,lid,0)}}
// ================= THE WHOLE DOZLO: the approved head on a jointed body, with a mouth that talks =================
// Same units as the head (origin = middle of the skull); the ground is GROUND below it. Everything soft is redrawn from the pose, so nothing shears at a joint.
const GROUND=5.06,base=new T.Group(),lifted=new T.Group();lifted.position.y=GROUND;base.add(lifted)
const joint=(p,parent)=>{const pivot=new T.Group(),inner=new T.Group();pivot.position.copy(p);inner.position.copy(p).negate();pivot.add(inner);parent.add(pivot);return{pivot,inner}}
const HIPP=V(0,-3.72,-.12),WAIST=V(0,-3.15,-.12),NECKP=V(0,-1.28,-.16)
const hipJ=joint(HIPP,lifted),chestJ=joint(WAIST,hipJ.inner),headJ=joint(NECKP,chestJ.inner)
headJ.inner.add(skull);const SINK=.10;skull.scale.set(HX,HYS,HZ);skull.position.set(0,-SINK-1.30*(1-HYS),-.16*(1-HZ))

// ---------- a surface that can be redrawn: skin plus its pencil outline ----------
function soft(parent,nu,nv,mat,ink,width,fn,edge=()=>1,post=null){
 const w=nu+1,N=w*(nv+1),pos=new Float32Array(N*3),nor=new Float32Array(N*3),out=new Float32Array(N*3),uv=[],idx=[]
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)uv.push(i/nu,1-j/nv)
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*w+i;idx.push(a,a+w,a+1,a+1,a+w,a+w+1)}
 const mk=(p,m)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);const o=new T.Mesh(g,m);o.frustumCulled=false;parent.add(o);return o}
 const skin=mk(pos,mat),line=ink===null?null:mk(out,inkMat(ink));skin.castShadow=true;let wob=null
 const redraw=f=>{if(f)fn=f;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=fn(i/nu,j/nv),k=(j*w+i)*3;pos[k]=p[0]??p.x;pos[k+1]=p[1]??p.y;pos[k+2]=p[2]??p.z}
  nor.fill(0);for(let q=0;q<idx.length;q+=3){const a=idx[q]*3,b=idx[q+1]*3,c=idx[q+2]*3,ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
   for(const k of [a,b,c]){nor[k]+=x;nor[k+1]+=y;nor[k+2]+=z}}
  for(let j=0;j<=nv;j++){const a=j*w*3,b=a+nu*3;for(let k=0;k<3;k++)nor[a+k]=nor[b+k]=nor[a+k]+nor[b+k]}
  for(const j of [0,nv]){const a=j*w*3,m=a+(nu>>1)*3;if(Math.hypot(pos[a]-pos[m],pos[a+1]-pos[m+1],pos[a+2]-pos[m+2])<1e-3){let s=[0,0,0];for(let i=0;i<=nu;i++)for(let k=0;k<3;k++)s[k]+=nor[a+i*3+k];for(let i=0;i<=nu;i++)for(let k=0;k<3;k++)nor[a+i*3+k]=s[k]}}
  for(let k=0;k<N*3;k+=3){const l=Math.hypot(nor[k],nor[k+1],nor[k+2])||1;nor[k]/=l;nor[k+1]/=l;nor[k+2]/=l}
  const fade=post?.(pos,nor,N)
  if(line){if(!wob){wob=new Float32Array(N);for(let k=0;k<N;k++)wob[k]=width*edge(floor(k/w)/nv)*pencil(pos[k*3],pos[k*3+1],pos[k*3+2])}
   for(let k=0;k<N;k++)for(let c=0;c<3;c++)out[k*3+c]=pos[k*3+c]+nor[k*3+c]*wob[k]*(fade?fade[k]:1)
   line.geometry.attributes.position.needsUpdate=line.geometry.attributes.normal.needsUpdate=true}
  skin.geometry.attributes.position.needsUpdate=skin.geometry.attributes.normal.needsUpdate=true}
 redraw();return{skin,line,redraw}}
const still=(...a)=>soft(...a)

// ---------- paint for fur and wool ----------
const furTex=(W,H,extra,n=1500)=>{const c=canvas(W,H),x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#aeaeaf');g.addColorStop(.5,'#b3b3b3');g.addColorStop(1,'#a5a4a8');x.fillStyle=g;x.fillRect(0,0,W,H);dabs(x,W,H,Math.round(W*H/19000));x.lineCap='round'
 for(let i=0;i<n;i++){const a=rnd()*W,b=rnd()*H,l=8+20*rnd();x.strokeStyle=rnd()<.45?`rgba(222,222,217,${.10+.18*rnd()})`:`rgba(126,122,138,${.05+.10*rnd()})`;x.lineWidth=1+1.5*rnd();x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+rnd()*4-2,b+l*.5,a+rnd()*6-3,b+l);x.stroke()}
 extra?.(x,W,H);grain(x,W,H);return texture(c)}
const TEALINK=0x44625d,WOOL='#78a9a6',WHITE='#e2e4d6'
// knitted cloth: little V stitches in columns; cw, ch = size of a stitch in pixels
function knit(x,W,H,cw,ch,y0=0){const cols=Math.round(W/cw);cw=W/cols
 for(let j=0,y=y0;y<H+ch;y+=ch,j++)for(let i=0;i<cols;i++){const X=(i+.5)*cw,k=.24+.30*rnd();x.lineWidth=cw*.16;x.strokeStyle=`rgba(38,92,90,${k})`;x.beginPath();x.moveTo(X-cw*.27,y-ch*.50);x.quadraticCurveTo(X-cw*.16,y+ch*.05,X,y+ch*.42);x.quadraticCurveTo(X+cw*.16,y+ch*.05,X+cw*.27,y-ch*.50);x.stroke()
  if(rnd()<.5){x.strokeStyle=`rgba(196,226,218,${.10+.14*rnd()})`;x.beginPath();x.moveTo(X-cw*.18,y-ch*.40);x.lineTo(X+cw*.02,y+ch*.12);x.stroke()}}}
const woolBase=(x,W,H)=>{x.fillStyle=WOOL;x.fillRect(0,0,W,H);for(let i=0;i<W*H/16000;i++){const a=rnd()*W,b=rnd()*H,r=40+rnd()*130,k=rnd()<.5?'150,198,190':'92,150,146';for(const o of [-W,0,W]){const q=x.createRadialGradient(a+o,b,0,a+o,b,r);q.addColorStop(0,`rgba(${k},.24)`);q.addColorStop(1,`rgba(${k},0)`);x.fillStyle=q;x.fillRect(a+o-r,b-r,2*r,2*r)}}x.lineCap=x.lineJoin='round'}
const ribs=(x,W,y0,y1,n)=>{for(let i=0;i<n;i++){const X=(i+.5)*W/n;x.strokeStyle='rgba(36,88,88,.85)';x.lineWidth=W/n*.085;x.beginPath();x.moveTo(X+rnd()*2,y0);x.lineTo(X+rnd()*4-2,y1);x.stroke();x.strokeStyle='rgba(176,214,206,.30)';x.lineWidth=W/n*.22;x.beginPath();x.moveTo(X+W/n*.42,y0+4);x.lineTo(X+W/n*.42,y1-4);x.stroke()}}
const poly=(x,P,w,col)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();for(const p of P)x.lineTo(...p);x.stroke()}
const woolPaint=(map,o={})=>paint(map,{lo:[.83,.87,.90],hi:[1.06,1.05,1.02],edge:[.72,.76,.74],amt:.55,tone:'wool',...o})

// ---------- SWEATER ----------
const TOP=-1.42,HEM=-3.52,sweat=table([[-3.60,1.10,.94,1.07],[-3.40,1.17,1.02,1.15],[-3.05,1.24,1.09,1.23],[-2.5,1.18,1.05,1.17],[-2.0,1.05,.87,1.02],[-1.7,.98,.75,.93],[-1.42,.80,.56,.80]])
let breath=0
const legs={},hipM=new T.Matrix4(),hipI=new T.Matrix4()
const ringP=(az,w,f,b,q=2.12)=>{const s=sin(az),k=cos(az),c=(f-b)/2,d=(f+b)/2,r=1/pow(pow(abs(s)/w,q)+pow(abs(k)/d,q),1/q);return[s*r,c+k*r]}
const ROLL=.93
const collarY=a=>-1.625-.085*cos(a)+.135*sin(a)*sin(a),COL=[.85,.58,.72]
// a place on the sweater: angle round the body, t = 0 collar .. 1 hem (past 1 it rolls under)
function sweatP(az,t,off=0){const k=min(1,t),drop=(-.10*cos(az)+.05*sin(az)*sin(az))*k*k,J=.24,h0=cl(k/J),y=k<J?lerp(collarY(az)-.02,lerp(TOP,HEM,J),h0):lerp(TOP,HEM,k),[w,f,b]=sweat(y).map((q,i)=>lerp(COL[i]-.01,q,ss(h0,0,.55))),u=max(0,t-1)/.08,m=1+breath*.025*sin(PI*cl(k*.9+.1))
 const o=off+(k>.90&&u<=0?.028*sin(PI*min(1,(k-.90)/.10*.55)):0)+(u>0?.028:0),[x,z]=ringP(az,w*m+o,f*m+o,b*m+o),s=1-.10*u*u;return[x*s,y+drop-(u>0?.04*sin(u*PI*.5):0),z*s]}
// the angle where the front of the sweater is h to the side, so the button strip keeps one width up to the collar
const sideAz=(h,t)=>{if(!h)return 0;let a=h/1.1;for(let i=0;i<7;i++)a*=h/sweatP(a,t)[0];return a}
const sweatTex=(()=>{const W=4096,H=1536,c=canvas(W,H),x=c.getContext('2d'),h=H*ROLL,Y=y=>(TOP-y)/(TOP-HEM)*h,U=W/7.1;woolBase(x,W,H)
 const N=22,p=W/N,w=.040*U
 poly(x,Array.from({length:2*28+1},(_,i)=>[i*W/56,Y(-1.94+(i%2?-.065:.065))]),w,WHITE)
 for(let i=0;i<=N;i++){const X=i*p,y=Y(-2.24),r=.150*U,q=r*1.16;poly(x,[[X-r,y],[X,y-q],[X+r,y],[X,y+q],[X-r,y]],w,WHITE);x.fillStyle=WHITE;x.beginPath();x.arc(X,y,.032*U,0,7);x.fill();x.beginPath();x.arc(X+p/2,Y(-2.41),.034*U,0,7);x.fill()}
 poly(x,[[0,Y(-2.55)],[W,Y(-2.55)]],w*1.05,WHITE)
 for(let i=0;i<=2*N;i++){const X=(i+.25)*p*.72,y=Y(i%2?-2.96:-2.83),r=.033*U;x.fillStyle=WHITE;x.beginPath();x.moveTo(X,y+r*1.1);x.lineTo(X-r*1.15,y-r*.3);x.lineTo(X-r*.5,y-r);x.lineTo(X,y-r*.45);x.lineTo(X+r*.5,y-r);x.lineTo(X+r*1.15,y-r*.3);x.fill()}
 poly(x,Array.from({length:2*28+1},(_,i)=>[i*W/56,Y(-3.11+(i%2?-.07:.07))]),w,WHITE)
 knit(x,W,h*.90,41,46)
 x.fillStyle=WOOL;x.fillRect(0,h*.90,W,H);ribs(x,W,h*.905,H,64);poly(x,Array.from({length:60},(_,i)=>[i*W/59,h*.90+2*sin(i*1.7)]),13,'#3b7573')
 for(const q of [-1,1])for(const o of [0])poly(x,Array.from({length:40},(_,i)=>{const y=lerp(TOP,HEM,i/39);return[W/2+q*sideAz(.180,(TOP-y)/(TOP-HEM))/(2*PI)*W,i<39?Y(y):H]}),15,'#3b7573')

 {const a=Y(-1.66),b=Y(-1.92),g=x.createLinearGradient(0,a,0,b);g.addColorStop(0,'rgba(24,70,74,.36)');g.addColorStop(.45,'rgba(24,70,74,.14)');g.addColorStop(1,'rgba(24,70,74,0)');x.fillStyle=g;x.fillRect(0,0,W,b)}
 grain(x,W,H,8);return texture(c)})()
const C0=WAIST,chestQ=new T.Quaternion(),_q=new T.Quaternion(),ID=new T.Quaternion()
// the waist bends smoothly: 0 at the hem, all of it by the ribs
const bend=p=>{const v=V(...p),k=ss(v.y,-3.45,-2.1);return k?v.sub(C0).applyQuaternion(_q.copy(ID).slerp(chestQ,k)).add(C0):v}
let drape=false
const hang=(p,v)=>{if(!drape||v<.5)return p;const q=p.clone().applyMatrix4(hipM);for(const s of [-1,1,-1,1]){const g=new T.Vector3(),d=legD(legs[s],q,g)-.09,k=.16;if(d<k){const h=min(1,.5-.5*d/k);g.y*=.25;q.addScaledVector(g,min(.5,h<1?h*h*k:-d)*ss(v,.5,.75)*legs[s].up)}}return q.applyMatrix4(hipI)}
const sweater=soft(hipJ.inner,96,64,woolPaint(sweatTex,{ao:'smoothstep(.75,1.2,abs(p.x))*.22+smoothstep(-2.0,-1.6,p.y)*.35'}),TEALINK,.034,(u,v)=>hang(bend(sweatP((u-.5)*2*PI,v<ROLL?v/ROLL:1+.08*(v-ROLL)/(1-ROLL))),v),v=>ss(v,.02,.10)*(1-ss(v,.955,1)))
// button band
const bandTex=(()=>{const W=256,H=1024,c=canvas(W,H),x=c.getContext('2d');woolBase(x,W,H);for(let i=0;i<30;i++){const y=(i+.5)*H/30;poly(x,[[30+rnd()*30,y+rnd()*4],[W-30-rnd()*30,y+rnd()*4]],4,'rgba(42,96,95,.45)')}grain(x,W,H,8);return texture(c)})()
const band=soft(hipJ.inner,24,40,woolPaint(bandTex),TEALINK,.022,(u,v)=>{const a=(u-.5)*2*PI,e=pow(max(0,1-pow(abs(2*v-1),40)),.5),t=lerp(.03,1.035,v),h=.165*sin(a)*e,az=sideAz(h,t);return bend(sweatP(az,t,(cos(a)>0?.034*pow(cos(a),.35):-.03)*e))})
const btnTex=(()=>{const c=canvas(256,256),x=c.getContext('2d');x.fillStyle='#cdb597';x.fillRect(0,0,256,256);for(const [r,w,k] of [[118,18,'#a98c69'],[92,7,'rgba(140,110,80,.55)']]){x.strokeStyle=k;x.lineWidth=w;x.beginPath();x.arc(128,128,r,0,7);x.stroke()}
 for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]){x.fillStyle='#5d4732';x.beginPath();x.arc(128+a*24,128+b*24,12,0,7);x.fill()}grain(x,256,256,12);return texture(c)})()
const buttons=[-2.00,-2.45,-2.92,-3.37].map(y=>{const G=new T.Group();hipJ.inner.add(G);const o=still(G,28,14,paint(btnTex,{lo:[.86,.83,.80],hi:[1.06,1.05,1.0],edge:[.75,.65,.55]}),null,0,(u,v)=>{const a=(u-.5)*2*PI,e=(.5-v)*PI;return[.108*sin(a)*pow(cos(e),.55),-.108*cos(a)*pow(cos(e),.55),.036*sin(e)]});const a=o.skin.geometry.attributes,p=a.position;for(let i=0;i<p.count;i++)a.uv.setXY(i,.5+p.getX(i)/.216,.5+p.getY(i)/.216);still(G,28,8,inkMat(0x5b4630,T.DoubleSide),null,0,(u,v)=>{const a=(u-.5)*2*PI,e=(.5-v)*PI;return[.124*sin(a)*cos(e),-.124*cos(a)*cos(e),-.012+.010*sin(e)]});return{G,t:(TOP-y)/(TOP-HEM)}})
const seat=()=>{for(const b of buttons){const p=bend(sweatP(0,b.t,.062)),q=bend(sweatP(0,b.t+.02,.062)),r=bend(sweatP(.05,b.t,.062)),up=p.clone().sub(q).normalize(),rt=r.sub(p).normalize();b.G.position.copy(p);b.G.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(rt,up,rt.clone().cross(up)))}}
// collar and neck
const collarTex=(()=>{const W=2048,H=256,c=canvas(W,H),x=c.getContext('2d');woolBase(x,W,H);ribs(x,W,0,H,44);grain(x,W,H,8);return texture(c)})()
still(chestJ.inner,84,16,woolPaint(collarTex,{ao:'.30+.35*smoothstep(-.2,.9,N0.y)'}),TEALINK,.030,(u,v)=>{const a=(u-.5)*2*PI,f=PI*.75-v*2*PI,[x,z]=ringP(a,...COL,2),l=Math.hypot(x,z),o=.070*cos(f),y=collarY(a)+.100*sin(f);return[x*(1+o/l),y,z*(1+o/l)]},v=>ss(cos(PI*.75-v*2*PI),-.1,.35))
// a drawn line all round where the roll meets the knit
const collarLine=Array.from({length:97},(_,i)=>{const a=(i/96-.5)*2*PI,[cx,cz]=ringP(a,...COL,2),l=Math.hypot(cx,cz);let t=.02;for(;t<.3;t+=.002){const [x,y,z]=sweatP(a,t),d=(Math.hypot(x,z)-l)/.070,e=(y-collarY(a))/.100;if(d*d+e*e>1)break}return V(...sweatP(a,t,.010))})
still(chestJ.inner,96,8,inkMat(TEALINK,T.DoubleSide),null,0,(u,v)=>{const i=Math.round(u*96),p=collarLine[i],l=Math.hypot(p.x,p.z),f=v*2*PI,w=.027*(.85+.3*pencil(p.x,p.y,p.z)),o=1+w*cos(f)/l;return[p.x*o,p.y+w*sin(f),p.z*o]})
// a short neck in his own fur. Its top edge follows the chin (see THE CHIN), so the soft shadow painted there always falls right under it: deepest in front, light at the back
const neckTex=furTex(1024,256,(x,W,H)=>{for(let i=0;i<W;i+=4){const k=.42+.58*pow(.5+.5*cos((i/W-.5)*2*PI),.8),g=x.createLinearGradient(0,0,0,H);for(const [p,a] of [[0,.95],[.12,.88],[.30,.62],[.55,.34],[1,.26]])g.addColorStop(p,`rgba(84,70,64,${a*k})`);x.fillStyle=g;x.fillRect(i,0,4,H)}})
const neckP=(a,v)=>{const [x,z]=ringP(a,.75-.04*sin(v*PI),.51-.03*sin(v*PI),.63-.04*sin(v*PI),2);return V(x,lerp(-1.18,-1.86,v),z)}
const chinV=new Array(97).fill(.4),lift=new Array(97).fill(0),neck=soft(chestJ.inner,96,14,paint(neckTex,{...SOFT}),HEADINK,.026,(u,v)=>{const c=chinV[Math.round(u*96)];const p=neckP((u-.5)*2*PI,v<.1?lerp(max(0,c-.14),c,v/.1):min(1,c+(v-.1)/.9*.42)),k=1-.3*lift[Math.round(u*96)];p.x*=k;p.z*=k;return p},v=>ss(v,.10,.3))

// ---------- HIPS, belly patch and tail ----------
// hips and legs are one body: every point near a join is moved onto the smooth surface that wraps both, so a thigh swells out of the hip wherever it swings
const PEL={c:V(0,-3.22,-.07),r:V(1.05,.97,.97),n:2.35},BLEND=.34
const pelvP=(az,v)=>{const e=v*PI/2,q=2/PEL.n,c=pow(max(0,cos(e)),q),y=-pow(sin(e),q),[x,z]=ringP(az,1,1,1,2);return V(PEL.c.x+PEL.r.x*c*x,PEL.c.y+PEL.r.y*y,PEL.c.z+PEL.r.z*c*z).applyMatrix4(hipM)}
const _p=V(0,0,0),_g=V(0,0,0),_h=V(0,0,0)
// distance to the hips and to a leg, with the direction outward
const pelvD=(p,g)=>{_p.copy(p).applyMatrix4(hipI).sub(PEL.c);const n=PEL.n,x=abs(_p.x)/PEL.r.x,y=abs(_p.y)/PEL.r.y,z=abs(_p.z)/PEL.r.z,h=sqrt(x*x+z*z)||1e-6,k=pow(pow(h,n)+pow(y,n),1/n)||1e-6,a=pow(h/k,n-1),b=pow(y/k,n-1);g.set(a*x/h/PEL.r.x*sign(_p.x),b/PEL.r.y*sign(_p.y),a*z/h/PEL.r.z*sign(_p.z));const l=g.length()||1e-6;g.multiplyScalar(1/l).transformDirection(hipM);return(k-1)/l}
const legD=(L,p,g)=>{let best=1e9,bi=0,bt=0;const S=L.S;for(let i=0;i<S.length-1;i++){const a=S[i].p,d=S[i].d,t=max(0,min(1,((p.x-a.x)*d.x+(p.y-a.y)*d.y+(p.z-a.z)*d.z)/S[i].l)),x=p.x-a.x-d.x*t,y=p.y-a.y-d.y*t,z=p.z-a.z-d.z*t,q=x*x+y*y+z*z;if(q<best){best=q;bi=i;bt=t}}
 const A=S[bi],B=S[bi+1];g.copy(p).sub(A.p).addScaledVector(A.d,-bt);const l=g.length()||1e-6,u=g.dot(A.b)/l,w=g.dot(A.n)/l,x=lerp(A.x,B.x,bt),z=lerp(A.z,B.z,bt),R=1/sqrt(u*u/x/x+w*w/z/z+max(0,1-u*u-w*w)/x/x);g.multiplyScalar(1/l);return l-R}
// move the points of one part onto the shared surface; other(p,g) = distance to the part it joins
let fold=0;const weld=(pos,nor,N,other,k,lose,F)=>{for(let i=0;i<N;i++){const a=i*3;F[i]=1;_p2.set(pos[a],pos[a+1],pos[a+2]);const d=other(_p2,_g2);if(d>=k)continue;F[i]=1-ss(-d,-.05-.14*fold,.005-.05*fold);const h=max(0,min(1,.5-.5*d/k));_n2.set(nor[a],nor[a+1],nor[a+2]);if(d<=-k){_p2.addScaledVector(_n2,-.02)}
 else{const m=d*h-k*h*(1-h);_h.copy(_n2).multiplyScalar(1-h).addScaledVector(_g2,h);const l=max(.45,_h.length());_h.normalize();_p2.addScaledVector(_h,min(.16,max(-.30,-m/l))-lose*ss(-d,.0,.06));nor[a]=_h.x;nor[a+1]=_h.y;nor[a+2]=_h.z}
 pos[a]=_p2.x;pos[a+1]=_p2.y;pos[a+2]=_p2.z}}
const _p2=V(0,0,0),_g2=V(0,0,0),_n2=V(0,0,0),_g3=V(0,0,0)
const pelvTex=furTex(2048,512,(x,W,H)=>{const E=(k,a)=>{x.fillStyle=`rgba(222,212,202,${a})`;x.beginPath();x.ellipse(W/2,H*.30,W*.150*k,H*.52*k,0,0,7);x.fill()};for(let i=0;i<9;i++)E(1.05-.013*i,.26);E(.93,1);for(let i=0;i<200;i++){const a=W/2+(rnd()-.5)*W*.24,b=rnd()*H*.72;x.strokeStyle='rgba(245,240,233,.4)';x.lineWidth=1.4;x.beginPath();x.moveTo(a,b);x.lineTo(a+rnd()*4-2,b+14);x.stroke()}
},2600)
const pelvis={};Object.assign(pelvis,soft(lifted,72,34,paint(pelvTex,{...SOFT,ao:'max(smoothstep(-4.25,-3.60,p.y)*.55,(1.-smoothstep(.02,.62,abs(p.x)))*smoothstep(.25,-.65,N0.x*sign(p.x))*.75)+(1.-smoothstep(-5.06,-4.86,p.y))*.30'}),HEADINK,.030,(u,v)=>pelvP((u-.5)*2*PI,v),()=>1,(P,n,N)=>{if(!legs[1]?.S||!legs[-1]?.S)return;weld(P,n,N,(p,g)=>{const a=legD(legs[-1],p,g),b=legD(legs[1],p,_g3);if(b<a){g.copy(_g3);return b}return a},BLEND,.05,pelvis.F??=new Float32Array(N));return pelvis.F}))
const tailJ=joint(V(0,-3.62,-.90),hipJ.inner);root=new T.Group();root.position.z=.15;tailJ.inner.add(root)
plume([[0,-3.66,-.98],[0,-3.62,-1.18],[0,-3.50,-1.34],[0,-3.30,-1.42]],.150,.024)
plume([[0,-3.72,-.98],[0,-3.72,-1.20],[0,-3.68,-1.38],[0,-3.56,-1.52]],.140,.024)
plume([[0,-3.78,-.96],[0,-3.82,-1.12],[0,-3.84,-1.28],[0,-3.80,-1.42]],.125,.024)
root=skull

// ---------- limbs: a tube along shoulder-elbow-wrist or hip-knee-ankle ----------
function ik(a,b,l1,l2,pole,stretch=1.35){const d=b.clone().sub(a);let n=d.length()||1e-4;const L=(l1+l2)*.999;let k=1;if(n>L){k=min(stretch,n/L);if(n>L*k){d.multiplyScalar(L*k/n);n=L*k}}l1*=k;l2*=k
 const u=d.clone().normalize(),e=pole.clone().addScaledVector(u,-pole.dot(u));if(e.lengthSq()<1e-6)e.set(0,0,-1);e.normalize();const c=(l1*l1+n*n-l2*l2)/(2*n),h=sqrt(max(0,l1*l1-c*c));return{mid:a.clone().addScaledVector(u,c).addScaledVector(e,h),end:a.clone().add(d)}}
// frames along a curve, carried without twisting from a first "front" direction
function spine(pts,front,N=40,even=0){const c=new T.CatmullRomCurve3(pts,false,'centripetal'),F=[];let n=front.clone()
 for(let i=0;i<=N;i++){const p=even?c.getPointAt(i/N):c.getPoint(i/N),t=even?c.getTangentAt(i/N):c.getTangent(i/N);n=n.addScaledVector(t,-n.dot(t)).normalize();F.push({p,t,n:n.clone(),b:n.clone().cross(t)})}
 return v=>{const f=min(N-1e-6,max(0,v*N)),i=floor(f),k=f-i,A=F[i],B=F[i+1];return{p:A.p.clone().lerp(B.p,k),t:A.t.clone().lerp(B.t,k).normalize(),n:A.n.clone().lerp(B.n,k).normalize(),b:A.b.clone().lerp(B.b,k).normalize()}}}
const tube=(S,r,capA=0)=>(u,v)=>{const f=S(v),[x,z]=r(v),a=(u-.5)*2*PI;return f.p.addScaledVector(f.b,x*sin(a)).addScaledVector(f.n,z*cos(a))}

// ---------- ARMS: sleeve, cuff, hand ----------
// the shoulder: near the sweater the sleeve takes on the sweater's own knit, shading and direction, so the two run together with no edge, wherever the arm is.
// Each point of the upper sleeve gets the nearest place on the sweater (jm), the way that place faces (jn), and q = how much of its light is its own, the shade there, how much of its knit is its own (this changes quickly, so the two patterns don't mix), and the paint's dark there.
const JA=128,JT=72,JP=[],JN=[],JB=.004,JW=.24
for(let i=0;i<=JA;i++)for(let j=0;j<=JT;j++)JP.push(V(...sweatP((i/JA-.5)*2*PI,j/JT)))
for(let i=0;i<=JA;i++)for(let j=0;j<=JT;j++){const at=(a,b)=>JP[((a+JA)%JA)*(JT+1)+max(0,min(JT,b))];JN.push(at(i,j+1).clone().sub(at(i,j-1)).cross(at(i+1,j).clone().sub(at(i-1,j))).normalize())}
const joinWool=m=>{m.uniforms.map2={value:sweatTex};m.vertexShader='attribute vec2 jm;attribute vec4 jq;attribute vec3 jn;varying vec2 um;varying vec4 q;'+m.vertexShader.replace('n=normalMatrix*normal;','q=jq;um=jm;n=normalMatrix*mix(jn,normal,jq.x);')
 m.fragmentShader=m.fragmentShader.replace('varying vec2 u;','uniform sampler2D map2;varying vec2 u,um;varying vec4 q;').replace('texture2D(map,u).rgb','mix(texture2D(map2,um).rgb,pow(mix(pow(texture2D(map,u).rgb,vec3(1./2.2)),vec3(.094,.275,.290),q.w*(1.-q.x)),vec3(2.2)),q.z)');return m}
const dusk=y=>{const e=(-1.66-y)/.26;return e<.45?lerp(.36,.14,cl(e/.45)):lerp(.14,0,cl((e-.45)/.55))} // the dark painted into the top of the sweater
const _jp=V(0,0,0),_jh=V(0,0,0),_js=V(0,0,0),_jm=V(0,0,0),_jq=new T.Quaternion()
const joinOn=(o,nu)=>{const N=o.pos.length/3,w=nu+1,nv=N/w-1,mk=(k,n)=>{const a=new T.BufferAttribute(new Float32Array(N*n),n);o.geo.setAttribute(k,a);return a},M=mk('jm',2),Q=mk('jq',4),D=mk('jn',3)
 return pos=>{for(let i=0;i<N;i++){const own=ss(floor(i/w)/nv,.34,.58);if(own>=1){Q.setXYZW(i,1,0,1,0);D.setXYZ(i,0,1,0);continue}
  _jp.set(pos[i*3],pos[i*3+1],pos[i*3+2]);_jh.copy(_jp).sub(C0).applyQuaternion(chestQ).add(C0) // the same point as the hips see it
  const k=ss(_jp.y,-3.45,-2.1);if(k<1)_jp.copy(_jh).sub(C0).applyQuaternion(_jq.copy(ID).slerp(chestQ,k).invert()).add(C0) // the bend of the waist taken out
  const [,f,b]=sweat(_jp.y),a=(atan2(_jp.x,_jp.z-(f-b)/2)/(2*PI)+.5)*JA,a0=min(JA-1,floor(a)),A=a0*(JT+1),B=A+JT+1,fa=a-a0,y=j=>lerp(JP[A+j].y,JP[B+j].y,fa)
  let lo=0,hi=JT;while(hi-lo>1){const m=(lo+hi)>>1;if(y(m)>_jp.y)lo=m;else hi=m}
  const fj=cl((y(lo)-_jp.y)/max(1e-6,y(lo)-y(hi))),W=[(1-fa)*(1-fj),fa*(1-fj),(1-fa)*fj,fa*fj];_js.set(0,0,0);_jm.set(0,0,0);[A+lo,B+lo,A+hi,B+hi].forEach((q,e)=>{_js.addScaledVector(JP[q],W[e]);_jm.addScaledVector(JN[q],W[e])});_jm.normalize()
  const d=_jp.sub(_js).dot(_jm);M.setXY(i,a/JA,1-(lo+fj)/JT*ROLL);D.setXYZ(i,_jm.x,_jm.y,_jm.z)
  Q.setXYZW(i,max(own,ss(d,JB,JW)),ss(abs(_jh.x),.75,1.2)*.22+ss(_jh.y,-2.0,-1.6)*.35,max(own,ss(d,JB,.05)),dusk(lerp(TOP,HEM,(lo+fj)/JT)))}
  M.needsUpdate=Q.needsUpdate=D.needsUpdate=true}}
const sleeveTex=(()=>{const W=1536,H=1024,c=canvas(W,H),x=c.getContext('2d'),w=20,Y=v=>v*H;woolBase(x,W,H)
 poly(x,[[0,Y(.30)],[W,Y(.30)]],w,WHITE);poly(x,[[0,Y(.52)],[W,Y(.52)]],w,WHITE);const n=9;poly(x,Array.from({length:2*n+1},(_,i)=>[i*W/2/n,Y(i%2?.355:.455)]),w,WHITE)
 for(let i=0;i<=2*n;i++){x.fillStyle=WHITE;x.beginPath();x.arc(i*W/2/n,Y(i%2?.455:.355),11,0,7);x.fill()}
 knit(x,W,H,39,34);grain(x,W,H,8);return texture(c)})()
const cuffTex=(()=>{const W=1024,H=256,c=canvas(W,H),x=c.getContext('2d');woolBase(x,W,H);ribs(x,W,0,H,16);grain(x,W,H,8);return texture(c)})()
const handMat=paint(furTex(512,512),{...SOFT}),wool=joinWool(woolPaint(sleeveTex,{ao:'q.y*(1.-q.x)'})),cuffMat=woolPaint(cuffTex),L1=1.00,L2=.82
const SH=s=>V(s*.76,-1.83,-.12)
const REST={hand:s=>V(s*1.62,-3.22,-.24),pole:s=>V(s*.40,-.2,-1)}
const slr=v=>{const k=v<.06?sqrt(v/.06)*.98+.02:1,[x,z]=SL(v);return[x*k,z*k]},SL=table([[0,.34,.46],[.3,.355,.45],[.6,.330,.395],[.85,.302,.340],[1,.268,.298]])
const cfr=v=>{const f=PI*.62-v*PI*1.75,k=.018*pow(max(0,cos(f)),.6)+(f<-PI/2?-.09*pow(-cos(f),1):0)+.022;return[.272+k,.302+k]}
// ---------- HANDS ----------
// One skin over a simple skeleton, planned from a real hand: hand bones fan out from the wrist to an arched row of knuckles, the fingers
// step down in length and bend a little, and the thumb grows from low on the palm and sits in front of it. Three fingers and a thumb, short and soft.
// Local: wrist at 0, fingers down -y, back of the hand +z, palm -z, thumb at -x (mirrored for the other hand).
const HB={wrist:[V(.0,.24,0),.195,V(0,-.02,0),.185],
 fingers:[ // knuckle, middle joint, tip, and their radii
  [V(-.150,-.345,.012),V(-.172,-.490,-.004),V(-.170,-.610,-.050),.094,.088,.076],
  [V(.020,-.375,.022),V(.022,-.535,.006),V(.020,-.665,-.046),.098,.091,.079],
  [V(.180,-.335,.0),V(.200,-.460,-.016),V(.196,-.565,-.058),.088,.081,.070]],
 thumb:[V(-.100,-.070,-.040),V(-.250,-.190,-.090),V(-.318,-.345,-.122),.108,.086,.073]}
const smin=(a,b,k)=>{const h=max(0,k-abs(a-b))/k;return min(a,b)-h*h*k*.25}
const bone=(x,y,z,a,b,ra,rb,flat=1)=>{const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,px=x-a.x,py=y-a.y,pz=z-a.z,t=min(1,max(0,(px*dx+py*dy+pz*dz)/(dx*dx+dy*dy+dz*dz)));return Math.hypot(px-dx*t,py-dy*t,(pz-dz*t)*flat)-(ra+(rb-ra)*t)}
const handD=(x,y,z)=>{const W=HB.wrist;let palm=bone(x,y,z,W[0],W[2],W[1],W[3],1.12),f=9
 for(const q of HB.fingers){palm=smin(palm,bone(x,y,z,V(q[0].x*.35,-.03,-.005),q[0],.150,q[3]*1.04,1.10),.09);f=smin(f,smin(bone(x,y,z,q[0],q[1],q[3],q[4]),bone(x,y,z,q[1],q[2],q[4],q[5]),.02),.016)}
 const t=HB.thumb,th=smin(bone(x,y,z,t[0],t[1],t[3],t[4]),bone(x,y,z,t[1],t[2],t[4],t[5]),.025)
 return smin(smin(palm,f,.050),th,.055)}
const HAND=(()=>{ // surface nets: one smooth skin round the bones
 const S=.021,lo=[-.42,-.80,-.27],n=[38,51,25],P=[],I=[],id=new Int32Array(n[0]*n[1]*n[2]).fill(-1),D=new Float32Array(n[0]*n[1]*n[2]),K=(i,j,k)=>i+n[0]*(j+n[1]*k)
 for(let k=0;k<n[2];k++)for(let j=0;j<n[1];j++)for(let i=0;i<n[0];i++)D[K(i,j,k)]=handD(lo[0]+i*S,lo[1]+j*S,lo[2]+k*S)
 for(let k=0;k<n[2]-1;k++)for(let j=0;j<n[1]-1;j++)for(let i=0;i<n[0]-1;i++){let c=0,sx=0,sy=0,sz=0
  for(const [a,b] of [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]]){const A=D[K(i+(a&1),j+(a>>1&1),k+(a>>2))],B=D[K(i+(b&1),j+(b>>1&1),k+(b>>2))];if(A<0!==B<0){const t=A/(A-B);c++;sx+=(a&1)+((b&1)-(a&1))*t;sy+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;sz+=(a>>2)+((b>>2)-(a>>2))*t}}
  if(c){id[K(i,j,k)]=P.length/3;P.push(lo[0]+(i+sx/c)*S,lo[1]+(j+sy/c)*S,lo[2]+(k+sz/c)*S)}}
 const quad=(a,b,c,d,f)=>{if(min(a,b,c,d)<0)return;f?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)}
 for(let k=1;k<n[2]-1;k++)for(let j=1;j<n[1]-1;j++)for(let i=1;i<n[0]-1;i++){const o=D[K(i,j,k)]<0
  if(o!==D[K(i+1,j,k)]<0)quad(id[K(i,j-1,k-1)],id[K(i,j,k-1)],id[K(i,j,k)],id[K(i,j-1,k)],o)
  if(o!==D[K(i,j+1,k)]<0)quad(id[K(i-1,j,k-1)],id[K(i-1,j,k)],id[K(i,j,k)],id[K(i,j,k-1)],o)
  if(o!==D[K(i,j,k+1)]<0)quad(id[K(i-1,j-1,k)],id[K(i,j-1,k)],id[K(i,j,k)],id[K(i-1,j,k)],o)}
 // how much each finger (knuckle, middle joint) and the thumb carries each bit of skin, smoothed so the webs stretch
 const M=P.length/3;let B=new Float32Array(M*7);for(let i=0;i<M;i++){const [x,y,z]=P.slice(i*3,i*3+3),d=HB.fingers.map(q=>min(bone(x,y,z,q[0],q[1],q[3],q[4]),bone(x,y,z,q[1],q[2],q[4],q[5]))),t=HB.thumb,dt=min(bone(x,y,z,t[0],t[1],t[3],t[4]),bone(x,y,z,t[1],t[2],t[4],t[5])),f=d.indexOf(min(...d)),q=HB.fingers[f]
  if(dt<d[f]&&x<-.10&&y>-.50)B[i*7+6]=ss(-x-z*.4,.15,.26);else{B[i*7+f*2]=ss(q[0].y-y,-.05,.06);B[i*7+f*2+1]=ss(q[1].y-y,-.05,.05)}}
 for(let k=0;k<7;k++){const S=new Float32Array(M*7),c=new Float32Array(M);for(let q=0;q<I.length;q+=3)for(const [a,b] of [[0,1],[1,2],[2,0]]){const A=I[q+a],C=I[q+b];c[A]++;c[C]++;for(let e=0;e<7;e++){S[A*7+e]+=B[C*7+e];S[C*7+e]+=B[A*7+e]}}for(let i=0;i<M;i++)for(let e=0;e<7;e++)S[i*7+e]=.3*B[i*7+e]+.7*S[i*7+e]/c[i];B=S}
 // the pencil line fades in the hollows between fingers, where it would only make specks
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const nn=g.attributes.normal.array;let E=new Float32Array(M);{const S=new Float32Array(M*3),c=new Float32Array(M);for(let q=0;q<I.length;q+=3)for(const [a,b] of [[0,1],[1,2],[2,0]]){const A=I[q+a],C=I[q+b];c[A]++;c[C]++;for(let e=0;e<3;e++){S[A*3+e]+=P[C*3+e];S[C*3+e]+=P[A*3+e]}}
  for(let i=0;i<M;i++){let d=0;for(let e=0;e<3;e++)d+=(S[i*3+e]/c[i]-P[i*3+e])*nn[i*3+e];E[i]=1-ss(d,.0004,.0026)}
  for(let k=0;k<3;k++){const T2=new Float32Array(M),c=new Float32Array(M);for(let q=0;q<I.length;q+=3)for(const [a,b] of [[0,1],[1,2],[2,0]]){const A=I[q+a],C=I[q+b];c[A]++;c[C]++;T2[A]+=E[C];T2[C]+=E[A]}for(let i=0;i<M;i++)E[i]=.5*E[i]+.5*T2[i]/c[i]}}
 return{P,I,B,E}})()
function handOn(H,s){const N=HAND.P.length/3,pos=new Float32Array(N*3),out=new Float32Array(N*3),uv=[],idx=[];for(let i=0;i<N;i++)uv.push(.5+HAND.P[i*3]*.9,.95+HAND.P[i*3+1])
 for(let i=0;i<HAND.I.length;i+=3)idx.push(HAND.I[i],...(s>0?[HAND.I[i+1],HAND.I[i+2]]:[HAND.I[i+2],HAND.I[i+1]]))
 const g=new T.BufferGeometry(),o=new T.BufferGeometry();for(const [q,a] of [[g,pos],[o,out]]){q.setAttribute('position',new T.BufferAttribute(a,3));q.setIndex(idx)}g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const m=new T.Mesh(g,handMat),l=new T.Mesh(o,inkMat(HEADINK));m.castShadow=true;m.frustumCulled=l.frustumCulled=false;H.add(m,l);let was=''
 // curls = [finger by the thumb, middle, outer, thumb]; a missing one follows curl. An optional fifth number makes the first finger that much longer, so a point reads from far away
 return(curl,spread,curls)=>{const C=[0,1,2,3].map(f=>curls?.[f]??curl).concat(curls?.[4]??0),key=C.map(c=>c.toFixed(3)).join()+spread.toFixed(3);if(key===was)return;was=key;const p=V(0,0,0),X=V(1,0,0),Z=V(0,0,1),TA=V(.35,-.75,.55).normalize(),TD=V(0,0,0)
  const o0=V(0,0,0),q0=V(0,0,0),W=HAND.B
  for(let i=0;i<N;i++){o0.set(HAND.P[i*3],HAND.P[i*3+1],HAND.P[i*3+2]);p.copy(o0)
   for(let f=0;f<3;f++){const a=W[i*7+f*2],b=W[i*7+f*2+1];if(a+b<.002)continue;const q=HB.fingers[f];q0.copy(o0);if(!f&&C[4])q0.addScaledVector(TD.copy(q[2]).sub(q[1]).normalize(),C[4]*(.4*a+.6*b));q0.sub(q[1]).applyAxisAngle(X,b*(.02+1.35*C[f])).add(q[1]).sub(q[0]).applyAxisAngle(X,a*1.05*C[f]).applyAxisAngle(Z,a*[-.16,.03,.24][f]*spread).add(q[0]);p.add(q0).sub(o0)}
   const a=W[i*7+6];if(a>.002){const q=HB.thumb;q0.copy(o0).sub(q[0]).applyAxisAngle(Z,-a*.62*spread).applyAxisAngle(TA,-a*.55*C[3]).add(q[0]);p.add(q0).sub(o0)}
   pos[i*3]=p.x*s;pos[i*3+1]=p.y;pos[i*3+2]=p.z}
  g.attributes.position.needsUpdate=true;g.computeVertexNormals();const n=g.attributes.normal.array;for(let i=0;i<N;i++){const w=.022*HAND.E[i]*pencil(pos[i*3],pos[i*3+1],pos[i*3+2]);for(let c=0;c<3;c++)out[i*3+c]=pos[i*3+c]+n[i*3+c]*w}o.attributes.position.needsUpdate=true}}
const arms={}
for(const s of [-1,1]){const A=arms[s]={hand:REST.hand(s),pole:REST.pole(s),turn:new T.Euler(0,s*.85,0,'YXZ'),curl:0,curls:null,spread:0,last:''}
 const zero=()=>[0,0,0];let join=null;A.sleeve=soft(chestJ.inner,36,40,wool,TEALINK,.032,(u,v)=>[u,v,0],()=>1,pos=>{join?.(pos)});{const g=A.sleeve.skin.geometry;join=joinOn({geo:g,pos:g.attributes.position.array},36)}A.cuff=soft(chestJ.inner,36,22,cuffMat,TEALINK,.028,(u,v)=>[u,v,0],v=>1-ss(v,.80,.90));A.sleeve.w=A.cuff.w=0
 const H=A.H=new T.Group();chestJ.inner.add(H);A.skin=handOn(H,s)}
const _m=new T.Matrix4()
function poseArm(s){const A=arms[s],key=[A.hand.x,A.hand.y,A.hand.z,A.pole.x,A.pole.y,A.pole.z,chestQ.x,chestQ.y,chestQ.z,chestQ.w].map(v=>v.toFixed(4)).join();let f=A.end
 if(key!==A.last){A.last=key;const S=SH(s),{mid,end}=ik(S,A.hand,L1,L2,A.pole),d0=V(s*.72,-.68,-.12).normalize(),d=mid.clone().sub(S).normalize(),front=V(0,0,1).applyQuaternion(new T.Quaternion().setFromUnitVectors(d0,d))
  const sp=spine([S.clone().addScaledVector(d,-.10),S.clone().addScaledVector(d,.35),mid.clone().addScaledVector(d,-.12).lerp(mid.clone().lerp(end,.12),.5),end],front)
  A.sleeve.redraw(tube(sp,slr));const e=sp(1),cuff=(u,v)=>{const g=sp(1),h=min(1,v/.84),w=max(0,v-.84)/.16,[x,z]=cfr(h).map(q=>lerp(q,.10,w)),a=(u-.5)*2*PI,k=lerp(-.185,.050,.5-.5*cos(h*PI))-.10*sqrt(w);return g.p.addScaledVector(g.t,k).addScaledVector(g.b,x*sin(a)).addScaledVector(g.n,z*cos(a))}
  A.cuff.redraw(cuff);f=A.end=e;A.elbow=mid}
 A.H.position.copy(f.p);A.H.quaternion.setFromRotationMatrix(_m.makeBasis(f.b,f.t.clone().negate(),f.n)).multiply(new T.Quaternion().setFromEuler(new T.Euler(0,s*.42,-s*.26,'YXZ'))).multiply(new T.Quaternion().setFromEuler(A.turn))
 A.skin(A.curl,A.spread,A.curls)}

// ---------- LEGS AND FEET: feet stay where they are put on the ground ----------
const legTex=furTex(1024,1024,(x,W,H)=>{for(let i=0;i<16;i++){const a=W/2+(rnd()-.5)*W*.26,b=H*(.17+.09*rnd());x.strokeStyle='rgba(236,235,230,.6)';x.lineWidth=4;x.beginPath();x.moveTo(a,b);x.lineTo(a+rnd()*6-3,b+24+16*rnd());x.stroke()}}),legMat=paint(legTex,{...SOFT,ao:'max(smoothstep(-4.25,-3.60,p.y)*.55,(1.-smoothstep(.02,.62,abs(p.x)))*smoothstep(.25,-.65,N0.x*sign(p.x))*.75)+(1.-smoothstep(-5.06,-4.86,p.y))*.30'}),footMat=paint(furTex(512,512),{...SOFT})
const LR=table([[0,.42,.44],[.12,.545,.55],[.32,.55,.565],[.56,.475,.49],[.80,.385,.40],[1,.335,.35]]),K1=0.525,K2=0.525
const HJ=s=>V(s*.57,-3.60,-.18),AN=.40,ANK=.015 // ankle height over the ground
const strokeMat=inkMat(0x5d5450,T.DoubleSide),padMat=paint(furTex(64,64,(x,W,H)=>{x.fillStyle='#8d7a74';x.fillRect(0,0,W,H)},0),{side:T.DoubleSide})
// the foot is the end of the leg's own skin: rings that spread from the ankle to the sole, so there is no seam
const LEGV=.62,rim=a=>{const k=cos(a),z=k>0?.66*pow(k,.90):-.365*pow(-k,.8),w=.385+.095*ss(k,-.2,.8);return[w*sign(sin(a))*pow(abs(sin(a)),.92),z]}
const FR=table([[0,.40,0,0],[.12,.362,.09,.20],[.24,.322,.32,.46],[.36,.275,.60,.71],[.50,.220,.87,.92],[.63,.160,1,1],[.75,.092,.96,.97],[.85,.038,.82,.85],[.93,.006,.58,.64],[1,0,.58,.64]]) // height, how far toward the full footprint (sides, toes)
const footP=(a,w)=>{const [y,gs,gt]=FR(w),[x,z]=rim(a),k=cos(a),g=lerp(gs,k>0?gt:min(1,gs*1.1),abs(k)),toe=(exp(-pow((a-.30)/.105,2))+exp(-pow((a+.30)/.105,2)))*ss(w,.30,.52)*(1-ss(w,.86,.93)),c=w>.93?(1-w)/.07:1
 const X=lerp(.335*sin(a),x,g),Z=lerp(.35*cos(a),z,g),n=(1-.085*toe)*(w>.93?c:1);return[X*n,y-.035*toe*ss(y,.0,.10),Z*n]}
for(const s of [-1,1]){const L=legs[s]={foot:V(s*.57,0,-.24),yaw:s*.40,pitch:0,roll:0,pole:V(s*.12,0,1),last:''}
 L.leg=soft(lifted,72,64,legMat,HEADINK,.030,(u,v)=>[u,v,0],v=>1-.65*exp(-pow((v-.625)/.028,2)),(P,n,N)=>{if(!L.S)return;fold=ss(1-L.reach,.22,.50);const F=L.fade??=new Float32Array(N).fill(1),M=73*42;weld(P,n,M,pelvD,BLEND,.05,F);for(let i=0;i<N;i++){if(i>=M)F[i]=1;{const v=floor(i/73)/64;F[i]*=(1-.92*fold*ss(v,.34,.44)*(1-ss(v,.64,.70)))*(1-.95*L.kink*ss(v,.50,.57)*(1-ss(v,.66,.72)))}_p2.set(P[i*3],P[i*3+1],P[i*3+2]);F[i]*=ss(legD(L,_p2,_g2),-.045,-.012)}return F})
 const F=L.F=new T.Group();F.name='foot'+s;lifted.add(F)
 const stroke=(pt,r0,n=24)=>{const c=new T.CatmullRomCurve3(Array.from({length:11},(_,i)=>V(...pt(i/10))));F.add(new T.Mesh(grid(6,n,(u,v)=>{const q=c.getPoint(v),t=c.getTangent(v),n=V(0,1,.6).addScaledVector(t,-V(0,1,.6).dot(t)).normalize(),b=t.clone().cross(n),r=r0(v),h=u*2*PI;return q.addScaledVector(n,.008+r*cos(h)).addScaledVector(b,r*sin(h)).toArray()},true),strokeMat))}
 for(const a of [-.30,.30])stroke(v=>footP(a,lerp(.82,.42,v)),v=>.0165*pow(max(0,min(1,(1-v)*4,v*6+.05)),.6))
 stroke(v=>footP(lerp(-.88,.88,v),ANK+.085*pow(sin(PI*v),1.3)),v=>.0135*pow(max(0,sin(PI*v)),.6),36)
 const pad=(x,z,rx,rz)=>F.add(new T.Mesh(grid(20,10,(u,v)=>{const a=u*2*PI,e=(v-.5)*PI;return[x+rx*cos(e)*cos(a),.008-.020*sin(e)*-1-.012,z+rz*cos(e)*sin(a)]},true),padMat));pad(0,.02,.215,.175);for(const [x,z] of [[-.20,.33],[0,.41],[.20,.33]])pad(x,z,.082,.085)}
const _v=V(0,0,0)
function poseLeg(s){const L=legs[s];const H=HJ(s).sub(HIPP).applyMatrix4(hipJ.pivot.matrix)
 L.F.position.set(L.foot.x,L.foot.y-GROUND,L.foot.z);L.F.rotation.set(L.pitch,L.yaw,L.roll,'YXZ');L.F.updateMatrix()
 const A=V(0,AN,0).applyMatrix4(L.F.matrix),B=V(0,AN-.16,.0).applyMatrix4(L.F.matrix),fwd=V(0,0,1).transformDirection(L.F.matrix),up=A.clone().sub(B).normalize(),key=[...H,...A,...B,...L.pole,...hipM.elements].map(v=>v.toFixed(4)).join();if(key===L.last)return 0;L.last=key
 L.reach=H.distanceTo(A)/(K1+K2);const {mid}=ik(H,A,K1,K2,L.pole,1.5),slim=1-.10*ss(1-L.reach,.10,.45);L.kink=ss(1-mid.clone().sub(A).normalize().dot(up),.02,.10);const top=V(0,1,0).applyQuaternion(hipJ.pivot.quaternion)
 const sp=spine([H.clone().addScaledVector(top,.20),mid,A.clone().addScaledVector(up,.16),A],fwd,40,1);L.knee=mid
 L.S=Array.from({length:15},(_,i)=>{const q=i/14,f=sp(q),[x,z]=LR(q).map(r=>r*slim);return{p:f.p,b:f.b,n:f.n,x,z}});L.S.forEach((a,i)=>{const b=L.S[i+1];if(b){a.d=b.p.clone().sub(a.p);a.l=a.d.lengthSq()||1e-6}})
 L.leg.redraw((u,v)=>{const a=(u-.5)*2*PI,q=min(1,v/LEGV),f=sp(q),[x,z]=LR(q).map(r=>r*slim),k=q<.10?sqrt(max(0,1-pow(1-q/.10,2))):1,p=f.p.addScaledVector(f.b,x*k*sin(a)).addScaledVector(f.n,z*k*cos(a));if(v<=LEGV)return p
  const w=(v-LEGV)/(1-LEGV),t=V(...footP(a,w)).applyMatrix4(L.F.matrix);return p.addScaledVector(up,FR(w)[0]-AN).lerp(t,ss(w,0,.12))});return 1}

// ---------- THE MOUTH THAT TALKS ----------
// shut = the approved pencil smile, untouched. Open = the same smile becomes the upper lip and the chin drops.
const [headMesh,headLine]=skull.children,smilePens=skull.children.filter(o=>o.material===LINE),SMILE=[smilePens[0],smilePens[2],smilePens[3]]
const mouthC=canvas(1024,606),mx=mouthC.getContext('2d'),mouthT=texture(mouthC),MW=1.20,MT=-.79,MB=-1.50,mk=1024/MW,MX=x=>512+x*mk,MY=y=>(MT-y)/(MT-MB)*606
const mouthG=grid(48,30,()=>[0,0,0]),mouthM=new T.Mesh(mouthG,MASK(mouthT));mouthM.renderOrder=5;mouthM.visible=false;mouthM.frustumCulled=false;skull.add(mouthM)
const mouthRest=[];for(let j=0;j<=30;j++)for(let i=0;i<=48;i++){const x=(i/48-.5)*MW,y=lerp(MT,MB,j/30),p=surf(x,y+FU,.007);mouthRest.push(p.x,p.y,p.z);mouthG.attributes.uv.setXY(j*49+i,i/48,1-j/30)}
{const q=withSide(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(Float32Array.from(mouthRest),3)));mouthG.setAttribute('dz',q.attributes.dz)}
const UP=[[-.425,-.874],[-.363,-.942],[-.265,-1.0],[-.154,-1.025],[-.055,-1.018],[0,-.997]],upLip=new T.CatmullRomCurve3([...UP,...UP.slice(0,-1).reverse().map(p=>[-p[0],p[1]])].map(p=>V(p[0],p[1],0)))
// chin and jaw follow: the skin under the mouth moves down and the inside of the mouth sinks in
const chin=(P,R,open)=>{for(let i=0;i<P.length;i+=3){const x=R[i],y1=R[i+1],y=y1-FU,z=R[i+2];if(z<.2||y>-.8){P[i]=x;P[i+1]=y1;P[i+2]=z;continue}
 const g=exp(-pow(x/.72,2))*ss(-y,.98,1.30)*open,h=exp(-pow(x/.30,2)-pow((y+1.10)/.13,2))*open;P[i]=x;P[i+1]=y1-.215*g;P[i+2]=z-.115*h+.02*g}}
const chinSet=[headMesh.geometry,headLine.geometry,mouthG].map((g,i)=>({g,rest:i<2?g.attributes.position.array.slice():Float32Array.from(mouthRest)}))
let mouthKey=''
function setMouth(open=0,wide=0){open=cl(open);const key=open.toFixed(3)+wide.toFixed(3);if(key===mouthKey)return;mouthKey=key
 const shut=open<.03&&abs(wide)<.03;for(const o of SMILE)o.visible=shut;mouthM.visible=!shut
 for(const {g,rest} of chinSet){chin(g.attributes.position.array,rest,open);g.attributes.position.needsUpdate=true;if(g!==headLine.geometry&&g!==mouthG){g.computeVertexNormals();const n=g.attributes.normal;for(let j=0;j<=HV;j++){const a=j*(HU+1),b=a+HU,v=V(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,...v);n.setXYZ(b,...v)}}}
 if(shut)return
 const x=mx,r=min(1,max(0,-wide)),w=max(0,wide),sx=1-.52*r+.10*w-.13*open*(1-.5*w),D=.295*open*(1-.10*w),P=[],Q=[],lift=.03*w
 for(let i=0;i<=60;i++){const p=upLip.getPoint(i/60),e=abs(p.x)/.431;let y=p.y+lift*e*e;y=lerp(y,-1.0-.03*(1-e*e),r*.85);P.push([p.x*sx,y+.02*open*(1-e)])}
 for(let i=0;i<=60;i++){const u=P[i],e=min(1,abs(u[0])/(.431*sx));yc=P[0][1],yb=lerp(-1.075,-1.03,r)-D;Q.push([u[0],min(u[1],yc-(yc-yb)*sqrt(max(0,1-pow(e,2.25))))])} // the lower lip is half an oval, corner to corner
 for(const i of [0,60])Q[i]=P[i].slice()
 // rounded lips for "oo" and "oh"
 if(r>0){const R=ss(r,0,1),rx=.130+.095*open,ry=.045+.178*open,cy=-.995-ry;for(let i=0;i<=60;i++){const t=PI*(1-i/60),a=rx*cos(t),b=ry*sin(t);P[i]=[lerp(P[i][0],a,R),lerp(P[i][1],cy+b,R)];Q[i]=[lerp(Q[i][0],a,R),lerp(Q[i][1],cy-b,R)]}}
 x.clearRect(0,0,1024,606);x.lineCap=x.lineJoin='round';const go=()=>{x.beginPath();for(const p of P)x.lineTo(MX(p[0]),MY(p[1]));for(let i=60;i>=0;i--)x.lineTo(MX(Q[i][0]),MY(Q[i][1]));x.closePath()}
 go();const g=x.createLinearGradient(0,MY(-1.0),0,MY(-1.05-D));g.addColorStop(0,'#3a1a1d');g.addColorStop(1,'#6b3033');x.fillStyle=g;x.fill();x.save();go();x.clip()
 x.fillStyle='#d88a85';x.beginPath();x.ellipse(MX(0),MY(-1.075-D*1.02),.235*sx*mk,(.06+D*.52)*mk*.98,0,0,7);x.fill();x.strokeStyle='rgba(176,96,96,.65)';x.lineWidth=7;x.beginPath();x.moveTo(MX(0),MY(-1.07-D*.62));x.lineTo(MX(0),MY(-1.07-D));x.stroke();x.restore()
 x.strokeStyle='#4c423e';x.lineWidth=.036*mk;x.beginPath();for(const p of P)x.lineTo(MX(p[0]),MY(p[1]));x.stroke();x.lineWidth=.030*mk;x.beginPath();for(const p of Q)x.lineTo(MX(p[0]),MY(p[1]));x.stroke()
 const k=1-r;if(k>.05)for(const s of [-1,1]){const [a,b]=P[s<0?0:60];x.lineWidth=.034*mk*k;x.beginPath();x.moveTo(MX(a+s*.052*k),MY(b-.050*k));x.quadraticCurveTo(MX(a+s*.02*k),MY(b-.012*k),MX(a-s*.018*k),MY(b+.012*k));x.stroke()}
 mouthT.needsUpdate=true}

// ---------- THE CHIN ----------
// where the head sits on the neck, found again for every pose of the head and jaw
const CR=[];for(let i=0;i<=30;i++){const y=lerp(-1.466,-.90,i/30),R=new Float32Array(97).fill(-1);for(let j=0;j<=720;j++){const p=headP((j/720-.5)*2*PI,asin(y/HY));const q=(Math.atan2(p[0],p[2])/(2*PI)+.5)*96,l=Math.hypot(p[0],p[2]),k=Math.round(q);R[k]=max(R[k],l)}R[0]=R[96]=max(R[0],R[96]);CR.push(R)}
let jaw=0;const _c=V(0,0,0),_ci=new T.Matrix4()
const inHead=p=>{_c.copy(p).applyMatrix4(_ci);let y=_c.y;if(_c.z>.2&&jaw)for(let k=0;k<3;k++)y=_c.y+.215*jaw*exp(-pow(_c.x/.72,2))*ss(-(y-FU),.98,1.30);if(y<-1.466)return false;const i=min(30,max(0,Math.round((y+1.466)/.566*30))),j=Math.round((Math.atan2(_c.x,_c.z)/(2*PI)+.5)*96);return Math.hypot(_c.x,_c.z)<CR[i][j]}
let chinKey='';const chinDraw=()=>{headJ.pivot.updateMatrix();const k=headJ.pivot.matrix.elements.map(v=>v.toFixed(4)).join()+jaw.toFixed(3);if(k===chinKey)return;chinKey=k;_ci.copy(headJ.pivot.matrix).multiply(new T.Matrix4().makeTranslation(-NECKP.x,-NECKP.y,-NECKP.z)).multiply(new T.Matrix4().compose(skull.position,ID,skull.scale)).invert()
 const V0=chinV.map((_,i)=>{const a=(i/96-.5)*2*PI;let lo=0,hi=1;if(inHead(neckP(a,1)))return 1;for(let q=0;q<11;q++){const m=(lo+hi)/2;inHead(neckP(a,m))?lo=m:hi=m}return lo})
 for(let q=0;q<4;q++){const o=V0.slice();for(let i=0;i<97;i++)V0[i]=(o[(i+95)%96]+2*o[i]+o[(i+1)%96])/4}
 V0.forEach((v,i)=>chinV[i]=v);if(!chinRest)chinRest=V0.slice();const up=ss(-headJ.pivot.rotation.x,.04,.25);V0.forEach((v,i)=>lift[i]=up*ss(chinRest[i]-v,.03,.24));neck.redraw();throatDraw()}
// ---------- THE THROAT ----------
// when he looks up, the underside of the head runs on into the collar as one skin, in the head's own paint. With the head level it is not drawn at all.
let chinRest=null
const throatMat=paint(headTex,{...SOFT,ao:'q.y'});throatMat.transparent=true
throatMat.vertexShader='attribute vec2 al;varying vec2 q;'+throatMat.vertexShader.replace('p=position;','p=position;q=al;');throatMat.fragmentShader=throatMat.fragmentShader.replace('varying vec2 u;','varying vec2 u,q;').replace('void main(){','void main(){if(q.x<.01)discard;').replace('*sceneLight(N),1.)','*sceneLight(N),q.x)')
const TU=96,TW=20,throatA=new Float32Array((TU+1)*(TW+1)*2),throatUV=new Float32Array((TU+1)*(TW+1)*2),throatF=new Float32Array((TU+1)*(TW+1)),throat=soft(chestJ.inner,TU,TW,throatMat,HEADINK,.026,()=>[0,0,0],v=>ss(v,0,.15),()=>throatF)
throat.skin.geometry.setAttribute('al',new T.BufferAttribute(throatA,2));throat.skin.geometry.setAttribute('uv',new T.BufferAttribute(throatUV,2));throat.skin.renderOrder=1;throat.skin.castShadow=false;throat.skin.visible=throat.line.visible=false
const _hm=new T.Matrix4()
// a place on the head as it is drawn, jaw and all, in the chest's space
const headAt=(az,el)=>{const [x,y,z]=headP(az,el);const p=V(x,y,z+mo.value*sideZ(x,y,z));if(z>=.2&&jaw){const g=exp(-pow(x/.72,2))*ss(-(y-FU),.98,1.30)*jaw;p.y-=.215*g;p.z+=.02*g}return p.applyMatrix4(_hm)}
function throatDraw(){const on=max(...lift)>.001;throat.skin.visible=throat.line.visible=on;if(!on)return
 _hm.copy(_ci).invert();const yaw=headJ.pivot.rotation.y,cv=[]
 for(let i=0;i<=TU;i++){const az=(i/TU-.5)*2*PI,b=az+yaw,j=((b/(2*PI)+.5)%1+1)%1*96,j0=floor(j),g=lerp(lift[j0],lift[(j0+1)%97],j-j0),el=-(63+12*exp(-pow(az/.75,2)))*rad
  const A=headAt(az,el),t=headAt(az,el-.03).sub(A).normalize(),[x,z]=ringP(b,.765,.525,.645,2),B=V(x,collarY(b)-.10,z),L=A.distanceTo(B)
  cv.push({A,t:t.multiplyScalar(L*1.1*g),B,d:V(0,-L*.8*g,0),g,el})}
 throat.redraw((u,v)=>{const i=Math.round(u*TU),j=Math.round(v*TW),k=j*(TU+1)+i,{A,t,B,d,g,el}=cv[i],w=v*v,q=w*v
  throatA[k*2]=ss(v,0,.30)*ss(g,.0,.5);throatA[k*2+1]=lerp((1-ss(HY*sin(el),-1.42,-.80))*.5,.80,ss(v,.25,1));throatUV[k*2]=u;throatUV[k*2+1]=.5+lerp(el,-86*rad,v)/PI;throatF[k]=g
  return V(0,0,0).addScaledVector(A,2*q-3*w+1).addScaledVector(t,q-2*w+v).addScaledVector(B,3*w-2*q).addScaledVector(d,q-w)})
 throat.skin.geometry.attributes.al.needsUpdate=throat.skin.geometry.attributes.uv.needsUpdate=true}

// ---------- pose and expression ----------
// everything an animator sets. Change values, then call update()
const rig={hip:hipJ.pivot,chest:new T.Euler(0,0,0,'YXZ'),head:headJ.pivot,tuft:tuftG,tail:tailJ.pivot,arms,legs,breath:0,GROUND,rest:REST}
hipJ.pivot.rotation.order=headJ.pivot.rotation.order='YXZ'
let bodyKey=''
function update(){breath=rig.breath;chestQ.setFromEuler(rig.chest);chestJ.pivot.quaternion.copy(chestQ);const k=[...chestQ.toArray(),breath].map(v=>v.toFixed(4)).join();if(k!==bodyKey){bodyKey=k;sweater.redraw();band.redraw();seat()}
 hipJ.pivot.updateMatrix();hipM.copy(hipJ.pivot.matrix).multiply(new T.Matrix4().makeTranslation(-HIPP.x,-HIPP.y,-HIPP.z));hipI.copy(hipM).invert()
 poseArm(-1);poseArm(1);if(poseLeg(-1)+poseLeg(1)){pelvis.redraw();const was=drape;drape=[-1,1].map(q=>legs[q].up=ss(_h.copy(legs[q].knee).applyMatrix4(hipI).y,-4.26,-4.02)).some(k=>k>0);if(drape||was)sweater.redraw()}}
const setFace=({gx=0,gy=0,lid=0,happy=0,brow=0,browTilt=0,open=0,wide=0}={})=>{for(const e of eyes)e.userData.draw(gx,gy,lid,happy);const b=[brow,browTilt].join();if(b!==setFace.was){setFace.was=b;for(const f of face)f.brow(f.s*BROW[0],BROW[1]+.10*brow,1,f.s*browTilt)}setMouth(open,wide);jaw=cl(open);chinDraw()}
for(const g of [skull])g.traverse(o=>{if(o.isMesh&&!o.material.transparent&&o.material!==LINE)o.castShadow=true})
update();setFace()
// One solid head: no part of it looks at the camera or changes shape as he turns. faceCamera does nothing now; it stays so older films still run.
for(const o of skull.children)if(o.isMesh&&!o.material.transparent)withSide(o.geometry)
if(headLine.geometry.attributes.position.count===headMesh.geometry.attributes.position.count)headLine.geometry.attributes.dz.array.set(headMesh.geometry.attributes.dz.array);else console.error('outline and skin differ')
const faceCamera=()=>{}
base.userData={rig,update,faceCamera,setFace,setLook:o=>{setLook(o);setFace.was=''},head:group}
return base}
