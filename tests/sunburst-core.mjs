import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ARMORS,ARM_GUARDS} from '../src/equipment.js';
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
for(const item of ARM_GUARDS){
  if(item.id==='bare-wrists')continue;
  const a=forgePart(item,'wrist'),b=forgePart(item,'wrist');
  assert.ok(a&&b,item.id);
  assert.notEqual(a.geometry,b.geometry);
  a.geometry.dispose();b.geometry.dispose();
}
console.log('PASS Sunburst rig, blink, portraits, 21 armor sets and all save-compatible equipment IDs.');
