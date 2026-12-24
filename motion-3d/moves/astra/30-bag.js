;(()=>{
 const {move,at,wing,mix,hand,paw,bend,add}=Astra
 const bagAt=[-.337,.302,.123]
 const bag=(open=1,at=bagAt)=>({at,off:1,k:1,open,hands:false,ground:1,swing:0})
 function bench(k){k.box(-.39,0,.123,.365,.202,.36,0x799987)}
 const cam={e:[-1.41,1.28,2.59],t:[-.15,.557,.046]}
 move('P21p-open','Lift the satchel flap',[12],4.5,bench,
 ({S,B,blink})=>({p:{z:.096,crouch:.71*B(.42,1.25,1.55,2.42),roll:.116*B(.44,1.12,2.66,3.32),
  look:mix([0,.86,1.4],bagAt,S(.17,.67)),bag:bag(S(1.47,2.63)),handR:{close:.69*B(1.13,1.43,1.78,1.96)},lid:blink(.48,3.12),brow:.32*S(2.54,3.31)}}),
 ({B},t,k)=>{
  const sat=k.duck.userData.satchel
  const button=sat.bag.children.find(o=>o.isGroup&&o.position.x===.005)
  const target=button?button.getWorldPosition(k.V()).toArray():add(bagAt,[0,.065,.045])
  wing(k,mix(target,[-.41,.55,.14],k.ss(t,1.88,2.26)),B(.62,1.13,2.22,3.14))
 },cam)
 function stow(cup){
  const ready=add(bagAt,[0,cup?.16:.168,0]),finish=add(bagAt,[0,cup?-.013:.038,0])
  move(cup?'P21p-cup':'P21p-tuck',cup?'Drop the cup inside':'Tuck in the red leaf',[cup?6:4],4.8,(k,p)=>{
   bench(k)
   const o=cup?p.cup():p.leaf()
   if(!cup)o.scale.setScalar(.58)
   return {o}
  },({B,S,K,blink})=>{
   const target=K([.61,[-.368,.56,.081]],[1.74,ready],[2.37,cup?ready:add(bagAt,[0,.13,0])],[2.84,ready],[3.37,[-.418,.51,.072]])
   return {p:{bag:bag(),wR:{reach:target,k:1-S(3.27,4.17),face:[-.3,.3,1],max:1.07},handR:{close:.78*(1-S(2.16,2.4)),open:B(2.16,2.42,2.98,3.71)},
    look:mix(mix([-.36,.56,.22],bagAt,S(.21,.67)),[0,.86,1.6],S(3.56,4.17)),lid:blink(.51,3.75),roll:.047*B(.61,1.47,2.78,3.63)}}
  },({S},t,k,b)=>{
   const a=S(2.37,cup?2.77:2.97)
   at(b.o,mix(hand(k),finish,a*a),[0,0,cup?0:Math.PI*(1-S(.45,1.42))+Math.PI])
  },cam)
 }
 stow(false)
 stow(true)
 move('P21p-shake','Two shakes on the chant',[6],4.55,null,
 ({B,K,blink},t,k)=>{
  const shake=K([.83,0],[1.06,-.38],[1.32,1],[1.63,-.67],[1.91,.14],[2.07,-.34],[2.32,1],[2.61,-.53],[2.94,.1],[3.23,0])
  const u=B(.4,1,3.07,3.86)
  return {p:{bag:{grip:u,slide:-12*u,lift:.08*u+.35*shake,tilt:.19*shake,swing:.12*shake},roll:-.068*shake,crouch:.13*(u-shake),head:[.07*shake,0,.08*u],jaw:k.talk(t,.9,1.64,.66)+k.talk(t,1.9,2.65,.72),look:mix([0,.84,1.4],[.35,.41,.5],B(.15,.75,2.91,3.63)),lid:blink(.48,3.32)}}
 },null,{e:[1.14,.81,2.77],t:[.04,.58,0]})
 move('P21p-check','Count the treasures',[8],4.9,(k,p)=>{
  const red=p.leaf(),blue=p.pebble()
  red.scale.setScalar(.66);blue.scale.setScalar(.72)
  return {red,blue}
 },({B,K,S,blink})=>{
  const u=B(.37,1.12,3.82,4.29),v=B(1.21,1.76,3.48,3.99)
  return {p:{bag:{off:1,open:u,reach:.52*v,swing:.09*v,at:[0,.389,.441],k:1},lean:.015*v,headK:.45,head:[-.07*v,0,K([.84,0],[1.57,.117],[2.54,-.146],[3.53,.08],[4.24,0])],look:mix([0,.9,1.6],[-.11+.21*S(1.83,2.39),.441,.48],u),brow:.45*B(2.24,2.65,3.11,3.39),jaw:.33*B(2.54,2.94,3.06,3.49),lid:blink(.66,3.68)}}
 },({B},t,k,b)=>{
  const inside=k.duck.userData.satchel.inside
  for(const [o,x,y] of [[b.red,-.38,.06],[b.blue,.31,.66+.16*B(1.22,1.73,3.55,3.79)]]){
   o.position.copy(inside.localToWorld(k.V(x,y,0)))
   o.quaternion.copy(inside.getWorldQuaternion(new k.T.Quaternion()))
  }
 },{e:[1.26,2.08,2.18],t:[0,.547,.15]})
})()
