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
    look:mix(mix([-.36,.56,.22],bagAt,S(.21,.67)),[0,.86,1.6],S(3.56,4.17)),lid:blink(.51),roll:.047*B(.61,1.47,2.78,3.63)}}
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
 const floor=[0,.1,.309]
 // Begin with the bag already in both wings. The locked strap has its own
 // over-head stretch during removal, outside the set-down action.
 move('P21p-down','Set the satchel down',[10],5.1,null,
 ({B,S,blink},t)=>{
  const place=S(.86,2.25),u=B(.79,2.12,3.07,4.24),out=B(2.45,3.16,3.32,4.26)
  const arm={ab:.05+.93*out,fwd:.35*out}
  return {p:{bag:{off:1,k:place,at:floor,ground:S(1.41,2.36),hands:t<3.16,swing:.1575*u+.02*B(.79,1.77,3,3.99)},
   wL:arm,wR:arm,crouch:u,lean:.35*u,look:mix([0,.87,1.3],floor,B(.26,.92,3.41,4.22)),head:[0,0,.06*B(.21,.57,1.03,1.46)],lid:blink(.54,1.87,3.82)}}
 },null,{e:[-1.52,1.11,2.93],t:[0,.561,.09]})
 const footBag=[-.204,.1,.225]
 move('P21p-foot','One foot on the stubborn spoon',[6],5.9,(k,p)=>({spoon:p.spoon()}),
 ({B,S,K,blink},t,k)=>{
  const feet=k.stand('p',0,0,0),f=feet[-1],u=B(1,1.86,3.7,4.69)
  const y=K([.72,0],[1.54,.386],[2.04,.311],[2.51,.302],[3.24,.207],[3.51,.207],[3.93,.339],[4.87,0])
  f.x+=(-.199-f.x)*u;f.z=.149*u;f.y=y;f.yaw*=1-u
  const hold=B(.54,1.17,4.49,5.21)
  return {p:{feet,bag:{...bag(1,footBag),yaw:1.571},sway:.51*hold,roll:-.114*hold,crouch:.35*B(2.14,3.24,3.44,4.18),wL:{ab:.05+.93*hold},wR:{ab:.05+.64*hold},
   look:mix([0,.85,1.3],footBag,B(.11,.65,4.54,5.18)),lid:blink(.69,3.2,4.81),jaw:.23*B(2.33,2.96,3.31,3.69)}}
 },({K},t,k,b)=>at(b.spoon,[-.204,K([2.04,.194],[2.51,.185],[3.24,.09],[3.55,.09],[3.93,.113],[4.16,.099]),.225],[0,1.571,0]),{e:[1.31,.86,2.84],t:[-.04,.557,.108]})
 move('P21d','Tip the pebble into the satchel',[7],5.4,(k,p)=>{
  k.box(-.096,0,.416,.33,.202,.33,0x799987)
  const stone=p.pebble();stone.scale.setScalar(.72)
  return {net:p.net(),stone}
 },({B,S,blink})=>{
  const u=B(.48,1.87,3.44,4.67)
  return {p:{x:.288,bag:bag(1,[-.096,.302,.416]),look:mix([-.37,.59,.52],[-.096,.31,.35],S(2.51,3.21)),lid:blink(.49,3.31),jaw:.32*B(2.61,3.04,3.39,3.88)},
   d:{x:-1.163,...paw(mix([-.92,.53,.311],[-.816,.733,.412],u),1,.7,1),look:mix([-.19,.55,.39],[-.091,.33,.31],S(2.35,3.07)),lid:blink(.68,3.69),head:[0,0,.084*u]}}
 },({B,S},t,k,b)=>{
  const a=1.99*B(1.82,2.94,3.34,4.42)
  at(b.net,hand(k,'d',1),[a,0,0])
  const onNet=b.net.localToWorld(k.V(.72,-.094+.109*S(2.27,2.91),.139*S(2.18,2.95)))
  const exit=S(2.28,2.95),fall=S(2.95,3.41)
  at(b.stone,mix(mix(onNet.toArray(),[-.096,.582,.416],exit),[-.096,.281,.416],fall*fall))
 },{e:[-.437,1.72,4.32],t:[-.437,.708,.123]})
 // A folding net opens once clear. The three tools land in separate lanes.
 const lanes=[[-.646,.121,.11],[-.672,.049,.428],[-.891,.024,.392]]
 function pull(t,k){
  const i=k.cl(Math.floor((t-.28)/3.32),0,2),q=t-.28-3.32*i
  const x=k.keys(q,[[.36,[-.369,.546,.084]],[.94,[-.318,.384,.124]],[1.25,[-.318,.384,.124]],[1.94,[-.35,.613,.113]],[2.42,[-.392,.501,.004]],[3.22,[-.369,.546,.084]]])
  return {i,q,x}
 }
 move('P21p-tools','Net, cup, enormous spoon',[6],11.4,(k,p)=>{
  bench(k)
  const net=p.group();net.add(at(p.net(),[.29,0,0]))
  return {tools:[net,p.cup(),p.spoon()]}
 },({S,B,blink},t,k)=>{
  const {q,x}=pull(t,k)
  return {p:{bag:bag(),wR:{reach:x,max:1.08,k:B(.21,.68,9.91,10.68),face:[-.23,.34,1]},handR:{close:.73*k.bump(q,.94,1.19,2.21,2.43)},
   look:mix([0,.87,1.4],mix(bagAt,[-.6,.61,.29],k.bump(q,1.28,1.92,2.45,3.29)),B(.09,.47,10.1,10.77)),crouch:.48*k.bump(q,.43,.95,1.1,1.9),lid:blink(.37,3.47,10.35),jaw:.34*k.bump(q,1.63,1.91,2.28,2.44)}}
 },(_,t,k,b)=>{
  b.tools.forEach((o,i)=>{
   const q=t-.28-3.32*i,S=(a,z)=>k.ss(q,a,z),drop=k.lin(q,2.42,3.11),open=S(1.38,2.21)
   const h=mix(hand(k),[-.392,.501,.004],S(2.42,2.49)),to=lanes[i]
   const home=[-.318,.332+.052*S(.54,.94),.124]
   const v=mix(mix(home,h,S(.94,1.15)),to,1-(1-drop)**1.4)
   v[1]=k.lerp(k.lerp(home[1],h[1],S(.91,1.17)),to[1],drop**2)+.057*Math.sin(Math.PI*drop)+.012*k.bump(q,3.11,3.17,3.17,3.24)
   o.visible=q>.31
   if(i===2)o.scale.setScalar(.39+.61*open)
   if(!i)o.scale.set(.086+.914*open,.18+.82*open,.17+.83*open)
   at(o,v,[0,i===0?Math.PI:0,i===0?-1.57*(1-S(1.41,1.85)):i===2?Math.PI/2*drop:0])
  })
 },(t,k)=>{
  // As the net lands, ease closer for the two smaller tools.
  const u=k.ss(t,3.41,5.01)
  return {e:mix([-.61,1.63,3.42],[-1.03,1.62,3.145],u),t:mix([-.659,.52,.08],[-.421,.539,.122],u)}
 })
})()
