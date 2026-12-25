// node render.cjs <Studio.html> <frames folder> [workers] : every frame of the film, from the page's own S08.show(). Frames already there are kept.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),[,,html,out,n='3']=process.argv,W=+n;fs.mkdirSync(out,{recursive:true})
const name=f=>path.join(out,String(f).padStart(5,'0')+'.jpg');const todo=[];for(let f=0;f<1714;f+=+(process.env.STEP||1))if(!fs.existsSync(name(f)))todo.push(f)
const only=process.env.ONLY;if(only){const [a,b]=only.split('-').map(Number);todo.splice(0,todo.length,...Array.from({length:b-a+1},(_,i)=>a+i))}
;(async()=>{await Promise.all(Array.from({length:W},async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader']}),p=await b.newPage({viewport:{width:640,height:360}});await p.goto('file://'+path.resolve(html)+'#still',{waitUntil:'commit'});await p.waitForFunction(()=>window.S08,null,{timeout:0});await p.evaluate(SIZE=>{WS.R.setPixelRatio(1);WS.R.setSize(...SIZE,false);WS.cam.aspect=16/9},(process.env.SIZE||'1920x1080').split('x').map(Number))
 for(let f;(f=todo.shift())!==undefined;){const d=await p.evaluate(f=>{S08.show(f);return WS.canvas.toDataURL('image/jpeg',.93).split(',')[1]},f);fs.writeFileSync(name(f)+'.t',Buffer.from(d,'base64'));fs.renameSync(name(f)+'.t',name(f))}
 await b.close()}));console.log('done')})()
