import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ARMORS,ARM_GUARDS} from '../src/equipment.js';
import {createHands} from '../src/hands.js';
import {installForge,forgePart} from '../src/sunburst.js';
import {PORTRAIT_IMAGES} from '../src/portrait-images.js';

const bytes=await readFile(new URL('../assets/hero-sunburst.glb',import.meta.url));
const {scene,scenes}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
assert.equal(scene.userData.heroReference.openFace,true);
for(const part of ['Suit','Hands','Face_1','Hair_1','Blink']){
  const mesh=scene.getObjectByName(part);
  assert.equal(mesh.skeleton.bones.length,113);
  const {position,color,skinWeight}=mesh.geometry.attributes;
  assert.equal(position.count,color.count);
  for(let i=0;i<position.count;i++)
    assert.ok(Math.abs(skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)+skinWeight.getW(i)-1)<.001);
}
assert.equal(scene.getObjectByName('Blink').morphTargetDictionary.Fcl_EYE_Close,0);
installForge(scenes[1]);
const styles=new Set();
for(const item of ARMORS){
  assert.ok(PORTRAIT_IMAGES['hero/'+item.id]);
  if(item.id==='traveler')continue;
  for(const part of ['body','shoulderL','shoulderR','hip','shin']){
    const mesh=forgePart(item,part);
    assert.ok(mesh?.geometry.index.count,item.id+' '+part);
    if(part==='body')styles.add(mesh.name);
    mesh.geometry.dispose();
  }
}
assert.equal(styles.size,21);
const rig=await createHands();
rig.root.traverse(o=>{if(o.isMesh)o.layers.set(1);});
for(const item of ARM_GUARDS){
  rig.setArmguard(item);
  for(const hand of rig.hands){
    const bare=item.id==='bare-wrists';
    assert.equal(hand.wrapper.getObjectByName('wrist_cuff').visible,bare);
    assert.equal(hand.wrapper.getObjectByName('index_nail').visible,!item.gloves);
    assert.equal(hand.wrapper.getObjectsByProperty('name','equipped-armguard').length,bare?0:1);
    assert.equal(hand.wrapper.getObjectByName('wrist_plate'),undefined);
    if(!bare){
      const piece=hand.armguard.children[0];
      assert.equal(hand.armguard.parent,hand.joints.wrist);
      assert.equal(piece.name,(item.mythic?'mythic':item.village)+(item.elite?'_elite':'_guard')+'_wrist');
      assert.equal(piece.layers.mask,2);
      assert.ok(piece.geometry.boundingSphere.radius<.25);
    }
  }
  if(item.id==='bare-wrists')continue;
  const a=forgePart(item,'wrist'),b=forgePart(item,'wrist');
  assert.ok(a&&b,item.id);
  assert.notEqual(a.geometry,b.geometry);
  a.geometry.dispose();b.geometry.dispose();
}
rig.setArmguard(null);
assert.ok(rig.hands.every(h=>!h.armguard&&h.wrapper.getObjectByName('wrist_cuff').visible));
console.log('PASS Sunburst rig, blink, portraits, 21 armor sets and all save-compatible equipment IDs.');
