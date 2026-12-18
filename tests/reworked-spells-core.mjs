import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import '../game-core.js';
import {createReworkedSpells} from '../src/reworked-spells.js';
import {DarkDomain} from '../src/dark-domain.js';
import {LightArts} from '../src/light-arts.js';
import {WindArts} from '../src/wind-arts.js';
import {createOrbitDragonVisual} from '../src/fire-orbit-visuals.js';
import {createWindWardVisual} from '../src/wind-ward-visual.js';

const {Fighter,GameRules,spells,intersectFireWall}=globalThis.SealGameCore;
const dragonBytes=await readFile(new URL('../assets/ember-orbit-dragon.glb',import.meta.url));
const dragonAsset=await new GLTFLoader().parseAsync(Uint8Array.from(dragonBytes).buffer,'');
const dragonModel=dragonAsset.scene.getObjectByName('EmberOrbitDragon');
assert.ok(dragonModel,'Blender exports the model under the head pivot');
const wardBytes=await readFile(new URL('../assets/wind-ward.glb',import.meta.url));
const wardAsset=await new GLTFLoader().parseAsync(Uint8Array.from(wardBytes).buffer,'');
const wardModel=wardAsset.scene.getObjectByName('WindWard');
assert.ok(wardModel,'Blender exports the shield around the feet pivot');
const spell=id=>spells.find(item=>item.id===id);
const createActor=(id,owner,pos)=>({id,owner,pos,fighter:new Fighter(1000)});
const hero=createActor('player','player',[0,1.72,0]);
const near=createActor('primary','enemy',[1,1.72,0]);
const far=createActor('squad-1','enemy',[13,1.72,0]);
const actors=[hero,near,far];
const scene=new T.Scene();
const model=()=>new T.Group();
const dir=[1,0,0],hits=[],orbs=[],dragons=[],waves=[],strikes=[];
let aimDirection=dir,flyInput=dir,wall=false;
const boats=[];
const boat=()=>Object.assign(model(),{userData:{wake:{userData:{ribbonMaterial:{uniforms:{uTime:{value:0}}}}}}});
const arts=createReworkedSpells(scene,{
  actors:()=>actors,ground:()=>0,canReach:()=>!wall,heading:()=>aimDirection,
  flightInput:()=>flyInput,moveBird:(actor,p)=>{actor.pos=p;},
  launchBoat:(spell,actor,direction)=>boats.push({id:actor.id,direction}),
  models:{boat,waterOrb:model,bird:()=>Object.assign(model(),{userData:{wings:[model(),model()]}}),
    dragon:()=>createOrbitDragonVisual(dragonModel),windWard:()=>createWindWardVisual(wardModel)},
  hit(effect,victim,damage){hits.push({id:victim.id,damage});victim.fighter.receive(damage,true);},
  fireOrb:(_effect,point,victim)=>orbs.push({point,id:victim.id}),
  releaseDragon:(effect,actor,direction)=>dragons.push({damage:effect.spell.damage,direction}),
  swordWave:(spell,_actor,direction,size)=>waves.push({damage:spell.damage,direction,size}),
  strike:point=>strikes.push(point)
});
const cast=(id,point=hero.pos,extra={})=>arts.create({...spell(id),...extra},hero,()=>point,dir);
const step=seconds=>{
  for(let i=0,n=Math.ceil(seconds*60);i<n;i++){
    for(const actor of actors)actor.fighter.tick(seconds/n);
    arts.advance(seconds/n);
  }
};

cast('fire-volley');
const orbit=scene.children[0];
assert.equal(orbit.children.length,3);
for(const orb of orbit.children){
  assert.ok(orb.children[0].scale.x<=.21,'the fireball has a compact core');
  const arc=orb.children[3].geometry.getAttribute('position'),last=arc.count-1;
  assert.ok(arc.getX(last)<-.55&&arc.getZ(last)<-.20,'the taper bends back around the caster');
}
step(.24);assert.equal(orbs.length,0);step(.41);
assert.deepEqual(orbs.map(o=>o.id),Array(3).fill(near.id));
assert.equal(arts.state().length,0);
near.pos=[0,1.72,4];cast('fire-lance');
const dragonVisual=scene.children[0].children[0],dragon=dragonVisual.userData;
assert.deepEqual(dragonVisual.scale.toArray(),[.9,.9,.9]);
assert.equal(dragon.animated.length,2);
assert.ok(dragon.animated.every(mesh=>mesh.material.vertexColors&&mesh.castShadow));
const span=new T.Box3().setFromObject(dragonModel).getSize(new T.Vector3());
assert.ok(span.x>7&&span.z>7,'the imported body wraps well beyond a semicircle');
const ribbons=dragon.streaks.geometry.getAttribute('position');
for(let i=0;i<ribbons.count;i++){
  const angle=(Math.atan2(ribbons.getZ(i)-.23,ribbons.getX(i)+4)+2*Math.PI)%(2*Math.PI);
  assert.ok(angle>=.49&&angle<=4.15,'flame streaks stay alongside the body');
}
step(.4);assert.ok(dragon.animated.every(mesh=>mesh.morphTargetInfluences.some(weight=>weight>0)));
assert.ok(dragon.streaks.material.uniforms.fade.value>0);
step(.79);assert.equal(dragons.length,0);
aimDirection=[0,0,1]; // Target moves just before the dragon leaves its orbit.
step(.02);aimDirection=dir;
assert.deepEqual(hits,[]);assert.deepEqual(dragons,[{damage:spell('fire-lance').damage,direction:[0,0,1]}]);

near.pos=[27,1.72,0];far.pos=[28,1.72,0];
cast('water-lance',[27,0,0]);step(.3375);
const water=scene.getObjectByName('reworked-water-lance');
const orbPos=water.children[2].getWorldPosition(new T.Vector3());
assert.ok(Math.abs(orbPos.x-13.5)<.001&&orbPos.y>4);
step(.3375);assert.equal(water.children[2].visible,false);
step(.49);assert.equal(hits.length,0);step(.02);
assert.equal(spell('water-lance').controlDuration,2);
assert.deepEqual(hits.splice(0),[{id:near.id,damage:spell('water-lance').damage}]);
cast('water-volley');step(.3);assert.equal(arts.speed(hero.fighter,7),10);
assert.equal(boats.length,0);aimDirection=[0,0,-1];
assert.equal(arts.releaseBoat(hero.fighter),true);assert.equal(arts.releaseBoat(hero.fighter),false);
assert.equal(arts.speed(hero.fighter,7),7);
assert.deepEqual(boats,[{id:'player',direction:[0,0,-1]}]);
cast('water-volley');step(4.99);assert.equal(boats.length,1);aimDirection=dir;
step(.02);assert.equal(boats.length,2);assert.equal(arts.boatTime(hero.fighter),0);

hero.pos=[0,1.72,0];near.pos=[1,1.72,0];far.pos=[13,1.72,0];far.fighter.magneticTime=2.5;
cast('lightning-thunder',[0,0,0]);step(.99);assert.equal(strikes.length,0);step(.02);
const flash=scene.getObjectByName('thunder-strike-bolt');
assert.ok(flash?.isMesh&&flash.geometry.parameters.radius>=.1,'the thunder bolt has visible width in world space');
assert.deepEqual(flash.position.toArray(),[13,0,0]);
step(.23);assert.equal(flash.parent,null);
step(4.76);
assert.deepEqual(strikes.map(p=>p[0]),[13,13,0,0,0,0]);
assert.deepEqual(hits.splice(0),[far,far,near,near,near,near].map(a=>({id:a.id,damage:25})));
near.pos=[10,1.72,0];far.pos=[16,1.72,5];
wall=true; // Bird contact still works across solid spell barriers.
cast('lightning-volley');assert.equal(arts.speed(hero.fighter,7),0);
step(.39);assert.equal(arts.bird(hero.fighter),false);step(.01);
assert.equal(arts.speed(hero.fighter,7),16);
assert.equal(hero.fighter.receive(50).immune,true);
const damage=spell('lightning-volley').damage;
step(1);assert.ok(Math.abs(hero.pos[0]-16)<1e-6);
assert.deepEqual(hits.splice(0),[{id:near.id,damage}]);
flyInput=[0,0,1];step(.5);flyInput=[0,0,-1];step(.49);
assert.equal(arts.bird(hero.fighter),true);step(.01);
assert.deepEqual(hits.splice(0),[{id:far.id,damage}]);
assert.ok(Math.abs(hero.pos[0]-16)<1e-6&&Math.abs(hero.pos[2])<1e-6);
assert.equal(hero.fighter.birdPosition,undefined);
assert.equal(arts.speed(hero.fighter,7),7);
assert.equal(hero.fighter.receive(20).damage,20);
hero.pos=[0,1.72,0];flyInput=dir;
cast('lightning-volley');arts.advance(2.4);assert.equal(hits.length,1);hits.length=0;
hero.pos=[0,1.72,0];wall=false;

cast('wind-orb');
for(let i=3;i>0;i--){assert.equal(arts.charges(hero.fighter),i);assert.equal(arts.useSword(hero.fighter,hero,dir),true);}
assert.equal(arts.useSword(hero.fighter,hero,dir),false);
assert.deepEqual(waves.map(w=>w.damage),[12,12,12]);
assert.deepEqual(waves.map(w=>w.size),[.55,.55,1.1]);
cast('wind-barrier');assert.equal(hero.fighter.receive(20).damage,15);
const ward=scene.getObjectByName('reworked-wind-barrier'),layers=ward.children[0].userData.layers;
assert.equal(layers.length,3);
assert.ok(layers.every(({layer})=>layer.geometry.hasAttribute('uv')&&layer.material.uniforms.opacity.value===0));
hero.pos=[5.2,2.12,0];near.pos=[3.2,1.72,0];step(.25);
assert.ok(Math.abs(ward.position.y-.4)<1e-6);
assert.equal(ward.position.x,hero.pos[0]);
assert.ok(layers.every(({layer})=>layer.material.uniforms.opacity.value>0));
assert.equal(new Set(layers.map(({layer})=>layer.rotation.y)).size,3);
hero.pos=[5,1.72,0];near.pos=[3,1.72,0];step(4.65);
assert.ok(layers.every(({layer,opacity})=>layer.material.uniforms.opacity.value<opacity));
step(.11);assert.equal(ward.parent,null);assert.equal(hero.fighter.receive(20).damage,20);
assert.deepEqual(hits,[]);assert.equal(waves.length,4);assert.equal(waves[3].damage,8);
cast('wood-barrier',hero.pos,{duration:10,shield:25});
assert.equal(hero.fighter.shieldTime,8);assert.equal(hero.fighter.receive(5).absorbed,5);
step(8);assert.equal(hero.fighter.shield,0);assert.equal(arts.state().length,0);

const wind=new WindArts(scene);
const cut=spell('wind-lance');
assert.equal(wind.combo('player',cut),false);
wind.lift('player',near,2);
assert.equal(wind.combo('player',cut,near.id),true);
assert.equal(wind.combo('player',cut,near.id),false);
wind.advance(2,actors,shot=>hits.push({id:shot.victimId,damage:shot.damage}));
assert.deepEqual(hits.splice(0),Array.from({length:4},()=>({id:near.id,damage:15})));

const element={style:{setProperty(){}},classList:{toggle(){},remove(){}}};
globalThis.document={getElementById:()=>element,querySelector:()=>element,body:element};
const domain=new DarkDomain({scene,environment:[]});
const clone=spell('dark-orb'),order=spell('dark-lance');
const random=Math.random;let iteration=0;
Math.random=()=>iteration++%2===0?.25:.75;
try{
  const summon=()=>domain.cast(clone,'player',hero.pos,dir,near.pos,hero.fighter,near);
  assert.equal(summon(),true);assert.equal(summon(),true);
  assert.deepEqual(domain.clones.map(c=>c.form),['bull','dog','bull','dog']);
  assert.equal(summon(),false);
  const rules=new GameRules([clone.id]);
  for(const key of clone.sequence)rules.seal(key);
  assert.equal(rules.cast({shadowCloneCount:4}).reason,'cloneLimit');
  const region={owner:'player',center:hero.pos,radius:16,life:30,floor:()=>0};
  assert.equal(domain.beginRegional(region),true);domain.startSummoning('player',hero.fighter,clone,hero.pos,region);
  domain.advanceSummoning(2.99,actors);assert.equal(domain.clones.length,4);
  domain.advanceSummoning(.01,actors);assert.equal(domain.clones.length,5);
  domain.advanceSummoning(3,actors);assert.equal(domain.clones.length,6);
  assert.equal(domain.cloneCount('player'),4);
  const regional=domain.clones.filter(c=>c.domain);
  assert.deepEqual(regional.map(c=>c.form),['bull','dog']);
  for(const c of regional)assert.ok(Math.hypot(c.p[0]-hero.pos[0],c.p[2]-hero.pos[2])<region.radius);
  assert.equal(domain.cast(order,'player',hero.pos,dir,near.pos,hero.fighter,near),true);
  domain.destroyClone(regional[0]);domain.advanceSummoning(.8,actors);
  assert.equal(domain.clones.includes(regional[0]),false);
  region.life=0;domain.advanceSummoning(.02,actors);assert.equal(domain.clones.length,4);
}finally{Math.random=random;domain.reset();}

const light=new LightArts(scene,intersectFireWall);
hero.pos=[0,1.72,0];near.pos=[8,1.72,0];far.pos=[8,1.72,4];
light.fire('player',spell('light-barrier'),hero.pos,dir);
light.advance(.1,actors,[],shot=>{hits.push(shot);return {damage:shot.damage};});
assert.equal(hits.length,1);
assert.equal(hits[0].damage,35);assert.equal(hits[0].spectrum,7);assert.equal(light.lastPaths[0].spectrum,7);
assert.equal(light.optics.length,0);
console.log('PASS reworked elemental skills, fixed timers, contact and proximity effects, clone limits and rainbow ray.');
