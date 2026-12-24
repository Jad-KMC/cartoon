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
  const u=S(.79,2.99),a=.89+1.84*u,r=.332+.047*Math.sin(Math.PI*u)-.031*u
  const target=[-r*Math.sin(a),.457-.078*Math.sin(Math.PI*u),r*Math.cos(a)]
  wing(k,target,1,-1,-.48)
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
})()
