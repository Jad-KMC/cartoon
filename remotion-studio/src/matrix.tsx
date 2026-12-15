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
  const {scene,mirror}=shot;
  const {results}=useCapture();
  const p=transferFrame(scene,results,useCurrentFrame(),mirror);
  return <AbsoluteFill>
    <Img src={staticFile('assets/'+scene.backgroundPath)} style={{position:'absolute',width:1280,height:720}}/>
    {p.grips.map(({a,placement})=><RivePuppet key={a} character={a} {...placement}/>)}
    <div style={{position:'absolute',left:mirror?380:455,top:p.table-7,width:445,height:200}}>
      {[28,378].map(left=><div key={left} style={{position:'absolute',left,top:22,width:34,height:658-p.table,
        borderRadius:9,background:'linear-gradient(90deg,#78432e,#b77a50 30%,#995534 90%)'}}/>)}
      <div style={{position:'absolute',left:46,right:46,top:23,height:33,borderRadius:'0 0 16px 16px',
        background:'linear-gradient(#75402a,#a7653c 35%,#c28551 90%,#71442c)'}}/>
      <div style={{height:26,borderRadius:12,background:'linear-gradient(#f2c78a 35%,#d99456 40%,#a35b36 90%)',boxShadow:'0 3px 0 #77432c'}}/>
      <div style={{position:'absolute',left:p.shadowX-(mirror?380:455)-49,top:1,width:98,height:11,
        borderRadius:'50%',background:'#69391f',filter:'blur(3px)',opacity:.5*Math.exp(-p.gap/24)}}/>
    </div>
    <Img src={staticFile('assets/'+scene.props![0].spritePath)} style={{position:'absolute',
      left:p.x-p.anchor[0],top:p.y-p.anchor[1],transformOrigin:p.anchor.join('px ')+'px',
      transform:(mirror?'scaleX(-1) ':'')+'rotate('+p.rotation+'rad) scale('+p.scale+')'}}/>
    {p.grips.map(g=>{
      const duck=g.a==='duck';
      // A resting digit is already painted on the puppet behind the table.
      // Reveal the front mask from the palm as the hand wraps the stem.
      if(!g.key)return null;
      const [x,y,sx,sy]=duck?[115-50.2/.62,97+8/.54,.62,.54]:[75+9/.44,75-6/.44,.44,.44];
      return <Img key={g.a} src={staticFile('captures/'+scene.id+'/'+g.a+'_front'+g.key+'.png')} style={{

        clipPath:duck?'ellipse('+(46+g.key*16)+'px 41px at 176px 96px)':'circle('+(15+g.key*8)+'px at '+x+'px '+y+'px)',
        position:'absolute',left:g.x-x,top:g.y-y,transformOrigin:x+'px '+y+'px',
        transform:'rotate('+g.rotation+'rad) scale('+sx*g.scale+','+sy*g.scale*(mirror?-1:1)+')'}}/>;
    })}
    <div style={{position:'absolute',top:26,left:32,color:'#fff7e2',font:'600 22px Arial',
      padding:'10px 18px',borderRadius:12,background:'#293f39dc'}}>
      {scene.title.replaceAll('_',' ')}{mirror?' · mirrored':''} · {p.owner==='world'?'table':p.owner==='duck'?'Dippa':'Dozlo'}
    </div>
  </AbsoluteFill>;
}
function Matrix(){
  return <>{shots.map((shot,i)=><Sequence key={i} from={i*120} durationInFrames={120}>
    <CaptureManifest scene={shot.scene} fps={30} hz={12}><Shot shot={shot}/></CaptureManifest>
  </Sequence>)}</>;
}
registerRoot(()=> <Composition id="Matrix" component={Matrix} durationInFrames={120*shots.length} width={1280} height={720} fps={30}/>);
