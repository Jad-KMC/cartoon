
const specs=require('../src/matrix.json');
function fixture(name){
  if(!Object.hasOwn(specs,name))throw Error('Unknown transfer');
  const {prop,reverse}=specs[name], script=structuredClone(require('./grip-scene.json'));
  const scene=script.scenes[0], giver=reverse?'koala':'duck';
  scene.id='matrix_'+name;
  scene.title=name;
  scene.characters.duck[0].x+=specs[name].spacing??0;
  scene.props[0].id=prop;
  if(prop==='daisy')scene.props[0].spritePath='props/learning_nature/daisy_flower.png';
  scene.propOwners={[prop]:null};
  const {pickup,setDown,approachStartMs}=specs[name];
  Object.assign(scene.performances[0],{support:{pickup,setDown},approachStartMs});
  Object.assign(scene.performances[0],{id:giver+'.give',actor:giver,to:reverse?'duck':'koala',prop});
  return script;
}
module.exports={fixture};
