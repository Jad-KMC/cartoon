;(()=>{const {mix,nrm,add,dir,beat}=R2,{redo}=R3,{sin,cos,PI,max,min}=Math,of=id=>MOVES.find(m=>m.id===id)
const onHead=(k,x,y,z)=>k.duck.userData.rig.head.localToWorld(k.V(x,y,z)).toArray()
// the point of her head's skin that a ray from outside meets, so feathers can really rest on it. from / to in the head's own space
const skin=(k,from,to,out=0)=>{const H=k.duck.userData.rig.head,a=H.localToWorld(k.V(...from)),b=H.localToWorld(k.V(...to)),d=b.sub(a).normalize(),h=new k.T.Raycaster(a,d).intersectObject(H,true).find(h=>h.object.isMesh&&!h.object.material.transparent);return (h?h.point:a.addScaledVector(d,.1)).addScaledVector(d,-out).toArray()}
R3.skin=skin
{const m=of('E2p');redo('E2p',{note:'The wing now comes right up beside the bill, almost touching it, without going into it.',
 pose(t,k,b){const a=m.pose(t,k,b).p,s=k.ss(t,.45,1.15)*(1-k.ss(t,3.85,4.6));return {p:{...a,head:[.16*s,-.22*s,.08*s],wR:{ab:.06,sh:[-.02,.045,.06],grip:{m:'tip',c:()=>onHead(k,-.84,.84,2.16),inside:[1,.8,-.15],k:s,max:1.06}}}}}})}
redo('P11p',{note:'She bends her head down to the feather, so the wing reaches her bill and the shoulder stays on the body.',
 pose(t,k){const {B,blink}=beat(t,k),a=B(.4,1.25,2.75,3.6),g=B(.55,1.45,2.65,3.45);return {p:{yaw:-.10+.72*a,feet:k.stand('p',0,0,.25),head:[.42*a,-.88*a,-.06*a],gy:-.75*a,brow:.45*a,lean:.08*a,wR:{ab:.05,fwd:1.35*g,sh:[-.045,-.035,.09],grip:{m:'point',c:()=>onHead(k,-.12,.72,2.76),inside:[-.4,.1,-1],k:g,max:1.12}},lid:blink(.41,3.2),jaw:.07*B(1.6,1.75,2.3,2.6)}}}})
{const m=of('P14p');redo('P14p',{note:'Same bowl, but the shoulders slide forward with the wings, so they stay on the body.',
 pose(t,k,b){const a=m.pose(t,k,b).p,f=w=>({...w,sh:[-.048,-.015,.052],grip:{...w.grip,max:1.05}});return {p:{...a,wL:f(a.wL),wR:f(a.wR)}}}})}
{const m=of('P17p');redo('P17p',{note:'The feather tips now rest on her cheek and stay on it while they scratch.',
 pose(t,k,b){const a=m.pose(t,k,b).p,{B,K}=beat(t,k),u=B(.5,1.38,2.98,3.8),v=K([1.42,0],[1.63,1],[1.92,-1],[2.21,1],[2.47,-1],[2.77,.62],[3,0]);return {p:{...a,head:[.08*u,.10*u,.10*u],roll:-.03*u,wR:{ab:.05,sh:[-.01,-.01,-.01],grip:{m:'tip',c:()=>skin(k,[-4,.95+.16*v,.55+.08*v],[0,.95+.16*v,.55+.08*v],.004),inside:[1,.05,-.1],k:u,max:1.08}}}}}})}
{const m=of('P19p');redo('P19p',{note:'Both wings reach forward to the picture itself and press its two edges.',
 pose(t,k,b){const a=m.pose(t,k,b).p,c=k.keys(t,[[.5,[0,.40,.235]],[1.7,[0,.485,.238]],[2.05,[0,.47,.235]]]),g=s=>({ab:.05,sh:[-.01,-.01,.05],grip:{m:'board',c:add(c,[s*.219,-.02,0]),d:[-s,0,0],n:[0,0,-1],max:1.1}});return {p:{...a,bag:{slide:82},wL:g(1),wR:g(-1)}}}})}
{const m=of('H7p');redo('H7p',{note:'The head tips back less; her eyes do the rest of the looking up.',
 pose(t,k,b){const a=m.pose(t,k,b);return {...a,p:{...a.p,headK:.88,head:[.04*k.ss(t,.85,1.45),0,.04*k.ss(t,.85,1.45)],look:t>.9?[.30,1.30,.30]:a.p.look,lean:-.03*k.ss(t,.85,1.45)}}}})}
{const m=of('B11p');redo('B11p',{note:'She really bumps into his back now: her tummy squashes against him and he rocks forward.',
 pose(t,k,b){const a=m.pose(t,k,b),h=b.p.t1-.10,s=R3.stride(k,b.d,t),on=k.ss(t,h-.34,h+.02),off=k.ss(t,2.55,3.0),x=.19;return {d:{...a.d,L:s.L,R:s.R,LT:s.LT,RT:s.RT,LP:s.LP,RP:s.RP,hipR:s.hipR,curlL:s.curlL,curlR:s.curlR},p:{...a.p,bag:{slide:85*k.ss(t,.2,1.0)},x:a.p.x+x*on*(1-off)}}}})}
{const m=of('B14p');redo('B14p',{note:'She leans all the way in: shoulder and cheek rest on his sleeve.',
 pose(t,k,b){const a=m.pose(t,k,b),s=k.ss(t,1.0,2.2);return {d:a.d,p:{...a.p,x:a.p.x-.05*s,roll:.22*s,head:[.05*s,0,.24*s]}}}})}
})()
