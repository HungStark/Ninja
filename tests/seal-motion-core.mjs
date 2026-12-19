import assert from 'node:assert/strict';
import '../game-core.js';
import {createHeroCombatMotion} from '../src/hero-combat-motion.js';
import {castDuration,castHand,sampleCast,hasCast} from '../src/seal-motion.js';
import {createCharacterMotion} from '../src/character-motion.js';

const fingerprints=new Set(),hands=new Set();
for(const {style} of globalThis.SealGameCore.spells){
  assert.ok(hasCast(style),style);
  const controller=createHeroCombatMotion(),length=castDuration(style);
  controller.play('cast',style);
  const body=[],first=[];
  for(let i=0;i<=32;i++){
    const pose=sampleCast(style,i/32);
    assert.ok(pose.weight>=0&&pose.weight<=1);
    body.push([pose.arms,pose.lean,pose.twist,pose.drop]);
    for(let hand=0;hand<2;hand++){
      const frame=[];
      castHand(frame,pose,hand);
      assert.equal(frame.length,9);
      assert.ok(frame.every(Number.isFinite),style);
      first.push(frame);
    }
    if(i<32)assert.equal(controller.update(i?length/32:0).style,style);
  }
  assert.equal(controller.update(.1),null);
  fingerprints.add(JSON.stringify(body));hands.add(JSON.stringify(first));
}
assert.equal(fingerprints.size,45);assert.equal(hands.size,45);
for(const fps of [30,60,120]){
  const walk=createCharacterMotion();
  let state;
  for(let i=0;i<fps;i++)state=walk.update(i/fps,true,{x:3,z:5},1/fps,false);
  assert.ok(state.speed>5);
  const stop=walk.update(1,false,null,1/fps,false);
  assert.ok(stop.pitch<0&&stop.bank>0);
  for(let i=0;i<fps;i++)state=walk.update(1+i/fps,false,null,1/fps,false);
  assert.ok(state.weight===0&&Math.abs(state.pitch)<.001&&Math.abs(state.bank)<.001);
}
console.log('PASS 45 unique casts in both views and braking at 30, 60, 120 fps.');
