;(()=>{
 const {move,at,wing,mix,hand,paw,bend,add}=Astra
 const offer=[.076,.547,.108],receive=[-.01849,.59573,.122]
 move('P5p','A feather for Dozlo',[12],5.6,(k,p)=>({feather:p.leaf('feather')}),
 ({S,B,blink})=>{
  const give=S(.64,1.83),take=S(1.57,2.61),letGo=S(2.91,3.34),back=S(3.44,4.62)
  return {p:{x:.439,z:.073,yaw:-.18,look:mix([-.52,1.06,.38],offer,B(.22,.72,3.1,3.97)),handR:{close:.83*(1-letGo),open:B(2.91,3.39,3.85,4.56)},wR:{reach:offer,k:give*(1-back),face:[0,.32,1],max:1.07},lid:blink(.56,3.64),jaw:.24*B(1.1,1.42,1.66,1.99)},
   d:{x:-.564,yaw:.34,...bend(.34*B(1.13,2.4,3.54,4.77)),...paw(mix(receive,[-.29,.667,.36],back),take,.03+.62*S(2.59,2.95),1),look:mix([.47,.9,.34],mix(offer,[-.29,.667,.36],back),B(.57,1.37,4.57,5.01)),lid:blink(1.05,4.85),wide:.44*S(3.23,4.29)}}
 },({S},t,k,b)=>{
  const a=1.17*S(.64,1.83),u=S(2.91,3.07),r=1.17-.92*S(3.44,4.62)
  const off=k.V(.008,.106,.014).applyAxisAngle(k.V(0,0,1),r)
  const fromPaw=k.V(...hand(k,'d',1)).sub(off).toArray()
  at(b.feather,mix(hand(k),fromPaw,u),[0,0,a+(r-a)*u])
 },{e:[.1,1.05,4.03],t:[-.075,.745,.07]})
 function draw(wing){
  const center=[-.438,.414,.373],angle=-1.36
  const strokes=wing?[[.067,.03],[.074,.068],[.118,.09],[.169,.085],[.135,.041],[.109,.025],[.067,.03]]:
    [[.065,-.043],[.126,-.032],[.135,0],[.116,.012],[.105,-.003],[.116,-.011]]
  const name=wing?'P7d-wing':'P7d'
  move(name,wing?'Draw in the wing':'The pencil curls away',[wing?12:3],5.1,(k,p)=>{
   const board=at(p.board(),center,[angle,0,0])
   if(!wing)board.children.at(-1).visible=false
   k.box(center[0],0,center[2],.52,.354,.36,0x659989)
   p.box(board,0x955833,[0,0,-.036],.45,.31,.05)
   const ink=p.line(board,wing?0xa36121:0xc27b20,.005,...strokes.map(v=>[...v,.018]))
   const curve=ink.geometry.parameters.path
   return {ink,curve,pencil:p.pencil(),board}
  },({B,S,blink},t,k,b)=>{
   const u=S(1.44,3.25),on=B(.48,1.33,3.4,4.37)
   const p=b.curve.getPoint(u).applyAxisAngle(k.V(1,0,0),angle).add(k.V(...center))
   const target=p.add(k.V(0,.106,0).applyAxisAngle(k.V(0,0,1),.42)).toArray()
   return {d:{...paw(mix([-.364,.68,.306],target,on)),look:mix([-.39,.76,.94],target,B(.2,.91,3.79,4.53)),head:[0,0,.086*on],lid:blink(.62,3.92),brow:.31*on}}
  },({S},t,k,b)=>{
   const u=S(1.44,3.25),geo=b.ink.geometry
   geo.setDrawRange(0,Math.round(b.curve.getLengths(100)[Math.round(u*100)]/b.curve.getLength()*geo.parameters.tubularSegments)*48)
   at(b.pencil,hand(k,'d'),[0,0,.42])
  },{e:[-.52,1.54,1.08],t:[-.383,.506,.366],fov:32})
 }
 draw(false)
 draw(true)
 move('P11p','A quiet shh',[3],4.2,null,({B,blink})=>{
  const a=B(.39,1.24,2.69,3.49)
  return {p:{head:[.42*a,-.81*a,.069*a],gx:.14*a,gy:-.45*a,brow:.21*a,
   wR:{reach:[-.30,.564,.185],k:B(.57,1.38,2.49,3.26),max:1.08,face:[-.42,.24,1]},handR:{open:.28*a},lid:blink(.41,3.12),jaw:.11*B(.9,1.14,1.55,2.13)}}
 },null,{e:[-2.19,.84,2.01],t:[0,.63,.04]})
 move('P13p','One wing for the portrait',[4,11,12],4.3,null,({B,blink})=>{
  const a=B(.62,1.54,2.91,3.59),check=B(.15,.59,1.38,2.03)
  return {p:{wR:{reach:[-.372,.649,-.014],k:a,max:1.04,face:[-.16,.24,1]},handR:{open:.64*a},roll:-.068*a,
   look:mix([.16,.914,1.43],[-.55,.596,.25],check),jaw:.34*B(1.73,2.1,2.65,3.02),head:[0,0,.115*a],lid:blink(.58,3.27)}}
 })
})()
