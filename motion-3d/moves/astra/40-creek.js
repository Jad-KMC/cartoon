;(()=>{
 const {move,at,wing,mix,hand,paw,bend,add}=Astra
 move('P15p','A careful pinch',[5],4.55,(k,p)=>{
  k.stone(-.37,.13,.204)
  const blue=p.pebble();blue.scale.setScalar(.68)
  return {blue}
 },({B,S,blink})=>{
  const target=mix([-.298,.261,.093],[-.347,.49,.111],S(2.03,3.08))
  const low=B(.43,1.37,2.07,3.12)
  return {p:{look:mix([0,.88,1.1],target,S(.1,.61)),lean:.173*low,crouch:.99*low,roll:.087*low,wR:{reach:target,k:S(.67,1.48),face:[-.34,.3,1],max:1.06},handR:{open:B(.52,1.26,1.47,1.85),close:.71*S(1.47,1.94)},lid:blink(.42,3.49),jaw:.31*B(2.57,3.17,3.61,3.96)}}
 },({S},t,k,b)=>at(b.blue,mix([-.298,.261,.093],hand(k),S(1.83,2.02))),{e:[-.96,.79,2.76],t:[-.109,.535,.08]})
 // Small expanding rings mark the waterline against a moving prop.
 function pool(k,x,z,w,d,h){
  const skin=k.water(x,z,w,d,h)
  const bank=k.mesh(new k.T.CylinderGeometry(.5,.515,h,64),0x7bb6bb,k.root,x,h/2-.003,z)
  bank.scale.set(w,1,d);bank.material.transparent=true;bank.material.opacity=.39
  bank.material.depthWrite=false;skin.material.opacity=.49
  const rings=[0,1].map(()=>k.mesh(new k.T.TorusGeometry(1,.016,6,56),0xfffce1,k.root))
  return (time,cx,cz)=>{
   rings.forEach((o,i)=>{
    const u=k.lin(time-i*.28,0,1.47)
    o.visible=u>0&&u<1
    o.position.set(cx,h+.006,cz);o.rotation.x=-Math.PI/2
    o.scale.setScalar(.086+.183*u)
    o.material.transparent=true;o.material.opacity=.78*Math.sin(Math.PI*u)
    o.renderOrder=6
   })
  }
 }
 const yaw=-1.07
 const along=(r,a)=>[r*Math.cos(a)*Math.cos(yaw),r*Math.sin(a),-r*Math.cos(a)*Math.sin(yaw)]
 function fishing(id,mode){
  const lift=mode===2,reach=!mode
  function path({S,B}){
   const u=S(.72,2.71),v=B(.34,1.17,1.21,2.33)
   if(reach)return {q:mix([-.262,.558,-.034],[-.182,.393,.154],u),a:.05-.306*u+.059*v,low:.29*u}
   if(lift)return {q:mix([-.182,.357,.154],[-.182,.532,.154],u),a:-.226+.226*u,low:.54*(1-u)}
   return {q:mix([-.182,.393,.154],[-.182,.188,.154],u),a:-.256+.256*u,low:.29+.63*u}
  }
  move(id,reach?'Reach across the creek':lift?'Lift together':'Level the rim',[7],4.45,(k,p)=>{
   const net=p.net(),blue=p.pebble()
   const ring=pool(k,.15,1.06,1.93,1.04,.178)
   for(const [x,z] of [[-.49,.68],[-.61,.9],[.72,.76]])k.stone(x,z,.142)
   return {net,blue,ring}
  },(beat,t,k)=>{
   const {S,B,blink}=beat,{q,a,low}=path(beat)
   const focus=add(q,along(.72,a))
   const d={x:-.542,z:-.15,yaw:.42,...paw(q,1,.61,1),...bend(low),look:focus,head:[0,0,.068*B(.51,1.29,2.96,3.63)],lid:blink(.52,3.41)}
   if(!lift)return {d}
   return {d,p:{x:.249,z:.255,lean:.195*(1-S(.59,2.66)),crouch:.96*(1-S(.62,2.67)),look:focus,wR:{reach:add(q,along(.24,a)),face:[-.3,.74,1],max:1.07},handR:{close:.72},lid:blink(.36,2.94),jaw:.39*B(2.01,2.65,3.12,3.72)}}
  },(beat,t,k,b)=>{
   const {a}=path(beat),q=hand(k,'d',1)
   b.net.position.set(...q);b.net.rotation.set(0,yaw,a,'YXZ')
   const pebble=lift?b.net.localToWorld(k.V(.72,-.087,0)).toArray():[.177,.209,.802]
   at(b.blue,pebble)
   b.ring(t-(lift?.63:reach?1.97:1.43),.157,.813)
  },{e:mode===1?[-3.47,1.35,2.55]:id==='P22p'?[-1.15,2.23,3.96]:[-2.52,1.87,3.62],t:[-.151,.707,.26]})
 }
 fishing('P22d',0)
 fishing('P22d-flat',1)
 fishing('P22d-lift',2)
 fishing('P22p',2)
 const launch=[-.318,.189,.379]
 function sail({S,B}){
  const u=S(3.6,5.26),a=-.63*u
  const center=add(launch,[.242*u,.003*B(3.6,3.88,4.03,4.37),.114*u])
  return {center,a}
 }
 move('P23d','Slide the boat in and steer',[5],6.45,(k,p)=>{
  const ring=pool(k,.037,.77,1.67,.986,.187)
  const hull=p.group();hull.add(at(p.bark(),[-.115,0,0]))
  const twig=p.twig();twig.scale.set(1.42,1,1.42)
  return {hull,twig,ring}
 },(beat,t,k)=>{
  const {S,B,blink}=beat,{center,a}=sail(beat)
  const left=add(center,[.132*Math.cos(a),.19,-.132*Math.sin(a)])
  return {d:{...bend(.87*B(.33,1.87,5.29,5.92)),...paw(mix([-.319,.49,.342],launch,S(.61,1.93)),1-S(2.49,3.46),.62*(1-S(2.11,2.43))),
   ...paw(mix([.261,.53,.38],left,B(2.52,3.56,5.15,5.84)),1,.62,1),look:center,lid:blink(.59,2.56,5.56)}}
 },(beat,t,k,b)=>{
  const {center,a}=sail(beat)
  at(b.hull,mix(hand(k,'d'),center,beat.S(2.01,2.17)),[0,a,0])
  at(b.twig,hand(k,'d',1),[-.32*(1-beat.S(2.43,3.49)),.54,.48*(1-beat.S(2.4,3.5))])
  b.ring(t<3.6?t-1.86:t-3.73,t<3.6?-.27:-.13,.491)
 },{e:[-1.15,2.14,3.67],t:[0,.666,.243]})
 move('P25d','Trace the gap between the stones',[6],5.16,k=>{
  k.water(-.21,.81,1.66,.79,.064)
  k.stone(-.518,.555,.19);k.stone(.188,.584,.17)
 },({S,B,blink,K})=>{
  const u=S(1.69,3.52),a=B(.55,1.54,3.62,4.44)
  const p=[-.381+.46*u,.367+.117*Math.sin(Math.PI*u),.42]
  return {d:{...bend(.49*B(.4,1.36,3.81,4.53)),...paw(p,a,.035),spread:.17*a,chest:[0,.22*u*a,0],look:mix([.28,.93,1.26],[-.464+.6*S(1.4,3.24),.188,.56],B(.13,.78,3.79,4.47)),lid:blink(.55,4.19)}}
 },null,{e:[-.77,1.85,4.31],t:[-.08,.733,.216]})
})()
