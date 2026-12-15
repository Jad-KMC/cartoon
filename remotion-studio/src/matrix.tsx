import React from 'react';
import {AbsoluteFill,Composition,Img,Sequence,registerRoot,staticFile,useCurrentFrame} from 'remotion';
import {CaptureManifest,useCapture} from './components/CaptureManifest';
import {RivePuppet} from './components/RivePuppet';
import {transferFrame} from './lib/transfer-frame';
import {fixture} from '../scripts/matrix-fixture.cjs';
import specs from './matrix.json';
const shots=Object.entries(specs).map(([name,s])=>({mirror:false,scene:fixture(name).scenes[0],...s}));
shots.push({...shots.find(s=>s.scene.id==='matrix_daisy_mid')!,mirror:true});
function Shot({shot}:{shot:typeof shots[number]}){
  const {scene,delta,mirror}=shot;
  const {results}=useCapture();
  const p=transferFrame(scene,results,useCurrentFrame(),delta,mirror);
  return <AbsoluteFill>
    <Img src={staticFile('assets/'+scene.backgroundPath)} style={{position:'absolute',width:1280,height:720}}/>
    {p.grips.map(({a,placement})=><RivePuppet key={a} character={a} {...placement}/>)}
    <Img src={staticFile('assets/'+scene.props![0].spritePath)} style={{position:'absolute',
      left:p.x-p.anchor[0],top:p.y-p.anchor[1],transformOrigin:p.anchor.join('px ')+'px',
      transform:(mirror?'scaleX(-1) ':'')+'rotate('+p.rotation+'rad) scale('+p.scale+')'}}/>
    {p.grips.map(g=>{
      const duck=g.a==='duck';
      const [x,y,sx,sy]=duck?[115-50.2/.62,97+8/.54,.62,.54]:[75+9/.44,75-6/.44,.44,.44];
      return <Img key={g.a} src={staticFile('captures/'+scene.id+'/'+g.a+'.png')} style={{
        position:'absolute',opacity:g.closed,left:g.x-x,top:g.y-y,transformOrigin:x+'px '+y+'px',
        transform:'rotate('+g.rotation+'rad) scale('+sx*g.scale+','+sy*g.scale*(mirror?-1:1)+')'}}/>;
    })}
  </AbsoluteFill>;
}
function Matrix(){
  return <>{shots.map((shot,i)=><Sequence key={i} from={i*120} durationInFrames={120}>
    <CaptureManifest scene={shot.scene} fps={30} hz={12}><Shot shot={shot}/></CaptureManifest>
  </Sequence>)}</>;
}
registerRoot(()=> <Composition id="Matrix" component={Matrix} durationInFrames={120*shots.length} width={1280} height={720} fps={30}/>);
