import assert from 'node:assert/strict';
import * as T from 'three';
import '../game-core.js';
import {createGuardianArsenalCombat} from '../src/guardian-arsenal-combat.js';
import {counterCast,counters} from '../src/guardian-challenge.js';
import {contactReaction,meteorFire} from '../src/guardian-reactions.js';
import {tide,passTide} from '../src/guardian-tides.js';
import {LightArts} from '../src/light-arts.js';
import {arc,collectIce,blockShot,garden} from '../src/guardian-links.js';
import {terrain,fracture} from '../src/guardian-terrain.js';


const {spells,projectileTimeStep}=globalThis.SealGameCore;
const hero=[0,1.72,4],home=[0,0,-17],bounds={minX:-15,minZ:-21,maxX:15,maxZ:8};
const g=createGuardianArsenalCombat(new T.Scene());
let f,b,hits,loss,c,options;
function step(n=1){
 for(let i=0;i<n;i++)g.update(1/60,f,hero,home,s=>({damage:s.damage}),options);
}
function start(id,hp=1000){
 g.reset(id);f={maxHp:1000,hp};hits=[];loss=[];
 b={spell:id=>spells.find(s=>s.id===id),hit:(element,amount,extra)=>hits.push({element,amount,extra}),hurt:(el,fraction)=>loss.push(fraction),
  playerPos:()=>hero,enemyPos:()=>home,player:{hp:1000},shots:[],walls:[],revisedArts:{active:[]},natureArts:{balls:[],wood:{clouds:[],attacks:[]}},earthArts:{effects:[]},
  lightArts:{optics:[]},darkDomain:{dives:[]},travel:(p,v,dt)=>dt,windArts:{contact:()=>null,redirect:()=>false}};
 options={interaction:b,aiEnabled:false,bounds,attackBounds:bounds};
 step();c=g.arena;assert.equal(c.id,id);
}
try{
 for(const [id,cfg] of Object.entries(counters))for(const solve of [true,false]){
  start(id,340);const q=c.memory.challenge;
  step(Math.ceil(q.spell.cooldown*60));assert.ok(!q.active);
  options.aiEnabled=true;
  for(let i=0;i<600&&!q.active;i++)step();
  assert.ok(q.active,id);assert.equal(c.action.type,cfg.type);
  step(65);
  if(solve){
   if(id==='dark')b.darkDomain.dives.push({owner:'player',life:2});
   else assert.ok(counterCast(c,q.spell));
  }else b.player.invulnerableTime=1;
  step(125);
  assert.deepEqual(loss,[]);
  if(!solve){assert.equal(q.done,undefined);b.player.invulnerableTime=0;}
  step(3);assert.ok(q.done);assert.deepEqual(loss,solve?[]:[cfg.fraction]);
  if(id==='lightning'&&solve)assert.deepEqual(hits.map(h=>h.amount),[48]);
  step(150);assert.deepEqual(loss,solve?[]:[cfg.fraction]);
  assert.ok(!c.all('signature').length);
 }
 start('fire');
 const p=[0,0,-11],s={element:'fire',owner:'player',orbitOrb:true,style:'volley',old:hero,p,v:[0,0,-12]};
 for(let i=0;i<6;i++)c.zone('fire',p,1,6);
 step(40);
 contactReaction(c,s);contactReaction(c,s);
 assert.equal(c.all('fire').length,5);step(11);assert.equal(b.shots[0].damage,6);
 contactReaction(c,{...s,fed:0,orbitOrb:false,style:'dragon'});
 assert.equal(c.all('fire').length,3);step(20);assert.deepEqual(hits.map(h=>h.amount),[16,16]);
 for(let i=0;i<3;i++)c.zone('fire',home,1,6);
 step(40);
 meteorFire(c,s,home);step(39);assert.deepEqual(hits.slice(2).map(h=>h.amount),[12,12,12]);
 start('water');
 const wave={p:hero,v:[0,0,1],width:18,life:3,age:1,r:1};
 b.walls.push({p:hero,hp:80,life:4,normal:[0,0,-1],owner:'player',element:'water'});
 tide(c,wave);assert.equal(b.walls[0].hp,0);assert.ok(passTide(c,wave,c.target('player')));
 const boat={owner:'player',age:1,spell:{id:'water-volley'}};b.revisedArts.active.push(boat);
 assert.ok(passTide(c,{},c.target('player')));assert.equal(boat.crest,2.2);assert.ok(!passTide(c,{},c.target('player')));
 b.shots.push({style:'tsunami',owner:'player',phase:'flying',p:hero,normal:wave.v,width:12});
 tide(c,wave);assert.equal(b.shots[0].damage,95);
 start('lightning');
 const left={p:[-5,0,-17]},right={p:[5,0,-17]};
 c.trail('electric',left.p,right.p,.35,3,{left,right});step(40);
 arc(c,left.p,false);arc(c,left.p,true);assert.equal(hits.length,1);
 assert.ok(contactReaction(c,{style:'lance',owner:'player',element:'lightning',old:[2,1,-16],p:[2,1,-18]}));
 step(12);assert.deepEqual(hits.map(h=>h.amount),[25,24]);
 start('earth');
 fracture(c,{from:home,to:hero,damage:20},c.source(null));step(6);
 b.earthArts.effects.push({owner:'player',life:3,kind:'spikes',headPosition:[0,0,-16],axis:[0,0,-1]});terrain(c);
 step(40);assert.equal(c.all('rock').length,1);
 const gravity={owner:'player',life:4,kind:'gravity',age:1,throwEnd:1,center:home,orb:[0,5,-17]};
 b.earthArts.effects.push(gravity);terrain(c);assert.equal(gravity.boulders,1);
 start('wood');
 const bud=c.object('flower',p,24,1,6,{delay:2.2}),seed={spell:{damage:10}};
 b.natureArts.wood.clouds.push({owner:'player',center:p,seed,age:1});b.natureArts.wood.cloudRadius=()=>3;
 step(40);garden(c);assert.equal(bud.infected,seed.spell);assert.ok(seed.used);
 start('ice');
 const ball={owner:'player',phase:'rolling',p,spell:{radius:1},root:new T.Group()};
 b.natureArts.balls.push(ball);
 for(let i=0;i<3;i++)c.zone('ice',p,1,5);
 step(40);collectIce(c);assert.equal(ball.spell.radius,1.8);assert.equal(c.all('ice').length,1);
 assert.ok(blockShot(c,{}, {p,old:p,size:.5,damage:15}));assert.equal(ball.spell.radius,1.4);
 start('light');
 const optics=b.lightArts=new LightArts(new T.Scene());
 const ring=optics.place('player',b.spell('light-lance'),hero,[0,0,-1]);
 optics.advance(1,[],[],()=>{});
 for(let i=0;i<11;i++)assert.ok(blockShot(c,{speed:14,style:'feather',armorPiercing:true},
   {owner:'enemy',element:'light',old:[0,1.5,9.4],p:[0,1.5,9.6],v:[0,0,1],damage:19}));
 assert.equal(ring.rays.length,11);assert.equal(b.shots.length,0);
 assert.ok(ring.rays.every(r=>r.speed===14&&r.owner==='player'&&r.shot.armorPiercing));
 optics.reset();
 const field={owner:'player',life:5,p:[0,0,0],radius:9,height:4,haste:1.25,slowFactor:.05};
 const duration=fs=>projectileTimeStep([0,1,0],[2,0,0],1,'player',fs).travelTime;
 assert.equal(duration([field]),1.25);assert.equal(duration([field,{...field,owner:'enemy'}]),.05);
 console.log('PASS 9 guardians: four counters, delayed misses, fire caps, waves, wire routing, rocks, poison, ice, mirror rays and field overlap');
}finally{g.dispose();}
