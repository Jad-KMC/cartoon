// Stage coordinates throughout. All wing adjustments are relative to this frame's pose.
window.Astra=(()=>{
 const mix=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u)
 const add=(a,b)=>a.map((x,i)=>x+b[i])
 const at=(o,p,r=[0,0,0])=>{o.position.set(...p);o.rotation.set(...r);return o}
 const hand=(k,who='p',s=-1)=>who==='p'?k.dippaHold(s).getWorldPosition(k.V()).toArray():k.dozloGrip(s).toArray()
 // Aim the ACTUAL pinch centre. The model adds its own bag avoidance, wrist and thumb
 // offsets after the stage's tip solver. Keep feathers rigid except for a small reach.
 function wing(k,target,u=1,s=-1,twist=0){
  if(!u)return
  const W=k.duck.userData.rig.wing[s],T=k.T
  const local=p=>W.parent.worldToLocal(k.V(...p)).sub(W.position)
  const a=local(hand(k,'p',s)),b=local(target),ratio=b.length()/a.length()
  const q=new T.Quaternion().setFromUnitVectors(a.normalize(),b.normalize())
  if(twist)q.premultiply(new T.Quaternion().setFromAxisAngle(b,twist))
  W.quaternion.premultiply(new T.Quaternion().slerp(q,u))
  W.scale.multiplyScalar(1+u*(k.cl(ratio,.94,1.09)-1))
  W.updateMatrixWorld(true)
 }
 function paw(p,u=1,c=.65,s=-1){
  const n=s===1?'L':'R'
  return {['reach'+n]:p,['k'+n]:u,['curl'+n]:.12+(c-.12)*u,[n+'T']:[0,s*(.85-.62*u),0],[n+'P']:[s*(.4+.5*u),-.2-.38*u,-1+.68*u]}
 }
 function bend(u){return {hip:[0,-.78*u,-.06*u],hipR:[.065*u,0,0],KL:[.12+.66*u,0,1],KR:[-.12-.66*u,0,1]}}
 function beat(t,k){
  return {S:(a,b)=>k.ss(t,a,b),B:(...x)=>k.bump(t,...x),K:(...x)=>k.keys(t,x),blink:(...x)=>k.blinkAt(t,...x)}
 }
 function move(id,title,scenes,dur,setup,action,finish,cam,note){
  const who=id.split('-')[0].slice(-1),d=who==='d'
  defineMove({id,title,scenes,dur,who,list:'astra',note,cam:cam||{e:[-.85,d?1.14:.9,d?3.9:3.05],t:[0,d?.76:.58,0]},
   setup:k=>setup?.(k,Astra.props(k))||{},
   pose:(t,k,b)=>action(beat(t,k),t,k,b),
   after:(t,k,b,a)=>finish?.(beat(t,k),t,k,b,a)})
 }
 return {mix,add,at,hand,wing,paw,bend,beat,move}
})()
