import assert from 'node:assert/strict';
import * as T from 'three';
import '../game-core.js';
import {COMBAT_RING} from '../src/road-layout.js';
import {WoodGarden} from '../src/wood-garden.js';
import {insideDomain} from '../src/field-spell-zones.js';

const spell=id=>SealGameCore.spells.find(s=>s.id===id);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
for(const owner of ['player','enemy']){
 const scene=new T.Scene(),wood=new WoodGarden(scene,()=>0);
 const zone={...COMBAT_RING,life:Infinity},[cx,,cz]=zone.center;
 const pos=[0,1.72,owner==='player'?7:-20],dir=[0,0,owner==='player'?-1:1];
 const victim={owner:owner==='player'?'enemy':'player',pos:[0,1.72,cz],fighter:new SealGameCore.Fighter(1000)};
 wood.sow(owner,spell('wood-reflect'),pos,[victim],null,zone);
 const garden=wood.garden(owner),flowers=garden.plants.filter(p=>p.kind==='flower');
 const original=flowers.map(p=>[...p.p]);
 assert.equal(flowers.length,12);
 const checkLayout=(spacing,coverage)=>{
  for(const [i,p] of flowers.entries()){
   assert.ok(insideDomain(zone,p.p));
   assert.ok(distance(p.p,wood.clouds[i].center)<1e-6);
   assert.ok(distance(p.p,p.anchor.position.toArray())<1e-6);
   for(const q of flowers)if(q!==p)assert.ok(distance(p.p,q.p)>spacing);
  }
  let inside=0,covered=0,overlap=0;
  for(let i=-80;i<=80;i++)for(let j=-80;j<=80;j++){
   const p=[cx+i/5,0,cz+j/5];if(!insideDomain(zone,p))continue;
   inside++;
   const n=wood.clouds.filter(c=>distance(c.center,p)<=wood.cloudRadius(c)).length;
   if(n)covered++;if(n>1)overlap++;
  }
  assert.ok(covered/inside>coverage);
  assert.ok(overlap/inside<.15);
 };
 wood.advance(60,[]);
 wood.cast(owner,wood.empower(owner,spell('wood-orb')),pos,dir,[victim],[],[]);
 wood.advance(1.5,[]);
 checkLayout(8,.94);
 for(const angle of [0,1.1,2.3,Math.PI]){
  zone.split={x:Math.cos(angle),z:Math.sin(angle),offset:0};
  wood.advance(.01,[]);
  checkLayout(8,.94);
  assert.deepEqual(flowers.map(p=>p.p),original);
  const across=flowers.find(({p})=>(p[0]-cx)*zone.split.x+(p[2]-cz)*zone.split.z<-3);
  victim.pos=[across.p[0],1.72,across.p[2]];
  wood.advance(.01,[victim]);
  assert.equal(wood.poisoned(victim.owner),true,'smoke remains on the rival side');
  assert.equal(victim.fighter.flowerHealScale,.5);
  victim.pos=[cx-17*zone.split.x,1.72,cz-17*zone.split.z];
  wood.advance(.01,[victim]);
  assert.equal(wood.poisoned(victim.owner),false,'still clipped at arena edge');
  assert.equal(victim.fighter.flowerHealScale,1);
  zone.split.offset=8;wood.advance(.01,[]);
  assert.ok(flowers.every(p=>insideDomain(zone,p.p)));
  zone.split=null;wood.advance(.01,[]);
  assert.deepEqual(flowers.map(p=>p.p),original);
  checkLayout(8,.94);
 }
 wood.reset();
}
console.log('PASS: 12 blooms, coverage, smoke anchors, full coverage pattern across visual splits for both casters');
