import assert from 'node:assert/strict';
import * as T from 'three';
import '../game-core.js';
import {createEffectPool,EFFECT_IDS} from '../src/technique-meshes.js';
import {EarthArts} from '../src/earth-arts.js';
import {createGuardianVfx} from '../src/guardian-vfx.js';

const scene=new T.Scene(),pool=createEffectPool(scene,1);
const at=[0,0,0];
for(const id of EFFECT_IDS.filter(id=>/^(earth|turtle)-/.test(id))){
  pool.begin(1.2);
  const mesh=pool.draw(id,at);
  assert.equal(mesh.material.uniforms.motion.value,0,id);
  pool.begin(2.6);
  assert.equal(pool.draw(id,at).material.uniforms.clockTime.value,0,id);
  pool.begin(4);
  assert.equal(pool.draw('water-lance',at).material.uniforms.motion.value,1,'another element can reuse a frozen slot');
}
pool.dispose();

const vfx=createGuardianVfx(),zone={root:new T.Group(),p:at,r:3,kind:'zone',age:1};
vfx.attach(scene,'earth');vfx.zone(zone);
const pose=()=>zone.vfx.tufts.map(m=>[...m.position,...m.scale,...m.quaternion]);
const initial=pose();
for(const t of [0,.3,1.75]){
  vfx.update(.016,t,[zone],at,null);
  assert.deepEqual(pose(),initial,'earth shards stay rigid');
}
vfx.dispose();

const arts=new EarthArts(scene),walls=[],{spells,Fighter}=SealGameCore;
const actors=[{owner:'player',pos:[0,1.72,7],fighter:new Fighter()},{owner:'enemy',pos:[0,1.72,-20],fighter:new Fighter()}];
const cast=id=>arts.cast('player',spells.find(s=>s.id===id),actors[0].pos,[0,0,-1],actors,walls);
function step(time){
  for(let t=0;t<time;t+=1/60)arts.advance(Math.min(time-t,1/60),actors,walls,()=>({damage:0}));
  arts.visuals(time);
}
const wall=cast('earth-barrier');
step(.08);
const part=wall.nodes[3].part,y=part.position.y;
assert.equal(part.scale.y,1);
step(.32);
assert.ok(part.position.y>y);assert.equal(part.scale.y,1);
part.updateMatrix();const rest=part.matrix.clone(),opacity=wall.crackMat.opacity;
walls[0].hp-=10;step(.55);part.updateMatrix();
assert.ok(wall.crackMat.opacity>opacity);assert.ok(part.matrix.equals(rest));
arts.reset(walls);

const spikes=cast('earth-orb');
step(27/spikes.spell.speed);
const tip=spikes.nodes[0].mesh;
const size=tip.scale.clone();
step(.18);assert.ok(tip.visible&&tip.scale.equals(size));
const high=tip.position.y;step(1);
assert.ok(tip.position.y<high&&tip.scale.equals(size),'sink into the terrain without squashing');
arts.reset(walls);

const gravity=cast('earth-reflect');
step(gravity.pullEnd+.1);
const massScale=gravity.mass.scale.clone();
const separation=()=>gravity.nodes[0].mesh.position.distanceTo(gravity.nodes[1].mesh.position);
const distance=separation(),height=gravity.mass.position.y;
step(gravity.holdEnd-gravity.age+.35);
assert.ok(gravity.mass.visible&&gravity.mass.scale.equals(massScale)&&gravity.mass.position.y<height);
assert.ok(Math.abs(distance-separation())<1e-6);
step(gravity.landTime-gravity.age+.01);assert.equal(gravity.mass.visible,false);
arts.reset(walls);
console.log('PASS rigid Earth effects, guardian shards, wall damage, spike travel, gravity and pool reuse');
