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
})()
