import {createWindBlade} from './wind-blade.js';
import {CHIEF_ASSET,tintChief} from './chief-style.js';
import {characterSource,prepareCharacterSource,trackCharacterLoad} from './character-assets.js';
import * as T from 'three';
import {sunburstMaterial,installForge} from './sunburst.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {poses} from './poses.js';
import {createArmorWardrobe} from './hero-armor.js';
import {createArmguardModel} from './armguard-model.js';
import {createShurikenPouch,disposeShurikenPouch} from './shuriken-pouch.js';
import {INK_OUTLINES_ENABLED,characterInkMaterial,addInkOutline} from './ink-outline.js';
import {createCharacterMotion,REST_ARM_OPEN} from './character-motion.js';
import {createHeroCombatMotion} from './hero-combat-motion.js';
import {reachResidentHand} from './resident-rig-pose.js';

let heroModelPromise,leaderModelPromise,officerHeadsPromise;
function loadLeaderModel(){
  return leaderModelPromise??=new GLTFLoader().loadAsync(new URL('assets/crescent-leader.glb',document.baseURI).href).then(gltf=>prepareCharacterSource(gltf.scene));
}
async function loadCrescentModel(id){
  if(id==='crescent-leader')return cloneSkeleton(await loadLeaderModel());
  officerHeadsPromise??=new GLTFLoader().loadAsync(new URL('assets/crescent-officers.glb',document.baseURI).href);
  const [body,heads]=await Promise.all([loadLeaderModel(),officerHeadsPromise]);
  // All heads use the same joint indices and blink morph as the original rig.
  // Swap geometry on an independent clone, never on the cached leader.
  const visual=cloneSkeleton(body);
  const element=id.slice('crescent-deputy-'.length);
  visual.traverse(mesh=>{
    if(!mesh.isSkinnedMesh||!['Face','Blink','Hair'].includes(mesh.userData.name))return;
    mesh.geometry=heads.scene.getObjectByName(mesh.userData.name+'_'+element).geometry;
    mesh.boundingBox=mesh.boundingSphere=null;
    mesh.updateMorphTargets();
  });
  return visual;
}
function loadHeroModel(){return heroModelPromise??=new GLTFLoader().loadAsync(new URL('assets/hero-sunburst.glb',document.baseURI).href).then(gltf=>{installForge(gltf.scenes[1]);return prepareCharacterSource(gltf.scene);});}

export function createHero({outlineWidth=1.15,crescentModel=null,chiefVillage=null,procedural=typeof document==='undefined'}={}){
  const root=new T.Group(),body=new T.Group();root.name=chiefVillage?'chief-'+chiefVillage:crescentModel||'crimson-masked-hero';root.add(body);root.userData.proceduralCharacter=procedural;
  const ink=characterInkMaterial(outlineWidth,'#302b30');
  ink.visible=INK_OUTLINES_ENABLED&&!procedural;
  function outlineMeshes(group){
    if(!INK_OUTLINES_ENABLED)return;
    const meshes=[];group.traverse(o=>{if(o.isMesh&&!o.userData.inkOutline&&!o.userData.hasInkOutline&&!/eye|facemouth|facebrow/i.test(Array.isArray(o.material)?o.material.map(m=>m.name).join(' '):o.material?.name||''))meshes.push(o);});for(const o of meshes)addInkOutline(o,ink);}
  const mats=new Map(),M=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.86,flatShading:true}));return mats.get(c);};
  const cloth=M('#211e25'),dark=M('#14151c'),skin=M('#deb499'),hair=M('#161821'),silver=M('#8d878a'),strap=M('#30272a'),red=M('#762936');
  const boxGeo=procedural?new T.BoxGeometry(1,1,1):null,sphere=procedural?new T.SphereGeometry(1,16,10):null;
  const mesh=(g,m,p,x,y,z,sx=1,sy=1,sz=1)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=o.receiveShadow=true;p.add(o);return o;};
  const box=(p,m,x,y,z,w,h,d)=>mesh(boxGeo,m,p,x,y,z,w,h,d);
  const ball=(p,m,x,y,z,w,h,d)=>mesh(sphere,m,p,x,y,z,w,h,d);
  const tails=[],legs=[],arms=[];let head,scarf;
  if(procedural){
  // Creased strips give the torn cloth a silhouette without transparent textures.
  function ribbon(parent,rows,name,accent=true){
    const vertices=[],indices=[],geometry=new T.BufferGeometry();
    rows.forEach(([x,y,z,w],i)=>{const tip=i===rows.length-1;vertices.push(x-w/2,y+(i%2)*.025,z,x,y+(tip?.12:0),z+.025,x+w/2,y-(tip?.07:(i%2)*.018),z);});
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<2;j++){const a=i*3+j,b=a+3;indices.push(a,b,a+1,a+1,b,b+1);}
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();
    for(let i=0;i<rows.length-1;i++)geometry.addGroup(i*12,12,accent?(i%3===1?0:1):0);
    const fabrics=[cloth,red];fabrics.forEach(m=>m.side=T.DoubleSide);const o=mesh(geometry,fabrics,parent,0,0,0);o.name=name;return o;
  }
  function link(parent,mat,a,b,r=.012){const av=new T.Vector3(...a),bv=new T.Vector3(...b),delta=bv.clone().sub(av),o=mesh(new T.CylinderGeometry(r,r,1,6),mat,parent,...av.clone().add(bv).multiplyScalar(.5).toArray());o.scale.y=delta.length();o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return o;}
  function ring(parent,x,y,z,r=.05){return mesh(new T.TorusGeometry(r,.009,5,12),silver,parent,x,y,z);}
  function tassel(parent,x,y,z,length=.2){ring(parent,x,y,z,.025);mesh(new T.ConeGeometry(.037,length,6),red,parent,x,y-length*.63,z).rotation.z=Math.PI;}
  mesh(new T.CylinderGeometry(.32,.265,.91,10),cloth,body,0,1.77,0,1,1,.73);
  ball(body,dark,0,1.2,0,.30,.17,.22);
  for(const side of [-1,1]){const lapel=box(body,dark,side*.12,1.8,.215,.24,.72,.055);lapel.rotation.z=side*.35;}
  box(body,red,0,1.32,0,.66,.16,.47);
  for(let i=0;i<3;i++){const belt=box(body,strap,0,1.27+i*.055,.248,.66,.033,.035);belt.rotation.z=(i-1)*.045;}
  ring(body,-.12,1.34,.286,.065);box(body,silver,.15,1.34,.284,.085,.064,.02);tassel(body,-.24,1.24,.28,.25);
  mesh(new T.CylinderGeometry(.1,.12,.17,8),skin,body,0,2.27,0);
  head=new T.Group();head.position.set(0,2.61,0);body.add(head);head.name='hero-face';
  ball(head,skin,0,0,0,.222,.277,.207);for(const side of [-1,1])ball(head,skin,side*.216,-.015,0,.03,.056,.036);
  const mask=ball(head,dark,0,-.135,0,.226,.145,.216);mask.name='hero-face-mask';
  for(let i=0;i<3;i++){const fold=box(head,M('#343039'),0,-.075-i*.045,.217-i*.009,.26-i*.035,.009,.009);fold.rotation.z=(i%2?1:-1)*.06;}
  for(const side of [-1,1]){
    const eye=box(head,M('#e7d4cb'),side*.093,.022,.199,.105,.027,.021);eye.rotation.z=-side*.11;eye.name='hero-visible-eye';
    box(head,M('#9f4b43'),side*.084,.023,.214,.027,.03,.009);box(head,dark,side*.084,.023,.22,.012,.029,.006);
    box(head,hair,side*.095,.062,.195,.117,.017,.024).rotation.z=-side*.19;
  }
  const cap=mesh(new T.SphereGeometry(.245,14,9,0,Math.PI*2,0,Math.PI*.7),hair,head,0,.105,-.015);cap.scale.set(1,1.02,.96);
  // Curved, tapered locks replace the upright silver spikes and forehead plate.
  function lock(points,width,index){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),v=[],ix=[];
    for(let i=0;i<4;i++){const p=curve.getPoint(i/3),t=curve.getTangent(i/3),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),t),r=width*(1-i/3)+.001;
      for(let j=0;j<3;j++){const a=j*Math.PI*2/3,d=new T.Vector3(Math.cos(a)*r,0,Math.sin(a)*r*.6).applyQuaternion(q).add(p);v.push(...d.toArray());}
    }
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){const a=i*3+j,b=i*3+(j+1)%3;ix.push(a,a+3,b,b,a+3,b+3);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();const o=mesh(g,index%5===0?M('#292935'):hair,head,0,0,0);o.name='hero-black-hair';
  }
  for(let layer=0;layer<3;layer++)for(let i=0;i<12;i++){const a=i*Math.PI/6+layer*.16,r=.12+layer*.045,x=Math.sin(a),z=Math.cos(a);lock([[x*r,.26-layer*.045,z*r-.02],[x*.25,.29-layer*.065,z*.24-.025],[x*(.28+layer*.018)+.045,.2-layer*.125,z*.265-.02],[x*.32+.065,.17-layer*.14,z*.28-.03]],.055,i+layer);}
  for(let i=0;i<9;i++){const x=(i-4)*.048,tip=Math.abs(i-4)<3?.065+(i%2)*.03:-.025;lock([[x,.24,.13],[x-.035,.17,.22],[x-.055,.1,.237],[x-.065,tip,.224]],.046,i);}
  // Batch the 45 locks into two meshes while retaining their sculpted facets.
  const locks=head.children.filter(o=>o.name==='hero-black-hair'),hairGroups=new Map();
  for(const o of locks){if(!hairGroups.has(o.material))hairGroups.set(o.material,[]);hairGroups.get(o.material).push(o.geometry);head.remove(o);}
  for(const [material,geometries] of hairGroups){const o=mesh(mergeGeometries(geometries),material,head,0,0,0);o.name='hero-black-hair';o.userData.strands=geometries.length;geometries.forEach(g=>g.dispose());}
  scarf=new T.Group();scarf.name='hero-crimson-scarf';body.add(scarf);
  for(let i=0;i<3;i++){const collar=mesh(new T.TorusGeometry(.26+i*.025,.063,6,16),i===0?red:dark,scarf,0,2.27-i*.07,0);collar.rotation.set(Math.PI/2,.08*(i-1),-.14);collar.scale.y=.83;}
  ribbon(scarf,[[-.36,2.19,.05,.21],[-.54,2.1,-.12,.23],[-.69,1.85,-.23,.21],[-.84,1.58,-.2,.19],[-.93,1.38,-.29,.09],[-1.03,1.18,-.3,.003]],'hero-shoulder-tail');
  ribbon(scarf,[[.34,2.18,-.07,.22],[.52,1.98,-.21,.25],[.64,1.7,-.3,.22],[.8,1.4,-.23,.18],[.79,1.15,-.31,.09],[.88,.98,-.35,.003]],'hero-shoulder-tail');
  ring(scarf,.27,2.13,.23,.055);tassel(scarf,.27,2.065,.23,.2);
  link(body,silver,[-.26,1.31,.28],[-.37,1.04,.21],.008);link(body,silver,[-.37,1.04,.21],[-.16,1.14,.29],.008);
  for(const side of [-1,1])for(let i=0;i<2;i++){
    const pivot=new T.Group();pivot.position.set(side*(.23+i*.02),1.26,i===0?-.12:.12);body.add(pivot);tails.push(pivot);
    ribbon(pivot,[[0,0,0,.25],[side*.065,-.24,-.035,.31],[side*.14,-.52,-.09,.28],[side*.20,-.78,-.07,.2],[side*.22,-1.01,-.11,.08],[side*.3,-1.15,-.12,.003]],'hero-torn-coattail',true);
    ribbon(pivot,[[side*.08,-.13,-.018,.035],[side*.14,-.38,-.06,.045],[side*.2,-.68,-.055,.025],[side*.25,-.86,-.08,.002]],'hero-red-trim',true);
  }
  for(const side of [-1,1]){
    const pivot=new T.Group();pivot.position.set(side*.175,1.21,0);body.add(pivot);
    mesh(new T.CylinderGeometry(.145,.155,.5,9),cloth,pivot,0,-.25,0,1,1,1.12);
    const knee=new T.Group();knee.position.y=-.5;pivot.add(knee);mesh(new T.CylinderGeometry(.126,.086,.51,9),dark,knee,0,-.255,.01);
    box(knee,M('#35303a'),0,-.17,.113,.16,.28,.035);
    for(let i=0;i<4;i++)for(const s of [-1,1]){const lace=box(knee,i%2?strap:red,s*.035,-.12-i*.093,.145-i*.007,.105,.018,.012);lace.rotation.z=s*.49;}
    ring(knee,side*.075,-.08,.14,.024);tassel(knee,side*.1,-.15,.08,.16);
    const foot=new T.Group();foot.position.y=-.51;knee.add(foot);ball(foot,dark,0,-.08,.075,.12,.1,.225);box(foot,M('#343039'),0,-.148,.09,.24,.032,.4);box(foot,silver,0,-.061,.24,.13,.025,.065);
    legs.push({side,pivot,knee,foot});
    const arm=new T.Group();arm.position.set(side*.36,2.04,0);body.add(arm);const upper=mesh(new T.CylinderGeometry(.14,.17,.36,8),cloth,arm,side*.015,-.18,0);
    mesh(new T.CylinderGeometry(.115,.1,.16,8),skin,arm,side*.018,-.4,0);mesh(new T.CylinderGeometry(.171,.176,.035,8),red,arm,side*.015,-.345,0);
    const elbow=new T.Group();elbow.position.set(side*.02,-.46,0);arm.add(elbow);const lower=mesh(new T.CylinderGeometry(.115,.085,.37,8),dark,elbow,0,-.185,.01);
    box(elbow,M('#403640'),0,-.18,.1,.13,.25,.028);
    for(let i=0;i<3;i++){const lace=box(elbow,red,0,-.08-i*.095,.123,.15,.016,.012);lace.rotation.z=side*.28;}
    const hand=ball(elbow,dark,0,-.43,.035,.078,.1,.07),fingers=[];for(let i=0;i<3;i++)fingers.push(ball(elbow,skin,(i-1)*.035,-.49,.073,.018,.034,.021));
    arms.push({side,pivot:arm,upper,lower,elbow,hand,fingers});
  }
  }else{
    body.visible=false;head=new T.Group();head.name='hero-face';head.position.set(0,2.61,0);body.add(head);scarf=new T.Group();body.add(scarf);
    for(const side of [-1,1]){const pivot=new T.Group(),knee=new T.Group(),foot=new T.Group();pivot.position.set(side*.175,1.21,0);knee.position.y=-.5;foot.position.y=-.51;body.add(pivot);pivot.add(knee);knee.add(foot);legs.push({side,pivot,knee,foot});const arm=new T.Group(),elbow=new T.Group(),hand=new T.Group();arm.position.set(side*.36,2.04,0);elbow.position.set(side*.02,-.46,0);hand.position.set(0,-.43,.035);body.add(arm);arm.add(elbow);elbow.add(hand);arms.push({side,pivot:arm,upper:new T.Group(),lower:new T.Group(),elbow,hand,fingers:[]});}
  }
  let eyeOpening=1,eyeMeshes=[],clothMeshes=[],faceAnchor=null;
  function setEyeOpening(value){eyeOpening=Math.max(0,Math.min(1,value));for(const mesh of eyeMeshes)mesh.morphTargetInfluences[mesh.morphTargetDictionary.Fcl_EYE_Close]=1-eyeOpening;head.traverse(o=>{if(o.name==='hero-visible-eye')o.scale.y=Math.max(.04,eyeOpening);});}
  const gear=new T.Group();gear.name='hero-equipment';body.add(gear);let gearKey='',equipment=null,avatarPose=null,avatarOutfit=null,avatarWardrobe=null,avatarArmorAnchors=null,lastEquipmentState=null,pouch=null;
  const armorAnchor=(parent,name)=>{const g=new T.Group();g.name=name;parent.add(g);return g;};
  const pouchAnchor=armorAnchor(body,'hero-pouch-anchor');pouchAnchor.position.set(-.34,1.34,-.06);pouchAnchor.rotation.y=-Math.PI/2;
  const armorAnchors={body:gear,shoulders:arms.map(a=>armorAnchor(a.pivot,'armor-shoulder')),bracers:arms.map(a=>armorAnchor(a.elbow,'armor-bracer')),shins:legs.map(l=>armorAnchor(l.knee,'armor-shin')),hips:legs.map(l=>armorAnchor(l.pivot,'armor-hip'))};
  const wardrobe=createArmorWardrobe(armorAnchors);
  function setEquipment(state){
    lastEquipmentState=state||null;
    cloth.color.set(state?.hero?.coat||'#211e25');hair.color.set(state?.hero?.hair||'#161821');
    const armor=state?.armor||{id:'traveler',color:'#29252c',style:'wrap'},bag=state?.bag===null?null:state?.bag||{id:'pouch-30',capacity:10},armguard=state?.armguard||{id:'bare-wrists',color:'#403640'};
    avatarOutfit?.apply(state,armor);
    const key=armor.id+':'+(bag?.id||'none')+':'+armguard.id;if(key===gearKey)return;gearKey=key;equipment={armor:armor.id,bag:bag?.id||null,armguard:armguard.id,gloves:!!armguard.gloves};
    if((procedural||avatarArmorAnchors)&&pouch?.userData.item!==(bag?.id||undefined)){
      if(pouch)disposeShurikenPouch(pouch);pouch=bag?createShurikenPouch(bag):null;if(pouch)pouchAnchor.add(pouch);
    }
    if(!procedural){
      if(avatarWardrobe){avatarWardrobe.clear();root.userData.avatarArmorAppearance=armor.id==='traveler'?{region:'traveler',elite:false,triangles:0,draws:0}:avatarWardrobe.build(armor);}
      for(const socket of avatarArmorAnchors?.bracers||[]){
        if(armguard.id!=='bare-wrists')socket.add(createArmguardModel(armguard));
      }
      root.userData.armorAppearance=root.userData.avatarArmorAppearance||{region:'traveler',elite:false,triangles:0,draws:0};root.userData.equipment={...equipment};outlineMeshes(root);return;
    }
    wardrobe.clear();
    const trim=M(armor.elite?'#c4a574':'#8d878a');
    const b=(m,x,y,z,w,h,d)=>mesh(new T.BoxGeometry(w,h,d),m,gear,x,y,z);
    if(armor.id==='traveler'){
      const sash=b(red,0,1.77,.26,.095,.77,.035);sash.rotation.z=.51;
      const harness=b(strap,0,1.77,.3,.075,.8,.032);harness.rotation.z=-.48;
      b(trim,.08,1.91,.33,.075,.07,.02).rotation.z=-.48;
      root.userData.armorAppearance={region:'traveler',elite:false,triangles:0,draws:0};
    }else root.userData.armorAppearance=wardrobe.build(armor);
    if(avatarWardrobe){
      avatarWardrobe.clear();
      if(armor.id!=='traveler')root.userData.avatarArmorAppearance=avatarWardrobe.build(armor);
      else root.userData.avatarArmorAppearance={region:'traveler',elite:false,triangles:0,draws:0};
    }
    for(const anchor of armorAnchors.bracers){anchor.traverse(o=>o.geometry?.dispose());anchor.clear();anchor.add(createArmguardModel(armguard));}
    for(const arm of arms)for(const finger of arm.fingers)finger.material=armguard.gloves?dark:skin;
    root.userData.equipment={...equipment};outlineMeshes(root);
  }
  function addAvatar(){
    if(procedural||typeof document==='undefined'||document.baseURI==='about:blank')return;
    return (chiefVillage?characterSource(CHIEF_ASSET).then(cloneSkeleton):crescentModel?loadCrescentModel(crescentModel):loadHeroModel().then(cloneSkeleton)).then(visual=>{
      const suit=sunburstMaterial('Suit'),palette=sunburstMaterial('Sunburst'),skinHands=sunburstMaterial('Hands');
      visual.traverse(o=>{
        if(!o.isMesh)return;
        o.castShadow=o.receiveShadow=true;
        if(chiefVillage&&o.name==='Mantle'){
          o.material=sunburstMaterial('Mantle');tintChief(o.material,chiefVillage);return;
        }
        o.material=o.name==='Suit'?suit:o.name==='Hands'?skinHands:o.name==='Blink'?new T.MeshBasicMaterial({name:'Eyes',side:T.DoubleSide,vertexColors:true,toneMapped:false}):palette;
      });
      const faceBone=visual.getObjectByName('J_Bip_C_Head');
      if(faceBone){
        faceAnchor=new T.Object3D();visual.updateMatrixWorld(true);faceAnchor.position.copy(faceBone.worldToLocal(visual.localToWorld(new T.Vector3(0,1.635,.081))));faceBone.add(faceAnchor);
      }
      const bounds=new T.Box3().setFromObject(visual),size=bounds.getSize(new T.Vector3());
      if(!Number.isFinite(size.y)||size.y<.5)throw new Error('GLB model has no usable humanoid height');
      // Use the hero's bind height for outfits with different hairstyles.
      const scale=2.94/(visual.userData.rigHeight||size.y);visual.scale.setScalar(scale);visual.position.y=-bounds.min.y*scale;
      // Resting eye line of the Sunburst model. Breathing and attack poses stay out of the camera.
      root.userData.eyeHeight=(1.639-bounds.min.y)*scale;
      visual.name=chiefVillage?'village-chief-glb':crescentModel?crescentModel+'-glb':'hero-ninja-glb';
      const bones={hips:visual.getObjectByName('J_Bip_C_Hips'),spine:visual.getObjectByName('J_Bip_C_Spine'),chest:visual.getObjectByName('J_Bip_C_Chest'),
        arms:['J_Bip_L_UpperArm','J_Bip_R_UpperArm'].map(n=>visual.getObjectByName(n)),elbows:['J_Bip_L_LowerArm','J_Bip_R_LowerArm'].map(n=>visual.getObjectByName(n)),hands:['J_Bip_L_Hand','J_Bip_R_Hand'].map(n=>visual.getObjectByName(n)),
        legs:['J_Bip_L_UpperLeg','J_Bip_R_UpperLeg'].map(n=>visual.getObjectByName(n)),knees:['J_Bip_L_LowerLeg','J_Bip_R_LowerLeg'].map(n=>visual.getObjectByName(n)),feet:['J_Bip_L_Foot','J_Bip_R_Foot'].map(n=>visual.getObjectByName(n))};
      const bind=bone=>bone?{bone,base:bone.quaternion.clone(),position:bone.position.clone()}:null;
      avatarPose={hips:bind(bones.hips),spine:bind(bones.spine),chest:bind(bones.chest),head:bind(visual.getObjectByName('J_Bip_C_Head')),scale,legLength:(bones.knees[0]?.position.length()||.393)+(bones.feet[0]?.position.length()||.46)};
      for(const part of ['arms','elbows','hands','legs','knees','feet'])avatarPose[part]=bones[part].map(bind);
      avatarPose.fingers=['L','R'].map(side=>['Index','Middle','Ring','Little','Thumb'].map(name=>
        [1,2,3].map(j=>bind(visual.getObjectByName('J_Bip_'+side+'_'+name+j)))));
      visual.traverse(o=>{if(o.morphTargetDictionary?.Fcl_EYE_Close!==undefined)eyeMeshes.push(o);if(o.morphTargetDictionary?.MapleFlutter!==undefined)clothMeshes.push(o);});setEyeOpening(eyeOpening);
      root.add(visual);body.visible=false;root.userData.referenceAppearance=true;outlineMeshes(visual);
      if(chiefVillage||crescentModel)return true;
      // Capture the bind pose before rotating either arm. Equipment is authored
      // in standing coordinates with its local -Y pointing down the limb.
      root.updateMatrixWorld(true);
      function socket(joint,name,side=0,origin=false){
        const g=armorAnchor(root,'avatar-armor-'+name);
        if(origin)g.position.y=visual.position.y;
        else g.position.copy(root.worldToLocal(joint.getWorldPosition(new T.Vector3())));
        g.rotation.z=side*Math.PI/2;
        g.scale.setScalar(scale/1.585);
        joint.attach(g);return g;
      }
      avatarArmorAnchors={
        body:socket(bones.chest,'body',0,true),
        shoulders:[socket(bones.arms[1],'shoulder-0',-1),socket(bones.arms[0],'shoulder-1',1)],
        bracers:bones.elbows.map((b,i)=>socket(b,'bracer-'+i,i===0?1:-1)),
        shins:bones.knees.map((b,i)=>socket(b,'shin-'+i)),
        hips:bones.legs.map((b,i)=>socket(b,'hip-'+i))
      };
      if(bones.legs[1]){
        root.add(pouchAnchor);pouchAnchor.position.copy(root.worldToLocal(bones.legs[1].getWorldPosition(new T.Vector3()))).add(new T.Vector3(-.136,-.235,0));pouchAnchor.rotation.set(0,-Math.PI/2,0);pouchAnchor.scale.setScalar(.88);bones.legs[1].attach(pouchAnchor);
      }
      avatarWardrobe=createArmorWardrobe(avatarArmorAnchors);
      avatarOutfit={apply(state,armor){
        suit.userData.equipped.value=armor.id==='traveler'?0:1;
        suit.userData.dye.value.set(armor.color||'#ffffff').multiplyScalar(.32);
        skinHands.color.set(state?.armguard?.gloves?'#323448':'#ffffff');
      }};
      avatarOutfit.apply(lastEquipmentState,{id:'traveler'});
      gearKey='';setEquipment(lastEquipmentState);return true;
    }).catch(error=>{console.warn('Could not load hero GLB:',error);return false;});
  }
  setEquipment();const ready=trackCharacterLoad(root,procedural?'procedural':chiefVillage?CHIEF_ASSET:!crescentModel?'hero-sunburst.glb':crescentModel==='crescent-leader'?'crescent-leader.glb':'crescent-officers.glb',(addAvatar()||Promise.resolve(procedural)).then(loaded=>{if(loaded)update(0,false,null,0);return loaded;})),motion=createCharacterMotion();let stride=0,localX=0,localZ=0,sprintBlend=0,airborne=false,airVerticalSpeed=0;
  function setAirborne(value,verticalSpeed=0){airborne=!!value;airVerticalSpeed=verticalSpeed||0;}
  function avatarArm(i,pitch,spread,flex,clearance=0){
    const entry=avatarPose?.arms[i];if(!entry)return;
    const sign=i===0?1:-1,relaxed=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-sign*1.55);
    entry.bone.quaternion.copy(entry.base).premultiply(relaxed).premultiply(new T.Quaternion().setFromEuler(new T.Euler(pitch,0,spread+sign*clearance)));
    const elbow=avatarPose.elbows[i];
    // Forearms run along local X: Y bends the elbow, X merely twists it.
    if(elbow)elbow.bone.quaternion.copy(elbow.base).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-sign*flex));
  }
  function avatarLeg(i,hip,knee,ankle,spread=0){
    const apply=(entry,x,z)=>{if(entry)entry.bone.quaternion.copy(entry.base).premultiply(new T.Quaternion().setFromEuler(new T.Euler(x,0,z)));};
    if(!avatarPose)return;apply(avatarPose.legs[i],hip,spread);apply(avatarPose.knees[i],knee,0);apply(avatarPose.feet[i],ankle,-spread);
  }
  let carrying=false,posedFingers=false,sword=null,windBlade=null;const combatMotion=createHeroCombatMotion();
  const localGrip=new T.Vector3(),bladeDirection=new T.Vector3(),bladeUp=new T.Vector3(0,1,0);
  const wristRotation=new T.Quaternion(),parentRotation=new T.Quaternion(),jointRotation=new T.Quaternion(),jointAngles=new T.Euler();
  function poseSealHand(i,sign,weight){
    const side=i===0?1:-1,wrist=avatarPose.hands[i];
    if(wrist){
      wrist.bone.quaternion.copy(wrist.base);
      if(sign){
        // The model's straight fingers point along local X. Turn them upward and face the palms inward.
        root.getWorldQuaternion(wristRotation);
        wristRotation.multiply(jointRotation.setFromEuler(jointAngles.set(sign.r[0]*.65,side*sign.r[1],side*(Math.PI/2-sign.r[2]*.52),'YXZ')));
        wristRotation.multiply(jointRotation.setFromEuler(jointAngles.set(Math.PI,0,0)));
        wrist.bone.parent.getWorldQuaternion(parentRotation).invert();
        wrist.bone.quaternion.slerp(parentRotation.multiply(wristRotation),weight);
      }
    }
    avatarPose.fingers[i].forEach((chain,f)=>chain.forEach((joint,j)=>{
      if(!joint)return;
      joint.bone.quaternion.copy(joint.base);
      if(!sign)return;
      const bend=f===4?sign.thumb*.65:sign.curl[f]*(sign.curlJoints?.[j]??1);
      const spread=j===0&&f<4?(1.5-f)*sign.spread:0;
      joint.bone.quaternion.multiply(jointRotation.setFromEuler(jointAngles.set(0,-side*spread*weight,-side*bend*weight)));
    }));
  }
  function update(time,moving,velocity=null,dt=1/60,sprinting=false,combatOptions=null){
    const state=motion.update(time,moving,velocity,dt,sprinting,root.rotation.y,airborne);({localX,localZ,stride,sprintBlend}=state);
    const {weight,side,forward,sprintLean,gait,breath,sway,pitch,bank}=state;
    for(const mesh of clothMeshes)mesh.morphTargetInfluences[mesh.morphTargetDictionary.MapleFlutter]=(.5+.5*Math.sin(state.clothPhase))*(.28+.62*weight);
    const acting=root.userData.storyActing,kneel=acting?.kneel||0;
    const combat=combatMotion.update(dt,combatOptions||{}),combatWeight=combat?.weight||0,blend=(a,b)=>T.MathUtils.lerp(a,b,combatWeight);
    const regularAir=airborne&&!combat?.sword;
    const windPower=combatOptions?.windPower||0;
    legs.forEach((leg,i)=>{
      const step=gait.legs[i];
      leg.pivot.rotation.x=step.hip-sprintLean;
      leg.pivot.rotation.z=step.side;leg.knee.rotation.x=step.knee;
      leg.foot.rotation.x=step.ankle;leg.foot.rotation.z=-step.side;
      if(kneel){
        leg.pivot.rotation.x=T.MathUtils.lerp(leg.pivot.rotation.x,i===0?-1.28:-.48,kneel);
        leg.knee.rotation.x=T.MathUtils.lerp(leg.knee.rotation.x,i===0?1.57:1.92,kneel);
        leg.foot.rotation.x=T.MathUtils.lerp(leg.foot.rotation.x,i===0?-.29:-1.2,kneel);
      }
      // Both hands trail behind the shoulders instead of pumping beside the torso.
      arms[i].pivot.rotation.x=state.arms[i].pitch;arms[i].pivot.rotation.z=state.arms[i].spread;arms[i].elbow.rotation.x=-state.arms[i].flex;
      if(combat){const target=combat.arms[i];arms[i].pivot.rotation.x=blend(arms[i].pivot.rotation.x,target.pitch);arms[i].pivot.rotation.z=blend(arms[i].pivot.rotation.z,target.spread);arms[i].elbow.rotation.x=blend(arms[i].elbow.rotation.x,-target.flex);if(combat.legs){const step=combat.legs[i];leg.pivot.rotation.x=blend(leg.pivot.rotation.x,step.hip);leg.knee.rotation.x=blend(leg.knee.rotation.x,step.knee);leg.foot.rotation.x=blend(leg.foot.rotation.x,step.ankle);}}
    });
    if(windPower&&!combat&&!carrying&&!airborne){
      arms[1].pivot.rotation.set(-1.24,0,-.78);
      arms[1].elbow.rotation.x=-.58;
    }
    // Lean about the hips, keeping the pelvis and leg stride anchored over the feet.
    body.position.z=-Math.sin(sprintLean)*1.21;
    body.position.y=(1-Math.cos(sprintLean))*1.21-gait.drop*1.01+Math.sin(time*2)*.008*(1-weight);
    const combatLean=(combat?.lean||0)*combatWeight,combatTwist=(combat?.twist||0)*combatWeight,combatDrop=(combat?.drop||0)*combatWeight;
    const combatShift=(combat?.shift||0)*combatWeight;
    body.rotation.x=forward*weight*.045*(1-sprintBlend)+sprintLean+combatLean;body.rotation.z=-side*weight*.05;body.rotation.y=combatTwist;body.position.y-=combatDrop;
    body.position.z+=combatShift;
    scarf.rotation.y=Math.sin(time*1.6)*.018+side*weight*.045;
    tails.forEach((tail,i)=>{tail.rotation.x=-.05-weight*.12+Math.sin(time*2.1+i*1.7)*(.025+weight*.045);tail.rotation.z=Math.sin(time*1.7+i)*.025+side*weight*.06;});
    head.rotation.x=acting?.nod||0;
    if(acting&&!airborne){body.position.y-=kneel*.52;body.rotation.x+=acting.lean;arms[0].pivot.rotation.x-=acting.reach;arms[0].elbow.rotation.x-=acting.reach*.65;}
    if(carrying)arms.forEach((a,i)=>{a.pivot.rotation.x=-1.15;a.pivot.rotation.z=(i===0?-1:1)*.25;a.elbow.rotation.x=-1.35;});
    if(avatarPose){
      const rotation=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
      for(let i=0;i<2;i++){
        avatarArm(i,regularAir?-.6:arms[i].pivot.rotation.x,regularAir?(i===0?.22:-.22):arms[i].pivot.rotation.z,regularAir?.35:-arms[i].elbow.rotation.x,regularAir?0:REST_ARM_OPEN+.17*(1-weight)*(1-combatWeight));
        const step=gait.legs[i];avatarLeg(i,regularAir?-.3:legs[i].pivot.rotation.x,regularAir?(airVerticalSpeed>0?.48:.62):legs[i].knee.rotation.x,regularAir?-.22:legs[i].foot.rotation.x,airborne?0:step.side+(i===0?1:-1)*.055*(1-weight)*(1-combatWeight));
      }
      if(avatarPose.hips){
        const hips=avatarPose.hips;
        const yaw=combat?.sword?combat.hipTwist*.67*combatWeight:combatTwist*.35;
        hips.bone.quaternion.copy(hips.base).premultiply(rotation((regularAir?-.04:forward*weight*.045*(1-sprintBlend)+sprintLean+(acting?.lean||0))+combatLean,yaw,airborne?0:-side*weight*.05));
        hips.bone.position.copy(hips.position);
        hips.bone.position.y+=airborne?0:-gait.drop*avatarPose.legLength+(Math.sin(time*2)*.008*(1-weight)-combatDrop-kneel*.52)/avatarPose.scale;
        hips.bone.position.z+=combatShift/avatarPose.scale;
      }
      if(avatarPose.spine)avatarPose.spine.bone.quaternion.copy(avatarPose.spine.base).premultiply(rotation((airborne?.08:-forward*weight*.018)+combatLean*.15+pitch,combatTwist*.35+sway*.05,airborne?0:side*weight*.018+bank));
      if(avatarPose.chest)avatarPose.chest.bone.quaternion.copy(avatarPose.chest.base).premultiply(rotation((airborne?-.04:-forward*weight*.012)+combatLean*.1+breath+(combatOptions?.impact||0)*.17,combat?.sword?combat.shoulderTwist*.37*combatWeight:combatTwist*.3+sway*.043,airborne?0:side*weight*.012+sway*.022));
      if(combat?.feet&&!airborne)for(let i=0;i<2;i++){
        const upper=avatarPose.legs[i]?.bone,lower=avatarPose.knees[i]?.bone,foot=avatarPose.feet[i]?.bone;
        if(!upper||!lower||!foot)continue;
        const upperBefore=upper.quaternion.clone(),lowerBefore=lower.quaternion.clone(),footWorld=foot.getWorldQuaternion(new T.Quaternion());
        reachResidentHand(root,upper,lower,foot,combat.feet[i],i===0?1:-1,[combat.feet[i][0],.72,1.2]);
        upper.quaternion.slerpQuaternions(upperBefore,upper.quaternion.clone(),combatWeight);
        lower.quaternion.slerpQuaternions(lowerBefore,lower.quaternion.clone(),combatWeight);
        foot.quaternion.copy(foot.parent.getWorldQuaternion(parentRotation).invert().multiply(footWorld));
      }
    }
    if(avatarPose?.head)avatarPose.head.bone.quaternion.copy(avatarPose.head.base).premultiply(new T.Quaternion().setFromEuler(new T.Euler((acting?.nod||0)-pitch*.62-breath*.46,-sway*.07,-bank*.58)));
    if(carrying){root.updateMatrixWorld(true);for(let i=0;i<2;i++){const side=i===0?1:-1,arm=arms.find(a=>a.side===side),upper=avatarPose?.arms[i]?.bone||arm.pivot,lower=avatarPose?.elbows[i]?.bone||arm.elbow,hand=avatarPose?.hands[i]?.bone||arm.hand;reachResidentHand(root,upper,lower,hand,[side*.55,1.45,.7],side,[side*.85,1.4,.25]);}}
    if(!carrying&&combat?.hands&&!regularAir){
      root.updateMatrixWorld(true);
      for(let i=0;i<2;i++){
        const side=i===0?1:-1,arm=arms.find(a=>a.side===side),upper=avatarPose?.arms[i]?.bone||arm.pivot,lower=avatarPose?.elbows[i]?.bone||arm.elbow,hand=avatarPose?.hands[i]?.bone||arm.hand;
        const upperBefore=upper.quaternion.clone(),lowerBefore=lower.quaternion.clone();
        reachResidentHand(root,upper,lower,hand,combat.hands[i],side,[side*.8,1.65,.25]);
        upper.quaternion.slerpQuaternions(upperBefore,upper.quaternion.clone(),combatWeight);lower.quaternion.slerpQuaternions(lowerBefore,lower.quaternion.clone(),combatWeight);upper.updateWorldMatrix(true,true);
      }
    }
    if(combat?.sword&&!carrying){
      // Keep the swept reach and wind trail without rendering a weapon.
      if(!sword){sword=new T.Object3D();sword.name='hand-cut-axis';root.add(sword);}
      const wrist=avatarPose?.hands[1]?.bone||arms[0].hand;
      root.worldToLocal(wrist.getWorldPosition(localGrip));sword.position.copy(localGrip);
      sword.quaternion.setFromUnitVectors(bladeUp,bladeDirection.fromArray(combat.sword).normalize());
      sword.visible=true;
    }else if(sword)sword.visible=false;
    if(avatarPose){
      const sign=!carrying&&!airborne&&combat?.hands?poses[combat.pose]:null;
      if(sign||posedFingers||combat?.sword)for(let i=0;i<2;i++)poseSealHand(i,sign,combatWeight);
      // The right hand strikes with straight fingers and the thumb tucked in.
      if(combat?.sword)avatarPose.fingers[1][4].forEach(joint=>{
        if(joint)joint.bone.quaternion.multiply(jointRotation.setFromEuler(jointAngles.set(0,0,.24*combatWeight)));
      });
      if(!sign&&!combat?.sword)avatarPose.hands.forEach(wrist=>{
        if(!wrist)return;
        const roll=.82*(1-weight)*(1-combatWeight);
        wrist.bone.quaternion.copy(wrist.base).multiply(jointRotation.setFromEuler(jointAngles.set(roll,0,0)));
      });
      posedFingers=!!sign||!!combat?.sword;
      const finger=avatarPose.fingers[1][1][2]?.bone;
      if(windPower&&finger&&!windBlade)windBlade=createWindBlade(finger,false);
      windBlade?.update(time,windPower,!!sign,combatOptions?.reducedMotion);
    }
  }
  function swordBlade(){
    if(!sword?.visible)return null;
    sword.updateWorldMatrix(true,false);
    return {base:new T.Vector3(0,.16,0).applyMatrix4(sword.matrixWorld).toArray(),
      tip:new T.Vector3(0,1.32,0).applyMatrix4(sword.matrixWorld).toArray()};
  }
  function airPose(v){setAirborne(true,v);legs.forEach((l,i)=>{l.pivot.rotation.x=-.3;l.pivot.rotation.z=0;l.knee.rotation.x=(v>0?.65:.38)+(i===0?.1:0);l.foot.rotation.x=-l.pivot.rotation.x-l.knee.rotation.x;avatarLeg(i,l.pivot.rotation.x,l.knee.rotation.x,l.foot.rotation.x);});arms.forEach((a,i)=>{a.pivot.rotation.x=-.6;a.pivot.rotation.z=-a.side*.22;a.elbow.rotation.x=-.35;avatarArm(i,-.6,i===0?.22:-.22,.35);});}
  function climbPose(t){arms.forEach((a,i)=>{a.pivot.rotation.x=-2+Math.sin(t*6+i*Math.PI)*.35;a.elbow.rotation.x=-.5;avatarArm(i,a.pivot.rotation.x,0,.5);});legs.forEach((l,i)=>{l.knee.rotation.x=.4+Math.sin(t*6+i*Math.PI)*.25;avatarLeg(i,-.15,l.knee.rotation.x,-l.knee.rotation.x+.15);});body.rotation.x=-.1;}
  return {root,group:root,ready,setCarrying:value=>{carrying=!!value;root.userData.carryingCompanion=carrying;},setEyeOpening,get eyeOpening(){return eyeOpening;},facePosition(){root.updateMatrixWorld(true);return faceAnchor?faceAnchor.getWorldPosition(new T.Vector3()):root.localToWorld(new T.Vector3(0,2.64,.2));},get modelReady(){return root.userData.referenceAppearance===true;},cloth,hair,legs,arms,armorAnchors,get equippedArmorAnchors(){return avatarArmorAnchors||armorAnchors;},get pouch(){return pouch;},update,playCombatAction:(kind,style,progress)=>combatMotion.play(kind,style,progress),resetCombat:()=>combatMotion.reset(),swordBlade,combatState:()=>combatMotion.state(),airPose,setAirborne,climbPose,setEquipment,setInkViewport:(w,h)=>ink.uniforms.viewport.value.set(w,h),locomotionState:()=>({side:localX,forward:localZ,speed:Math.hypot(localX,localZ),stride,sprintBlend,arms:arms.map(a=>({shoulder:[a.pivot.rotation.x,a.pivot.rotation.z],elbow:a.elbow.rotation.x})),legs:legs.map(l=>({hip:[l.pivot.rotation.x,l.pivot.rotation.z],knee:l.knee.rotation.x,ankle:l.foot.rotation.x})),lean:[body.rotation.x,body.rotation.z]}),get equipment(){return equipment;}};
}
