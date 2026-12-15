const fs = require('node:fs');
const assert = require('node:assert/strict');
const {PNG} = require('pngjs');
const sheet = new PNG({width:800,height:300});
// The two blue sprites stand out from the warm playroom and teal sleeve.
// Compare their visible bounds across the last free and first held samples,
// then the last held and first free samples. The paw may cover the quill.
for (const [row, frames] of [[0,[27,28,89,90]],[1,[29,30,87,88]]]) {
  const boxes = frames.map((f,i)=>{
    const img = PNG.sync.read(fs.readFileSync('out/bench-'+f+'.png'));
    PNG.bitblt(img,sheet,row?425:806,390,200,150,i*200,row*150);
    const xs = [], ys = [];
    for (let y=0;y<150;y++) for (let x=0;x<200;x++) {
      const k = ((row*150+y)*800+i*200+x)*4;
      const d = sheet.data;
      if (d[k+2]-d[k]>35 && d[k+2]-d[k+1]>15 && d[k+2]>110) {
        xs.push(x); ys.push(y);
      }
    }
    assert(xs.length>500,'Missing prop at '+f);
    return [Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)];
  });
  console.log(frames,boxes);
  for (const i of [0,2]) {
    // The right and bottom edges remain exposed for both props.
    for (const edge of [1,3]) assert(Math.abs(boxes[i][edge]-boxes[i+1][edge])<=4,
      'Registration drift at '+frames[i]);
  }
}
fs.writeFileSync('out/contacts.png',PNG.sync.write(sheet));
