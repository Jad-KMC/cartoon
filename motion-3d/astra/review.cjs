const {execFileSync}=require("child_process")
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
 if(process.argv[2]==='audit'){
  const list=fs.readFileSync(dir+'/LISTS.md','utf8').split('## Claude')[0]
  const wanted=[...list.matchAll(/^\| (P\d+[dp]) /gm)].map(m=>m[1])
  const entries=await page.evaluate(()=>MOVES.map(({id,dur,list,who})=>({id,dur,list,who})))
  const films=fs.readdirSync(__dirname+'/films').filter(x=>x.endsWith('.mp4'))
  if(wanted.length!==36||wanted.some(x=>!entries.some(m=>m.id.split('-')[0]===x)))throw Error('Missing Astra entry')
  if(entries.length!==films.length)throw Error('Check film count')
  let total=0
  for(const {id,dur,list,who} of entries){
   if(list!=='astra'||!wanted.includes(id.split('-')[0])||!id.split('-')[0].endsWith(who))throw Error(id)
   const file=path.join(__dirname,'films',id+'.mp4')
   const log=execFileSync(process.env.FFMPEG||'ffmpeg',['-v','error','-xerror','-i',file,'-f','framemd5','-'],{encoding:'utf8'})
   const frames=log.split('\n').filter(l=>l.startsWith('0,')).length
   if(!log.includes('960x540')||!log.includes('1/24')||frames!==Math.round(dur*24))throw Error(id+' format or duration')
   total+=frames
  }
  console.log(wanted.length,'IDs',entries.length,'films',total,'frames')
  const results=await page.evaluate(()=>{
   st.size(384,216)
   const k=st.kit,results=[]
   for(const m of MOVES){
    const read=(t,view)=>{
     st.draw(m,t,view)
     const values=[]
     for(const g of [k.root,k.duck,k.koala])if(g.visible)g.traverse(o=>{
      if(!o.matrixWorld.elements.every(Number.isFinite))throw Error(m.id+' invalid transform')
     })
     if(k.duck.visible)for(const s of [1,-1])values.push(...Astra.hand(k,'p',s))
     if(k.koala.visible)for(const s of [1,-1])values.push(...Astra.hand(k,'d',s))
     for(const child of k.root.children)values.push(...child.matrixWorld.elements,Number(child.visible))
     return values
    }
    let peak=0
    for(const f of [.21,.51,.79]){
     const a=read(m.dur*f)
     read(m.dur*(1-f)*.27,{yaw:70,pitch:5,zoom:1.3})
     const b=read(m.dur*f,{yaw:-55})
     if(a.length!==b.length)throw Error(m.id+' changed structure')
     for(let i=0;i<a.length;i++)peak=Math.max(peak,Math.abs(a[i]-b[i]))
    }
    if(peak>1e-5)results.push([m.id,peak])
   }
   return results
  })
  console.log('Grip or prop drift above 0.00001:',results)
  if(results.length)process.exitCode=1
  const metrics=await page.evaluate(()=>{
   const k=st.kit,stats={}
   const max=(name,value)=>{stats[name]=Math.max(stats[name]||0,Math.abs(value))}
   const run=(m,t)=>{st.draw(m,t);return k.root.children[0].position.clone()}
   const grip=(actor,s=-1)=>k.V(...Astra.hand(k,actor,s))
   for(const m of MOVES){
    if(/^P[34][dp]/.test(m.id)&&m.id!=='P4p-release'||m.id==='P15p'||/^P27/.test(m.id)){
     const t=m.id==='P15p'?2.02:m.id.startsWith('P3')?1.96:m.id.startsWith('P4')?2.44:2.47
     let last=null
     for(const delta of [-1,0,1]){
      run(m,t+delta/24)
      const o=k.root.children[m.id==='P15p'?1:m.id.startsWith('P27')?1:0]
      if(delta===0)max('anchor separation at transfer',o.position.distanceTo(grip(m.who)))
      if(last)max('single frame around transfer',o.position.distanceTo(last))
      last=o.position.clone()
     }
    }
    if(m.id==='P5p'){
     let last
     for(let i=69;i<=75;i++){
      const p=run(m,i/24)
      if(last)max('feather transfer per frame',p.distanceTo(last))
      last=p
     }
    }
    if(['P22p','P22d-lift','P20p','P20d','P19p'].includes(m.id)){
     for(let i=0;i<(m.id.startsWith('P20')?85:m.dur*24);i++){
      run(m,i/24)
      if(m.id.startsWith('P22')){
       max('net second grip',k.root.children[0].localToWorld(k.V(.24,0,0)).distanceTo(grip('p')))
      }else{
       const d=m.id==='P19p'?'p':'d'
       max('board half-span error',grip(d,1).add(k.V(d==='p'?-.45:.45,0,0)).distanceTo(grip('p'))/2)
      }
     }
    }
    if(m.id==='P10p'){
     for(let i=0;i<3;i++){
      run(m,i+1.5)
      const arm=k.duck.userData.rig.wing[-1]
      const bounds=new k.T.Box3().setFromObject(arm,true)
      stats['door '+(i+1)+' minimum x minus face x']=bounds.min.x+.395
     }
    }
   }
   return stats
  })
  console.table(metrics)
  for(const [key,value] of Object.entries(metrics)){
   if(!Number.isFinite(value)||Math.abs(value)>.005)process.exitCode=1
  }

  await browser.close()
  return
 }
 if(process.argv[2]==='probe')console.log(await page.evaluate(()=>{
 const k=st.kit,r=k.duck.userData.rig,v=o=>o.getWorldPosition(k.V()).toArray(),s=k.duck.userData.satchel
 st.draw({pose:()=>({p:{},d:{}})},0)
 return {S:k.S,hip:v(r.hip),wing:v(r.wing[-1]),rest:r.wingRest[-1].clone().multiplyScalar(k.S).toArray(),tip:k.dippaTip(-1).toArray(),hold:v(k.dippaHold(-1)),bill:k.dippaBill().toArray(),head:k.dippaHead().toArray(),grip:k.dozloGrip(1).toArray(),skull:k.dozloHead().toArray(),bag:v(s.inside),held:s.held.position.toArray()}
 }))
 const ff=(...a)=>execFileSync(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y',...a],{maxBuffer:64000000})
 const ids=await page.evaluate(()=>MOVES.map(m=>m.id))
 for(const id of process.argv.slice(2).flatMap(s=>s==='all'?ids:s.split(','))){
  if(id==='probe')continue
  if(!ids.includes(id))throw Error(id)
  const base=path.join(out,id),fps=24
  const dur=await page.evaluate(id=>{window.move=MOVES.find(m=>m.id===id);return move.dur},id)
  const frames=Math.round(fps*dur)
  const render=async (count,view)=>Buffer.concat((await page.evaluate(async([count,view,dur])=>{
    const data=[]
    for(let i=0;i<count;i++){
     let t=view?(i+.5)*dur/count:i/24
     st.draw(move,t,view)
     if(!view&&move.id==="P10p"&&i%24===12){const k=st.kit;console.log("QA door",t,new k.T.Box3().setFromObject(k.duck.userData.rig.wing[-1],true).min.x+.395)}
     data.push(c.toDataURL('image/jpeg',.94).split(',')[1])
    }
    return data
   },[count,view,dur])).map(x=>Buffer.from(x,"base64")))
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
