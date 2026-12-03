import assert from 'node:assert/strict';
import {createNinjaMelee,NINJA_MELEE} from '../src/ninja-melee.js';

const melee=createNinjaMelee(),hits=[];
const context={position:[0,1.72,0],target:[0,1.72,1.7],yaw:0,ready:true,clear:()=>true,hit:(damage,index)=>hits.push([damage,index])};
const update=(dt,overrides)=>melee.update(dt,{...context,...overrides});
assert.equal(update(0,{target:[0,1.72,4]}),false);
assert.equal(update(0,{yaw:Math.PI}),true);
assert.equal(melee.pose(),null,'ninja must face the player first');
for(let index=0;index<3;index++){
  assert.equal(update(0),true);
  assert.equal(melee.pose().index,index);
  update(NINJA_MELEE.windup-.01);
  assert.equal(hits.length,index);
  update(.02);update(.15);update(.5);
  assert.equal(hits.length,index+1);
  assert.deepEqual(hits[index],[NINJA_MELEE.damage,index]);
  update(NINJA_MELEE.rest-.01);
  assert.equal(melee.pose(),null,'recovery prevents repeated strikes');
  update(.02,{ready:false});
}
for(const evade of [{target:[0,1.72,3]},{target:[0,3.5,1.7]},{target:[0,1.72,-1.7]},{clear:()=>false},{blocked:true}]){
  melee.reset();update(0);update(.4,evade);
  assert.equal(hits.length,3,'range, height, facing, terrain and control are checked at contact');
}
console.log('PASS ninja sword windup, hit timing, recovery, facing, range, terrain and interrupt.');
