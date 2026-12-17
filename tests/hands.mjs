import assert from "node:assert/strict";
import { Vector3, NearestFilter } from 'three';
import { createHands } from "../src/hands.js";
import { sealShadowCells, sealShadowFacing, shadowDuration, shadowOpacity } from '../src/hand-vfx.js';

const hands = await createHands();
assert.equal(hands.outlines.length,18,'Each hand has skin, five nails and three jacket contours');
for(const hand of hands.hands){
  const skin=hand.wrapper.getObjectByName('hand_skin'),ink=hand.wrapper.getObjectByName('hand_skin_ink');
  assert.equal(ink.geometry,skin.geometry);assert.equal(ink.skeleton,skin.skeleton,'Ink follows the live hand skeleton');
  assert.equal(skin.material.type,'MeshToonMaterial','Cel shading illuminates the real hand normals');
  assert.equal(skin.material.gradientMap.magFilter,NearestFilter,'Cel bands use nearest filtering');
}
hands.setInkViewport(900,650);assert.deepEqual(hands.outlines[0].material.uniforms.viewport.value.toArray(),[900,650]);
const advance = (pose, frames) => {
  for (let i = 0; i < frames; i++) hands.update(1 / 60, 0, pose, false, false, 0, false);
};
advance(-1, 1);
// The current 300 ms cycle closes first, then reopens by the same amount.
advance(2, 9);
const clasp = Math.abs(hands.hands[0].wrapper.position.x);
assert.ok(Math.abs(clasp-.08)<.001, 'The third seal reaches its target halfway through the cycle');
advance(2, 9);
const apart = Math.abs(hands.hands[0].wrapper.position.x);
assert.ok(apart > clasp && apart <= .34, 'Hands reopen within the idle span');
advance(6, 9);
assert.ok(Math.abs(hands.hands[0].wrapper.position.x) < 0.04, "Hands must close into D");
advance(0, 6);
const before = hands.hands[0].wrapper.position.clone();
advance(1, 1);
assert.ok(before.distanceTo(hands.hands[0].wrapper.position) < 0.02, "Rapid changes must keep movement continuous");
console.log("PASS: initial idle, separation, closing into D, interrupted transition continuity.");

assert.deepEqual(sealShadowCells, [0, 1, 2, 4, 5, 6, 15, 9, 10, 11, 13, 8]);
for (let pose = 0; pose < 12; pose++) {
  hands.seal(pose);
  assert.equal(hands.shadow.state().cell, sealShadowCells[pose]);
  assert.equal(hands.shadow.mesh.visible, true, 'Show a shadow immediately for every key');
  assert.equal(Math.sign(hands.shadow.mesh.scale.x), sealShadowFacing[pose]);
  hands.update(.15, 0, pose, false, false, 0, false);
  assert.equal(hands.shadow.mesh.visible, true);
  assert.ok(hands.shadow.mesh.position.z < hands.hands[0].wrapper.position.z, 'Shadow sits behind the hands');
  assert.equal(hands.shadow.mesh.material.depthTest, true, 'Hands occlude the shadow');
  assert.ok(hands.shadow.state().opacity <= shadowOpacity && shadowOpacity < 1, 'Shadow stays translucent');
  hands.update(shadowDuration - .15, 0, pose, false, false, 0, false);
  assert.equal(hands.shadow.mesh.visible, false, 'Hide at exactly .2 seconds');
}
hands.seal(0); hands.update(.15, 0, 0, false, false, 0, false); hands.seal(1);
assert.equal(hands.shadow.state().age, 0, 'Rapid seals restart the shadow duration');
hands.setReady('fire'); hands.update(.01, 1, 1, true, false, 0, false);
assert.equal(hands.handFire.mesh.visible, true);
hands.cast(); assert.equal(hands.handFire.mesh.visible, false); assert.equal(hands.shadow.mesh.visible, false);
hands.setReady('water'); hands.update(.01, 1, 1, true, false, 0, false);
assert.equal(hands.handFire.mesh.visible, false, 'Other elements do not get fire');
assert.equal(hands.handWater.mesh.visible, true, 'Water readiness gets a water ring');
const waterPositions=hands.handWater.droplets.geometry.attributes.position.array.slice();
hands.update(.1,1.5,1,true,false,0,false);
assert.notDeepEqual(hands.handWater.droplets.geometry.attributes.position.array,waterPositions,'Water droplets orbit the hands');
hands.cast();assert.equal(hands.handWater.mesh.visible,false);
hands.setReady('water');hands.update(.01,2,1,false,false,0,false);assert.equal(hands.handWater.mesh.visible,false,'Water ring follows cast readiness');
hands.setReady('lightning');hands.update(.01,2,1,true,false,0,false);
assert.equal(hands.handLightning.mesh.visible,true);assert.equal(hands.handWater.mesh.visible,false);assert.equal(hands.handFire.mesh.visible,false);
const sparkPositions=hands.handLightning.sparks.geometry.attributes.position.array.slice();
hands.update(.1,2.5,1,true,false,0,false);
assert.notDeepEqual(hands.handLightning.sparks.geometry.attributes.position.array,sparkPositions,'Electric sparks move around the hands');
hands.update(.01,2.6,1,false,false,0,false);assert.equal(hands.handLightning.mesh.visible,false);
hands.setReady('lightning');hands.cast();assert.equal(hands.handLightning.mesh.visible,false);assert.equal(hands.handLightning.light.intensity,0);
hands.setReady('lightning');hands.update(.01,3,1,true,false,0,true);assert.equal(hands.handLightning.mesh.material.uniforms.uReducedMotion.value,1);
hands.setReady('fire'); hands.clearEffects(); assert.equal(hands.handFire.mesh.visible, false);
assert.equal(hands.handWater.mesh.visible,false);
assert.equal(hands.handLightning.mesh.visible,false);
console.log('PASS: twelve shadow mappings, immediate display, .2-second lifetime, repeated seals, placement, fire readiness and clearing.');

// A joined hand must bend without discontinuous bone assignments tearing its webbing.
const skin=hands.hands[0].wrapper.getObjectByName('hand_skin');
const positions=skin.geometry.attributes.position,indices=skin.geometry.index.array;
const rest=Array.from({length:positions.count},(_,i)=>new Vector3().fromBufferAttribute(positions,i));
for(let pose=0;pose<12;pose++) {
  advance(pose,40);hands.scene.updateMatrixWorld(true);skin.skeleton.update();
  const bent=rest.map((_,i)=>skin.getVertexPosition(i,new Vector3()));
  const outline=hands.hands[0].wrapper.getObjectByName('hand_skin_ink');
  for(let i=0;i<positions.count;i+=97)assert.ok(outline.getVertexPosition(i,new Vector3()).distanceTo(bent[i])<1e-9,`Pose ${pose} separates the ink from the skin`);
  assert.ok(bent.every(p=>p.toArray().every(Number.isFinite)),`Pose ${pose} has finite skin vertices`);
  for(let i=0;i<indices.length;i+=3)for(let edge=0;edge<3;edge++) {
    const a=indices[i+edge],b=indices[i+(edge+1)%3],length=rest[a].distanceTo(rest[b]);
    if(length<.0001)continue;
    assert.ok(bent[a].distanceTo(bent[b])/length<10,`Pose ${pose} tears the skin between vertices ${a} and ${b}`);
  }
}
console.log('PASS: continuous joined skin through all twelve animated seals.');

const rig=await createHands(),right=rig.hands[1];
const tick=(dt,pose=-1,swing=null)=>{
  rig.update(dt,0,pose,false,false,0,false,swing);
  rig.root.updateMatrixWorld(true);
};
tick(.4);
const restPosition=right.wrapper.position.clone();
rig.throwWeapon();tick(.04);
assert.ok(rig.holdingShuriken());
tick(.065);assert.ok(!rig.holdingShuriken());
assert.ok(restPosition.distanceTo(right.wrapper.position)>.25);
for(const style of ['volley','lance','thunder','earthquake','windwall']){
  rig.cast({style});tick(.13);
  assert.ok(right.wrapper.position.distanceTo(restPosition)>.1,style);
  tick(.51);assert.ok(restPosition.distanceTo(right.wrapper.position)<1e-5);
}
const sleeve=right.wrapper.getObjectByName('sleeve');
const wrist=sleeve.skeleton.bones.indexOf(right.joints.wrist);
const {skinWeight,skinIndex}=sleeve.geometry.attributes;
for(let i=0;i<skinIndex.count;i++){
  assert.equal(skinIndex.getX(i),wrist);
  assert.equal(skinWeight.getX(i),1,'No elbow hinge in the visible sleeve');
}
for(const [index,age] of [.15,.175,.252].entries()){
  const swing={index,age,serial:index+1};
  tick(.03,-1,swing);
  const blade=right.palm.getObjectByName('hero-drawn-sword');
  assert.equal(blade,undefined);
  assert.ok(right.pivot.quaternion.angleTo(right.pivot.quaternion.clone().identity())<.451);
  for(const name of ['index','middle','ring','little'])assert.ok(Math.abs(right.joints[name+'_1'].rotation.x)<.04);
  const start=right.wrapper.position.clone();
  rig.seal(2);tick(.016,2,swing);
  assert.ok(!rig.holdingShuriken());
  assert.ok(start.distanceTo(right.wrapper.position)<.03);
  tick(.134,2);assert.ok(Math.abs(right.wrapper.position.x-.08)<.001);
  tick(.5);
}
console.log('PASS: first-person casts, shuriken release, rigid sleeves, wrist limits, open-hand cuts and seal interrupts.');

const edge=right.joints.middle_2.getObjectByName('wind-fingertip-blade');
assert.ok(edge&&!edge.visible);
const glowSkin=right.wrapper.getObjectByName('hand_skin').material;
const leftSkin=rig.hands[0].wrapper.getObjectByName('hand_skin').material;
assert.notEqual(glowSkin,leftSkin);
assert.equal(glowSkin.color,leftSkin.color,'Keep glove dye in sync');
const shader={uniforms:{},vertexShader:'',fragmentShader:''};
glowSkin.onBeforeCompile(shader);
for(const [pose,power,cut] of [[-1,1,null],[2,1,null],[-1,1,{index:0,age:.15,serial:44}],[-1,0,null]]){
  rig.update(.2,1,pose,false,false,0,false,cut,power);
  assert.equal(edge.visible,power>0);
  assert.equal(shader.uniforms.windPower.value,power*(pose<0?1:.55));
  if(!power)continue;
  assert.ok(Math.abs(edge.material.uniforms.reach.value-(pose<0?1:.22))<1e-5);
  assert.ok(edge.getWorldPosition(edge.position.clone()).distanceTo(right.joints.middle_2.getWorldPosition(edge.position.clone()))<.03);
}
console.log('PASS wind blade stays attached through seals and cuts and vanishes on discharge.');
