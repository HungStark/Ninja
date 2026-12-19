import {characterSource} from './character-assets.js';
import * as T from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {characterInkMaterial,addInkOutline} from './ink-outline.js';
import {createCharacterMotion,REST_ARM_OPEN} from './character-motion.js';
import {reachResidentHand} from './resident-rig-pose.js';
import {applyVillageNinjaStyle} from './village-ninja-style.js';

const rotation=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));

export function attachVillageNinja(root,profile,fallback){
  const ink=characterInkMaterial(.8,'#302b30'),motion=createCharacterMotion();
  let visual=null,bones=null,rest=null,hipsY=0,scale=1,alive=true,combat=false,lastState=null,lastTime=0;
  const boneNames={hips:'J_Bip_C_Hips',spine:'J_Bip_C_Spine',chest:'J_Bip_C_Chest',head:'J_Bip_C_Head'};
  const handsVisible=()=>{if(visual)visual.traverse(o=>{
    if(!o.isMesh||o.userData.inkOutline)return;
    if(o.name.startsWith('NinjaNativeHand_'))o.visible=!combat;
  });};
  const apply=(bone,q)=>{if(bone)bone.quaternion.copy(rest.get(bone)).premultiply(q);};
  function arm(i,pitch,spread,flex,clearance=0){
    const side=i===0?1:-1,upper=bones.arms[i],lower=bones.elbows[i];
    if(upper)upper.quaternion.copy(rest.get(upper)).premultiply(rotation(0,0,-side*1.55)).premultiply(rotation(pitch,0,spread+side*clearance));
    if(lower)lower.quaternion.copy(rest.get(lower)).multiply(rotation(0,-side*flex,0));
  }
  function pose(state,time){
    if(!bones)return;
    const {weight,forward,side,sprintLean,sprintBlend,gait}=state;
    const acting=root.userData.storyActing;
    for(let i=0;i<2;i++){
      const step=gait.legs[i],a=state.arms[i],reach=i===0?(acting?.reach||0):0;arm(i,a.pitch-reach,a.spread,a.flex+reach*.65,REST_ARM_OPEN);
      apply(bones.legs[i],rotation(step.hip-sprintLean,0,step.side));apply(bones.knees[i],rotation(step.knee));apply(bones.feet[i],rotation(step.ankle,0,-step.side));
    }
    apply(bones.hips,rotation(forward*weight*.045*(1-sprintBlend)+sprintLean,0,-side*weight*.05));
    bones.hips.position.y=hipsY-gait.drop*bones.legLength+Math.sin(time*2)*.008*(1-weight)/scale;
    apply(bones.spine,rotation(-forward*weight*.018+state.pitch,state.sway*.052,side*weight*.018+state.bank));apply(bones.chest,rotation(-forward*weight*.012+(acting?.lean||0)+state.breath,state.sway*.04,side*weight*.012+state.sway*.02));
    apply(bones.head,rotation(-state.pitch*.6+Math.sin(time*.9+profile.variant)*.012+(acting?.nod||0),Math.sin(time*.5+profile.variant)*.025));
    const blink=((time+profile.variant*.61)%4.6+4.6)%4.6;
    visual.traverse(o=>{if(o.morphTargetDictionary&&o.morphTargetInfluences){const index=o.morphTargetDictionary.Fcl_EYE_Close;if(index!==undefined)o.morphTargetInfluences[index]=blink<.15?Math.sin(blink/.15*Math.PI):0;}});
  }
  function update(time,moving,velocity=null,dt=1/60){
    const speed=velocity?Math.hypot(velocity.x,velocity.z):4.6;
    lastState=motion.update(time,moving,velocity,dt,moving&&speed>5.1,root.rotation.y);lastTime=time;pose(lastState,time);
  }
  const ready=typeof document==='undefined'?Promise.resolve(false):characterSource('village-ninja.glb').then(source=>{
    if(!alive)return false;
    visual=clone(source);applyVillageNinjaStyle(visual,profile);visual.name='village-ninja-glb';
    scale=2.94/visual.userData.rigHeight;visual.scale.setScalar(scale);root.add(visual);fallback.visible=false;
    bones={};for(const [key,name]of Object.entries(boneNames))bones[key]=visual.getObjectByName(name);
    for(const [key,part]of Object.entries({arms:'UpperArm',elbows:'LowerArm',hands:'Hand',legs:'UpperLeg',knees:'LowerLeg',feet:'Foot'}))bones[key]=['L','R'].map(s=>visual.getObjectByName('J_Bip_'+s+'_'+part));
    bones.legLength=bones.knees[0].position.length()+bones.feet[0].position.length();
    rest=new Map();visual.traverse(o=>{if(o.isBone)rest.set(o,o.quaternion.clone());});hipsY=bones.hips.position.y;
    const surfaces=[];visual.traverse(o=>{if(o.isMesh&&!/blink|badge/i.test(o.material?.name||''))surfaces.push(o);});for(const mesh of surfaces)addInkOutline(mesh,ink);
    handsVisible();root.userData.ninja={...root.userData.ninja,asset:'village-ninja.glb',modelReady:true,...visual.userData.villageStyle};
    if(!lastState)lastState=motion.update(0,false,null,0,false,root.rotation.y);pose(lastState,lastTime);
    return true;
  }).catch(error=>{console.warn('Could not load village ninja GLB:',error);return false;});
  function combatPose(attack,block,bounce,upperOnly=false){
    if(!bones)return;
    for(let i=0;i<2;i++){
      arm(i,i===1?-.75-attack*.95-block*.45:-.85-block*.7,(i===0?-1:1)*(.22+block*.2),i===1?.8-attack*.7+block*.25:1.05+block*.25);
    }
    if(upperOnly)return;
    apply(bones.hips,rotation(.12+attack*.16-block*.12,-attack*.28));bones.hips.position.y=hipsY+(-.10+Math.abs(bounce)*.35)/scale;
    for(let i=0;i<2;i++){
      apply(bones.legs[i],rotation(i===0?-.22-attack*.2:.25+attack*.18,0,i===0?.11:-.11));apply(bones.knees[i],rotation(.25+attack*.2));
    }
  }
  const previousArm=new T.Quaternion(),previousElbow=new T.Quaternion();
  function spellPose(pose){
    if(!pose||!bones)return;
    const w=pose.weight;
    for(let i=0;i<2;i++){
      const a=pose.arms[i];
      previousArm.copy(bones.arms[i].quaternion);
      previousElbow.copy(bones.elbows[i].quaternion);
      arm(i,a.pitch,a.spread,a.flex);
      bones.arms[i].quaternion.slerp(previousArm,1-w);
      bones.elbows[i].quaternion.slerp(previousElbow,1-w);
      bones.legs[i].quaternion.premultiply(rotation(-pose.drop*w*1.4));
      bones.knees[i].quaternion.premultiply(rotation(pose.drop*w*2.8));
    }
    bones.hips.position.y-=pose.drop*w/scale;
    bones.hips.quaternion.premultiply(rotation(pose.lean*w*.7,pose.twist*w*.35));
    bones.chest.quaternion.premultiply(rotation(pose.lean*w*.3,pose.twist*w*.65));
  }
  function swordPose(frame,weight){
    if(!bones)return null;
    const [,lean,drop]=frame.body;
    apply(bones.hips,rotation(lean*.44*weight,frame.hip*.53*weight));bones.hips.position.y=hipsY-drop*weight/scale;
    apply(bones.chest,rotation(lean*.17*weight,frame.shoulder*.55*weight));
    for(let i=0;i<2;i++){
      const lead=i===1,hip=(lead?-.24:.19)*weight,knee=(lead?.32:.22)*weight;
      apply(bones.legs[i],rotation(hip,0,(lead?-.09:.09)*weight));apply(bones.knees[i],rotation(knee));apply(bones.feet[i],rotation(-hip-knee));
    }
    const hand=bones.hands[1],wrist=root.worldToLocal(hand.getWorldPosition(new T.Vector3()));
    const grip=wrist.lerp(new T.Vector3(...frame.grip),weight);
    reachResidentHand(root,bones.arms[1],bones.elbows[1],hand,grip.toArray(),-1,[-.86,1.62,.14]);
    return root.worldToLocal(hand.getWorldPosition(wrist));
  }
  function syncCombatHands(sealHands){
    if(!bones)return false;handsVisible();
    for(let i=0;i<2;i++){
      const target=root.worldToLocal(sealHands[i].wristAnchor.getWorldPosition(new T.Vector3()));
      const side=i===0?1:-1;
      reachResidentHand(root,bones.arms[i],bones.elbows[i],bones.hands[i],target.toArray(),side,[side*1.25,2.30,.10]);
    }
    return true;
  }
  return {ready,update,combatPose,spellPose,swordPose,syncCombatHands,setCombatMode(value){combat=value;handsVisible();},setInkViewport(w,h){ink.uniforms.viewport.value.set(w,h);},get loaded(){return !!visual;},get model(){return visual;},get bones(){return bones;},state:()=>lastState,dispose(){alive=false;if(!visual){ink.dispose();return;}visual.removeFromParent();const gs=new Set(),ms=new Set(),skeletons=new Set();visual.traverse(o=>{if(o.skeleton)skeletons.add(o.skeleton);if(o.userData.privateGeometry)gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[])ms.add(m);});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());skeletons.forEach(s=>s.dispose());visual=null;ink.dispose();}};
}
