{const {sin,cos,PI,abs,min,max,exp,hypot}=Math
defineMove({id:'A13d',list:'claude',who:'dp',title:'Dozlo makes room, then walks beside Dippa',scenes:[11],dur:6.6,note:'Dozlo takes a step, waits, and matches the short steps beside him.',
 setup:k=>({a:k.walk({who:'d',path:[[-.95,-.22],[-.72,-.24]],t0:.4,step:.42,n:2,yaw0:.95,yaw1:.8}),d:k.walk({who:'d',path:[[-.72,-.24],[.95,-.24]],t0:2.1,step:.48,stride:.21,yaw0:.8,yaw1:1.0}),p:k.walk({who:'p',path:[[-1.32,.22],[-.62,.26],[1.0,.26]],t0:1.35,step:.29,stride:.142,yaw0:.95,yaw1:1.0})}),
 cam:{e:[0,1.1,5.2],t:[0,.72,0]},
 pose(t,k,{a,d,p}){const D=k.amble(t<2.05?a:d,t),q=k.waddle(p,t),h=[D.x+.05,1.05,D.z+.1],du=[q.x,.8,q.z+.1],lk=k.bump(t,1.0,1.25,3.0,3.4)+k.bump(t,4.2,4.5,5.6,5.9);return {d:{...D,look:lk>.5?du:[D.x+2.5,.9,1.2],headK:.6,lid:k.blinkAt(t,.9,3.1,5.8),brow:.3*lk,open:.0,happy:0},p:{...q,look:k.bump(t,3.0,3.1,4.6,4.7)>.5?h:[q.x+2.5,.8,1.4],headK:.65,cheek:k.ss(t,3,3.4),lid:k.blinkAt(t,.5,2.9,4.65)}}}})
defineMove({id:'A13p',list:'claude',who:'pd',title:'Dippa walks beside Dozlo, looking up',scenes:[11],dur:5.0,note:'The same walk seen from Dippa\'s side.',
 setup:k=>({d:k.walk({who:'d',path:[[-.95,-.26],[.75,-.26]],t0:.4,step:.46,stride:.215,yaw0:.9,yaw1:.75}),p:k.walk({who:'p',path:[[-1.0,.26],[.72,.26]],t0:.4,step:.23,stride:.1075,yaw0:.9,yaw1:.7})}),
 cam:{e:[0,.85,4.5],t:[0,.62,0]},
 pose(t,k,{d,p}){const D=k.amble(d,t),q=k.waddle(p,t),up=t>1.0&&t<2.9;return {d:{...D,look:t>2.0&&t<4.2?[q.x,.8,q.z]:[D.x+2.5,.9,1.6],headK:.6,lid:k.blinkAt(t,.3,1.9,4.25)},p:{...q,look:up?[D.x,1.08,D.z]:[q.x+2.5,.85,2.0],headK:.7,jaw:.25*k.bump(t,1.3,1.5,2.2,2.5),cheek:k.ss(t,1.1,1.5),brow:.4*k.bump(t,1.1,1.3,2.7,3.0),lid:k.blinkAt(t,.95,2.95),tail:q.tail+.3*k.bump(t,1.3,1.5,2.4,2.7)*sin(t*22)}}}})
defineMove({id:'B11p',list:'claude',who:'pd',title:'Soft bump into Dozlo\'s back',scenes:[4],dur:5.4,
 setup:k=>({d:k.walk({who:'d',path:[[-.35,-.03],[.36,-.03]],t0:.2,step:.42,stride:.24,yaw0:1.35,yaw1:1.35}),p:k.walk({who:'p',path:[[-1.35,.03],[-.225,.0]],t0:.3,step:.21,stride:.14,ease:.05,yaw0:1.4,yaw1:1.4}),q:k.walk({who:'p',path:[[-.225,0],[-.40,.05]],t0:2.55,step:.20,n:2,face:1.25})}),
 cam:{e:[0,1.0,4.7],t:[0,.72,0]},
 pose(t,k,{d,p,q}){const h=p.t1-.02,u=t-h,D=k.amble(d,t),P=t<2.5?k.waddle(p,t):k.waddle(q,t,.7),n=u>0?exp(-u*5)*sin(u*11):0,sq=u>0?exp(-u*7)*cos(u*13)*min(1,u*14):0,see=t>3.0;
  return {d:{...D,hip:[D.hip[0],D.hip[1],D.hip[2]+.16*n],chest:[D.chest[0]+.06*n,D.chest[1]-.32*k.ss(t,h+.55,h+1.1),0],head:[0,0,0],headAdd:[.04*n,0,0],look:t<h+.35?[2.6,1,.3]:[P.x,.75,.5],headK:t<h+.35?.5:.95,lid:k.blinkAt(t,.5,h+.12,h+.5,4.6),earL:.5*k.bump(t,h,h+.08,h+.3,h+.7),earR:.5*k.bump(t,h,h+.08,h+.3,h+.7),brow:.4*k.ss(t,h+.6,h+1)},
   p:{...P,sq:-.07*sq,lean:P.lean-.10*n,look:t<h-.02?[D.x-.2,.1,0]:see?[D.x,1.05,.12]:[D.x-.2,.55,0],headK:.6,lid:u>0&&u<.42?1:k.blinkAt(t,.6,3.05,4.7),crown:[-.4*n,0,0],wL:{ab:P.wL.ab+.5*k.bump(u,0,.08,.2,.6)},wR:{ab:P.wR.ab+.5*k.bump(u,0,.08,.2,.6)},brow:.6*k.ss(t,3.0,3.3),jaw:.2*k.bump(t,3.5,3.65,4.0,4.3)}}}})
// Dippa up on Dozlo's head: his crown is read from his body after it is posed, so the feet never leave it
const onHead=(k,yaw,o={})=>{const c=k.dozloCrown(),y=c.y-.035;return {x:c.x,z:c.z,yaw,floor:y,feet:k.stand('p',c.x,c.z,yaw,y),shadow:.0,...o}}
const LOG=[.66,0],TOP=.60
const low=(s)=>({hip:[0,-.72*s,-.20*s],hipR:[.40*s,0,0],chest:[.24*s,0,0],head:[.18*s,0,0],KL:[.12+.75*s,0,1],KR:[-.12-.75*s,0,1],L:[1.62-.2*s,-3.22+.75*s,-.24+.9*s],R:[-1.62+.2*s,-3.22+.75*s,-.24+.9*s]})
defineMove({id:'B12d',list:'claude',who:'dp',title:'Lower his head as a step, then rise carrying Dippa',scenes:[9],dur:8.2,
 setup:k=>({l:k.log(.98,-.02,.80,TOP)}),cam:(t,k)=>({e:[.15,1.05+.25*k.ss(t,4.3,6),5.4],t:[.15,.82+.18*k.ss(t,4.3,6),0]}),
 pose(t,k){const {ss,lin,bump,lerp}=k,s=ss(t,.6,1.9)*(1-ss(t,4.4,6.2)),X=.76,j=2.75,d=.46,u=lin(t,j,j+d),land=t>j+d?exp(-(t-j-d)*6)*cos((t-j-d)*13):0,S=low(s);S.hip[1]-=.09*land*(t<4.4?1:0);
  const flap=ss(t,4.3,4.7)*(1-ss(t,6.6,7.2)),f=.5+.5*sin((t-4.3)*2*PI*3);
  return {d:{x:-.02,yaw:.95-.35*ss(t,4.6,6.2),...S,look:t<2.6?[X,.95,0]:t>6.4?[.6,.9,3.5]:null,gy:-.35*s,headK:.25,lid:max(bump(t,3.2,3.35,3.5,3.8),k.blinkAt(t,.5,6.3,7.4)),brow:.4*bump(t,2.4,2.7,4.2,4.8),spread:.4*s,wide:.4*ss(t,6.5,7)},
   p:()=>{const c=k.dozloCrown(),y0=TOP,q=c.y-.035,pre=bump(t,j-.32,j-.08,j-.03,j+.05);if(u<1){const x=lerp(X,c.x,u),y=lerp(y0,q,u)+.20*4*u*(1-u);return {x,z:lerp(-.02,c.z,u),yaw:lerp(-.75,.35,ss(u,0,1)),floor:u<=0?y0:u<.6?y0:min(q,y),hop:u<=0?0:y-(u<.6?y0:min(q,y)),y:-.22*pre,wL:{ab:.08+1.0*bump(u,.02,.25,.7,1)},wR:{ab:.08+1.0*bump(u,.02,.25,.7,1)},look:[c.x,c.y,c.z],headK:.7,brow:.5,lid:k.blinkAt(t,.9,2.2)}}
    return onHead(k,.35,{y:-.13*land,sq:-.05*land,wL:{ab:.1+.35*abs(land)+flap*(.35+.95*f)},wR:{ab:.1+.35*abs(land)+flap*(.35+.95*f)},look:[1.2,1.75,3.0],jaw:.5*bump(t,4.6,4.9,6.4,6.8),cheek:ss(t,4.4,4.8),brow:.6*bump(t,4.3,4.6,6.8,7.3),lid:k.blinkAt(t,3.7,7.3)})}}}})
defineMove({id:'B13p',list:'claude',who:'pd',title:'Stand on Dozlo\'s head, still flapping',scenes:[9],dur:5.6,
 cam:{e:[0,1.55,5.8],t:[0,1.28,0]},
 pose(t,k){const {bump}=k,F=1-k.ss(t,3.0,3.7),f=.5+.5*sin(t*2*PI*2.8);return {d:{yaw:.15,look:t>1.4?[0,1.2,5.5]:null,gy:-.8*(1-k.ss(t,1.3,1.5)),headK:.3,hip:[0,-.03*F*f,0],lid:k.blinkAt(t,1.4,3.4,4.8),earL:.25*F*f,earR:.25*F*f,brow:.2},
  p:()=>onHead(k,.15,{y:.06*F*f,wL:{ab:.12+F*(.30+1.0*f)},wR:{ab:.12+F*(.30+1.0*f)},roll:.03*F*sin(t*5),look:[.5,2.1,3.5],headK:.6,happy:t>.5&&t<2.2?1:0,cheek:F,jaw:.55*F*(.6+.4*f),brow:.6*F,tail:.3*F*sin(t*15),lid:k.blinkAt(t,2.9,4.4)})}}})
defineMove({id:'A18d',list:'claude',who:'dp',title:'Bend down so Dippa can slide off',scenes:[10],dur:7.0,
 setup:k=>({l:k.log(.98,-.02,.80,TOP)}),cam:{e:[.15,1.15,5.5],t:[.15,.86,0]},
 pose(t,k){const {ss,lin,bump,lerp}=k,s=ss(t,.5,2.4)*(1-ss(t,4.6,6.1)),X=.80,j=2.8,u=lin(t,j,j+.65),land=t>j+.65?exp(-(t-j-.65)*6)*cos((t-j-.65)*13):0;
  return {d:{x:-.02,yaw:.95,...low(s),look:t>3.4?[X,.95,0]:null,gy:-.35*s,headK:.35,lid:k.blinkAt(t,.4,2.6,3.6,5.6)},
   p:()=>{const c=k.dozloCrown(),q=c.y-.035;if(u<=0)return onHead(k,.7,{crouch:.35*s,wL:{ab:.12+.4*s*(1-s)*4},wR:{ab:.12+.4*s*(1-s)*4},look:[1.1,.5,.4],headK:.6,lid:k.blinkAt(t,.6,2.3)});
    const e=u*u*(3-2*u),x=lerp(c.x,X,e),fl=u<1?lerp(q,TOP,ss(u,.1,.95)):TOP;return {x,z:lerp(c.z,-.02,e),yaw:.7,floor:fl,crouch:.5*(1-ss(t,j+.6,j+1.0)),lean:-.22*bump(u,0,.25,.6,1),y:-.10*land,sq:-.04*land,wL:{ab:.12+.75*bump(t,j,j+.2,j+.6,j+1)},wR:{ab:.12+.75*bump(t,j,j+.2,j+.6,j+1)},look:t<4.4?[1.6,.6,.8]:[3.2,1.3,.4],headK:.6,brow:t>4.4?.35:0,browTilt:.22*ss(t,4.5,5.0),lid:k.blinkAt(t,3.9,5.4)}}}}})
// side by side, sitting: Dippa leans, Dozlo's arm comes round
const SEAT=.17
const pair=(k,t,o)=>{const S=dozloSit(k,1,SEAT),F=k.stand('d',-.20,0,.18);for(const e of [1,-1]){F[e].z+=.09;F[e].pitch=-.25}return {d:{x:-.20,yaw:.18,feet:F,...S,...o.d},p:{...dippaSit(k,1,.235,.10,-.10),...o.p}}}
defineMove({id:'B14p',list:'claude',who:'pd',title:'Dippa leans on Dozlo\'s arm',scenes:[10,13],dur:5.6,
 setup:k=>({s:k.log(-.20,-.16,.62,SEAT)}),cam:{e:[.1,.90,3.9],t:[.02,.60,0]},
 pose(t,k){const {ss}=k,s=ss(t,1.0,2.1),a=pair(k,t,{d:{look:s>.3&&t<4.4?[.22,.7,.15]:[-.6,.7,3],headK:.55,head:[0,0,-.06*s],lid:max(k.blinkAt(t,.5,1.5,4.4),0)},p:{}});a.p.x-=.03*s;a.p.roll=.20*s;a.p.head=[.05*s,0,.30*s];a.p.look=t<.95?[-.2,1.0,.3]:[.3,.3,2.5];a.p.headK=.35;a.p.browTilt=.15*(1-ss(t,2,3));a.p.lid=t>3.0&&t<4.6?1:k.blinkAt(t,.9,2.2);a.p.cheek=ss(t,2.4,3);a.p.wR={ab:.02};return a}})
defineMove({id:'B14d',list:'claude',who:'dp',title:'Dozlo eases an arm alongside Dippa',scenes:[13],dur:6.0,note:'Dippa is nodding off; the arm arrives just in time.',
 setup:k=>({s:k.log(-.20,-.16,.62,SEAT)}),cam:{e:[.1,.90,3.9],t:[.02,.60,0]},
 pose(t,k){const {ss,lerp}=k,u=ss(t,1.3,2.5),s=ss(t,2.4,3.3),nod=.5+.5*sin(t*1.9),a=pair(k,t,{d:{look:t>.7&&t<4.9?[.24,.75,.12]:[.2,1,3.2],headK:.6,head:[0,0,-.10*s],lid:max(k.blinkAt(t,.65,2.4,4.9),.0),brow:.25*u},p:{}}),D=a.d,m=sin(PI*u);
  D.L=[lerp(D.L[0],2.15,u)+.15*m,lerp(D.L[1],-2.95,u)+.55*m,lerp(D.L[2],-.55,u)-.2*m];D.LP=[lerp(.4,.7,u),-.2,-1];D.LT=[0,lerp(.3,.9,u),.25*u];D.curlL=.12+.25*s;D.chest=[.02,.10*u,-.04*u];
  const p=a.p;p.roll=.05*sin(t*1.9)*(1-s)+.20*s;p.x-=.03*s;p.head=[.20+.10*nod*(1-s),0,.10*sin(t*1.9)*(1-s)+.28*s];p.lid=1;p.wR={ab:.02};p.cheek=s;return a}})
defineMove({id:'B15p',list:'claude',who:'p',title:'Take the satchel off and sit beside it',scenes:[10],dur:7.6,
 setup:k=>({w:k.water(-.55,.38,.9,.55)}),cam:{e:[.1,.95,4.2],t:[.02,.5,0]},
 pose(t,k){const {ss,lin,bump}=k,off=lin(t,.4,2.8),put=ss(t,2.9,3.8),s=ss(t,4.2,4.9),bend=bump(t,2.9,3.5,3.7,4.15),S=dippaSit(k,s,0,0,-.10);S.lean+=.32*bend+.06*s;return {p:{...S,crouch:.30*bend,bag:{off,at:[.40,.115,.12],yaw:.25,k:put,ground:put,hands:put<.85,slide:0,lift:0},wL:{ab:.05+.45*sin(PI*s)},wR:{ab:.05+.45*sin(PI*s)},look:t<.4?[0,.9,3]:t<4.0?[.36,.2,.3]:[-.5,0,.5],headK:t<4?.5:.6,head:[.06*ss(t,5,5.8),0,0],browTilt:.20*ss(t,4.9,5.6),brow:.1,lid:k.blinkAt(t,.3,2.85,4.3,6.4)}}}})
defineMove({id:'B16p',list:'claude',who:'p',title:'The reflection copies every move',scenes:[11],dur:7.0,note:'Lean over, lift one wing, then duck to the left. The water shows a true mirror of the pose.',
 setup(k){const {T}=k,rt=new T.WebGLRenderTarget(1024,576,{samples:4}),vc=new T.PerspectiveCamera(),m=new T.Matrix4(),mat=new T.ShaderMaterial({transparent:true,uniforms:{map:{value:rt.texture},m:{value:m},t:{value:0}},vertexShader:'uniform mat4 m;varying vec4 q;varying vec2 u;void main(){u=uv-.5;vec4 w=modelMatrix*vec4(position,1.);q=m*w;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'uniform sampler2D map;uniform float t;varying vec4 q;varying vec2 u;void main(){vec2 p=q.xy/q.w;p.x+=.0022*sin(u.y*46.+t*2.1);vec3 c=texture2D(map,p).rgb;c=mix(c,vec3(.50,.70,.76),.30);gl_FragColor=vec4(c,smoothstep(.5,.485,length(u)));\n#include <colorspace_fragment>\n}'}),w=new T.Mesh(new T.CircleGeometry(.5,64),mat);w.rotation.x=-PI/2;w.position.set(0,.012,.52);w.scale.set(1.75,1.0,1);w.renderOrder=5;k.root.add(w);return {rt,vc,m,mat,w}},
 cam:{e:[.35,1.55,3.6],t:[0,.36,.2]},
 pose(t,k){const {ss,bump}=k,s=ss(t,.6,1.3)*(1-ss(t,6.1,6.6)),w=bump(t,2.0,2.4,3.2,3.6),d=bump(t,4.2,4.5,5.2,5.6);return {p:{yaw:.0,feet:k.stand('p',0,0,0),lean:.30*s,crouch:.15*s+.35*d,sway:.42*d,roll:-.22*d,wL:{ab:.08+.18*s},wR:{ab:.08+.18*s+1.35*w},look:s>.3?[.20*d,.02,.50]:[0,.9,3.5],headK:.8,head:[0,0,-.12*d+.12*bump(t,1.4,1.7,1.9,2.3)],brow:.6*s,jaw:.2*bump(t,3.6,3.8,4.0,4.2),lid:k.blinkAt(t,.5,1.6,3.8,5.9)}}},
 after(t,k,{rt,vc,m,mat,w}){const c=k.cam,R=k.renderer;vc.copy(c,false);c.updateMatrixWorld(true);const h=.012,p=c.position.clone(),dir=new k.T.Vector3(0,0,-1).applyQuaternion(c.quaternion),at=p.clone().add(dir),f=v=>v.set(v.x,2*h-v.y,v.z);vc.up.set(0,1,0).applyQuaternion(c.quaternion);vc.up.y*=-1;vc.position.copy(f(p));vc.lookAt(f(at));vc.projectionMatrix.copy(c.projectionMatrix);vc.updateMatrixWorld(true);
  m.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);mat.uniforms.t.value=t;w.visible=false;const was=R.getRenderTarget();R.setRenderTarget(rt);R.clear();k.scene.updateMatrixWorld(true);R.render(k.scene,vc);R.setRenderTarget(was);w.visible=true}})
}
