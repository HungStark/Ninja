import assert from 'node:assert/strict';
import * as T from 'three';
import {createFieldVision} from '../src/field-vision.js';
import {createCharacterPhysics} from '../src/adventure-physics.js';
import {registerSceneryColliders} from '../src/adventure-colliders.js';

const at=(x,z,y=0)=>new T.Vector3(x,y,z);
const ground=(x,z)=>x===-4&&Math.abs(z)<=3?5:0;
const body=createCharacterPhysics({position:at(0,0),baseFloor:ground,staticBlocked:()=>false});
const scene=new T.Group(),material=new T.MeshStandardMaterial();
const trees=new T.Group();
trees.userData.blocksSight=false;
scene.add(trees);
function box(parent,size,x,y,z){
  const mesh=new T.Mesh(new T.BoxGeometry(...size),material);
  mesh.position.set(x,y,z);parent.add(mesh);
}
box(trees,[3,6,3],0,3,4);
box(scene,[.6,4,5],4,2,0);
box(scene,[5,3,.65],0,5.5,-4);
registerSceneryColliders(scene,body);
body.addBox({name:'low-post',x:0,z:-2,w:.7,d:.7,bottom:0,top:2.8});
body.addBox({name:'rock',x:-4,z:-6,w:3,d:3,bottom:0,top:5,blocksSight:false});

let samples=0;
const vision=createFieldVision({groundAt:ground,blockersAt:(x,z)=>{samples++;return body.sightSpans(x,z);}});
vision.reset();vision.update(at(0,0));
assert.ok(vision.mapPath.length>0);
assert.equal(vision.visible(8,0,0),false,'a substantial wall hides an enemy');
assert.equal(vision.visible(-8,0,0),true,'natural elevations do not cast vision shadows');
assert.equal(vision.visible(0,8,0),true,'a solid trunk does not hide an enemy');
assert.ok(body.traceSolid([0,1.72,0],[0,1.72,8]),'a trunk retains its physical collider');
assert.equal(vision.visible(-8,-12,0),true,'a large boulder does not cast a vision shadow');
assert.equal(vision.visible(0,-8,0),true,'a narrow post and an elevated structure leave sight beneath them');
assert.equal(vision.sees(at(0,0,4),at(0,-8,4)),false,'elevated structures block sight at their height');
assert.equal(vision.visible(0,-27,0),false,'sight radius');
const cached=samples;vision.update(at(.1,0));assert.equal(samples,cached);
vision.update(at(0,0,7));
assert.equal(vision.visible(8,0,5),true,'vision over a low wall from height');
console.log('PASS: major structures block sight while vegetation and natural scenery do not.');
