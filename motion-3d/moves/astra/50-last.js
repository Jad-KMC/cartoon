;(()=>{
 const {move,at,wing,mix,hand,paw,bend,add}=Astra
 move('P12p','Nothing in this wing',[10],4.24,null,({B,S,blink})=>{
  const a=B(.51,1.57,2.89,3.63),palm=B(1.16,1.91,2.79,3.38)
  return {p:{look:mix([0,.817,2.16],[-.26,.491,.44],B(.16,.72,1.62,2.16)),head:[0,0,.117*palm],wR:{reach:[-.32,.498,.174],face:[0,.55,1],spin:-.62*palm,max:1.04,k:a},handR:{close:.42*(a-palm),open:palm},brow:.4*palm,jaw:.22*B(1.9,2.34,2.68,3),lid:blink(.48,3.41)}}
 },null,{e:[-.54,.962,2.99],t:[0,.566,0]})
 function catchIt(miss){
  move(miss?'P14p-miss':'P14p',miss?'The leaf floats past':'Catch a yellow feather',[miss?4:11],5.55,
  (k,p)=>({o:p.leaf(miss?'red':'feather')}),
  ({B,S,blink,K})=>{
   const u=miss?B(.68,1.68,3.88,4.79):S(.68,1.68)
   const y=K([1.65,.5],[2.45,.542],[2.79,.475],[3.28,.506],[4.15,miss?.372:.506])
   const w=s=>({reach:[s*.086,y,.22],face:[s*.52,1,.27],spin:-s*1.67,max:1.08,k:u})
   const h={open:.54*u,close:miss?0:.48*S(2.5,2.95)}
   return {p:{bag:{slide:47*u},handR:h,handL:h,wL:w(1),wR:w(-1),look:mix([0,.83,1.4],[.075*Math.sin(4*u),1.55-1.06*S(.84,2.69)-(miss?.54*S(2.62,3.95):0),.527],B(.11,.69,4.08,4.91)),lid:blink(.39,3.76),jaw:.34*B(1.02,1.49,2.69,3.26),brow:.39*B(2.43,2.77,3.7,4.24)}}
  },({S,B},t,k,b,a)=>{
   const u=S(.44,2.61),fall=S(2.49,3.89)
   wing(k,a.p.wL.reach,a.p.wL.k,1)
   const v=[.109*Math.sin(9*u)-.086,1.55-u,.468-.248*S(2.14,2.59)]
   if(miss)at(b.o,[v[0]+.31*fall,v[1]-.534*fall,.476+.136*fall],[1.57*fall,.46*u,-1.37+.49*Math.cos(11*u)])
   else{
    const r=k.V(...hand(k)),delta=k.V(...hand(k,'p',1)).sub(r)
    const q=new k.T.Quaternion().setFromUnitVectors(k.V(.033,.213,0).normalize(),delta.clone().normalize())
    b.o.position.set(...mix(v,r.toArray(),S(2.27,2.58)))
    b.o.rotation.set(.13,.47*Math.sin(9*u),-1.38+.39*Math.cos(11*u))
    b.o.quaternion.slerp(q,S(2,2.57))
    b.o.scale.setScalar(k.lerp(.84,delta.length()/.216,S(2.23,2.6)))
   }
  },{e:miss?[-.81,1.18,3.88]:[-.79,1.04,3.3],t:[0,.681,.056]})
 }
 catchIt(false)
 catchIt(true)
 move('P16p','Turn it over and back',[8],5.21,(k,p)=>{
  const o=p.leaf('green')
  // The two halves wind in opposite directions. Keep the underside pale.
  let i=0
  for(const m of [...o.children])if(m.geometry.type==='BufferGeometry'){
   const back=m.clone()
   back.material=m.material.clone();back.material.color.setHex(0xbed374)
   m.material.side=i++?k.T.FrontSide:k.T.BackSide
   back.material.side=m.material.side===k.T.BackSide?k.T.FrontSide:k.T.BackSide
   o.add(back)
  }
  return {o}
 },({B,blink})=>{
  const u=B(.96,1.81,2.84,3.81),v=B(.78,1.21,1.39,1.86)+B(2.74,3.13,3.38,3.85)
  return {p:{look:[-.434,.606,.262],wR:{reach:[-.366,.47+.066*v,.105],spin:-.67*u,face:[-.4,.3,1],max:1.05},head:[0,0,.13-.23*u],brow:.43*u,handR:{close:.81},lid:blink(.54,4.22)}}
 },({B},t,k,b)=>{
  at(b.o,hand(k),[.09,.09,.72])
  b.o.rotateY(Math.PI*B(.96,1.81,2.84,3.81))
 },{e:[-1.01,1.01,2.91],t:[-.125,.594,0]})
 function scratch({K}){
  return K([1.42,0],[1.63,1],[1.92,-1],[2.21,1],[2.47,-1],[2.77,.62],[3,0])
 }
 move('P17d','An itchy ear',[4],4.73,null,beat=>{
  const {B,blink}=beat,u=B(.51,1.42,3.03,4.01),v=scratch(beat)
  return {d:{...paw([-.561-.198*Math.sin(u*Math.PI),1.195+.038*v,.17],u,.44),RP:[-1,-.08,.31],head:[.064*u,0,.14*u],gx:-.47*u,gy:-.37*u,earR:-.24*u+.13*v,
   lid:blink(.57,2.26,3.77),brow:.42*B(.23,.8,2.8,3.61)}}
 },null,{e:[-1.49,1.36,3.67],t:[-.064,.773,0]})
 move('P17p','A little itch too',[4],4.36,null,beat=>{
  const {B,blink}=beat,u=B(.53,1.38,2.98,3.73),v=scratch(beat)
  return {p:{head:[.052*u,.1*u,.268*u],gx:-.48*u,gy:-.64*u,brow:.38*B(.17,.62,2.53,3.18),wR:{reach:[-.323,.721+.024*v,.031],k:u,max:1.05,spin:.72+.21*v},handR:{close:.29*u},lid:blink(.52,2.17,3.42)}}
 })
 move('P18d','Squeeze out the rain',[8],5.66,(k,p)=>{
  const drops=Array.from({length:12},()=>p.oval(k.root,0x529fca,[0,0,0],.016,.033,.016))
  return {drops}
 },({B,S,blink})=>{
  const u=B(.48,1.61,3.87,4.99),squeeze=B(1.68,2.21,2.47,2.96)+.79*B(2.97,3.31,3.51,3.91)
  const x=.595+.153*Math.sin(u*Math.PI)-.055*squeeze,y=1.221-.092*squeeze
  return {d:{...paw([-x,y,.129],u,.24+.55*squeeze),...paw([x,y,.129],u,.24+.55*squeeze,1),
   LP:[1,-.09,.31],RP:[-1,-.09,.31],earL:-.92*squeeze,earR:-.92*squeeze,head:[.103*u+.051*squeeze,0,.044*squeeze],lid:Math.max(blink(.46,4.57),squeeze),open:.32*squeeze,brow:.33*u}}
 },(_,t,k,b)=>b.drops.forEach((o,i)=>{
  const s=i%2?1:-1,j=Math.floor(i/2)%3,u=(t-(i<6?1.98:3.19)-.103*j-(s>0?.04:0))/.66
  o.visible=u>=0&&u<1
  o.position.set(s*(.563+(.141+.071*j)*u),1.088-1.08*u*u,.12+.071*j)
  o.scale.set(.016,.021+.032*k.cl(u),.016)
 }),{e:[0,1.22,4.05],t:[0,.76,0]})
 const hinge=[-1.047,.733,.227]
 const liftAngle=({K})=>K([1.51,-.262],[3.03,.602],[3.42,.547],[4.8,.547],[6.18,-.262])
 move('P24d','Hold the prickles clear',[4],8.25,(k,p)=>{
  k.trunk(hinge[0],hinge[2],.082)
  return {o:p.branch()}
 },beat=>{
  const {B,blink}=beat,a=liftAngle(beat),reach=add(hinge,[.69*Math.cos(a),.69*Math.sin(a),0])
  return {d:{...paw(reach,B(.49,1.21,6.58,7.44),.08+.59*B(1.18,1.48,6.24,6.54)),look:mix(mix([0,.96,1.28],reach,B(.13,.67,6.77,7.47)),[-.74,.73,1.18],B(3.14,3.66,4.23,4.87)),head:[0,0,-.083*B(1.73,2.94,4.87,5.91)],lid:blink(.42,3.29,5.23,7.17)}}
 },(beat,t,k,b)=>at(b.o,hinge,[0,0,liftAngle(beat)]),{e:[-.91,1.18,4.12],t:[-.352,.765,.062]})
 move('P26d','A long hug for the gum tree',[8],6.41,(k,p)=>{
  k.trunk(.045,.46,.145)
  for(let i=0;i<5;i++)p.oval(k.root,0xab8969,[.045+.137*Math.sin(i*2),.283+.317*i,.46+.137*Math.cos(i*2)],.025,.094,.022)
 },({B,blink})=>{
  const u=B(.52,2.17,4.47,5.81),hug=B(1.82,2.51,4.21,4.84),wrap=Math.sin(Math.PI*u)
  const arm=s=>paw([.045+s*(.189+.198*wrap-.118*hug),.607-.062*s+.053*hug,.567+.069*hug],u,.19+.27*hug,s)
  return {d:{...arm(1),...arm(-1),head:[-.047*hug,-.99*u,.14*hug],gx:-.48*u,gy:-.32*u,hip:[-.24*u,0,.116*u],chest:[.04*hug,0,.053*u],lid:Math.max(blink(.64,5.51),B(1.86,2.22,4.13,4.56)),wide:.65*hug,earL:-.28*hug,earR:-.28*hug}}
 },null,{e:[-3.72,1.31,1.93],t:[0,.761,.146]})
})()
