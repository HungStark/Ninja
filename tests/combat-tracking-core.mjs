import assert from 'node:assert/strict';
import * as T from 'three';
import {createCombatTracking} from '../src/combat-tracking.js';
import {rushLanding} from '../src/guardian-rush.js';
import {createGuardianArsenalCombat} from '../src/guardian-arsenal-combat.js';

const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
for(const fps of [30,60,120])for(const reduced of [false,true]){
 const cam={yaw:0,pitch:0},tracking=createCombatTracking(),dt=1/fps;
 const update=(x,y,z,dir=null)=>tracking.update(cam,dt,[x,y,z],y,true,dir,reduced);
 update(0,0,-7);
 for(const z of [-1,0,.2,-.2,1.9]){
  update(.01,10,z);
  assert.equal(Math.abs(cam.yaw),0);
  assert.ok(cam.pitch<=4*dt*5+.00001);
 }
 let sign=0;
 for(let i=0;i<fps;i++){
  const old=cam.yaw,pitch=tracking.eyePitch;
  update(i%2?.01:-.01,0,4);
  const step=wrap(cam.yaw-old);
  sign ||= Math.sign(step);
  assert.ok(Math.abs(step)<=(reduced?5:8)*dt+1e-8);
  assert.ok(Math.abs(pitch-tracking.eyePitch)<=4*dt+1e-8);
  if(Math.abs(cam.yaw)<3)assert.equal(Math.sign(step),sign);
 }
 assert.ok(Math.abs(cam.yaw)>3.13);
 for(const z of [7,1,0,-1,-7]){update(0,0,z,[0,0,1]);assert.ok(Math.abs(cam.yaw)===Math.PI);}
}
assert.deepEqual(rushLanding('wind',[0,0,0],[0,0,1]),[0,0,0]);
assert.deepEqual(rushLanding('ice',[0,0,0],[0,0,0]),[0,0,0]);
const g=createGuardianArsenalCombat(new T.Scene()),boss=[0,0,-10],bounds={minX:-15,minZ:-20,maxX:15,maxZ:12};
try{
 for(const [id,index,reach] of [['light',7,3],['wind',0,2.8],['wind',1,0]])for(const dodge of [false,true]){
  const f={hp:1000,maxHp:1000},player=[0,1.72,3];
  const step=()=>g.update(1/60,f,player,boss,shot=>({damage:shot.damage}),{bounds,attackBounds:bounds,aiEnabled:false});
  g.reset(id);step();step();
  assert.ok(g.trigger(index,player,boss,f));
  let dash;
  for(let i=0;i<150&&!dash?.done;i++){
   step();
   dash=Object.values(g.arena.action?.dashes||{})[0];
   if(dash&&dodge)player[0]=9;
  }
  assert.ok(dash?.done,id);
  const gap=Math.hypot(g.arena.body[0]-dash.to[0],g.arena.body[2]-dash.to[2]);
  assert.ok(Math.abs(gap-reach)<.01,id+' gap '+gap);
  assert.equal(dash.hit.has('player'),!dodge);
 }
}finally{g.dispose();}
console.log('PASS: stable close camera, bounded turns, free flight, strike reach, dodge and grab.');
