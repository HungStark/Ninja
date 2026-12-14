import assert from 'node:assert/strict';
import * as T from 'three';
import '../game-core.js';
import {createDashBoost,BOOST_DURATION,DASH_COOLDOWN,DASH_DISTANCE,DASH_DURATION,STEP_DISTANCE,STEP_DURATION,DASH_MANA_COST} from '../src/dash-boost.js';
import {createDashAura} from '../src/dash-aura.js';
import {createEnemyMovement} from '../src/enemy-movement.js';
const boost=createDashBoost();assert.equal(boost.arm(true),false);assert.equal(boost.arm(),true);assert.equal(boost.state().ready,BOOST_DURATION);assert.equal(boost.arm(),false);boost.tick(3);assert.equal(boost.consume(),false);assert.equal(boost.state().cooldown,0);
assert.equal(boost.arm(),true);boost.tick(2.9);assert.equal(boost.consume(),true);assert.equal(boost.state().cooldown,DASH_COOLDOWN);assert.equal(boost.state().dashing,DASH_DURATION);assert.equal(boost.consume(),false);assert.equal(boost.arm(),false);boost.tick(.2);assert.equal(boost.state().dashing,0);assert.equal(DASH_DISTANCE/DASH_DURATION,37.5);assert.equal(DASH_MANA_COST,5);assert.equal(DASH_COOLDOWN,.5);assert.equal(STEP_DISTANCE/STEP_DURATION,7);assert.ok(boost.state().cooldown>0);assert.equal(boost.arm(),false);boost.tick(.3);assert.equal(boost.state().cooldown,0);assert.equal(boost.arm(),true);boost.reset();assert.deepEqual(boost.state(),{ready:0,cooldown:0,dashing:0,uses:0,side:0});
for(const width of [22,32])for(const direction of [-1,1])for(const hz of [15,30,60,144]){
 const dash=createDashBoost();assert.ok(dash.chargeSide(direction));
 assert.equal(dash.chargeSide(-direction),false);
 let x=0,launches=0;
 for(let frame=1;frame<=Math.ceil(.3*hz);frame++){
  const {launched,dx}=dash.advanceSide(1/hz,width);
  launches+=Number(launched);x+=dx;
  if(frame/hz<=.1+1e-8)assert.equal(x,0);
 }
 assert.equal(launches,1);assert.ok(Math.abs(x-direction*width/4)<1e-7);
 assert.equal(dash.chargeSide(direction),false);
 dash.tick(.5);assert.ok(dash.chargeSide(direction));dash.cancelDash();
 assert.equal(dash.advanceSide(.3,width).dx,0);
}
const field=SealGameCore.spells.find(s=>s.id==='lightning-reflect');assert.equal(field.duration,6);assert.equal(field.cooldown,12);
for(const config of [{},{beginner:true},{heavy:true},{casting:true},{slow:.25}]){
 const ai=createEnemyMovement(()=>.5);let p=[0,1.72,0],maxSpeed=0;
 const threat={owner:'player',element:'weapon',style:'shuriken',phase:'flying',p:[0,1.72,10],v:[0,0,-10],life:3,size:.1};
 for(let i=0;i<90;i++){const old=p;p=ai.update(1/60,{position:p,shots:[threat],...config});maxSpeed=Math.max(maxSpeed,Math.abs(p[0]-old[0])*60);}
 assert.ok(Math.abs(p[0])>0&&Math.abs(p[0])<=5.300001);assert.ok(maxSpeed<=6+1e-7);assert.deepEqual(ai.state().dashBoost,{ready:0,cooldown:0,dashing:0,uses:0});
}
const scene=new T.Scene(),aura=createDashAura(scene);aura.update(.1,[2,0,7],true);assert.ok(aura.state().visible);assert.equal(aura.state().wisps,8);assert.deepEqual(scene.children[0].position.toArray(),[2,0,7]);aura.update(.1,[2,0,7],false);assert.equal(aura.state().visible,false);aura.clear();
console.log('PASS: player dash costs five mana with a 0.5s cooldown, quarter-width dashes use a 0.1s windup at 15–144 FPS, and enemy profiles walk under projectile threats.');
