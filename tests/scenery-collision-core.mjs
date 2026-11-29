import assert from 'node:assert/strict';
import * as T from 'three';
import {createAdventureScene} from '../src/adventure-scene.js';
import {colliderFromGeometry} from '../src/adventure-colliders.js';
import {createCharacterPhysics} from '../src/adventure-physics.js';
import {VILLAGES,newJourney} from '../src/adventure-data.js';
import {REGIONS,waterDepthAt,MAX_WADING_DEPTH} from '../src/adventure-world.js';
import {channelPoint,WATER_CHANNELS} from '../src/water-network.js';

const rock=colliderFromGeometry(new T.DodecahedronGeometry(1.4,0),new T.Matrix4().makeTranslation(0,1,0),'rock'),board=colliderFromGeometry(new T.BoxGeometry(3,.2,3),new T.Matrix4().makeTranslation(5,1.7,0),'board');
const p={x:5,y:0,z:2.5},body=createCharacterPhysics({position:p,baseFloor:()=>0,staticBlocked:()=>false});body.addBox(rock);body.addBox(board);body.jump();for(let i=0;i<100;i++){if(i<35)body.move(0,-.06);body.step(1/60);}assert.ok(Math.abs(p.y-1.8)<1e-5,'a rendered board supplies its real top');
globalThis.innerWidth=1440;globalThis.innerHeight=960;const world=createAdventureScene();
let passableStone=0;
for(const {id} of VILLAGES){
  const save=newJourney();save.village=id;world.load(id,save);
  assert.equal(world.scene.getObjectByName('lane-pine-trunks'),undefined);
  assert.equal(world.scene.getObjectByName('walkable-terraces'),undefined);
  if(id==='nameless'){
    const {x,z}=REGIONS.nameless.boss,houses=world.scene.getObjectsByProperty('name','village-house');
    assert.ok(houses.length<=20&&houses.every(({position})=>Math.hypot(position.x-x,position.z-z)>=24),'the guardian has an open area around it');
  }
  const stones=world.scene.getObjectByName('lane-stones');
  const matrix=new T.Matrix4(),center=new T.Vector3();
  assert.ok(stones?.count>0,`${id}: roadside stones are still visible`);
  for(let i=0;i<stones.count;i++){
    stones.getMatrixAt(i,matrix);center.setFromMatrixPosition(matrix);
    const {x,z}=center;
    if(world.blocked(x,z))continue;
    assert.ok(!world.traceSolid([x,1.5,z-.5],[x,1.5,z+.5]));
    passableStone++;break;
  }
  const nonBlocking=new Set(['lane-stones','lane-cliff','scenery-rocks','landscape-boulders','vegetation-saplings','war-sapling']);
  assert.ok(world.solids.every(s=>!nonBlocking.has(s.name)));
  const trunks=world.scene.getObjectByName('vegetation-trunks'),saplings=world.scene.getObjectByName('vegetation-saplings'),crowns=world.scene.getObjectByName('vegetation-crowns');
  if(trunks?.count){
    assert.equal(trunks.count+saplings.count,crowns.count);
    assert.ok(id==='wood'?trunks.count>2*saplings.count:Math.abs(trunks.count-saplings.count)<=1);
    assert.ok(world.solids.some(s=>s.name==='vegetation-trunks'),`${id}: larger trees keep their colliders`);
    assert.equal(saplings.userData.noCollision,true);
    const crownTops=new Map();
    crowns.geometry.computeBoundingBox();
    for(let i=0;i<crowns.count;i++){
      crowns.getMatrixAt(i,matrix);center.setFromMatrixPosition(matrix);
      crownTops.set(`${center.x},${center.z}`,crowns.geometry.boundingBox.clone().applyMatrix4(matrix).min.y);
    }
    for(const stems of [trunks,saplings]){
      stems.geometry.computeBoundingBox();
      for(let i=0;i<stems.count;i++){
        stems.getMatrixAt(i,matrix);center.setFromMatrixPosition(matrix);
        assert.ok(crownTops.get(`${center.x},${center.z}`)<=stems.geometry.boundingBox.clone().applyMatrix4(matrix).max.y+.01,`${id}: crowns meet their trunks`);
      }
    }
  }
}
assert.ok(passableStone>=8,'roadside stone clusters permit walking in most sampled villages');
const save=newJourney();save.village='water';let found=false;
for(const z of [-24,-12,0,12,24]){
  const channel=channelPoint(WATER_CHANNELS[0],z),x=channel.x+channel.width+1.6;
  assert.ok(waterDepthAt(channel.x+channel.width/3,z)>2.85,'a third of the way across is over the head');
  save.position=[x,z];world.load('water',save);
  if(Math.hypot(world.hero.root.position.x-x,world.hero.root.position.z-z)>.01)continue;
  for(let i=0;i<150;i++){world.moveHero(-.07,0);world.update(1/60,true);}
  const depth=waterDepthAt(world.hero.root.position.x,world.hero.root.position.z);
  assert.ok(depth<=MAX_WADING_DEPTH+.001,'the character cannot walk into deep water');
  if(depth>.65){found=true;break;}
}
assert.ok(found);console.log('PASS: actual rock faces and board tops, passable roadside rocks, attached tree crowns and collision on large trunks, deep Water rivers and shallow-only wading.');
