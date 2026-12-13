import assert from 'node:assert/strict';
import * as T from 'three';
import {createAdventureScene} from '../src/adventure-scene.js';
import {newJourney,findPath} from '../src/adventure-data.js';
import {ADVENTURE_PITCH} from '../src/overhead-architecture.js';
import {enterInterior} from '../src/adventure-interiors.js';
import {hallId} from '../src/village-civic.js';
import {planExpedition} from '../src/adventure-biomes.js';

globalThis.innerWidth=1280;globalThis.innerHeight=720;
const world=createAdventureScene(),save=newJourney();save.story.guardianRestored=true;
world.load('nameless',save);
const direction=new T.Vector3();world.camera.getWorldDirection(direction);
assert.ok(Math.abs(Math.asin(-direction.y)-ADVENTURE_PITCH)<1e-8);
world.orbit(180,120);world.update(.2,false);world.camera.getWorldDirection(direction);
assert.ok(Math.abs(Math.asin(-direction.y)-57*Math.PI/180)<1e-8,'vertical dragging does not change the overhead angle');

const stall=world.interactives.find(i=>i.kind==='shop'),porch=[(stall.area.x1+stall.area.x2)/2,stall.area.z2-1],market=[porch[0],stall.area.z1-3];
world.hero.root.position.set(porch[0],world.combatFloor(...porch,stall.area.y+.4),porch[1]);
assert.ok(findPath(porch,market,world.navigationBlocked(),{smooth:true}).length,'shop is an open, walkable pavilion');
for(let i=0;i<140;i++){
  const p=world.hero.root.position,d=market[1]-p.z;
  if(Math.abs(d)<.025)break;
  world.moveHero(0,Math.sign(d)*Math.min(.08,Math.abs(d)));world.update(1/60,true);
}
assert.ok(Math.abs(world.hero.root.position.z-market[1])<.12,'porch and shop floor connect on foot');
assert.ok(world.presentationState().architecture.hidden.includes('village-shop'),'the roof opens when the hero walks under it');
assert.ok(!world.canHeroMove(market[0],market[1]-5.35),'market back wall blocks movement while the roof is open');
world.setCameraView('first-person');
assert.deepEqual(world.presentationState().architecture.hidden,[],'first-person restores full architecture');
world.setCameraView('third-person');

save.village='fire';world.load('fire',save);
const flower=world.interactives.find(i=>i.kind==='expedition-goal');
const itinerary=planExpedition([0,7],[flower.x,flower.z],{id:'fire',targetSurface:flower.platform,routes:world.routes,
  walk:(a,b,key)=>findPath(a,b,world.navigationBlocked(key),{smooth:true})});
assert.ok(itinerary.some(leg=>leg.kind==='traverse'&&leg.id==='red-cliff'),'the summit quest plans a climb instead of a jump');
const cliff=world.routes.find(r=>r.id==='red-cliff');
world.hero.root.position.set(cliff.from[0],cliff.fromY,cliff.from[1]);
assert.ok(world.startTraversal(cliff.id));
for(let i=0;i<1400&&world.riding;i++)world.advanceTraversal(1/60,1);
assert.equal(world.surface,flower.platform);
const hall=world.interactives.find(i=>i.id===hallId('fire'));
assert.ok(enterInterior(save,hall.id,{position:[hall.x,hall.z],elevation:hall.y}));
world.load('fire',save);
assert.equal(world.presentationState().architecture.openRoom,true);
assert.equal(world.scene.getObjectByName('interior-ceiling').visible,false);
assert.ok(world.solids.some(s=>s.name==='interior-end-wall'&&s.top>=10),'overhead display keeps wall collision');
world.setCameraView('first-person');
assert.equal(world.scene.getObjectByName('interior-ceiling').visible,true);
console.log('PASS 57-degree camera, walking into the open market, cutaway and restored roof, and room collision.');
