import assert from 'node:assert/strict';
import * as T from 'three';
import '../game-core.js';
import {EarthArts} from '../src/earth-arts.js';
import {createGuardianArsenalCombat} from '../src/guardian-arsenal-combat.js';
import {raisePillar,shelterRing,sheltered} from '../src/guardian-terrain.js';
import {guardianSkillStats} from '../src/guardian-balance.js';
import {SHELL_RADIUS} from '../src/guardian-shell.js';

const scene=new T.Scene(),g=createGuardianArsenalCombat(scene),arts=new EarthArts(scene);
const bounds={key:'ring',minX:-13.6,maxX:13.6,minZ:-20.1,maxZ:7.1};
const home=[0,0,-17],player=[0,1.72,0],f={hp:1000,maxHp:1000};
const b={earthArts:arts,spell:id=>SealGameCore.spells.find(s=>s.id===id),walls:[]};
const options={aiEnabled:false,bounds,attackBounds:bounds,interaction:b};
let c,damage;
function advance(frames,hz=60){
 for(let i=0;i<frames;i++)g.update(1/hz,f,player,home,s=>{
  if(s.style==='guardian-turtle-spin')damage+=s.damage;
  return {damage:s.damage};
 },options);
}
function reset(){
 arts.reset(b.walls);damage=0;g.reset('earth');advance(1);c=g.arena;
}
function spike(){
 const victim={id:'primary',owner:'enemy',turtle:true,pos:[...c.body],height:3,fighter:f};
 victim.pos[1]=1.65;
 const e=arts.cast('player',b.spell('earth-orb'),player,[0,0,-1],[victim],b.walls,[0,0,-30]);
 let hits=0;
 arts.advance(.75,[victim],b.walls,shot=>{
  assert.equal(g.defense(shot).multiplier,1);hits++;
 },undefined,(name,art)=>{if(name==='pillar')raisePillar(c,art.center);});
 assert.equal(hits,1);assert.equal(e.nodes.length,0);
 assert.ok(Math.abs(e.center[2]-c.body[2]-SHELL_RADIUS)<1e-6);
 const rocks=c.all('rock');assert.equal(rocks.length,1);assert.equal(rocks[0].height,3);
 return rocks[0];
}
try{
 reset();
 for(const style of ['earthspikes','earthquake','earthcraterspikes'])assert.equal(g.defense({style}).multiplier,1);
 assert.equal(g.defense({guardianPart:'torso',style:'earthgravity'}).multiplier,.15);
 assert.equal(g.defense({guardianPart:'head'}).multiplier,1);
 assert.equal(g.defense({guardianPart:'belly'}).multiplier,1);
 assert.deepEqual(['turtle-stomp','turtle-headbutt','turtle-fissure'].map(id=>guardianSkillStats(id).damage),[23,28,19]);
 const p=spike();
 const wave={p:c.body,r:SHELL_RADIUS};shelterRing(c,wave);
 assert.ok(p.dead&&sheltered(c,wave,player));
 reset();assert.ok(g.trigger(2,player,home,f));advance(50);
 assert.equal(g.defense({guardianPart:'head'}).multiplier,.15);
 assert.equal(g.state().mechanics.weakPart,null);
 const column=spike();advance(1);
 assert.ok(column.dead&&c.action.dir[2]<0);assert.equal(c.action.bounces,1);
 advance(24);assert.ok(c.action.dir[2]>0);assert.equal(c.action.bounces,2);
 for(const hz of [15,60,120]){
  reset();const rock=c.object('rock',[1,0,-10],35,.8,5,{solid:true});
  assert.ok(g.trigger(2,player,home,f));advance(Math.round(hz*.92),hz);
  assert.ok(rock.dead&&c.action.dir[0]<-.3&&c.action.dir[2]<0);
  reset();const w=arts.cast('player',b.spell('earth-barrier'),player,[0,0,-1],[],b.walls);
  assert.ok(g.trigger(2,player,home,f));advance(Math.round(hz*1.23),hz);
  assert.equal(w.hp,0);assert.ok(c.action.dir[2]<0);
  reset();assert.ok(g.trigger(2,player,home,f));
  const spin=c.action;
  const frames=Math.ceil(hz*spin.duration);
  assert.equal(spin.speed,32);
  assert.equal(spin.duration-spin.windup,4);
  for(let i=0;i<frames-1;i++){
   advance(1,hz);
   assert.ok(Math.hypot(c.body[0],c.body[2]+6.5)<=13.60001);
  }
  // The last tick also starts the return to the home position.
  const traveled=spin.speed*((frames-1)/hz-spin.windup);
  assert.ok(Math.abs(c.body[2]-(-17+traveled-4*27.2))<1e-5);
  advance(1,hz);
  assert.equal(spin.bounces,4);
  assert.equal(damage,75,'three separated passes, no double contact near the wall');
  assert.equal(c.action,null);
 }
 reset();
 options.targets=[{id:'ally',pos:[3,1.72,-16]},{id:'player',pos:player,velocity:[6,0,0]}];
 advance(20);
 assert.ok(g.trigger(2,player,home,f));advance(1);
 assert.equal(c.action.targetId,'player');
 assert.deepEqual(c.action.dir,[0,0,1]);
 player[0]=6;advance(90);
 assert.equal(c.action.dir[0],0,'reflection does not track the moving hero');
 assert.equal(damage,0,'sideways dodge after the tell');
 console.log('PASS turtle contact, belly, pillar cover, shell bounces, wall, circular arena at 15/60/120 Hz');
}finally{g.clear();arts.reset(b.walls);}
