const {PNG}=require('pngjs'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const dir=path.resolve('../docs/native/matrix');
const cwd=path.resolve('node_modules/@remotion/compositor-darwin-arm64');
const sheet=new PNG({width:3*388,height:2*222});
const motion=new PNG({width:4*380,height:4*230});
function extract(dest,f,x,y,w,h,left,top){
  const file=path.resolve('../build/matrix-still.png');
  execFileSync('./ffmpeg',['-loglevel','error','-y','-ss',String(f/30),'-i',dir+'/transfers.mp4','-frames:v','1',file],{cwd});
  PNG.bitblt(PNG.sync.read(fs.readFileSync(file)),dest,x,y,w,h,left,top);
}
for(let i=0;i<6;i++)extract(sheet,i*120+60,500,320,384,218,(i%3)*388,Math.floor(i/3)*222);
for(const [row,i] of [1,4,5,6].entries())for(const [col,f] of [0,39,72,115].entries())
  extract(motion,i*120+f,510,350,378,228,col*380,row*230);
fs.writeFileSync(dir+'/contact.png',PNG.sync.write(sheet));
fs.writeFileSync(dir+'/motion.png',PNG.sync.write(motion));
// Half-speed detail of one supported pass in each direction.
for(const [name,sec] of [['feather',4],['reverse',24]]){
  const pattern=path.resolve('../build/detail-%03d.png');
  execFileSync('./ffmpeg',['-loglevel','error','-y','-ss',String(sec),'-i',dir+'/transfers.mp4',
    '-frames:v','120','-vf','crop=448:252:454:326',pattern],{cwd});
  execFileSync('./ffmpeg',['-loglevel','error','-y','-framerate','15','-i',pattern,
    '-frames:v','120','-vf','scale=896:504','-pix_fmt','yuv420p','-c:v','libx264',
    '-crf','14',dir+'/'+name+'-detail.mp4'],{cwd});
}

// Inspect the encoded review, independent of the DOM. Project both registered
// ends into each crop. Check the paint inside the expected prop footprint.
const {loadCapture}=require('../.rig/lib/capture-load');
const {transferFrame}=require('../.rig/lib/transfer-frame');
const {fixture}=require('./matrix-fixture.cjs');
const specs=require('../src/matrix.json'),assert=require('node:assert/strict');
const annotated=new PNG({width:4*416,height:3*288});
async function verify(){
  for(const [i,name] of [...Object.keys(specs),'daisy_mid'].entries()){
    const scene=fixture(name).scenes[0];
    const {results}=await loadCapture(scene,30,12,async f=>JSON.parse(fs.readFileSync('public/'+f)));
    const sprite=PNG.sync.read(fs.readFileSync('public/assets/'+scene.props[0].spritePath));
    const mirror=i===9;
    for(const [j,f] of [0,25,45,53,65,82,100,119].entries()){
      const p=transferFrame(scene,results,f,mirror);
      const origin=mirror?386:478;
      const crop=new PNG({width:416,height:288});
      extract(crop,i*120+f,origin,318,416,288,0,0);
      let count=0,hits=0;
      for(let y=2;y<sprite.height-2;y+=3)for(let x=2;x<sprite.width-2;x+=3){
        const a=4*(y*sprite.width+x);
        if(sprite.data[a+3]<250)continue;
        const u=(x+.5-p.anchor[0])*p.scale,v=(y+.5-p.anchor[1])*p.scale;
        const xx=Math.floor(p.x+(mirror?-1:1)*(u*Math.cos(p.rotation)-v*Math.sin(p.rotation)))-origin;
        const yy=Math.floor(p.y+u*Math.sin(p.rotation)+v*Math.cos(p.rotation))-318;
        const b=4*(yy*crop.width+xx);
        count++;
        if([0,1,2].every(c=>Math.abs(sprite.data[a+c]-crop.data[b+c])<38))hits++;
      }
      assert.ok(hits/count>.58,name+' missing or obscured paint '+f+' '+hits/count);
      const row=[1,4,6].indexOf(i),col=[0,53,65,100].indexOf(f);
      if(row<0||col<0)continue;
      for(const [cx,cy,color] of [[p.x,p.y,[28,242,213]],[...p.tip,[255,133,64]]]){
        for(let y=0;y<crop.height;y++)for(let x=0;x<crop.width;x++){
          const r=Math.hypot(x+origin-cx,y+318-cy);
          if(r>11&&r<14)crop.data.set([...color,255],4*(y*crop.width+x));
        }
      }
      PNG.bitblt(crop,annotated,0,0,416,288,col*416,row*288);
    }
  }
  fs.writeFileSync(dir+'/anchors.png',PNG.sync.write(annotated));
  console.log('80 decoded paint checks passed');
}
verify().catch(error=>{console.error(error);process.exitCode=1});
