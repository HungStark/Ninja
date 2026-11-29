import assert from 'node:assert/strict';
import * as T from 'three';
import {FireArts} from '../src/fire-arts.js';
import {LightningArts} from '../src/lightning-arts.js';
import {StatusLightning} from '../src/status-lightning.js';

// Test sharing/lifetime without browser-only texture creation.
const arts=Object.assign(Object.create(FireArts.prototype),{
  scene:new T.Scene(),ribbonGeometries:new Map(),gold:new T.MeshBasicMaterial()
});
const first=new T.Group(),second=new T.Group();arts.scene.add(first,second);
const a=arts.ribbon(first,1.4,5,1.05,0);
const b=arts.ribbon(second,1.4,5,1.05,0,new T.MeshBasicMaterial({color:'red'}));
assert.equal(a.geometry,b.geometry,'identical ribbons share uploaded geometry even with different materials');
assert.notEqual(a.material,b.material,'geometry sharing does not replace authored colors');
assert.notEqual(arts.ribbon(second,1.4,5,1.05,Math.PI).geometry,a.geometry,'different shapes keep separate geometry');
const expectedVertices=a.geometry.attributes.position.count;
let sharedDisposed=0,ownedDisposed=0;a.geometry.addEventListener('dispose',()=>sharedDisposed++);
const owned=new T.BoxGeometry();owned.addEventListener('dispose',()=>ownedDisposed++);first.add(new T.Mesh(owned,arts.gold));
arts.disposeGroup(first);
assert.equal(first.parent,null);assert.equal(sharedDisposed,0,'despawning one projectile cannot invalidate another live projectile');
assert.equal(ownedDisposed,1,'projectile-owned geometry is still released');
assert.equal(b.geometry.attributes.position.count,expectedVertices);
for(let i=0;i<100;i++){
  const group=new T.Group();arts.scene.add(group);
  assert.equal(arts.ribbon(group,1.4,5,1.05).geometry,a.geometry);
  arts.disposeGroup(group);
}
assert.equal(arts.ribbonGeometries.size,2,'repeated casts do not grow the geometry cache');
assert.equal(sharedDisposed,0);
const context=new Proxy({}, {get:(target,name)=>target[name]||(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>context})};
const scene=new T.Scene(),fire=new FireArts(scene,new T.Texture()),lightning=new LightningArts(scene);
delete globalThis.document;
for(const [quality,rocks,dust] of [[0,8,4],[1,5,2],[2,2,1]]){
  fire.blast([0,0,0],'meteor',5.5,quality);
  lightning.blast([0,0,0],4.5,quality);
  const meteor=fire.bursts.at(-1),strike=lightning.bursts.at(-1);
  assert.equal(meteor.debris.length,rocks);
  assert.equal(meteor.dust.length,dust);
  assert.equal(meteor.g.children.length,3+rocks+dust);
  assert.equal(strike.g.children.length,2);
  for(const effect of [meteor,strike])assert.ok(effect.g.children.every(o=>!o.isLight&&!o.castShadow));
  assert.equal(meteor.circle.geometry,fire.impactRing);
  assert.equal(strike.g.children[0].geometry,lightning.impactRing);
}
const firstHit=fire.bursts[0],firstStrike=lightning.bursts[0];let geometryDisposals=0;
for(const art of [fire,lightning])art.impactRing.addEventListener('dispose',()=>geometryDisposals++);
for(let i=0;i<20;i++){
  fire.blast([i,0,0],'dragon',1,2);
  lightning.blast([i,0,0],.72,2);
}
assert.equal(fire.bursts.length,3);
assert.equal(lightning.bursts.length,3);
assert.equal(firstHit.g.parent,null);
assert.equal(firstStrike.g.parent,null);
assert.equal(fire.bursts.at(-1).g.children.length,2);
assert.equal(lightning.bursts.at(-1).g.children.length,1);
assert.equal(geometryDisposals,0,'capping overlapping impacts keeps the shared GPU geometry');
fire.update(2,2,[],[],[],2);lightning.update(2,2,[],[],[],2);
assert.equal(scene.children.length,0);
assert.equal(fire.bursts.length+lightning.bursts.length,0);

const arcs=new StatusLightning(),camera=new T.PerspectiveCamera(),origin=new T.Vector3(),fighter={lightningControlTime:1,staticStacks:3};
camera.position.set(0,6,10);
arcs.update(fighter,0,0,false,camera,origin);
const position=arcs.geometry.getAttribute('position'),highCount=arcs.geometry.drawRange.count,firstVersion=position.version;
arcs.update(fighter,.01,0,false,camera,origin);
assert.equal(position.version,firstVersion,'the same electric animation frame reuses the uploaded ribbon');
arcs.update(fighter,.01,2,false,camera,origin);
assert.ok(arcs.geometry.drawRange.count>0&&arcs.geometry.drawRange.count<highCount/2);
fighter.lightningControlTime=0;fighter.staticStacks=0;arcs.update(fighter,.02,2,false,camera,origin);
assert.equal(arcs.visible,false);
assert.equal(arcs.geometry.drawRange.count,0);
console.log('PASS: shared geometry, impact mesh and overlap limits, expiration, and bounded electric status ribbons.');
