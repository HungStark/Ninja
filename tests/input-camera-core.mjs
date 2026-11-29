import assert from 'node:assert/strict';
import {physicalKey} from '../src/game-input.js';
import {createCameraHeight} from '../src/camera-height.js';
import {createAdventureScene} from '../src/adventure-scene.js';
import {createCharacterPhysics} from '../src/adventure-physics.js';
import {findPath,newJourney} from '../src/adventure-data.js';

for(const key of ['ư','Ư','Process','Dead','Unidentified'])assert.equal(physicalKey({key,code:'KeyW',isComposing:true,keyCode:229}),'w');
for(const [code,key] of [['KeyS','s'],['KeyE','e'],['KeyM','m'],['Space',' '],['ArrowUp','arrowup'],['Digit3','3'],['NumpadEnter','enter']])assert.equal(physicalKey({code,key:'Process'}),key);
const filter=createCameraHeight();filter.update(0,0,true);let previous=0,max=0;
for(let k=0;k<180;k++){const h=filter.update(Math.floor(k/6)*.26,1/60);max=Math.max(max,Math.abs(h-previous));previous=h;}
assert.ok(max<.06,'the view never inherits the full 26 cm step jump');
for(let k=0;k<90;k++)filter.update(7.54,1/60);assert.ok(Math.abs(filter.value-7.54)<.0001,'the camera settles without oscillation');
const position={x:0,y:0,z:0};
const ramp=createCharacterPhysics({position,baseFloor:(x,z)=>.5*(x+z),staticBlocked:(x,z)=>Math.abs(x-z)>.05});
for(let k=0;k<24;k++){
  ramp.move(.09,.09);ramp.step(1/60);
  assert.ok(Math.abs(position.x-position.z)<1e-8);
  assert.ok(Math.abs(position.y-position.x)<1e-8,'the diagonal sweep follows the uphill ramp');
}
assert.ok(position.y>2,'a narrow diagonal ramp remains traversable');
const obstacle=(x,z)=>x>1.55&&x<2.45&&Math.abs(z)<.6;
assert.deepEqual(findPath([0,0],[5,2],()=>false,{smooth:true}),[[5,2]],'clear routes go straight off the grid');
assert.ok(findPath([0,0],[5,0],obstacle,{smooth:true}).some(p=>Math.abs(p[1])>=.6),'shortcuts keep the detour around a wall');
globalThis.innerWidth=1440;globalThis.innerHeight=960;
const world=createAdventureScene(),save=newJourney();save.village='fire';save.position=[88,-70];world.load('fire',save);assert.ok(world.startTraversal('red-cliff'));
let maxAnchorStep=0,last=world.cameraState().anchorHeight,maxFootStep=0,lastFoot=world.hero.root.position.y;
for(let k=0;k<300;k++){world.advanceTraversal(1/60,1);world.update(1/60,false);const current=world.cameraState().anchorHeight;maxAnchorStep=Math.max(maxAnchorStep,Math.abs(current-last));maxFootStep=Math.max(maxFootStep,Math.abs(world.hero.root.position.y-lastFoot));last=current;lastFoot=world.hero.root.position.y;}
assert.ok(maxFootStep>0&&maxFootStep<.09,'feet follow the climbing line continuously');assert.ok(maxAnchorStep<.08,'the camera follows ascent smoothly');
world.recoverHero();assert.ok(Math.abs(world.cameraState().anchorHeight-world.hero.root.position.y)<.001,'teleports snap the anchor without a long camera catch-up');
console.log('PASS: physical keys, diagonal uphill movement, direct paths and detours, smooth camera height and snapped recovery.');
