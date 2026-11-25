import assert from 'node:assert/strict';
import * as T from 'three';
import {createAdventureScene} from '../src/adventure-scene.js';
import {createCharacterPhysics} from '../src/adventure-physics.js';
import {newJourney,VILLAGES} from '../src/adventure-data.js';
globalThis.innerWidth=1440;globalThis.innerHeight=960;
const world=createAdventureScene(),load=id=>{const save=newJourney();save.village=id;world.load(id,save);return save;};
for(const {id} of VILLAGES){load(id);const heroHeight=new T.Box3().setFromObject(world.hero.root).getSize(new T.Vector3()).y;for(const house of world.scene.getObjectsByProperty('name','village-house'))assert.ok(house.userData.doorHeight>heroHeight+.1,id+': doorway is above the player head');}
load('fire');
const route=world.routes[0],save=newJourney();save.village='fire';save.position=[route.from[0],route.from[1]+6];world.load('fire',save);
for(let k=0;k<100;k++){const p=world.hero.root.position,dz=route.from[1]-p.z;if(Math.abs(dz)>.01)world.moveHero(0,Math.sign(dz)*Math.min(Math.abs(dz),4.6/60));world.update(1/60,true);}
assert.ok(Math.hypot(world.hero.root.position.x-route.from[0],world.hero.root.position.z-route.from[1])<.05,'walking into the cliff entrance is not blocked by its landmark decoration');
const cliff=world.routes[0],p=world.hero.root.position;
for(let k=0;k<160;k++){world.moveHero(0,-.08);world.update(1/60,true);}
assert.ok(p.y<cliff.fromY+2,'walking into the wall cannot reach the rock face');
p.set(cliff.from[0],cliff.fromY,cliff.from[1]);world.update(.02,false);
assert.ok(world.startTraversal('red-cliff'));const still=p.clone();world.advanceTraversal(.5,0);assert.ok(p.distanceTo(still)<1e-7,'climbing waits for input');
world.advanceTraversal(1,1);const climbed=p.y;world.advanceTraversal(.5,-1);assert.ok(p.y<climbed,'S reverses along the face');
for(let k=0;k<1200&&world.riding;k++){world.advanceTraversal(1/60,1);world.update(1/60,false);}
assert.equal(world.surface,'fire-summit');assert.ok(Math.abs(p.y-cliff.toY)<.05);assert.equal(world.riding,false);
assert.ok(world.startTraversal('red-cliff',1));
for(let k=0;k<1200&&world.riding;k++){world.advanceTraversal(1/60,1);world.update(1/60,false);}
assert.equal(world.surface,null);assert.ok(p.distanceTo(still)<.05,'descent returns to stable ground at the original access');
const position={x:0,y:0,z:0},body=createCharacterPhysics({position,baseFloor:()=>0,staticBlocked:()=>false});body.addBox({x:0,z:0,w:2,d:2,bottom:0,top:4});body.reset();body.move(.1,0);assert.equal(body.overlaps(position.x,position.z,position.y),false,'an embedded body can recover instead of freezing inside a collider');
load('nameless');const homes=world.scene.getObjectsByProperty('name','village-house').slice(0,8).map(h=>({x:h.position.x,z:h.position.z+h.userData.footprint.d/2+3}));
for(const home of homes){const s=newJourney();s.position=[home.x-.2,home.z];world.load('nameless',s);if(Math.hypot(world.hero.root.position.x-s.position[0],world.hero.root.position.z-s.position[1])>.1)continue;for(let k=0;k<90;k++){world.moveHero(0,-.07);world.update(1/60,true);}for(let k=0;k<110;k++){world.moveHero(0,.07);world.update(1/60,true);}assert.ok(world.hero.root.position.z>home.z-1,'pushing into a ruined doorway still allows walking back out');}
console.log('PASS: doors clear the hero in ten villages, rock climbing up/down with pause and reversal, penetration recovery and ruined-door exit regressions.');
