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
