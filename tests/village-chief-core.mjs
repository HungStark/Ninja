import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CHIEF_ASSET,CHIEF_COATS} from '../src/chief-style.js';
import {REGIONS} from '../src/adventure-world.js';
import {villagerAppearance} from '../src/villager-appearance.js';
import {encounterAppearance} from '../src/encounter-appearance.js';
import {roadStage,routeBattle} from '../src/road-stages.js';
import {PORTRAIT_IMAGES} from '../src/portrait-images.js';

function model(file){
  const bytes=readFileSync(new URL('../assets/'+file,import.meta.url));
  const end=20+bytes.readUInt32LE(12),data=JSON.parse(bytes.subarray(20,end));
  const skin=data.skins[0],bind=data.accessors[skin.inverseBindMatrices],view=data.bufferViews[bind.bufferView];
  const start=end+8+(view.byteOffset||0)+(bind.byteOffset||0);
  return {data,joints:skin.joints,bind:bytes.subarray(start,start+bind.count*64)};
}

const hero=model('hero-sunburst.glb'),chief=model(CHIEF_ASSET);
assert.deepEqual(chief.joints,hero.joints);
for(const i of hero.joints)assert.deepEqual(chief.data.nodes[i],hero.data.nodes[i]);
assert.deepEqual(chief.bind,hero.bind);
const parts=chief.data.nodes.filter(n=>n.mesh!==undefined);
assert.ok(parts.some(n=>n.name==='Mantle'));
for(const part of parts)assert.equal(part.skin,0);
assert.deepEqual(Object.keys(CHIEF_COATS).sort(),Object.keys(REGIONS).sort());
assert.equal(new Set(Object.values(CHIEF_COATS)).size,10);
const portraits=new Set();
for(const [id,coat] of Object.entries(CHIEF_COATS)){
  const profile=villagerAppearance(id,{kind:'chief'});
  assert.ok(profile.chief);
  assert.equal(profile.coat,coat);
  assert.ok(!villagerAppearance(id,{kind:'lore'}).chief);
  const portrait=PORTRAIT_IMAGES['npc/'+id+'/chief'];
  assert.ok(portrait);
  portraits.add(portrait);
}
assert.equal(portraits.size,10);
for(const [n,id] of [[40,'water'],[70,'fire'],[100,'lightning']]){
  const save={road:{n}},boss=routeBattle(roadStage(save),0,save);
  for(const guardianForm of ['human','avatar']){
    assert.equal(encounterAppearance({...boss,guardianForm}).chiefVillage,id);
  }
  assert.equal(encounterAppearance({...boss,guardianForm:'beast'}).kind,'creature');
}
for(const n of [130,160,190,250,260,270,280]){
  const save={road:{n}};
  assert.ok(!encounterAppearance(routeBattle(roadStage(save),0,save)).chiefVillage);
}
console.log('PASS: shared chief rig, ten village colors and portraits, human and beast encounters.');
