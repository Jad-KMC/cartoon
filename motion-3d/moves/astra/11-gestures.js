;(()=>{
 const {move,at,wing,mix,hand,paw,bend,add}=Astra
 function murmur(leaves){
  move(leaves?'P6d-leaves':'P6d',leaves?'Two gum leaves':'Lower the pencil',[3],4.8,
   (k,p)=>({a:leaves?p.leaf('gum'):p.pencil(),b:leaves?p.leaf('gum'):null}),
   ({B,S,blink},t,k)=>{
    const u=S(2.34,3.68),nod=B(1,1.47,1.47,2.01)
    return {d:{...paw(mix([-.309,.627+.034*nod,.38],[-.39,.41,.24],u)),look:mix([.65,.86,1.2],[-.72,.08,.53],B(2.04,2.67,3.42,4.18)),open:k.talk(t,.54,2.24,.53),wide:.35,head:[.057*nod,0,-.055*nod],brow:.42*nod,lid:blink(.29,2.52,4.09)}}
   },({S,B},t,k,b)=>{
    const a=.48+.64*S(2.34,3.68)-.15*B(.89,1.4,1.42,1.9)
    at(b.a,hand(k,'d'),[.14,.01,a])
    if(b.b)at(b.b,hand(k,'d'),[.29,.25,a-.62])
   })
 }
 murmur(false)
 murmur(true)
 move('P8d','There is the creek',[12],4.6,(k,p)=>{
  k.water(-.97,.53,1.07,.75)
  k.stone(-.7,.24,.12);k.stone(-1.32,.65,.17)
 },({B,blink})=>{
  const a=B(.72,1.78,2.98,3.89)
  return {d:{...paw([-.57,.489,.321],a,.015),spread:.22*a,look:mix([.37,1,1.46],[-1,.03,.54],B(.23,.94,3,3.81)),chest:[0,-.12*a,0],open:.23*B(1.48,1.82,2.19,2.52),lid:blink(.54,3.67)}}
 },null,{e:[-.47,1.86,4.32],t:[-.43,.655,.14]})
 function point(f){
  move(f?'P8p-feather':'P8p',f?'Spot the feather':'Spot the red leaf',[12],3.7,(k,p)=>{
   k.box(-.697,0,.177,.097,.48,.09)
   at(p.board(),[-.697,.61,.177],[0,.37,0])
   const o=at(p.leaf(f?'feather':'red'),[-.59,.559,.163],[0,.37,f?-.34:.4])
   o.scale.setScalar(.75)
  },({B,blink})=>{
   const a=B(.57,1.23,2.27,3.02)
   return {p:{look:mix([.2,.84,1.5],[-.59,.62,.191],B(.12,.66,2.32,2.97)),roll:.074*a,handR:{open:.48*a},wR:{reach:[-.37,.55,.097],k:a,face:[0,.3,1],max:1.06},jaw:.36*B(1.05,1.29,1.61,1.8),lid:blink(.43,2.73)}}
  },null,{e:[-.25,.83,3.01],t:[-.27,.581,.02]})
 }
 point(false)
 point(true)
 move('P9d','A small goodbye',[13],4.5,null,({B,K,blink})=>{
  const lift=B(.58,1.48,2.88,3.8)
  const wave=K([1.43,0],[1.72,1],[2.15,-1],[2.52,.66],[2.88,0])
  return {d:{look:[0,1.12,3.9],head:[.058*B(.23,.64,.69,1.19),0,-.084*lift],brow:.35*lift,
   L:mix([1.62,-3.22,-.24],[2.36+.17*wave,-.83+.05*wave,.83],lift),
   LT:mix([0,.85,0],[.1,2.89,.26*wave],lift),LP:mix([.4,-.2,-1],[.83,-1,-.26],lift),
   spread:.66*lift,curlL:.12-.1*lift,wide:.67*lift,open:.14*lift,lid:blink(.43,3.47)}}
 },null,{e:[0,1.12,3.9],t:[.05,.761,0]})
 move('P10p','Tap, tap, tap',[1],5.2,k=>{
  const o=k.door(-.455,.16);o.rotation.y=Math.PI/2
 },({S,B,blink},t)=>{
  const u=B(.51,1.08,3.88,4.47)
  const tap=[1.5,2.5,3.5].reduce((v,x)=>v+B(x-.16,x,x+.042,x+.33),0)
  return {p:{look:mix([0,.86,1.4],[-.46,.73,.24],B(.13,.64,4.09,4.67)),wR:{reach:[-.272-.0886*tap,.554-.046*tap,.19-.079*tap],k:u,max:1.08,face:[0,.18,1]},roll:.052*tap,handR:{close:.6*u},head:[-.03*tap,0,.11*S(3.72,4.2)*(1-S(4.3,4.62))],brow:.7*B(3.51,3.92,4.22,4.56),lid:blink(.42,2.03,4.35)}}
 },(_,t,k)=>{
  // Resolve the last millimetre against the door plane, including breathing motion.
  if(t<1.31||t>3.87)return
  const w=k.duck.userData.rig.wing[-1],x=w.getWorldPosition(k.V()).x
  const tip=new k.T.Box3().setFromObject(w,true).min.x
  if(tip<-.395){
   w.scale.multiplyScalar((x+.395)/(x-tip))
   w.updateMatrixWorld(true)
  }
 },{e:[.89,.9,2.94],t:[-.153,.575,.08]})
})()
