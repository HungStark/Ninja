import assert from 'node:assert/strict';
import * as T from 'three';
import '../game-core.js';
import {WindArts} from '../src/wind-arts.js';
import {LightArts} from '../src/light-arts.js';
import {NatureArts} from '../src/nature-arts.js';
import {createReworkedSpells} from '../src/reworked-spells.js';

const {spells,Fighter,intersectFireWall}=SealGameCore;
const spell=id=>spells.find(s=>s.id===id);
const scene=new T.Scene(),wind=new WindArts(scene);
const actors=['player','enemy'].map((owner,i)=>({owner,id:owner,pos:[0,1.72,i*20],fighter:new Fighter(500)}));
const [player,enemy]=actors;
const spirit=wind.summon('player',spell('wind-reflect'),player.pos,[0,0,-1],'player');
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-5,x+' != '+y);
assert.equal(wind.contact('enemy',enemy.pos,player.pos),null);
wind.advance(spirit.formation,actors);
assert.equal(wind.contact('player',enemy.pos,player.pos),null);
assert.equal(wind.contact('enemy',[0,15,20],[0,15,0]),null);
for(const [x,z] of [[0,1],[0,-1],[-1,0],[1,0]]){
  const shot={owner:'enemy',style:'orb',size:.2,old:[15*x,1.72,15*z],p:[-15*x,1.72,-15*z],v:[-40*x,0,-40*z]};
  assert.ok(wind.redirect(shot,actors));
  assert.equal(shot.owner,'player');close(shot.v[0],40*x);close(shot.v[2],40*z);
  close(Math.hypot(shot.p[0],shot.p[2]),10.2);
  assert.equal(wind.redirect(shot,actors),false);
}
const light=new LightArts(scene,intersectFireWall,null,null,wind);
const count=wind.reflections;
const ray=()=>light.trace('enemy',enemy.pos,[0,0,-1]);
assert.equal(ray()[0].event,'wind');assert.equal(wind.reflections,count);
const legs=light.trace('enemy',enemy.pos,[0,0,-1],[],55,35);
assert.equal(legs[1].owner,'player');close(legs[1].dir[2],1);assert.equal(wind.reflections,count+1);

const nature=new NatureArts(scene,()=>0,{},intersectFireWall);
const {wood}=nature;
wood.emitCloud('enemy',{damage:60,growth:1,poisonRadius:6},{parts:{head:new T.Group()},p:[0,0,0]});
let ticks=0;
for(let i=0;i<15;i++)wood.advance(.1,actors,[],()=>ticks++,wind.spirits);
assert.equal(ticks,0);assert.ok(Math.abs(wood.clouds[0].center[2])>10);
wood.emitCloud('enemy',{damage:60,growth:1,poisonRadius:6},{parts:{head:new T.Group()},p:[0,0,0]});
wood.advance(.5,actors,[],()=>ticks++);assert.equal(ticks,1);
wood.reset([]);
const hits=[];
const revised=createReworkedSpells(scene,{wind,models:{waterOrb:()=>new T.Group()},actors:()=>actors,ground:()=>0,canReach:()=>true,hit:(e,v)=>hits.push(v.id),strike:()=>{}});
for(const id of ['water-lance','lightning-thunder']){
  revised.create(spell(id),enemy,()=>player.pos,[0,0,-1]);
  for(let i=0;i<100;i++)revised.advance(.02);
}
assert.deepEqual(hits,['enemy']);
wind.advance(spirit.duration+.1,actors);
assert.equal(wind.contact('enemy',enemy.pos,player.pos),null);

// Each side can cancel an incoming attack of either type, regardless of power.
for(const owner of ['player','enemy']){
  const defender=actors.find(a=>a.owner===owner),caster=actors.find(a=>a.owner!==owner);
  const dir=owner==='player'?1:-1,z=defender.pos[2];
  const summon=()=>{
    const s=wind.summon(owner,spell('wind-reflect'),defender.pos,[0,0,dir]);
    wind.advance(s.formation,actors);
    return s;
  };
  const guard=summon();
  const wave={owner,style:'tsunami',phase:'flying',life:5,damage:5000,normal:[0,0,-dir],
    old:[0,.03,z+20*dir],p:[0,.03,z-20*dir],width:12,depth:7,height:5};
  assert.equal(nature.intercept(wave,undefined,wind.spirits),false);
  wave.owner=caster.owner;
  assert.ok(nature.intercept(wave,undefined,wind.spirits));
  assert.equal(guard.root.parent,null);assert.equal(wind.spirits.length,0);
  close(wave.p[2],z+dir*13.5);assert.equal(wave.phase,'sinking');close(wave.damage,0);
  const guard2=summon();
  assert.equal(nature.intercept(wave,undefined,wind.spirits),false);
  nature.cast(caster.owner,spell('ice-reflect'),caster.pos,[0,0,-dir],actors,[]);
  nature.weather(caster.owner).amount=90;
  nature.cast(caster.owner,spell('ice-orb'),caster.pos,[0,0,-dir],actors,[]);
  const snow=nature.balls[0];snow.phase='rolling';snow.p=[0,snow.spell.radius,z+dir*16];
  nature.advance(.5,actors,undefined,[],()=>assert.fail('early impact'),undefined,null,null,wind.spirits);
  assert.equal(nature.balls.length,0);assert.equal(nature.snowBursts.length,1);
  close(snow.p[2],z+dir*(10+snow.spell.radius));
  assert.equal(guard2.root.parent,null);assert.equal(wind.spirits.length,0);
  nature.reset([]);
}
// A single large step can reach both the snowball and the wind. The nearer
// collision resolves first and the field survives if the wave already died.
for(const [damage,remaining] of [[80,20],[100,0],[120,0]]){
  const s=wind.summon('player',spell('wind-reflect'),player.pos,[0,0,-1]);
  wind.advance(s.formation,actors);
  nature.cast('player',spell('ice-reflect'),player.pos,[0,0,1],actors,[]);
  nature.weather('player').amount=90;
  nature.cast('player',spell('ice-orb'),player.pos,[0,0,1],actors,[]);
  const b=nature.balls[0];b.p=[0,b.spell.radius,17];b.phase='rolling';b.damage=100;
  const wave={owner:'enemy',style:'tsunami',phase:'flying',life:5,damage,normal:[0,0,-1],
    old:[0,.03,30],p:[0,.03,0],width:12,depth:7,height:5};
  assert.ok(nature.intercept(wave,undefined,wind.spirits));
  assert.equal(b.damage,remaining);
  assert.equal(wind.spirits.length,damage>100?0:1);
  assert.equal(wave.damage,0);
  nature.reset([]);wind.reset();
}
console.log('PASS circular wind, projected hits, beams, water arc, lightning, poison, instant spirit cancellation against waves and snowballs.');
