Astra.props=k=>{
 const {T,mesh,V}=k,{at}=Astra
 function group(parent=k.root){const g=new T.Group();parent.add(g);return g}
 function oval(g,c,p,x,y=x,z=x){
  const o=mesh(new T.SphereGeometry(1,24,16),c,g,...p);o.scale.set(x,y,z);return o
 }
 const box=(g,c,p,x,y,z)=>mesh(new T.BoxGeometry(x,y,z),c,g,...p)
 function line(g,c,r,...points){
  const path=new T.CatmullRomCurve3(points.map(p=>V(...p)))
  return mesh(new T.TubeGeometry(path,Math.max(8,points.length*4),r,8,false),c,g)
 }
 function rod(g,c,a,b,r,R=r){
  const d=V(...b).sub(V(...a)),o=mesh(new T.CylinderGeometry(R,r,d.length(),16),c,g)
  o.position.copy(V(...a).lerp(V(...b),.5));o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o
 }
 const ink=0x584034,green=0x538b65,blue=0x479aba,wood=0xad6842,gold=0xf4a330
 function board(){
  const g=group()
  box(g,wood,[0,0,0],.46,.32,.022)
  box(g,0xffefbf,[0,0,.012],.435,.294,.004)
  const paint=(c,r,...pts)=>line(g,c,r,...pts.map(([x,y])=>[x,y,.016]))
  paint(blue,.013,[-.21,-.1],[-.095,-.07],[.06,-.108],[.21,-.06])
  paint(wood,.013,[-.148,-.056],[-.16,.04],[-.125,.106])
  paint(wood,.007,[-.16,.02],[-.19,.07])
  for(const [x,y] of [[-.175,.083],[-.12,.102],[-.083,.075]])oval(g,green,[x,y,.019],.043,.025,.004)
  oval(g,ink,[-.153,-.018,.028],.016,.026,.004)
  for(const s of [-1,1])oval(g,0x8e8779,[-.034+s*.04,.038,.02],.021,.022,.004)
  oval(g,0x90877b,[-.034,-.024,.02],.039,.049,.005)
  oval(g,0xa79f94,[-.034,.022,.024],.047,.039,.006)
  for(const s of [-1,1])oval(g,ink,[-.034+s*.02,.025,.03],.004)
  oval(g,ink,[-.034,.015,.03],.009,.012,.004)
  paint(gold,.005,[.065,-.043],[.126,-.032],[.135,0],[.116,.012],[.105,-.003],[.116,-.011])
  return g
 }
 function pencil(){
  const g=group()
  rod(g,gold,[0,-.064,0],[0,.206,0],.014)
  rod(g,0xffd491,[0,-.096,0],[0,-.064,0],.004,.014)
  rod(g,ink,[0,-.106,0],[0,-.096,0],.001,.005)
  rod(g,0x3e847d,[0,.173,0],[0,.19,0],.015)
  oval(g,0xe76958,[0,.204,0],.014,.018,.014)
  return g
 }
 function leaf(type='red'){
  const g=group(),f=type==='feather',c=({red:0xd84937,green:0x68a543,gum:green,feather:0xffbf14})[type]
  const h=f?.213:type==='gum'?.247:.17,w=type==='gum'?.028:.049
  const point=u=>[.033*u*u,h*u,.014*Math.sin(u*Math.PI)]
  const pts=Array.from({length:13},(_,i)=>point(i/12))
  line(g,f?0xffe27c:0x976137,.004,[0,-.036,0],...pts)
  for(const side of [-1,1]){
   const vs=[],ix=[]
   pts.forEach(([x,y,z],i)=>{
    const u=i/12,a=Math.sin(Math.PI*u)**.8*w
    vs.push(x,y,z,x+side*a,y+a*.48,z-.009*Math.sin(Math.PI*u))
    if(i){const j=i*2;ix.push(j-2,j-1,j,j-1,j+1,j)}
    if(i>1&&i<11&&(f||i%3===0))line(g,f?0xffdc58:0xffcd76,.0015,[x,y,z+.001],[x+side*.76*a,y+a*.58,z-.004])
   })
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setIndex(ix);geo.computeVertexNormals()
   mesh(geo,c,g).material.side=T.DoubleSide
  }
  return g
 }
 function pebble(){const g=group();oval(g,0x3686ac,[0,0,0],.048,.036,.029);oval(g,0x90d1d7,[-.014,.016,.022],.012,.005,.004);return g}
 function net(){
  const g=group()
  rod(g,wood,[-.29,0,0],[.56,0,0],.019,.014)
  for(let i=0;i<4;i++)rod(g,green,[.50+i*.015,0,0],[.51+i*.015,0,0],.019)
  mesh(new T.TorusGeometry(.164,.012,10,48),green,g,.72,0,0).rotation.x=Math.PI/2
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,pt=(r,y)=>[.72+r*Math.cos(a),y,r*Math.sin(a)]
   line(g,0x618780,.003,pt(.164,0),pt(.125,-.07),pt(.07,-.107),pt(0,-.12))
  }
  for(const [r,h] of [[.145,-.038],[.11,-.082],[.07,-.107]])mesh(new T.TorusGeometry(r,.003,6,36),0x618780,g,.72,h,0).rotation.x=Math.PI/2
  return g
 }
 function bark(){
  const g=group()
  oval(g,0x8c4b32,[.115,0,0],.165,.034,.08)
  oval(g,0xcc8752,[.115,.018,0],.162,.024,.076)
  for(const s of [-1,1])line(g,wood,.01,[-.035,.023,0],[.11,.024,s*.071],[.27,.042,0])
  return g
 }
 function twig(){const g=group();rod(g,ink,[0,-.165,0],[0,.14,0],.008,.006);rod(g,ink,[0,.063,0],[.048,.115,0],.006,.003);return g}
 function branch(wattle=false){
  const g=group()
  line(g,wood,.016,[0,0,0],[.28,.038,.01],[.5,-.015,0],[.69,0,0])
  for(let i=0;i<8;i++){
   const s=i%2?1:-1,x=.15+i*.064,y=.03*Math.cos((x-.25)*10)
   rod(g,ink,[x,y,0],[x+.058,y+s*.096,0],.009,wattle?.005:.0005)
   if(wattle){
    oval(g,green,[x+.064,y+s*.093,0],.018,.069,.014).rotation.z=-s*.6
    for(let j=0;j<4;j++)oval(g,j%2?gold:0xffc635,[x+.042+j*.017,y+s*(.076+.029*(j%2)),.028],.022)
   }
  }
  return g
 }
 function peg(){
  const g=group()
  box(g,0xb78055,[0,-.395,-.112],.086,.85,.071)
  rod(g,wood,[0,0,-.083],[0,0,0],.015)
  oval(g,0x8b4b35,[0,0,.002],.022)
  return g
 }
 function cup(){
  const g=group()
  const profile=[[0,-.048],[.019,-.048],[.025,.027],[.022,.031],[.019,.026],[.014,-.04],[0,-.04]]
  mesh(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),28),blue,g)
  mesh(new T.TorusGeometry(.018,.005,8,24),blue,g,.029,0,0)
  mesh(new T.TorusGeometry(.023,.003,8,28),0xffdf93,g,0,.028,0).rotation.x=Math.PI/2
  return g
 }
 function spoon(){
  const g=group()
  rod(g,wood,[0,0,0],[0,.117,0],.011)
  oval(g,gold,[0,0,0],.063,.076,.023)
  oval(g,0xdf8033,[0,0,.014],.051,.063,.012)
  return g
 }
 return {pencil,cup,spoon,peg,branch,leaf,pebble,net,bark,twig,group,oval,box,line,rod,board,ink,green,blue,wood,gold}
}
