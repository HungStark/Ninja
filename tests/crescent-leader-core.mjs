import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {roadStage,routeBattle} from '../src/road-stages.js';
import {encounterAppearance} from '../src/encounter-appearance.js';
import {PORTRAIT_IMAGES} from '../src/portrait-images.js';
import {ninjaPortraitKey} from '../src/portrait-key.js';

function model(id){
  const bytes=readFileSync(new URL('../assets/'+id+'.glb',import.meta.url));
  const end=20+bytes.readUInt32LE(12),data=JSON.parse(bytes.subarray(20,end));
  const skin=data.skins[0];
  function buffer(index){
    const accessor=data.accessors[index],view=data.bufferViews[accessor.bufferView];
    const offset=end+8+(view.byteOffset||0)+(accessor.byteOffset||0);
    return bytes.subarray(offset,offset+view.byteLength);
  }
  return {data,skin,buffer};
}
const hero=model('hero-sunburst'),leader=model('crescent-leader');
assert.equal(leader.skin.joints.length,113);
assert.deepEqual(leader.skin.joints,hero.skin.joints);
for(const id of hero.skin.joints)assert.deepEqual(leader.data.nodes[id],hero.data.nodes[id]);
assert.deepEqual(leader.buffer(leader.skin.inverseBindMatrices),hero.buffer(hero.skin.inverseBindMatrices));
const bounds=hero.data.meshes.slice(0,5).map(m=>hero.data.accessors[m.primitives[0].attributes.POSITION]);
assert.equal(leader.data.scenes[0].extras.rigHeight,Math.max(...bounds.map(b=>b.max[1]))-Math.min(...bounds.map(b=>b.min[1])));
for(const n of leader.data.nodes.filter(n=>n.mesh!==undefined)){
  assert.equal(n.skin,0);
  const attr=leader.data.meshes[n.mesh].primitives[0].attributes;
  for(const k of ['JOINTS_0','WEIGHTS_0'])assert.equal(leader.data.accessors[attr[k]].count,leader.data.accessors[attr.POSITION].count);
  if(n.name==='Hands'){
    const hand=hero.data.meshes.find(m=>m.name==='Hands').primitives[0];
    for(const key of ['POSITION','JOINTS_0','WEIGHTS_0'])assert.deepEqual(leader.buffer(attr[key]),hero.buffer(hand.attributes[key]));
  }
}
const officers=model('crescent-officers');
assert.deepEqual(officers.skin.joints,hero.skin.joints);
assert.deepEqual(officers.buffer(officers.skin.inverseBindMatrices),hero.buffer(hero.skin.inverseBindMatrices));
assert.equal(officers.data.meshes.length,9);
const portraits=new Set();
for(const [n,element] of [[250,'light'],[260,'wood'],[270,'ice'],[280,'dark']]){
  const human=n===280?'crescent-leader':'crescent-deputy-'+element;
  if(n!==280)for(const part of ['Face','Blink','Hair']){
    const head=officers.data.meshes.find(m=>m.name===part+'_'+element);
    assert.ok(head);
    if(part==='Blink')assert.equal(head.extras.targetNames[0],'Fcl_EYE_Close');
  }
  const save={road:{n}},boss=routeBattle(roadStage(save),0,save);
  for(const guardianForm of ['human','beast','avatar']){
    const look=encounterAppearance({...boss,guardianForm});
    if(guardianForm==='beast'){
      assert.equal(look.kind,'creature');
      assert.equal(look.id,element);
    }else{
      assert.equal(look.crescentModel,human);
      const portrait=PORTRAIT_IMAGES[ninjaPortraitKey(look)];
      assert.ok(portrait);
      portraits.add(portrait);
    }
  }
}
assert.equal(portraits.size,4);
for(const stage of [240,248,256,269,278]){
  const save={road:{n:stage}};
  assert.equal(encounterAppearance(routeBattle(roadStage(save),0,save)).crescentModel,undefined);
}
console.log('Crescent Leader matches Sunburst rig, inverse binds, scale and hand skinning. Boss forms OK.');
