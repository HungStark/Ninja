import assert from 'node:assert/strict';
import * as T from 'three';
import {createGuardianArsenalCombat} from '../src/guardian-arsenal-combat.js';
import {createGuardianCombatDirector} from '../src/guardian-combat-director.js';
import {GUARDIAN_ARSENAL_DESIGNS as designs} from '../src/guardian-arsenal-data.js';
import {guardianSkillStats} from '../src/guardian-balance.js';

const boss=[0,0,-10],bounds={minX:-15,minZ:-20,maxX:15,maxZ:12};
const target=d=>({id:'player',pos:[0,1.72,boss[2]+d]});
const gated=[];
for(const [id,design] of Object.entries(designs)){
 for(const [i,s] of design.skills.entries()){
  if(s.role!=='melee'&&s.type!=='fox-tail-rage')continue;
  const dir=createGuardianCombatDirector(),reach=guardianSkillStats(s.type).range;
  const pick=d=>dir.select({design,available:[i],stage:3,body:boss,liveTargets:[target(d)],resources:{count:0},random:()=>.5});
  dir.observe(0,[target(20)]);
  assert.equal(pick(20),null,s.type+' cannot be chosen at long range even as the last ready skill');
  dir.observe(.3,[target(reach-.1)]);
  assert.equal(pick(reach+.1),null,s.type+' rechecks live range between observations');
  assert.equal(pick(reach-.1),s.after?null:i,s.type+' at close range');
  gated.push(s.type);
 }
}
assert.equal(gated.length,10);
const g=createGuardianArsenalCombat(new T.Scene());
const f={hp:1000,maxHp:1000},hits=[],warnings=[];
let player;
const options={bounds,attackBounds:bounds,aiEnabled:false,traceGuardianWarning:w=>warnings.push(w)};
function step(n){
 for(let i=0;i<n;i++)g.update(1/60,f,player,boss,shot=>{hits.push(shot);return {damage:shot.damage};},options);
 return g.state();
}
function reset(id,dist,hp=1000){
 g.reset(id);player=target(dist).pos;f.hp=hp;hits.length=warnings.length=0;step(2);
}
try{
 for(const hp of [1000,590,290]){
  reset('water',18,hp);
  assert.ok(g.trigger(5,player,boss,f));
  assert.ok(step(27).mechanics.submerged);
  step(45);
  assert.equal(hits.length,0,'the splash is not an extra strike');
  const sweep=step(28);
  assert.equal(sweep.action.release.kind,'sweep');
  assert.ok(sweep.offset.whip>.8);
  step(50);
  assert.equal(warnings.filter(w=>w.kind==='cone').length,1);
  assert.equal(g.state().entities.filter(e=>e.tag==='puddle').length,1);
  assert.equal(hits.length,1);
  assert.equal(hits[0].style,'guardian-dragon-tail');
 }
 for(const escapeFrame of [26,75]){
  reset('water',18);g.trigger(5,player,boss,f);step(escapeFrame);
  player[0]=10;
  const dodge=step(103-escapeFrame);
  assert.equal(dodge.offset.whip,0);
  assert.equal(dodge.action.release,null);
  step(42);assert.equal(hits.length,0);
  assert.equal(warnings.filter(w=>w.kind==='cone').length,escapeFrame===26?0:1);
 }
 reset('earth',4);
 g.trigger(0,player,boss,f);step(20);
 player=target(18).pos;step(60);
 assert.ok(!g.state().entities.some(e=>e.kind==='arsenal-ring'));
 for(const [id,index] of [['lightning',2],['dark',3],['light',0],['light',5],['ice',0],['fire',0]]){
  reset(id,3);
  g.trigger(index,player,boss,f);step(35);
  assert.equal(hits.length,1,id+' first hit');
  player=target(18).pos;step(100);
  assert.equal(hits.length,1,id+' no follow-up after a dash away');
  const fields=g.state().entities.filter(e=>['ice-sheet','projectile'].includes(e.kind)||e.tag==='dark');
  assert.deepEqual(fields.map(e=>e.kind),id==='ice'?['ice-sheet']:[],id);
 }
 console.log('PASS live melee gates:',gated.join(', '),'/ breach, dodge and combo checks');
}finally{g.dispose();}
