import assert from 'node:assert/strict';
import * as T from 'three';
import '../game-core.js';
import {createEffectPool,EFFECT_IDS} from '../src/technique-meshes.js';
import {createGuardianArsenalCombat} from '../src/guardian-arsenal-combat.js';
import {GUARDIAN_ARSENAL_DESIGNS as designs} from '../src/guardian-arsenal-data.js';
import {createGuardianPhases} from '../src/guardian-phases.js';

const scene=new T.Scene(),pool=createEffectPool(scene,5),p=[0,1.72,7],b=[0,2,-20];
const basic=['slam','columns','breath','armor','lanes'];
const ids=[...SealGameCore.spells.map(s=>s.id),...Object.values(designs).flatMap(d=>d.skills.map(s=>s.type)),...basic.map(x=>'nameless-'+x)];
assert.equal(ids.length,130);
assert.deepEqual([...EFFECT_IDS].sort(),ids.sort());
for(const id of ids){
  pool.begin(0);
  const mesh=pool.draw(id,p),g=mesh.geometry;
  assert.ok(g.attributes.position.array.every(Number.isFinite),id);
  assert.ok(g.index.count>0&&g.index.count%3===0&&g.index.array.every(i=>i<g.attributes.position.count),id);
  assert.ok(g.boundingSphere.radius>.16&&g.boundingSphere.radius<6,id);
  assert.equal(g.attributes.tint.count,g.attributes.position.count);
  pool.end();
}
pool.begin(1,true,true);
for(let i=0;i<7;i++)pool.draw(ids[i],p);
pool.end();assert.equal(pool.count,3);assert.equal(pool.motion,0);
pool.dispose();assert.equal(scene.children.length,0);
const visible=id=>{
  const mesh=scene.getObjectByName('technique-'+id);
  assert.ok(mesh?.visible,id);
  assert.ok([...mesh.position,...mesh.scale,...mesh.quaternion,mesh.material.uniforms.opacity.value].every(Number.isFinite),id);
};
const boss=createGuardianArsenalCombat(scene);
for(const [element,d] of Object.entries(designs))for(const [i,s] of d.skills.entries()){
  boss.reset(element);
  const f={hp:800,maxHp:1000},step=()=>boss.update(1/60,f,p,b,()=>({damage:0}),{aiEnabled:false});
  step();assert.ok(boss.trigger(i,p,b,f),s.type);step();visible(s.after||s.type);
  if(s.after==='dragon-submerge'){
    for(let j=0;j<94;j++)step();
    assert.equal(boss.state().action.release.kind,'sweep');
    visible('dragon-tail');
  }
  boss.clear();assert.equal(scene.children.length,0);
}
boss.dispose();
const g=createGuardianPhases(scene);
for(const [i,id] of basic.entries()){
  const f=new SealGameCore.Fighter(1000);
  g.reset({village:'nameless',element:'earth',beastOnly:true,hp:1000},f);
  const cast=g.trigger(i,p,b,f);
  if(id==='armor'){assert.equal(cast,false);continue;}
  assert.ok(cast);
  for(let j=0;j<111;j++)g.update(1/60,f,p,b,()=>{});
  visible('nameless-'+id);
}
g.dispose();
console.log('PASS 130 meshes, pooled effects, 80 guardian casts and 4 active nameless attacks.');
