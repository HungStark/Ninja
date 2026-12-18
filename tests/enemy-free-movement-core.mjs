import assert from 'node:assert/strict';
import {createEnemyMovement} from '../src/enemy-movement.js';
import {FIELD_ENEMY_MOVE_SPEED} from '../src/game-pace.js';
import {practiceMovementBounds,PRACTICE_BOT_MOVE_SPEED} from '../src/practice-overhead.js';
const bounds=practiceMovementBounds('enemy'),options={bounds,moveSpeed:PRACTICE_BOT_MOVE_SPEED,moveMultiplier:1},inside=(p,b=bounds)=>assert.ok(p[0]>=b.minX-1e-8&&p[0]<=b.maxX+1e-8&&p[2]>=b.minZ-1e-8&&p[2]<=b.maxZ+1e-8);
const bot=createEnemyMovement(()=>.75);let p=[0,1.72,-24],points=[[...p]];
for(let i=0;i<900;i++){
  const old=p;p=bot.update(1/60,{...options,position:p});inside(p);assert.equal(p[1],1.72);
  assert.ok(Math.hypot(p[0]-old[0],p[2]-old[2])<=PRACTICE_BOT_MOVE_SPEED/60+1e-8,'diagonal movement has no speed bonus');points.push([...p]);
}
assert.ok(points.some(p=>p[0]>5.3),'free movement uses more than the old horizontal rail');assert.ok(Math.max(...points.map(p=>p[2]))-Math.min(...points.map(p=>p[2]))>2,'bot walks forward/back as well as sideways');assert.equal(bot.state().dashBoost.uses,0);
const timer=bot.state().directionTime;assert.deepEqual(bot.update(.5,{...options,position:p,blocked:true}),p);assert.equal(bot.state().directionTime,timer);assert.deepEqual(bot.state().velocity2d,[0,0]);
for(const [slow,heavy,factor]of [[1,false,1],[.25,false,.25],[1,true,.8]]){
  const ai=createEnemyMovement(()=>.75),start=[0,1.72,-24],next=ai.update(.1,{...options,position:start,slow,heavy});assert.ok(Math.abs(Math.hypot(next[0]-start[0],next[2]-start[2])-PRACTICE_BOT_MOVE_SPEED*.1*factor)<1e-8);
}
const constrained=createEnemyMovement(()=>.75),slide=constrained.update(.1,{...options,position:[0,1.72,-24],constrain:q=>[0,q[1],q[2]]});assert.equal(slide[0],0);assert.ok(slide[2]>-24,'terrain constraints still allow movement on the unblocked axis');
const evader=createEnemyMovement(()=>.75),start=[0,1.72,-20],escape=evader.update(.1,{...options,position:start,shots:[{owner:'player',style:'meteor',life:3,target:[...start],blastRadius:3.5}]});inside(escape);assert.equal(evader.state().mode,'evading');assert.ok(Math.abs(Math.hypot(escape[0],escape[2]+20)-PRACTICE_BOT_MOVE_SPEED*.1)<1e-8);assert.equal(evader.state().dashBoost.uses,0);
const covered=createEnemyMovement(()=>.75);covered.update(.1,{...options,position:[10,1.72,-24],walls:[{owner:'enemy',hp:100,life:4,p:[8,0,-18],normal:[0,0,1]}]});assert.equal(covered.state().mode,'sheltering');assert.deepEqual(covered.state().targetPoint,[8,1.72,-21],'cover may be used beyond the old horizontal limit');
const displaced=[0,1.72,7],newBounds=practiceMovementBounds('enemy',.65,displaced);p=bot.update(.1,{position:displaced,bounds:newBounds,moveSpeed:PRACTICE_BOT_MOVE_SPEED});inside(p,newBounds);assert.ok(bot.state().targetPoint[2]>=newBounds.minZ,'after a skill crosses fences, the bot chooses a destination in the current section');
bot.reset();assert.equal(bot.state().targetPoint,null);assert.deepEqual(bot.state().velocity2d,[0,0]);
const runner=createEnemyMovement(()=>.75),pace=FIELD_ENEMY_MOVE_SPEED,step=1/60;
assert.equal(pace,3);
let running=[0,1.72,-24],speed=0;
for(let i=0;i<45;i++){
  running=runner.update(step,{...options,position:running,attacker:[-4,1.72,-10],moveSpeed:pace,smooth:true});inside(running);
  const current=Math.hypot(...runner.state().velocity2d);
  assert.ok(current<=pace+1e-8&&Math.abs(current-speed)<1,'accelerates and changes course gradually');
  speed=current;
}
assert.ok(speed>pace*.99,'reaches a running pace');
const fieldRunner=createEnemyMovement(()=>.75);
let road=[20,1.72,0];
for(let i=0;i<90;i++){
  const hero=[32+i*step*2,1.72,0],before=road;
  road=fieldRunner.update(step,{position:road,bounds:{key:'field',minX:hero[0]-22,maxX:hero[0]+22,minZ:-22,maxZ:22},moveSpeed:pace,smooth:true,attacker:hero,approach:1.48});
  assert.ok(road[0]>=before[0]&&road[0]-before[0]<=pace*step+1e-8);
}
assert.ok(road[0]>20+pace*1.3,'moving bounds preserve acceleration across frames');
console.log('PASS: two-axis patrol, full-width destinations, normalized speed, bounds, control/slow/heavy/terrain, hazard evasion, cover and skill-displaced sections.');
