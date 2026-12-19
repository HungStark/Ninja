import {characterSource} from './character-assets.js';
import {sunburstMaterial} from './sunburst.js';
import * as T from 'three';
import {CHIEF_ASSET,tintChief} from './chief-style.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {characterInkMaterial,addInkOutline} from './ink-outline.js';
import {createCharacterMotion,REST_ARM_OPEN} from './character-motion.js';
import {reachResidentHand} from './resident-rig-pose.js';

const ramp=new T.DataTexture(new Uint8Array([80,80,80,255,154,154,154,255,222,222,222,255,255,255,255,255]),4,1,T.RGBAFormat);
ramp.minFilter=ramp.magFilter=T.NearestFilter;ramp.generateMipmaps=false;ramp.needsUpdate=true;
const rotation=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
export const LIEN_ID='nameless-resident-war-cemetery';
export const HA_LY_ASSET='ha-ly-lilac.glb',LIEN_ASSET='me-lien.glb';

export function attachFamilyModel(root,profile,fallback){
  const resident=profile.chief||profile.id===LIEN_ID;
  const asset=profile.chief?CHIEF_ASSET:resident?LIEN_ASSET:HA_LY_ASSET;
  const ink=characterInkMaterial(.65,'#30272b'),motion=createCharacterMotion();
  let visual=null,bones=null,rest=null,hipsY=0,scale=1,alive=true,storyPose='standing',lastTime=0,lastState=null,bonds=null;
  const apply=(bone,q)=>{if(bone)bone.quaternion.copy(rest.get(bone)).premultiply(q);};
  function arm(i,pitch,spread,flex){const side=i===0?1:-1,upper=bones.arms[i],lower=bones.elbows[i];upper.quaternion.copy(rest.get(upper)).premultiply(rotation(0,0,-side*1.55)).premultiply(rotation(pitch,0,spread));lower.quaternion.copy(rest.get(lower)).multiply(rotation(0,-side*flex,0));}
  function pose(state,time){
    if(!bones)return;
    const wounded=!resident&&storyPose!=='standing',airborne=!wounded&&state.airborne,breath=Math.sin(time*1.8)*.008,acting=root.userData.storyActing;
    visual.traverse(o=>{if(o.isBone&&rest.has(o))o.quaternion.copy(rest.get(o));});
    bones.hips.position.y=hipsY-(wounded?.68:airborne?0:state.gait.drop*bones.legLength*scale)/scale;
    apply(bones.hips,rotation(wounded?.10:airborne?-.04:state.sprintLean));
    apply(bones.spine,rotation(wounded?.16+breath:state.pitch,state.sway*.052,state.bank));apply(bones.chest,rotation((wounded?.10:0)+breath+(acting?.lean||0),state.sway*.044,state.sway*.022));
    const focus=resident?root.userData.expression:null;
    apply(bones.head,rotation((focus?.lookPitch||0)+(wounded?.13+breath:Math.sin(time*.9)*.012)+(acting?.nod||0),wounded?-.12:(focus?.lookYaw||0)+Math.sin(time*.5)*.025,wounded?-.09:0));
    for(let i=0;i<2;i++){
      const step=state.gait.legs[i],a=state.arms[i],side=i===0?1:-1;
      apply(bones.legs[i],rotation(wounded?-1.70:airborne?-.3:step.hip-state.sprintLean,0,wounded?side*.07:airborne?0:step.side));
      apply(bones.knees[i],rotation(wounded?1.48:airborne?(state.verticalSpeed>0?.48:.62):step.knee));apply(bones.feet[i],rotation(wounded?-.08:airborne?-.22:step.ankle));
      const reach=i===0?(acting?.reach||0):0;
      arm(i,wounded?-.2:airborne?-.6:a.pitch-reach,wounded?side*.1+side*REST_ARM_OPEN:airborne?side*.22:a.spread+side*(REST_ARM_OPEN+.108*(1-state.weight)),wounded?1.2:airborne?.35:a.flex+reach*.65);
    }
    if(!wounded){
      for(const wrist of bones.hands)wrist.quaternion.multiply(rotation(.82*(1-state.weight)));
      for(const f of bones.fingers)f.quaternion.multiply(rotation(0,0,(f.name.includes('_L_')?-1:1)*.1*(1-state.weight)));
    }
    for(const bone of bones.skirt){
      const front=/Front/.test(bone.name),side=/Side/.test(bone.name),i=bone.name.includes('_L_')?0:1;
      apply(bone,rotation(wounded?(front?-1.18:side?-.55:0):front?Math.min(0,state.gait.legs[i].hip)*.6:0));
    }
    if(wounded){
      root.updateMatrixWorld(true);
      for(let i=0;i<2;i++)reachResidentHand(root,bones.arms[i],bones.elbows[i],bones.hands[i],[(i===0?1:-1)*.115,1.30+breath,.44],i===0?1:-1,[(i===0?1:-1)*.85,1.25,.12]);
      for(const f of bones.fingers)f.quaternion.copy(rest.get(f)).multiply(rotation(0,(f.name.includes('_L_')?-1:1)*.45,0));
    }
    const unconscious=storyPose==='carried'||storyPose==='unconscious';
    if(unconscious){bones.hips.position.y=hipsY;apply(bones.hips,rotation(.1));apply(bones.spine,rotation(.08));apply(bones.head,rotation(.25,0,.15));for(let i=0;i<2;i++){const side=i===0?1:-1;apply(bones.legs[i],rotation(-.45,0,side*.05));apply(bones.knees[i],rotation(.85));arm(i,-.1,side*.08,1.1);}}
    if(bonds){
      bonds.visible=storyPose==='captive';
      bones.bandage.visible=wounded;
    }
    const trail=wounded?0:Math.min(1,state.speed/6)*(.84+.15*Math.sin(time*6));
    visual.traverse(o=>{const d=o.morphTargetDictionary,v=o.morphTargetInfluences;if(!d||!v)return;const blink=time%4.8;for(const [name,value]of [['Trailing',trail],['Fcl_EYE_Close',unconscious?1:blink<.16?Math.sin(blink/.16*Math.PI):wounded?.12:0],['Fcl_BRW_Sorrow',wounded?.45:0],['Fcl_MTH_Small',wounded?.12:0],['Fcl_MTH_A',acting?.mouth||0]])if(d[name]!==undefined)v[d[name]]=value;});
  }
  function update(time,moving,velocity=null,dt=1/60,locomotion={}){lastTime=time;lastState={...motion.update(time,moving,velocity,dt,locomotion.sprinting??(moving&&Math.hypot(velocity?.x||0,velocity?.z||0)>5.1),root.rotation.y,!!locomotion.airborne),airborne:!!locomotion.airborne,verticalSpeed:locomotion.verticalSpeed||0};pose(lastState,time);}
  function combatPose(attack,guard,draw=0){
    if(resident||!bones||storyPose!=='standing')return;
    const reach=attack*attack*(3-2*attack);
    bones.chest.quaternion.premultiply(rotation(.05+reach*.12-draw*.11,draw*.32-reach*.28));
    arm(0,-.42-guard*.75-draw*.33,.22+guard*.18,.65+guard*.45);
    arm(1,-.48-reach*1.05-guard*.32-draw*.45,-.22-guard*.18-draw*.55,.9-reach*.78+guard*.2+draw*.93);
  }
  const ready=typeof document==='undefined'?Promise.resolve(false):characterSource(asset).then(source=>{
    if(!alive)return false;
    visual=clone(source);visual.name=profile.chief?'village-chief-glb':resident?'me-lien-rigged-appearance':'ha-ly-rigged-appearance';
    const bounds=new T.Box3().setFromObject(visual);
    scale=2.94/visual.userData.rigHeight;
    visual.scale.setScalar(scale);visual.position.y=-bounds.min.y*scale;
    const outlines=[],palette=sunburstMaterial('Family');
    let triangles=0;
    visual.traverse(o=>{
      if(!o.isMesh)return;
      o.castShadow=o.receiveShadow=true;
      // A seated or carried head can move entirely outside the eyes' rest bounds.
      if(['Blink','Smile','Face','Hair'].includes(o.userData.name))o.frustumCulled=false;
      triangles+=o.geometry.index.count/3;
      const material=new T.MeshToonMaterial({name:o.userData.name,vertexColors:true,side:T.DoubleSide,gradientMap:ramp,toneMapped:false});
      material.userData=palette.userData;material.onBeforeCompile=palette.onBeforeCompile;
      if(profile.chief&&o.name==='Mantle')tintChief(material,profile.village);
      o.material=material;
      if(!['Blink','Smile'].includes(o.userData.name))outlines.push(o);
    });
    for(const o of outlines)addInkOutline(o,ink);
    palette.dispose();
    bones={};for(const [key,name]of Object.entries({hips:'Hips',spine:'Spine',chest:'Chest',head:'Head'}))bones[key]=visual.getObjectByName('J_Bip_C_'+name);
    for(const [key,part]of Object.entries({arms:'UpperArm',elbows:'LowerArm',hands:'Hand',legs:'UpperLeg',knees:'LowerLeg',feet:'Foot'}))bones[key]=['L','R'].map(s=>visual.getObjectByName('J_Bip_'+s+'_'+part));
    bones.legLength=bones.knees[0].position.length()+bones.feet[0].position.length();bones.fingers=[];bones.skirt=[];rest=new Map();visual.traverse(o=>{if(o.isBone){rest.set(o,o.quaternion.clone());if(/_(Index|Middle|Ring|Little)[123]$/.test(o.name))bones.fingers.push(o);if(/Skirt(Front|Side|Back)0_|CoatSkirt(Front|Back)_|CoatSkirtSide1_/.test(o.name))bones.skirt.push(o);}});hipsY=bones.hips.position.y;
    root.add(visual);fallback.visible=false;
    root.userData.characterModel={asset,ready:true,triangles};
    if(resident){update(lastTime,false,null,0);return true;}
    const bandage=new T.Mesh(new T.CylinderGeometry(.068,.069,.064,14),new T.MeshToonMaterial({color:'#c9bda2',gradientMap:ramp}));bandage.name='ha-ly-arm-bandage';bandage.visible=false;bandage.rotation.z=-Math.PI/2;bandage.position.x=.09;bones.arms[0].add(bandage);bones.bandage=bandage;
    bonds=new T.Group();bonds.name='ha-ly-wrist-bonds';root.add(bonds);
    const rope=new T.MeshToonMaterial({color:'#86724d',gradientMap:ramp});
    for(const side of [-1,1]){const loop=new T.Mesh(new T.TorusGeometry(.082,.019,5,10),rope);loop.position.set(side*.115,1.30,.44);bonds.add(loop);}
    const tie=new T.Mesh(new T.CylinderGeometry(.022,.022,.23,5),rope);tie.rotation.z=Math.PI/2;tie.position.set(0,1.30,.44);bonds.add(tie);
    root.userData.ninja={...root.userData.ninja,asset,modelReady:true,triangles};
    update(lastTime,false,null,0);return true;
  }).catch(error=>{console.warn('Could not load '+asset,error);return false;});
  return {ready,update,setStoryPose(value){storyPose=value;root.userData.storyPose=value;if(lastState)pose(lastState,lastTime);},combatPose,setCombatMode(){},syncCombatHands:()=>false,setInkViewport(w,h){ink.uniforms.viewport.value.set(w,h);},get loaded(){return !!visual;},get model(){return visual;},get bones(){return bones;},state:()=>lastState,dispose(){alive=false;for(const g of [visual,bonds]){if(!g)continue;g.removeFromParent();const gs=new Set(),ms=new Set(),skeletons=new Set();g.traverse(o=>{if(o.skeleton)skeletons.add(o.skeleton);if(o.geometry&&!o.isSkinnedMesh)gs.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);});gs.forEach(x=>x.dispose());ms.forEach(x=>x.dispose());skeletons.forEach(x=>x.dispose());}visual=null;ink.dispose();}};
}
