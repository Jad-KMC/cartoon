// Registered drawing bank. Inverse sample the same field for palm and front digit.
// Smooth falloff locks the shoulder, cuff and the centre of the grip gap.
const {PNG}=require('pngjs'), fs=require('node:fs');
const [actor,root,out]=process.argv.slice(2);
const duck=actor==='duck';
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
for(const front of [false,true]){
  const file=(duck?'wing_arm':'hand')+'_grip'+(front?'_thumb_front':'')+'.png';
  const {width,height,data}=PNG.sync.read(fs.readFileSync(root+'/'+file));
  if(duck && front){
    // The stock block mask ends at x=119, inside the feather. Continue the
    // front digit into the palm behind its natural notch, with a 1px edge.
    const body=PNG.sync.read(fs.readFileSync(root+'/wing_arm_grip.png'));
    for(let x=58;x<width;x++)for(let y=0;y<height;y++){
      const j=4*(y*width+x);
      body.data.copy(data,j,j,j+3);
      data[j+3]=Math.round(body.data[j+3]*smooth(113+.24*(x-58)-y));
    }
  }
  for(let key=0;key<=8;key++){
    const img=new PNG({width,height});
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const tip=duck?smooth((106-x)/78):smooth((x-65)/58);
      const gap=y-(duck?112:61);
      const spread=(1-key/8)*tip*(duck?13:12)*Math.tanh(gap/15);
      const sy=y-spread, i=Math.floor(sy), t=sy-i;
      if(i<0||i+1>=height)continue;
      const a=4*(i*width+x), b=a+4*width, j=4*(y*width+x);
      const l=data[a+3]*(1-t),r=data[b+3]*t;
      img.data[j+3]=Math.round(l+r);
      if(l+r)for(let c=0;c<3;c++)img.data[j+c]=Math.round((l*data[a+c]+r*data[b+c])/(l+r));
    }
    fs.writeFileSync(out+'/'+actor+(front?'_front':'_body')+key+'.png',PNG.sync.write(img));
  }
}
