const fs=require('fs'),path=require('path'),{chromium}=require('playwright')
const dir=path.resolve(__dirname,'..'),out=path.join(__dirname,'local')
fs.mkdirSync(out,{recursive:true})
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--ignore-gpu-blocklist','--use-angle=metal','--enable-unsafe-swiftshader']})
 const page=await browser.newPage()
 page.on('console',m=>{if(m.text().startsWith('QA'))console.log(m.text())})
 page.on('pageerror',e=>console.error(e))
 const sources=['models/dozlo.js','models/dozlo-moves.js','models/dippa-art.js','models/dippa.js','props.js','stage.js',...fs.readdirSync(dir+'/moves/astra').filter(f=>f.endsWith('.js')).sort().map(f=>'moves/astra/'+f)]
 await page.route('**/*',r=>{
  const name=new URL(r.request().url()).pathname.slice(1)
  if(!name)return r.fulfill({contentType:'text/html',body:'<canvas id=c></canvas>'+sources.map(x=>'<script src="/'+x+'"></script>').join('')})
  if(!sources.includes(name)&&name!=='models/three.module.min.js')return r.abort()
  return r.fulfill({contentType:'text/javascript',path:dir+'/'+name})
 })
 await page.goto('http://localhost/')
 await page.evaluate(async()=>{window.st=await makeStage(await import('/models/three.module.min.js'),c,{capture:true,ratio:1});st.size(960,540)})
 if(process.argv[2]==='probe')console.log(await page.evaluate(()=>{
 const k=st.kit,r=k.duck.userData.rig,v=o=>o.getWorldPosition(k.V()).toArray(),s=k.duck.userData.satchel
 st.draw({pose:()=>({p:{},d:{}})},0)
 return {S:k.S,hip:v(r.hip),wing:v(r.wing[-1]),rest:r.wingRest[-1].clone().multiplyScalar(k.S).toArray(),tip:k.dippaTip(-1).toArray(),hold:v(k.dippaHold(-1)),bill:k.dippaBill().toArray(),head:k.dippaHead().toArray(),grip:k.dozloGrip(1).toArray(),skull:k.dozloHead().toArray(),bag:v(s.inside),held:s.held.position.toArray()}
 }))
 const {execFileSync}=require('child_process')
 const ff=(...a)=>execFileSync(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y',...a],{maxBuffer:64000000})
 const ids=await page.evaluate(()=>MOVES.map(m=>m.id))
 for(const id of process.argv.slice(2).flatMap(s=>s==='all'?ids:s.split(','))){
  if(id==='probe')continue
  if(!ids.includes(id))throw Error(id)
  const base=path.join(out,id),fps=24
  const dur=await page.evaluate(id=>{window.move=MOVES.find(m=>m.id===id);return move.dur},id)
  const frames=Math.round(fps*dur)
  const render=async (count,view)=>Buffer.from((await page.evaluate(async([count,view,dur])=>{
    const data=[]
    for(let i=0;i<count;i++){
     let t=view?(i+.5)*dur/count:i/24
     st.draw(move,t,view)
     if(!view&&move.id==="P15p"&&[44,47,49].includes(i))console.log("QA",i,...Astra.hand(st.kit).map(x=>x.toFixed(4)))
     if(!view&&/^P22/.test(move.id)&&st.kit.duck.visible&&i%12===0)console.log("QA",i,st.kit.root.children[0].localToWorld(st.kit.V(.24,0,0)).distanceTo(st.kit.V(...Astra.hand(st.kit))).toFixed(4))
     if(!view&&move.id==="P21p-open"&&i>=32&&i<=64&&i%4===0){const k=st.kit,o=k.duck.userData.satchel.bag.children.find(o=>o.isGroup&&o.position.x===.005);console.log("QA",i,o?.getWorldPosition(k.V()).distanceTo(k.V(...Astra.hand(k))).toFixed(3))}
     if(!view&&/^P27/.test(move.id)&&[51,59].includes(i))console.log("QA",i,Astra.hand(st.kit,move.who).map(x=>x.toFixed(4)).join(","))
     if(!view&&/^P20/.test(move.id)&&i<=90&&i%12===0)console.log("QA",i,st.kit.V(...Astra.hand(st.kit,"d",1)).add(st.kit.V(.45,0,0)).distanceTo(st.kit.V(...Astra.hand(st.kit))).toFixed(4))
     if(!view&&move.id==="P19p"&&i%24===0)console.log("QA",i,...[-1,1].map(s=>Astra.hand(st.kit,"p",s).map(x=>x.toFixed(3)).join(",")))
     if(!view&&move.id==="P5p"&&[68,70,72,74,76,78,81].includes(i))console.log("QA",i,...[Astra.hand(st.kit),Astra.hand(st.kit,"d",1),st.kit.root.children[0].position.toArray()].map(v=>v.map(x=>x.toFixed(4)).join(",")))
     if(!view&&move.id==="P10p"&&i%24===12)console.log("QA door",t,Astra.hand(st.kit)[0])
     if(!view&&move.id!=='P4p-release'&&move.id.match(/^P[34][dp]/)&&[45,47,59,61].includes(i)){
      const k=st.kit,p=Astra.hand(k,move.who),o=k.root.children[0].position
      console.log("QA",i,k.duck.userData.rig.wing[-1].scale.x.toFixed(3),o.distanceTo(k.V(...p)).toFixed(4),o.toArray().map(x=>x.toFixed(3)).join(','))
     }
     data.push(c.toDataURL('image/jpeg',.94).split(',')[1])
    }
    return data
   },[count,view,dur])).map(x=>Buffer.from(x,"base64")).reduce((a,b)=>Buffer.concat([a,b])))
  const sheets=[]
  for(const view of [{yaw:0},{yaw:70,pitch:5,zoom:1.3}]){
   sheets.push(await render(6,view))
  }
  const pipe=(data,...a)=>execFileSync(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y','-f','mjpeg','-r','24','-i','pipe:0',...a],{input:data})
  pipe(Buffer.concat(sheets),'-vf','scale=160:90,tile=6x2','-frames:v','1','-q:v','2',base+'-views.jpg')
  const film=await render(frames,null)
  const published=path.join(__dirname,"films",id+".mp4");fs.mkdirSync(path.dirname(published),{recursive:true})
  pipe(film,'-c:v','libx264','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart',base+'.mp4')
  // Decode the complete movie in order. Collect a timing strip and flag discontinuities.
  const w=160,h=90,n=w*h,raw=ff('-i',base+'.mp4','-vf','scale=160:90','-pix_fmt','gray','-f','rawvideo','-')
  if(raw.length!==frames*n)throw Error('short playback')
  let peak=0,at=0
  for(let i=n;i<raw.length;i+=n){
   let d=0
   for(let j=i;j<i+n;j++)d+=Math.abs(raw[j]-raw[j-n])
   if(d>peak){peak=d;at=i/n/fps}
  }
  ff('-i',base+'.mp4','-vf','fps='+12/dur+',scale=160:90,tile=6x2','-frames:v','1','-q:v','2',base+'-film.jpg')
  fs.copyFileSync(base+".mp4",published)
  console.log(id,frames,'peak',Math.round(peak/n*100)/100,'at',at.toFixed(2))
 }
 await browser.close()
}
main().catch(e=>{console.error(e);process.exit(1)})
