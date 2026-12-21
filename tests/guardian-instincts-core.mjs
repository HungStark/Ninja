import assert from 'node:assert/strict';
import * as T from 'three';
import {createGuardianArsenalCombat} from '../src/guardian-arsenal-combat.js';
import {GUARDIAN_ARSENAL_DESIGNS as designs} from '../src/guardian-arsenal-data.js';
import {createGuardianArena} from '../src/guardian-arena.js';

const scene=new T.Scene(),g=createGuardianArsenalCombat(scene);
const home=[0,0,-17],bounds={minX:-15,minZ:-21,maxX:15,maxZ:8};
let id,player,f,options;
const state=()=>g.state(),mechanics=()=>state().mechanics;
function step(seconds){
 for(let i=0;i<Math.round(seconds*60);i++)g.update(1/60,f,player,home,s=>({damage:s.damage}),options);
}
function start(name,hp=1000,extra={}){
 id=name;g.reset(name);player=[0,1.7,4];f={maxHp:1000,hp};
 options={aiEnabled:false,bounds,attackBounds:bounds,...extra};step(.05);
}
function cast(name){
 const index=designs[id].skills.findIndex(s=>s.type===name);
 assert.ok(g.trigger(index,player,home,f),name);step(.05);
}
const hit=(part,n,element='wind')=>g.onDamage(n,{guardianPart:part,element});
const area=(position,damage,element='wind',r=.1)=>g.areaDamage({owner:'player',damage,element},position,r);
try{
 for(const [hp,count] of [[900,1],[620,2],[300,3]]){
  start('fire',hp);cast('fox-tail');assert.equal(mechanics().banks.length,count);
  hit('head',130);assert.ok(state().action);
  hit('tail-4',60);step(.05);assert.equal(state().action,null);assert.equal(mechanics().tailGroupsDisabled,1);
  step(5.1);assert.equal(mechanics().tailGroupsDisabled,0);
 }
 start('fire');cast('fox-firewalls');step(1.6);
 const zone=state().entities.find(e=>e.tag==='fire'&&e.active);assert.ok(zone);
 area(zone.position,5,'water');assert.ok(!state().entities.some(e=>e.kind==='steam'));assert.ok(state().entities.some(e=>e.id===zone.id));
 start('earth');
 assert.equal(g.defense({guardianPart:'torso'}).multiplier,.15);
 assert.equal(g.defense({guardianPart:'head'}).multiplier,1.5);
 hit('front-left-knee',60,'lightning');step(.05);assert.equal(mechanics().brokenLegs,0);hit('front-left-knee',31);step(.05);assert.equal(mechanics().weakPart,'back-left-knee');
 hit('back-left-foot',91);step(.05);assert.ok(mechanics().toppled);
 assert.equal(g.defense({guardianPart:'torso'}).multiplier,2);
 step(3.86);assert.ok(mechanics().toppled);step(.2);assert.equal(mechanics().brokenLegs,0);
 start('earth');cast('turtle-labyrinth');step(4);
 assert.equal(state().entities.filter(e=>e.solid&&e.active).length,12);
 start('lightning');cast('wolf-incarnate');step(.7);
 assert.equal(mechanics().afterimages,5);
 const anchor=state().entities.find(e=>e.anchor);area(anchor.position,11,'earth');step(.1);assert.equal(mechanics().afterimages,5);area(anchor.position,30);step(.1);
 assert.ok(mechanics().afterimages<5);step(5.1);assert.ok(state().exposed>=1.9);
 start('wood',1000,{parasitized:true});step(.75);
 assert.ok(mechanics().parasite>0);
 area(mechanics().focus,260);step(.1);assert.equal(mechanics().parasite,0);assert.ok(f.hp<=480);
 start('wood');cast('stag-worldtree');step(2);
 assert.equal(mechanics().roots,3);
 for(let i=0;i<3;i++){area(mechanics().focus,25,'fire');step(.05);}
 assert.equal(state().action,null);assert.ok(state().exposed>0);assert.equal(mechanics().roots,0);
 start('ice');cast('tiger-pounce');step(.46);player[0]=9;step(.55);assert.ok(state().exposed>1.3);
 start('ice');cast('tiger-mirrors');step(1.35);
 const mirror=state().entities.find(e=>e.mirror);area(mirror.position,10,'fire');
 assert.ok(state().entities.find(e=>e.id===mirror.id));
 start('light');const armored=g.defense({}).multiplier;
 cast('gold-fan');step(.8);assert.equal(mechanics().feathersOnWing,13);assert.ok(g.defense({}).multiplier>armored);
 start('light');cast('gold-greatsword');assert.equal(mechanics().feathersOnWing,0);
 assert.equal(state().entities.filter(e=>e.kind==='sword-shard').length,24);
 start('dark');cast('shadow-step');assert.ok(!g.lockable());const beforeLight=mechanics().trueTell;area(home,10,'light');step(.05);
 assert.ok(!g.lockable());assert.equal(mechanics().trueTell,beforeLight);
 g.clear();
 const environment=new T.Group(),draw=createGuardianArena(scene,[environment]);
 scene.add(environment);
 for(const key of Object.keys(designs)){
  start(key);
  const before=scene.children.length;
  for(const low of [true,false])draw(key,scene,state(),new T.Vector3(),new T.Vector3(),.1,low,low,()=>{
   assert.equal(environment.visible,false);
   const root=scene.children.at(-1);assert.ok(root.children.length>1);
   for(const child of root.children)if(child.isInstancedMesh)assert.ok(child.instanceMatrix.array.every(Number.isFinite));
  });
  assert.equal(environment.visible,true);assert.equal(scene.children.length,before);g.clear();
 }
 console.log('PASS: tail banks, joints, pillars, anchors, roots, parasite, mirrors, skid, feathers, reveal and arena cleanup.');
}finally{g.dispose();}
