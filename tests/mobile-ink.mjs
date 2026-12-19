import assert from 'node:assert/strict';
import * as T from 'three';
import {androidInterface} from '../src/mobile-interface.js';

assert.equal(androidInterface(),false);
globalThis.document={documentElement:{dataset:{android:'true'}}};
assert.equal(androidInterface(),true);
const {inkMaterial,addInkOutline}=await import('../src/ink-outline.js');
const {createHands}=await import('../src/hands.js');
const {ShurikenVisuals}=await import('../src/shuriken.js');
delete globalThis.document;

// Loading a model or changing scene quality cannot re-enable skipped ink meshes.
const source=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());
assert.equal(addInkOutline(source,inkMaterial()),null);
assert.equal(source.children.length,0);
const hands=await createHands();
assert.equal(hands.outlines.length,0);
hands.throwWeapon();
const held=hands.root.getObjectByName('held-shuriken');
assert(held?.isMesh);
assert(!held.children.some(child=>child.isLineSegments));
const shot={style:'shuriken',p:[0,0,0],v:[0,0,36],age:.2};
const visuals=new ShurikenVisuals(new T.Scene());
visuals.update([shot],{overhead:true});
const star=visuals.objects.get(shot);
assert(!star.userData.spinner.children.some(child=>child.isLineSegments));
assert(star.getObjectByName('shuriken-blade')?.visible);
assert(star.getObjectByName('shuriken-blade-energy')?.visible);
assert(star.getObjectByName('shuriken-wind-trail')?.visible);
console.log('PASS mobile ink, hand contours and shuriken effects');
