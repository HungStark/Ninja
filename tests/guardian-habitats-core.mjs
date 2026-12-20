import assert from 'node:assert/strict';
import * as T from 'three';
import {createGuardianArsenalCombat} from '../src/guardian-arsenal-combat.js';
import {COMBAT_RING} from '../src/road-layout.js';

const g=createGuardianArsenalCombat(new T.Scene()),boss=[0,2,-19],fighter={hp:1000,maxHp:1000};
const hits=[],bounds={minX:-14,maxX:14,minZ:-20.5,maxZ:7.5};
let player;
const options={aiEnabled:false,bounds,attackBounds:bounds,setTargetPosition:(_,p)=>{player=[p[0],1.72,p[2]];}};
function step(seconds){
 for(let i=0;i<Math.round(seconds*60);i++){
  g.update(1/60,fighter,player,boss,shot=>{hits.push(shot);return {damage:shot.damage};},options);
  assert.ok(Number.isFinite(g.offset.y));
 }
 return g.state();
}
const cast=i=>assert.ok(g.trigger(i,player,boss,fighter));
function reset(id){
 g.reset(id);player=[0,1.72,4];hits.length=0;fighter.hp=1000;step(.1);
}
try{
 reset('wind');
 assert.ok(g.offset.y>=1.5&&g.offset.y<=2.5);
 cast(2);step(1.25);
 assert.ok(player[2]>5,'wingbeat pushes along the announced lane');
 reset('wind');cast(1);step(.58);
 assert.ok(g.offset.y>4.5,'climbs before diving');
 step(1);assert.ok(player[2]>5,'talons carry a caught player');
 reset('wind');cast(7);step(2.4);
 assert.ok(g.offset.y>5&&g.offset.y<=7);
 g.onDamage(75,{guardianPart:'torso'});assert.ok(g.state().action);
 g.onDamage(75,{guardianPart:'wing-left'});
 const fallen=step(.7);assert.ok(fallen.mechanics.grounded>1&&fallen.offset.y<.1);
 assert.equal(fallen.action,null);assert.ok(!fallen.entities.some(e=>e.kind==='storm-eye'));
 assert.ok(step(2.25).offset.y>1.5);
 reset('wind');cast(7);const dive=step(6.45);
 assert.ok(Math.hypot(dive.bossPosition[0],dive.bossPosition[2]-COMBAT_RING.center[2])<.2);
 reset('water');cast(5);assert.ok(step(.46).mechanics.submerged);
 player[0]=7;const risen=step(.72);
 assert.equal(hits.length,0,'dodge a locked breach');
 assert.ok(!risen.mechanics.submerged&&risen.exposed>0);
 reset('water');cast(6);step(.5);
 assert.equal(g.defense({guardianPart:'serpent-skin'}).multiplier,1.5);
 g.onDamage(110,{guardianPart:'serpent-skin'});assert.equal(g.state().action,null);
 reset('water');cast(7);
 assert.ok(step(2.55).offset.y>6);
 const crests=new Set();
 for(let i=0;i<64;i++)for(const e of step(.1).entities)if(e.kind==='tidal-crest')crests.add(e.id);
 assert.equal(crests.size,3);
 assert.ok(hits.length>0&&hits.length<=3,'at most one hit per wave');
 assert.equal(step(2).entities.filter(e=>e.kind==='tidal-crest').length,0);
 console.log('PASS: flight, gust, grab, grounding, cyclone dive, submersion, weak points, three crests and cleanup.');
}finally{g.dispose();}
