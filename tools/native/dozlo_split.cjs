// Lossless layer separation, no resampling or repainting.
// Run from the repository root with pngjs available.
const fs = require('node:fs');
const {PNG} = require('pngjs');
const dir = 'rive-projects/koala/assets/';
for (const pose of ['front','34']) {
  const front = pose === 'front';
  const input = PNG.sync.read(fs.readFileSync(dir+'head_blank_'+pose+'.png'));
  const {width,height,data} = input;
  const left = front ? [[0,0],[146,0],[144,42],[117,58],[113,85],[91,102],[100,130],[87,166],[74,183],[0,184]]
                     : [[0,0],[149,0],[152,54],[133,65],[119,96],[101,115],[106,152],[93,179],[0,190]];
  const right = front ? left.map(([x,y])=>[width-x,y])
                      : [[280,0],[284,47],[303,64],[323,95],[338,137],[346,166],[414,178],[414,0]];
  function inside(points,x,y) {
    let hit=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++) {
      const [a,b]=points[i], [c,d]=points[j];
      if ((b>y)!=(d>y) && x < (c-a)*(y-b)/(d-b)+a) hit=!hit;
    }
    return hit;
  }
  function layer(x,y) {
    if (inside(left,x,y)) return 'earR';
    if (inside(right,x,y)) return 'earL';
    const dx=x-(front?220:263), dy=y-188;
    if ((dx/32)**2+(dy/42)**2<1) return 'nose';
    return 'base';
  }
  const layers = {};
  for(const name of ['base','earR','earL','nose']) layers[name]=new PNG({width,height});
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const k=(width*y+x)*4, part=layer(x,y);
    data.copy(layers[part].data,k,k,k+4);
    // One opaque pixel of identical paint under the edge prevents bilinear seams.
    if(part!=='base' && data[k+3]===255 &&
       [[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>layer(x+a,y+b)==='base'))
      data.copy(layers.base.data,k,k,k+4);
  }
  for(const [name,img] of Object.entries(layers))
    fs.writeFileSync(dir+'dozlo_'+pose+'_'+name+'.png',PNG.sync.write(img));
}
