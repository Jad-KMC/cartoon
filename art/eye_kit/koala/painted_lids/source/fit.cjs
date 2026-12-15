// Run with node and pngjs, passing the folder of 4x masks and eye references.
const {PNG}=require('pngjs'),fs=require('fs'),assert=require('assert/strict'),path=require('path');
const read=f=>PNG.sync.read(fs.readFileSync(f)),save=(name,p)=>fs.writeFileSync(name,PNG.sync.write(p));
const paint=read(path.join(__dirname,'paint.png')),ref=f=>read(path.join(process.argv[2],f+'_4x.png'));
const clamp=x=>Math.min(1,Math.max(0,x)),sheet=new PNG({width:1000,height:452}),out={};
sheet.data.fill(235);for(let i=3;i<sheet.data.length;i+=4)sheet.data[i]=255;
for(const [row,e] of ['open','worried'].entries()){
 const mask=ref('mask_opening_'+e),eyes=ref('ref_eyes_'+e),{width:w,height:h}=mask;
 assert.equal(w,eyes.width);assert.equal(h,eyes.height);
 for(const [col,stage] of ['quarter','half','closed'].entries()){
 const lid=new PNG({width:w,height:h}),full=col===2,stats=[];
 for(const right of [0,1]){
 let l=w,r=0,t=h,b=0;
 for(let y=0;y<h;y++)for(let x=right*w/2;x<(right+1)*w/2;x++){
 if(!mask.data[4*(y*w+x)])continue;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
 let total=0,filled=0;
 for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
 const i=(y*w+x)*4;if(!mask.data[i])continue;
 total++;
 const u=(x-l)/(r-l),v=(y-t)/(b-t),z=u*2-1,dir=right?-1:1;
 const sx=Math.round(912+u*695+right*112),sy=Math.round(40+v*791+right*37),k=(sy*paint.width+sx)*4;
 let lum=paint.data[k]*.25+paint.data[k+1]*.65+paint.data[k+2]*.1;
 const grain=lum-212;
 const curve=full?.697+.105*z*z: (col===0?(e==='open'?.233:.273):(e==='open'?.435:.465))+(e==='open'?.14:.105)*z*z-(e==='worried'?dir*z*(col===0?.19:.105):0);
 const d=(v-curve)*(b-t)+grain*.033,thick=(full?8.6:6.6)*(1-(full?.92:.31)*z*z);
 const fade=full?clamp((.836-Math.abs(z))/.167):1;
 const ink=clamp(.5+(thick-Math.abs(d))/5.6)*fade;
 const a=full?255:Math.round(255*clamp(.5+(thick-d)/3.6));
 const shade=1.14*grain+6-9*z*z-15*Math.exp(-Math.abs(d)/21)*fade;
 for(let c=0;c<3;c++)lid.data[i+c]=Math.round(255*clamp((([197,194,190][c]+shade)*(1-ink)+([43,40,36][c]+grain*.39)*ink)/255));
 if(!a)lid.data.fill(0,i,i+3);lid.data[i+3]=a;filled+=a/255
 }
 stats.push({pixels:total,covered:+(filled/total).toFixed(4)});
 }
 const file='lid_'+e+'_'+stage+'.png';save(file,lid);out[file]={w,h,stats};
 const check=read(file);
 for(let i=0;i<w*h*4;i+=4){if(!mask.data[i])assert.equal(check.data[i+3],0);else if(full)assert.equal(check.data[i+3],255)}
 for(let y=0;y<220;y++)for(let x=0;x<332;x++){
 let j=4*((y+row*228)*sheet.width+x+334*col);
 for(let c=0;c<3;c++){let sum=0;for(let dx=0;dx<2;dx++)for(let dy=0;dy<2;dy++){
 const X=x*2+dx,Y=y*2+dy;if(X>=w||Y>=h){sum+=200;continue}
 const i=(Y*w+X)*4,a=eyes.data[i+3]/255,f=lid.data[i+3]/255;
 sum+=(eyes.data[i+c]*a+[199,196,192][c]*(1-a))*(1-f)+f*lid.data[i+c]}
 sheet.data[j+c]=sum/4}
 }
 }
}
save('review.png',sheet);fs.writeFileSync('coverage.json',JSON.stringify(out,null,2));console.log(JSON.stringify(out));
