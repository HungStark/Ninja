import assert from 'node:assert/strict';
import * as T from 'three';
import {AIR_SWORD_HITS,airSwordFrame} from '../src/air-sword.js';
import {bladeTouches,createSwordCombo,SWORD_SWINGS,swordStep} from '../src/sword-combo.js';
import {sampleSwordPose} from '../src/sword-visual.js';
import {createSwordTrails} from '../src/sword-trails.js';
import {createHeroCombatMotion} from '../src/hero-combat-motion.js';

assert.deepEqual(SWORD_SWINGS.map(swing=>swing.hitstop),[.045,.065,.100]);
const motion=createHeroCombatMotion();
for(const [index,swing] of SWORD_SWINGS.entries()){
  const preparing=sampleSwordPose(index,swing.contact*.55),contact=sampleSwordPose(index,swing.contact);
  const finish=sampleSwordPose(index,swing.duration*(index===2?.73:.84));
  assert.ok(contact.direction[2]>.87);
  assert.ok(preparing.hip!==preparing.shoulder,'hips lead the torso');
  const stance=motion.update(0,{swordMotion:{index,age:swing.contact,travel:.2}});
  assert.equal(stance.phase,'cut');
  assert.equal(stance.feet.length,2);
  assert.ok(stance.feet[0][2]!==stance.feet[1][2]);
  assert.ok(swordStep(swing,swing.move[0])===0&&swordStep(swing,swing.move[1])===swing.distance);
  if(index===0)assert.ok(preparing.grip[0]<0&&finish.grip[0]>0);
  if(index===1)assert.ok(preparing.grip[0]>0&&finish.grip[0]<0&&finish.grip[1]>contact.grip[1]);
  if(index===2)assert.ok(preparing.grip[1]>2.5&&finish.direction[1]<-.65&&finish.grip[1]<1.4);
}

const before={base:[-1,1,0],tip:[-1,1,2]},after={base:[1,1,0],tip:[1,1,2]};
assert.ok(bladeTouches(before,after,[0,0,1],[0,2,1],.18),'a fast blade crosses a target between poses');
assert.equal(bladeTouches(before,after,[0,0,4],[0,2,4],.18),false);

const combo=createSwordCombo(),started=[],hits=[];
const callbacks={
  target:id=>({id}),reachable:()=>true,approach:()=>false,
  start(action){started.push(action.index);if(action.index)assert.ok(action.entry,'early link inherits the previous pose');},
  sample(action,from,to){
    action.pose=sampleSwordPose(action.index,to,action.entry);
    if(to>=action.swing.contact&&!action.hitIds.has('target')){
      action.hitIds.add('target');
      hits.push({index:action.index,damage:action.swing.damage,time:to,stop:action.swing.hitstop});
    }
  },
};
const update=(seconds)=>{for(let t=0;t<seconds-1e-8;t+=1/120)combo.update(Math.min(1/120,seconds-t),callbacks);};
combo.request('right-click');update(.09);assert.equal(combo.canCancel(),false);
combo.request('space');update(.25);
assert.deepEqual(started,[0,1]);
combo.request('right-click');update(.43);
assert.deepEqual(started,[0,1,2]);update(.7);
assert.deepEqual(hits.map(hit=>[hit.index,hit.damage,hit.stop]),[[0,3,.045],[1,3,.065],[2,3,.100]]);
for(const hit of hits)assert.ok(Math.abs(hit.time-SWORD_SWINGS[hit.index].contact)<.009);
assert.equal(combo.state().active,null);
combo.request('space');update(.02);assert.equal(combo.state().active.index,0);

const target=[7,4.8,-4],flight={from:[0,1.72,0],forward:[0,0,1]};
const positions=AIR_SWORD_HITS.map(time=>airSwordFrame(flight,target,time));
assert.equal(positions.length,4);
assert.ok(AIR_SWORD_HITS[3]<1);
assert.ok(positions[0].destination[2]>target[2]&&positions[1].destination[2]<target[2]);
assert.ok(positions[2].destination[0]>target[0]&&positions[3].destination[0]<target[0]);
assert.ok(positions.every(p=>p.destination[1]>4.8&&p.air));

const scene=new T.Scene(),trails=createSwordTrails(scene);
trails.sample(1,before,.7);trails.update(.025);trails.sample(1,after,.7);
assert.deepEqual(trails.state().strokes,[2]);
const trail=scene.getObjectByName('sword-blade-trail'),vertices=trail.geometry.getAttribute('position');
assert.deepEqual([vertices.getX(3),vertices.getY(3),vertices.getZ(3)],after.tip);
trails.shockwave([0,0,1]);assert.equal(trails.state().waves,1);
trails.update(.35);assert.deepEqual(trails.state(),{strokes:[],waves:0});
console.log('PASS sword choreography, buffered links, swept blade, hitstop tuning, trails, and four airborne directions.');
