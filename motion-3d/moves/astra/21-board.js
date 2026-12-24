;(()=>{
 const {move,at,wing,mix,hand,paw,bend,add}=Astra
 const edge=(p,s)=>add(p,[s*.225,0,0])
 const two=(p)=>({...paw(edge(p,-1),1,.52),...paw(edge(p,1),1,.52,1)})
 move('P19d','Steady the picture',[12],4.6,(k,p)=>({board:p.board()}),
 ({B,S,blink,K})=>{
  const pos=K([.56,[0,.487,.392]],[1.78,[.015,.656,.43]],[2.15,[0,.642,.427]],[3.98,[0,.642,.427]])
  return {d:{...two(pos),look:mix([0,.56,.6],[.65,1,1.39],S(2.48,3.24)),lid:blink(.63,3.1),head:[0,0,.06*B(.24,.7,2,2.51)],wide:.32*S(2.34,3.04)}}
 },(_,t,k,b)=>at(b.board,mix(hand(k,'d'),hand(k,'d',1),.5)),{e:[.93,1.16,3.81],t:[0,.745,.04]})
 const grasp=(reach,k=1)=>({reach,k,face:[0,.6,1],max:1.09})
 move('P19p','Lift the picture between us',[12],4,(k,p)=>({board:p.board()}),
 ({S,blink,K})=>{
  const pos=K([.52,[0,.44,.211]],[1.71,[0,.547,.214]],[2.06,[0,.528,.214]])
  return {p:{bag:{slide:48},wR:grasp(edge(pos,-1)),wL:grasp(edge(pos,1)),handR:{close:.66},handL:{close:.66},
   look:mix([0,.463,.54],[.56,1.12,.99],S(1.17,1.84)),crouch:.31*(1-S(.63,1.68)),jaw:.32*S(1.55,1.91),lid:blink(.37,2.9)}}
 },(_,t,k,b,a)=>{wing(k,a.p.wL.reach,1,1);at(b.board,mix(hand(k),hand(k,"p",1),.5))},{e:[.59,.916,3.13],t:[0,.574,.055]})
 move('P19p-hide','Behind her back',[3],4.7,(k,p)=>({board:p.board()}),
 ({B,S,blink})=>({p:{look:mix([-.62,.57,.52],[.76,1.18,1],S(.21,.71)),handR:{close:.78},
  brow:.68*B(.32,.6,1.41,2.08),roll:-.095*B(.68,1.36,2.53,3.25),jaw:.24*B(.48,.6,1.21,1.51),lid:blink(.93,3.49),head:[0,0,.103*S(2.59,3.42)]}}),
 ({S,B},t,k,b)=>{
  const u=S(.79,2.99),a=.89+1.84*u,r=.332+.026*Math.sin(Math.PI*u)-.031*u
  const target=[-r*Math.sin(a),.457-.049*Math.sin(Math.PI*u),r*Math.cos(a)]
  wing(k,target,1,-1,-.48)
  const w=k.duck.userData.rig.wing[-1]
  w.scale.setScalar(1);w.updateMatrixWorld(true)
  at(b.board,hand(k),[0,-a,0])
 },(t,k)=>({e:mix([-.87,.94,3.04],[1.27,.94,2.88],k.ss(t,.58,3.54)),t:[-.06,.568,0]}))
 function hang(d){
  move(d?'P20d':'P20p',d?'Set the loop over the peg':'Help him hang it',[12],5.9,(k,p)=>{
   const board=p.board()
   p.line(board,p.ink,.006,[-.116,.158,0],[0,.222,0],[.116,.158,0])
   at(p.peg(),[0,.786,.151])
   return {board}
  },({B,S,K,blink})=>{
   const pos=K([.54,[0,.434,.186]],[2.14,[0,.627,.19]],[2.94,[0,.627,.112]],[3.45,[0,.585,.112]])
   const a=1-S(3.87,4.95),c=1-S(3.55,3.87)
   const look=mix([0,.577,.32],[0,.8,.22],B(.23,.76,3.38,4.06))
   return {d:{x:-.731,yaw:.36,...bend(.52*(1-S(.51,2.15))),...paw(edge(pos,-1),a,.56*c,1),look,lid:blink(.63,3.98),wide:.57*S(3.5,4.45)},
    p:{x:.58,yaw:-.12,z:.109,sway:-.264*B(.89,2.06,2.24,3.05),crouch:.45*(1-S(.43,1.91)),wR:grasp(edge(pos,1),a),handR:{close:.73*c},look,lid:blink(.47,4.22),jaw:.33*S(4.01,4.51)}}
  },({S},t,k,b,a)=>{
   const held=mix(hand(k,'d',1),hand(k),.5)
   at(b.board,mix(held,[0,.585,.112],S(3.45,3.59)))
  },{e:[d?-.76:.78,1.13,4.07],t:[-.1,.734,.06]})
 }
 hang(true)
 hang(false)
 function press(kind){
  const d=kind==='feather',stone=kind==='stone',x=d?-.509:-.342,y=d?.58:.456,z=d?.338:.087
  const contact=[x,y,z],start=d?[-.252,.593,.39]:[-.268,.392,.169],rot=1.18
  move(d?'P27d':stone?'P27p-stone':'P27p','Press the '+kind+' into place',[12],4.65,(k,p)=>{
   const board=p.board(),item=stone?p.pebble():p.leaf(kind)
   if(!stone)item.scale.setScalar(.77)
   const offset=k.V(.108,stone?-.051:-.07,stone?.046:.023).applyAxisAngle(k.V(0,1,0),rot)
   const q=k.V(...contact).sub(offset)
   at(board,q.toArray(),[0,rot,0])
   k.box(q.x,0,q.z,.105,q.y-.16,.27)
   return {item}
  },({S,B,blink})=>{
   const u=S(.63,1.89),a=1-S(2.86,3.76),p=mix(start,contact,u)
   p[1]+=.048*Math.sin(Math.PI*u)
   const look=mix(mix(start,contact,S(.22,.78)),[0,d?1:.81,1.2],S(3.42,4.04)),c=1-S(2.49,2.82)
   if(d)return {d:{...paw(p,a,.67*c),look,lid:blink(.37,3.16),head:[0,0,.07*B(.99,1.8,2.84,3.52)]}}
   return {p:{wR:{...grasp(p,a),max:1.04,roll:.75,spin:-1.76*B(2.57,3.08,3.59,3.89)},handR:{close:.84*c,open:.23*B(2.49,2.8,2.93,3.14)},look,lid:blink(.33,3.94),head:[0,0,.087*B(.74,1.74,2.69,3.41)]}}
  },({S},t,k,b)=>{
   at(b.item,mix(hand(k,d?'d':'p'),contact,S(2.27,2.47)),[0,rot*S(.42,1.85),.16])
  },{e:[d?1.26:.92,d?1.15:.91,d?3.87:2.94],t:[-.21,d?.755:.582,.118]})
 }
 press('feather')
 press('red')
 press('stone')
 move('P28d','Nibble the second gum leaf',[3],5.2,(k,p)=>({leaf:p.leaf('gum')}),
 ({B,S,blink})=>{
  const u=B(.65,2.04,2.83,3.96),bite=B(1.45,1.99,2.19,2.51)
  return {d:{...paw(mix([-.397,.503,.318],[-.144,.751,.375],u)),head:[.14*u,-.08*u,.048*u],
   gx:-.43*B(.23,.69,2.23,2.99),gy:.62*B(.11,.62,2.12,2.81),open:.74*bite+.21*B(2.72,2.98,3,3.21)+.14*B(3.36,3.54,3.56,3.82),wide:.45*S(2.38,3.1),lid:blink(.58,2.47,3.82)}}
 },({B,S},t,k,b)=>{
  const u=B(.65,2.04,2.83,3.96)
  at(b.leaf,hand(k,'d'),[-.48*u,0,.19-.67*u])
  const bite=S(2.23,2.55)
  for(const o of b.leaf.children){
   const geo=o.geometry
   if(geo.type==='TubeGeometry'){
    if(geo.parameters.radius>.002)geo.setDrawRange(0,48*Math.round(geo.parameters.tubularSegments*(1-.25*bite)))
    else o.visible=geo.parameters.path.points[0].y<.247*(1-.25*bite)
   }else geo.setDrawRange(0,6*Math.round(12-3*bite))
  }
 },{e:[-.93,1.21,3.61],t:[-.03,.8,.04]})
})()
