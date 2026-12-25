;(()=>{const {mix,nrm,add,dir,beat}=R2,{redo}=R4,{sin,cos,PI,max,min}=Math,of=id=>MOVES.find(m=>m.id===id)
const onHead=(k,x,y,z)=>k.duck.userData.rig.head.localToWorld(k.V(x,y,z)).toArray()
R4.F={c:[-.06,.745,2.957],i:[-.229,.347,-1],h:.39,y:-.95,max:1.14,sh:[-.050,.014,.106]}
{const m=of('P11p');redo('P11p',{note:'The feather stands just in front of the beak now and never cuts into it.',
 pose(t,k,b){const {B}=beat(t,k),F=R4.F,a=B(.55,1.3,2.75,3.6),p=m.pose(t,k,b).p;return {p:{...p,head:[F.h*a,F.y*a,-.06*a],wR:{...p.wR,sh:F.sh,grip:{...p.wR.grip,c:()=>onHead(k,F.c[0],F.c[1],F.c[2]+.6*(1-B(1.2,1.6,2.55,2.9))),inside:F.i,max:F.max}}}}}})}
{const m=of('P19p'),C=(t,k)=>k.keys(t,[[.4,[0,.450,.225]],[1.7,[0,.510,.225]],[2.05,[0,.497,.225]]])
redo('P19p',{note:'The picture stands on both her wings, insides up, so the wings carry it from below and never cut through it.',
 pose(t,k,b){const {S}=beat(t,k),a=m.pose(t,k,b).p,c=C(t,k),g=s=>({ab:.05,sh:[-.030,-.03,.055],grip:{m:'open',c:add(c,[s*.10,-.168,0]),inside:[-s*.30,1,-.05],max:1.1,close:0}});return {p:{...a,crouch:.42*(1-S(.5,1.7)),lean:0,headK:.12+.48*S(1.25,1.9),wL:g(1),wR:g(-1)}}},
 after(t,k,{b}){b.position.set(...C(t,k))}})}
// her head on his chest, his arm round her back
{const m=of('B14p');redo('B14p',{note:'He puts his arm round her, and she leans in until her head rests on his chest.',
 pose(t,k,b){const {S,blink}=beat(t,k),A=m.pose(t,k,b),u=S(.5,1.5),s=S(1.3,2.6),p=A.p,F=R4.B;
  return {d:{...A.d,look:t<.5?[-.6,.8,3]:t<4.6?[.10,.55,.45]:[-.2,.9,3],headK:.42,headEase:.5,head:[-.05*s,0,-.05*s],chest:[-.02*s,.06*u,0],gripL:{m:{c:[.02,-.36,-.10],d:[0,-1,0],n:[0,0,-1],curl:.30,spread:.3},c:mix([.30,.50,-.30],F.hand,S(1.0,2.2)),d:[.9,-.10,.35],n:[-.35,-.1,.95],k:u,close:s,free:false,pole:[.8,-.3,-1]}},
   p:{...p,roll:F.roll*s,lean:p.lean+F.lean*s,yaw:-.10+F.yaw*s,head:[F.h[0]*s,F.h[1]*s,F.h[2]*s],look:null,gx:0,gy:0,x:F.x,z:F.z,wR:{ab:-.02},browTilt:.15*(1-S(2,3)),lid:t>3.0&&t<5.0?1:blink(.9,2.2),cheek:S(2.4,3)}}}})}
R4.B={x:.28,z:.29,roll:.54,lean:-.1,yaw:.3,h:[-.05,.06,.17],hand:[.38,.42,.02]}
})()
