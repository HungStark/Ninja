import {CHIEF_COATS} from './chief-style.js';
import {GUARDIAN_FORMS} from './guardian-beasts.js';
import * as T from 'three';
import {sculptedSurface} from './fantasy-scenery.js';
import {village} from './adventure-data.js';
import {REGIONS} from './adventure-world.js';
import {buildBoss} from './adventure-landmarks.js';
import {toon} from './materials.js';
import {createGuardianAnimation} from './guardian-animation.js';

const crescentCommand={
  'crescent-gatekeeper':['dark','crescent-leader','#393842'],
  'crescent-light':['light','crescent-deputy-light','#d38a3d'],
  'crescent-wood':['wood','crescent-deputy-wood','#432c29'],
  'crescent-ice':['ice','crescent-deputy-ice','#b6cfe7']
};

export function encounterAppearance(encounter){
  if(!encounter)return {kind:'duel',id:'duel',village:'nameless',coat:'#33495f',hair:'#182b3d'};
  if(encounter.monsterType)return {kind:'monster',id:encounter.monsterType+'-'+encounter.element,type:encounter.monsterType,element:encounter.element,name:encounter.name};
  if(encounter.kind==='infiltrator')return {kind:'ninja',id:'crescent-infiltrator',faction:'crescent',village:encounter.element,coat:'#39233f',hair:'#211d29',name:encounter.name};
  if(encounter.storyBoss)encounter={...encounter,kind:'boss',village:encounter.guardianVillage,faction:'crescent'};
  if(encounter.occupation)return {kind:'ninja',id:'crescent-'+encounter.village,faction:'crescent',village:'dark',coat:'#31233f',hair:'#211d29',name:encounter.name};
  const id=(encounter.kind==='random'||encounter.kind==='village-event')&&encounter.element?encounter.element:encounter.village,v=village(id);
  if(encounter.kind==='lotus-duel')return {kind:'ninja',id:'fire-lotus-keeper',village:'fire',coat:'#785b49',hair:'#ddd6c7',name:encounter.name};
  if((encounter.kind==='boss'||encounter.storyBeast)&&encounter.guardianForm==='beast')return {kind:'creature',id,archetype:GUARDIAN_FORMS[id].shape,name:encounter.name,guardianForm:'beast'};
  if(Object.hasOwn(crescentCommand,encounter.storyBattle)){
    const [village,model,hair]=crescentCommand[encounter.storyBattle];
    return {kind:'ninja',id:model,crescentModel:model,faction:'crescent',village,coat:'#32303c',hair,name:encounter.name,guardianForm:encounter.guardianForm||'human'};
  }
  if(encounter.kind==='boss'&&!encounter.storyBoss&&!encounter.beastOnly&&['water','fire','lightning','dark'].includes(id)){
    return {kind:'ninja',id:'guardian-'+id+'-'+(encounter.guardianForm||'human'),chiefVillage:id,village:id,coat:CHIEF_COATS[id],hair:'#ddd9d4',name:encounter.name,guardianForm:encounter.guardianForm||'human'};
  }
  if(encounter.kind==='boss')return {kind:'ninja',id:'guardian-'+id+'-'+(encounter.guardianForm||'human'),faction:encounter.faction,village:id,coat:v.color,hair:'#252833',name:encounter.name,guardianForm:encounter.guardianForm||'human'};
  return {kind:'ninja',id:encounter.kind+'-'+id,storyIdentity:encounter.storyIdentity,faction:encounter.faction,village:id,coat:v.color,hair:encounter.kind==='quest'&&id==='ice'?'#d0dfdf':encounter.kind==='quest'&&id==='light'?'#d4c59e':'#252833',name:encounter.name};
}

// Both exploration and combat build their guardians from the same silhouette.
export function createEncounterCreature(id){
  const root=new T.Group(),animated=[],materials=new Set();
  const M=(color,glow=0)=>{const m=toon(color,{emissive:color,emissiveIntensity:glow*.2});materials.add(m);return m;};
  const mesh=(geometry,material,parent,x=0,y=0,z=0)=>{const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
  const c={id,v:village(id),animated,M,mesh,group:()=>root,
    box:(p,m,x,y,z,w,h,d)=>mesh(new T.BoxGeometry(w,h,d),m,p,x,y,z),
    cyl:(p,m,x,y,z,r,h,n=8)=>mesh(new T.CylinderGeometry(r,r,h,n),m,p,x,y,z)};
  const {body}=buildBoss(c,REGIONS[id].boss);
  // The exploration arena ring is not part of the combat creature.
  for(const child of [...root.children])if(child!==body){child.geometry?.dispose();root.remove(child);}
  const bounds=new T.Box3().setFromObject(body),size=bounds.getSize(new T.Vector3());
  const scale=Math.min(4.4/size.y,6/size.x,6/size.z);root.scale.setScalar(scale);body.position.y=-bounds.min.y;
  return bindGuardianCreature(id,root,body,size.y*scale,animated,materials);
}

export function createAdventureCreature(id,body,post,animated=[]){
  const root=new T.Group();root.name='field-guardian-'+id;root.userData.dynamic=true;
  post.add(root);root.add(body);
  const height=new T.Box3().setFromObject(body).getSize(new T.Vector3()).y;
  const model=bindGuardianCreature(id,root,body,height,animated);
  let borrowed=false;
  return {...model,id,post,get borrowed(){return borrowed;},
    borrow(parent){
      const position=root.position.clone(),rotation=root.quaternion.clone(),visible=root.visible;
      const bodyPosition=body.position.clone(),bodyRotation=body.quaternion.clone();
      parent.add(root);root.position.set(0,0,0);root.quaternion.identity();root.visible=true;borrowed=true;
      body.position.y=0;body.rotation.z=0;
      const damaged=[];
      body.traverse(part=>{if(part.userData.restoredGuardianMaterial){damaged.push([part,part.material]);part.material=part.userData.restoredGuardianMaterial;}});
      return ()=>{
        post.add(root);root.position.copy(position);root.quaternion.copy(rotation);root.visible=visible;
        body.position.copy(bodyPosition);body.quaternion.copy(bodyRotation);
        for(const [part,material] of damaged)part.material=material;
        model.setCombatState();model.setArtPose();borrowed=false;
      };
    }
  };
}

function bindGuardianCreature(id,root,body,height,animated,materials=new Set()){
  const mouthPart=['dragon-open-mouth','animal-nose','faceless-orb','hooked-beak','deer-muzzle','tortoise-beak'].map(name=>root.getObjectByName(name)).find(Boolean),headPart=['dragon-skull','animal-head','faceless-orb','eagle-head','deer-head','tortoise-head'].map(name=>root.getObjectByName(name)).find(Boolean);
  const head=body.referenceRig?.head||new T.Group();head.name='guardian-head-pivot';const headBase=(body.referenceRig?head:headPart).position.clone();if(!body.referenceRig){head.position.copy(headBase);headPart.parent.add(head);}root.updateMatrixWorld(true);
  const headNames=/^(guardian-eye|animal-head|animal-muzzle|animal-nose|fierce-brow|pointed-ear|round-tiger-ear|faceless|spirit-horn|fox-.*antler|thunder-horn|dragon-(skull|jaw|open-mouth|antler|whisker|tooth)|eagle-head|hooked-beak|deer-(head|muzzle|ear)|branching-antler|antler-|tortoise-(head|beak))/;
  const parts=[];root.traverse(o=>{if(o.isMesh&&headNames.test(o.name))parts.push(o);});if(!body.referenceRig)for(const part of parts)head.attach(part);
  root.updateMatrixWorld(true);const mouth=new T.Object3D();mouth.name='guardian-mouth-anchor';mouth.position.copy(head.worldToLocal(mouthPart.getWorldPosition(new T.Vector3())));mouth.position.z+=.55;head.add(mouth);
  const headWorldScale=new T.Vector3();
  const animation=createGuardianAnimation(id,body);
  const targets=new Map(),lights=[],tailTips=[];
  let weakPart=null,focus=null;
  for(const [part,joint] of Object.entries(body.referenceRig?.groups||{})){
    const meshes=joint.children.filter(o=>o.isMesh);
    if(!meshes.length)continue;
    // Compute local centres once. Joint transforms carry these through each pose.
    const mesh=meshes[0];mesh.geometry.computeBoundingBox();
    const point=mesh.geometry.boundingBox.getCenter(new T.Vector3());
    if(id==='fire'&&part.startsWith('tail-'))point.y=mesh.geometry.boundingBox.max.y*.78;
    if(id==='fire'&&part.startsWith('tail-')){
      const pos=mesh.geometry.attributes.position,tip=new T.Vector3(),v=new T.Vector3();
      for(let k=0;k<pos.count;k++)if(v.fromBufferAttribute(pos,k).lengthSq()>tip.lengthSq())tip.copy(v);
      const world=new T.Vector3();
      tailTips[Number(part.slice(5))]=()=>mesh.localToWorld(world.copy(tip));
    }
    targets.set(part,()=>mesh.localToWorld(point.clone()).toArray());
    for(const o of meshes){
      const mat=o.material;
      if(mat.emissive)lights.push({part,mat,base:mat.emissive.clone(),intensity:mat.emissiveIntensity});
    }
  }
  function guardianFocus(){return focus||targets.get(weakPart)?.();}
  function setCombatState(state={}){
    animation.setState(state);if(id==='dark')head.traverse(m=>{if(m.isMesh&&m.name==='guardian-eye'){m.material.emissive?.set(state.mechanics?.trueTell?'#b97bff':'#6affed');m.material.emissiveIntensity=state.mechanics?.trueTell?2:.25;}});
    weakPart=state.mechanics?.weakPart;focus=state.mechanics?.focus;
    for(const {part,mat,base,intensity} of lights){
      if(id==='dark')continue;
      const lit=part===weakPart||id==='fire'&&part.startsWith('tail-')&&state.mechanics?.banks?.includes(Math.floor(Number(part.slice(5))/3));
      if(lit)mat.emissive.set(id==='fire'?'#ff6814':'#ffc870');
      else mat.emissive.copy(base);
      mat.emissiveIntensity=lit?.94:intensity;
    }
  }
  function setArtPose(p={}){const animated=animation.headPose;head.position.copy(headBase);head.position.x+=animated.headShiftX||0;head.position.y+=animated.headShiftY||0;head.position.z+=animated.headShiftZ||0;head.position.z-=((p.headPull||0)+(animated.headPull||0))/head.parent.getWorldScale(headWorldScale).z;head.rotation.x=(p.headTilt||0)+(animated.headTilt||0);head.rotation.y=animated.headYaw||0;}
  return {root,height,guardianFocus,tailTip:i=>tailTips[i]?.(),animationState:()=>animation.state(),form:GUARDIAN_FORMS[id],setArtPose,setCombatState,mouthPosition(p){if(p)setArtPose(p);root.updateWorldMatrix(true,true);return mouth.getWorldPosition(new T.Vector3());},update(time,moving=false,reducedMotion=false,velocity=0){
    animation.update(time,moving,reducedMotion,velocity);setArtPose();
    for(const a of animated){if(a.kind==='halo')a.mesh.rotation.z=time*.2;if(a.kind==='pulse')a.mesh.scale.setScalar(1+Math.sin(time*4)*.08);}
  },dispose(){const geometries=new Set();root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [o.material].flat())materials.add(m);});for(const g of geometries)g.dispose();for(const m of materials)m.dispose();}};
}
