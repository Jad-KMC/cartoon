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
})()
