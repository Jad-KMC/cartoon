// Fifth round, after Todd's notes of Dec 24, 10:44 PM: ten of the last twelve are good; these are the two that changed.
;(()=>{const {beat}=R2,of=id=>MOVES.find(m=>m.id===id),redo=(id,o)=>defineMove({...of(id),...o,round:5})
// the calm walk: 25% less arm swing again (R4.stride's last number scales it)
{const m=of('A10d');redo('A10d',{note:'The arms swing another 25% less.',
 pose(t,k,b){const d=m.pose(t,k,b).d,s=R4.stride(k,b.w,t,.69);for(const q of ['L','R','LT','RT','LP','RP','curlL','curlR'])d[q]=s[q];return {d}}})}
// shh with the narrow side of the wing: the hand stays flat and upright, its inside to her left, and the front edge rests on the tip of the bill
{const m=of('P11p'),tip=(k,x,y,z)=>k.duck.userData.rig.head.localToWorld(k.V(x,y,z)).toArray()
const F={b:.9,r:.4,e:[-.45,-1.22,1.54],c:[-.037,.525,2.571],h:.11,y:-.69,yaw:.35,i:[1,.573,-.492],sh:[-.024,.005,.106],max:1.1,far:.6}
redo('P11p',{note:'The narrow side of the wing touches the tip of her bill now. The wing stays flat and upright, no finger, and keeps its real thickness.',
 pose(t,k,b){const {B}=beat(t,k),a=B(.4,1.25,2.75,3.6),g=B(.55,1.45,2.65,3.45),p=m.pose(t,k,b).p;
  return {p:{...p,yaw:-.10+F.yaw*a,head:[F.h*a,F.y*a,0],lean:.02*a,gx:0,gy:0,wR:{ab:.05,sh:F.sh,grip:{m:{c:F.e,d:[0,-1,0],n:[1,0,0],open:0,close:0},c:()=>tip(k,F.c[0],F.c[1],F.c[2]+F.far*(1-B(1.15,1.6,2.6,3.0))),inside:F.i,k:g,max:F.max}},handR:{bend:F.b*g,reach:F.r*g}}}}})}
})()
