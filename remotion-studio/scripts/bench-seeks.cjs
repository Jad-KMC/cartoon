const {bundle} = require('@remotion/bundler');
const {openBrowser, selectComposition, renderFrames, renderStill} = require('@remotion/renderer');
const {PNG} = require('pngjs');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const hash = buf => require('node:crypto').createHash('sha256').update(PNG.sync.read(buf).data).digest('hex');

async function compare() {
  const serveUrl = await bundle({entryPoint:require.resolve('../src/bench.tsx')});
  const browser = await openBrowser('chrome');
  try {
    const options = {serveUrl, puppeteerInstance:browser};
    const composition = await selectComposition({...options,id:'Bench'});
    const common = {...options,composition,imageFormat:'png'};
    const linear = new Map();
    await renderFrames({...common, concurrency:1,outputDir:null,
      onStart:()=>{},onFrameUpdate:()=>{},
      onFrameBuffer:(buf,f)=>{
        assert.equal(f,linear.size);
        linear.set(f,hash(buf));
        if ([27,28,29,30,87,88,89,90,94,95].includes(f)) fs.writeFileSync('out/bench-'+f+'.png',buf);
      }});
    assert.equal(linear.size,composition.durationInFrames);
    const results = [];
    // 73 and 120 are coprime. Visit every frame once in a non-linear order.
    for(let i=0;i<linear.size;i++) {
      const frame = (73*i+95)%linear.size;
      const {buffer} = await renderStill({...common,frame});
      const digest = hash(buffer);
      assert.equal(digest,linear.get(frame),'RGBA mismatch at frame '+frame);
      results.push({frame,sha256:digest});
      if(results.length%20===0) console.log(results.length,'identical frames');
    }
    assert.equal(new Set(results.map(r=>r.frame)).size,linear.size);
    fs.writeFileSync('out/seek-results.json',JSON.stringify(results,null,2)+'\n');
  } finally {await browser.close({silent:true});}
}
fs.mkdirSync('out',{recursive:true});
compare().catch(e=>{console.error(e);process.exitCode=1;});
