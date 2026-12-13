import * as T from 'three';
import {createRoadLoot} from './road-loot.js';
import {createHero} from './hero.js';
import {equipmentState} from './equipment.js';
import {createVillager} from './villager.js';
import {villagerAppearance} from './villager-appearance.js';
import {STAGES,routeBattle} from './road-stages.js';
import {createNinja} from './ninja.js';
import {encounterAppearance} from './encounter-appearance.js';
import {currentPath} from './road-progress.js';

import {SEGMENT_LENGTH as segmentLength,PLAYER_Z,ENEMY_Z,ARENA_HALF_WIDTH,roadLayout,forkOffset} from './road-layout.js';

// One continuous stretch of road. Recycle the scenery around the battle origin.
export function createRoadScene(roadVillage){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.05,165);
  const loot=createRoadLoot(scene);
  const spawn=new T.Vector3(0,0,ENEMY_Z);
  const land=new T.Group(),event=new T.Group(),light=new T.DirectionalLight(0xffe3bc,2);
  light.position.set(-9,14,5);
  const sky=new T.HemisphereLight(0xfff9ea,0xb7a18e,1.8);
  scene.add(land,event,light,sky);
  const petals=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffe2cf}),95);
  petals.frustumCulled=false;
  const shade=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x152635,transparent:true,opacity:.27,depthWrite:false}));
  shade.rotation.x=-Math.PI/2;shade.scale.set(.64,.32,1);
  const runner=createHero(),footShadow=shade.clone();
  runner.root.scale.setScalar(.86);
  scene.add(runner.root,footShadow);
  let pose=-1,poseAge=0;
  function seal(index){
    pose=index;poseAge=0;runner.playCombatAction('seal');
  }
  function dress(save){runner.setEquipment(equipmentState(save));}
  const sun=new T.Mesh(new T.SphereGeometry(4,20,12),new T.MeshBasicMaterial({color:0xfff1bf,fog:false}));
  scene.add(petals,sun);
  const geo=[new T.BoxGeometry(),new T.DodecahedronGeometry(.5),new T.CylinderGeometry(.5,.5,1,9),new T.ConeGeometry(.5,1,9)];
  const mat=new Map(),batches=new Map(),dummy=new T.Object3D(),people=new Map();
  function put(type,color,x,y,z,w,h,d,rz=0,ry=0,rx=0){
    const key=type+color;
    if(!batches.has(key))batches.set(key,{type,color,items:[]});
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();
    const matrix=dummy.matrix.clone();
    batches.get(key).items.push(matrix);
    return matrix;
  }
  function flush(){
    for(const {type,color,items} of batches.values()){
      if(!mat.has(color))mat.set(color,color.startsWith('!')?new T.MeshBasicMaterial({color:color.slice(1)}):new T.MeshStandardMaterial({color,flatShading:true}));
      const mesh=new T.InstancedMesh(geo[type],mat.get(color),items.length);
      items.forEach((m,i)=>mesh.setMatrixAt(i,m));
      land.add(mesh);
    }
    batches.clear();
  }
  const box=(...args)=>put(0,...args),rock=(...args)=>put(1,...args),log=(...args)=>put(2,...args);
  const wood='#663930',ink='#273746',red='#ad4533',gold='#e8af56',cream='#ffe8bd';
  function lamp(x,z,y){
    log(ink,x,y+.39,z,.04,.6,.04);log('!#ffac55',x,y,z,.35,.46,.35);
    for(const dy of [-.23,.23])log(red,x,y+dy,z,.28,.08,.28);
    log(gold,x,y-.36,z,.05,.18,.05);
  }
  function gate(z,w,center=0,paint=red,rise=0){
    for(const k of [-1,1]){
      const x=center+k*w;log(paint,x,2.4+rise/2,z,.38,4.8+rise,.38);log(ink,x,.32,z,.54,.66,.54);
      for(const y of [3.7,4.45])log(gold,x,y+rise,z,.43,.12,.43);
      lamp(x-k*.62,z,3.13+rise);
    }
    box(paint,center,3.84+rise,z,w*2+1.4,.22,.28);box(paint,center,4.65+rise,z,w*2+2,.32,.45);
    box(ink,center,4.91+rise,z,w*2+2.8,.21,.82);box(wood,center,4.28+rise,z,.73,1.06,.39);
    box(gold,center,4.28+rise,z+.21,.41,.41,.06,Math.PI/4);
    for(const k of [-1,1])box(ink,center+k*(w+1.74),5+rise,z,.86,.23,.82,k*.22);
  }
  let journey,stageCleared,actor,clock=0,branch=0,stage,walk=0;
  function setup(s,stop=false){
    journey=s.road;loot.show(journey.drop);
    dress(s);pose=-1;runner.resetCombat();
    stage=STAGES[s.road.n-1];stageCleared=()=>s.road.cleared.includes(stage.n);walk=stop?1:0;
    const {zone,n,kind}=stage,wet=zone>0,port=zone===2,cave=zone===3;
    petals.material.color.set([0xffd9cf,0xe5f7bb,0xffde81,0x9deaff][zone]);
    sun.position.set(-15+(n-1)%10*2,zone===3?21:15,-50);
    sun.material.color.set(zone===3?0xc4e8ff:0xfff2c9);
    const last=STAGES[n-2]?.kind==='fork'?s.road.paths[n-1]:null;
    branch=last==null?0:last?1:-1;
    const {spread,halfWidth}=roadLayout(STAGES,n);
    const width=halfWidth(0);
    event.clear();actor=null;
    for(const mesh of land.children)if(mesh.isInstancedMesh)mesh.dispose();
    land.clear();
    const time=(n-1)%30/30,night=wet&&time>.72;
    const fog=['#ffe7be','#b8e4e5','#ffcead','#6695b1'][zone];
    scene.background=new T.Color(fog);scene.fog=new T.FogExp2(fog,cave?.021:.016);
    sky.intensity=night?1.28:1.86;light.intensity=night?1.3:2.15;
    light.color.set(['#ffdab0','#fff1cd','#ffb083','#a3d7ff'][zone]);
    light.position.x=-12+time*24;
    const rand=i=>{const v=Math.sin(i*143.42+77)*5493;return v-Math.floor(v);};
    const lawn=wet?'#63968a':'#90ae60',road=port?'#a17250':cave?'#658294':wet?'#d3bd95':'#deb17c';
    box(wet?'#328a9d':lawn,0,-.65,-12,170,1,180);
    // Shear each tile to meet the next one exactly along the bend.
    function strip(color,x,y,z,w,h,depth,dx){
      const matrix=box(color,x,y,z,w,h,depth);
      matrix.elements[8]=-dx*depth;
    }
    for(let j=-segmentLength-14;j<segmentLength*2+4;j++){
      const z=PLAYER_Z-j,idx=n*segmentLength+j;
      const startWidth=halfWidth(j-.5),endWidth=halfWidth(j+.5);
      const w=(startWidth+endWidth)/2,dw=endWidth-startWidth;
      const start=spread(j-.5),end=spread(j+.5);
      const offset=(start+end)/2,split=offset>0,dx=end-start;
      for(const k of split?[-1,1]:[1]){
        const center=k*offset;
        const surface=port&&j%2?'#906344':road;
        const depth=port?.98:1.01;
        // On the widening section, follow both rails with overlapping half planks.
        if(dw===0)strip(surface,center,-.11,z,w*2,.2,depth,k*dx);
        else{
          const reach=Math.max(startWidth,endWidth);
          for(const sign of [-1,1])strip(surface,center+sign*(w-reach/2),-.11,z,reach,.2,depth,k*dx+sign*dw);
        }
        for(const sign of [-1,1]){
          if(split&&k!==sign&&offset<=w)continue;
          const x=sign*w+center;
          if(port||cave){
            const slope=k*dx+sign*dw;
            strip(ink,x,.03,z,.21,.22,1.02,slope);
            if(j%3===0){box(wood,x,.49,z,.2,1,.2);box(gold,x,1,z,.24,.09,.24);}
            strip(wood,x,.77,z,.1,.12,1.02,slope);
          }else{
            rock(lawn,x+sign*.72,-.24,z,2.3,.72,1.65);
            for(let b=0;b<5;b++)put(3,b%2?'#587b47':'#a7bf62',x+sign*rand(idx+b),.15,z+rand(idx-b),.14,.25+rand(idx+b)*.55,.14,(rand(idx+b)-.5)*.85);
            if(j%2)rock(j%3?'#fff4b3':'#fa9c84',x,.32,z,.17,.14,.17);
          }
        }
        if(!port)for(let i=0;i<4;i++)rock(cave?'#8ba5aa':'#edcb9f',center+(rand(idx+i)-.5)*w*1.84,-.012,z+rand(idx-i),.1+rand(idx)*.4,.04,.14);
      }
      if(wet)for(const k of [-1,1])box('!#8ecfce',k*(4+rand(idx*k)*15),-.14,z,.45+rand(idx)*2,.012,.09);
    }
    for(const k of [-1,1])for(let j=-segmentLength/6-2;j<=segmentLength*2/6;j++){
      const i=(n*segmentLength/6+j)*k,d=1+j*6,z=PLAYER_Z-d;
      const edge=Math.max(...[-3,0,3].map(delta=>spread(d+delta)+halfWidth(d+delta))),x=k*(edge+3+rand(i)*4);
      const h=4+rand(i+2)*6;
      rock(cave?'#304b63':'#588186',k*(edge+16+rand(i)*16),0,z,17,h*(cave?5:2.3),19);
      if(cave){
        rock('#36586d',x+k*6,1,z,11,h*2.8,10);
        if(j%3===0)for(let a=0;a<7;a++)box(a%2?'#7ecccc':'#aff1eb',x+k*2,h*.54,z+a*.36,.5,h*1.3,.45,-k*.17);
        for(let b=0;b<4;b++)rock('#9ce1dc',x-k*1.4,.25,z+b*.55,2,1,1.4);
      }else if(port||!wet&&j%3===0){
        const houseX=k*(edge+4.25+rand(i)*.9);
        roadVillage.house(land,houseX,z,port,rand(i+7));
        if(port){
          // A continuous quay follows the outside of each bend. Leave the
          // main bridge clear, including where it widens into the arena.
          for(let p=0;p<12;p++){
            const dz=p*.5-2.75;
            const inner=spread(d-dz)+halfWidth(d-dz)+.38;
            const outer=Math.abs(houseX)+3;
            box(p%2?'#925736':'#a86a43',k*(inner+outer)/2,-.12,z+dz,outer-inner,.15,.485);
          }
          const post=k*(spread(d+1.85)+halfWidth(d+1.85)+.72);
          log(wood,post,.055,z-1.85,.31,.64,.31);
          log(ink,post,.28,z-1.85,.325,.075,.325);
        }
      }else{
        rock(lawn,x,-.51,z,7,1.6,7);
        roadVillage.tree(land,x,z,4.1+h*.37,wet,i);
        rock('#607871',x-k*2,.3,z-1.2,2,1.4,1.6);
      }
      if(j%2===0){
        const a=k*(spread(d)+halfWidth(d)+.76);
        log(wood,a,1.49,z,.14,3.2,.14);box(wood,a-k*.38,2.92,z,1.12,.12,.14);
        lamp(a-k*.73,z,2.31);
      }
    }
    for(let j=0;j<15;j++)rock(cave?'#36586d':'#638494',(j-7)*9,-1,-75+rand(j)*7,24,20+rand(j)*47,19);
    for(let i=-1;i<=1;i++){
      const stop=STAGES[n-1+i];
      if(!stop)continue;
      const start=i*segmentLength;
      if(stop.kind!=='fork'){
        // The torii frames the far end of the clearing, behind the opponent.
        const d=start+(stop.kind==='fight'?30:15);
        gate(PLAYER_Z-d,halfWidth(d)+.45,0,red,1.95);
        continue;
      }
      for(const k of [-1,1]){
        const paint=k<0?'#377258':red;
        gate(PLAYER_Z-start-15,3.3,k*forkOffset(15),paint,1.95);
        for(const d of [8,12,18,22]){
          const x=k*(forkOffset(d)-halfWidth(start+d)-.6),z=PLAYER_Z-start-d;
          log(wood,x,1.25,z,.14,2.7,.14);
          box(paint,x,2.55,z,1.06,.13,.18);
          lamp(x+k*.36,z,1.92);
        }
      }
      // Keep the island, its trees and the inner rails inside the split.
      for(let d=8;d<=22;d+=2){
        const z=PLAYER_Z-start-d,r=Math.min(5,forkOffset(d)-halfWidth(start+d)-.7);
        if(!wet)rock(lawn,0,-.52,z,2*r,2.1,5);
        const ridgeHeight=r*(cave?.9+rand(d):.52+rand(d)*.23);
        rock(cave?'#36586d':'#56716a',0,.14,z,1.7*r,ridgeHeight,4);
        if(!cave&&(d===12||d===18)){
          roadVillage.tree(land,0,z,4.4+rand(d)*1.15,wet,stop.n*81+d,ridgeHeight*.43);
        }
      }
      const z=PLAYER_Z-start-6;
      if(wet)rock(cave?'#36586d':'#56716a',0,-.1,z,2.2,1.1,2.3);
      if(port||cave){
        box(wood,0,.43,z+1.75,.32,1.12,.32);
        box(gold,0,1,z+1.75,.37,.1,.37);
      }
      log(wood,0,1.1,z,.16,2.4,.16);
      for(const k of [-1,1]){
        const y=1.82-k*.24;
        box(k===1?red:'#377258',k*.54,y,z,1.47,.37,.17);
        box(cream,k*.73,y,z+.095,.56,.055,.025);
        for(const side of [-1,1])box(cream,k*.95,y+side*.075,z+.1,.26,.055,.026,-side*k*.65);
      }
    }
    if(stage.shop||stage.clinic){
      const x=width+.72;
      box(wood,x,1,1,.12,2.6,.12);box(wood,x,2.28,1,1.4,.09,.11);
      box(stage.clinic?cream:red,x,1.48,1,1.14,1.55,.1);
      if(stage.clinic){box(red,x,1.48,1.06,.73,.24,.06);box(red,x,1.48,1.06,.24,.73,.06);}
      else log(gold,x,1.48,1.09,.66,.11,.66,0,0,Math.PI/2);
    }
    if(kind==='chest'){
      box(wood,0,.46,3,1.65,.96,1);box(gold,0,.61,3,1.69,.09,1.04);
      for(const x of [-.62,.62])box(gold,x,.47,3,.11,1,1.03);
      box(gold,0,.58,3.55,.24,.28,.06);
    }
    if(kind==='seal'){
      rock(ink,0,.12,2,2,1,2);
      rock('!#76ffff',0,1.58,2,.67,1.46,.67);
    }
    flush();
    if(stage.actor||kind==='fight'){
      const foe=kind==='fight'?encounterAppearance(routeBattle(stage,currentPath(s))):null;
      const role=stage.actor||stage.rank,key=foe?foe.id+(foe.faction||''):stage.village+role;
      if(!people.has(key)){
        const profile=villagerAppearance(stage.village,{kind:['chief','boss'].includes(role)?'chief':'lore',id:'road-'+role});
        if(['mother','nurse'].includes(role))Object.assign(profile,{female:true,hairStyle:'bun',job:'healer'});
        people.set(key,foe?createNinja(foe):createVillager(profile));
      }
      actor=people.get(key);event.add(actor.root);actor.root.position.set(0,0,foe?spawn.z:2.6);
      actor.root.scale.setScalar(foe?1:.83);
      shade.position.set(0,.014,actor.root.position.z);event.add(shade);
    }
    update(0,walk,false);
  }
  function update(dt,progress,reduced,pickup=0){
    loot.update(dt,reduced);
    walk=progress;clock+=dt;poseAge+=dt;
    if(poseAge>.55)pose=-1;
    const d=segmentLength*walk;
    let z=PLAYER_Z+segmentLength-d,x=branch*forkOffset(d);
    let slope=branch*(forkOffset(d+.05)-forkOffset(d-.05))/.1;
    const {drop,trail}=journey;
    if(drop){
      x=T.MathUtils.lerp(drop.startX,drop.x,pickup);
      z=T.MathUtils.lerp(drop.startZ,drop.z,pickup);
      slope=(drop.x-drop.startX)/Math.max(1,drop.startZ-drop.z);
    }else if(trail?.n===stage.n){
      x=trail.x;z=trail.z;
    }else if(trail?.n===stage.n-1){
      // Continue from the pickup, keeping inside the narrowing road.
      const start=PLAYER_Z-trail.z;
      const back=t=>trail.x*(1-T.MathUtils.smoothstep(t,start,segmentLength));
      x=back(d);slope=(back(d+.05)-back(d-.05))/.1;
    }
    const vx=dt>0?(x-runner.root.position.x)/dt:0;
    const vz=dt>0?(z-runner.root.position.z)/dt:0;
    runner.root.position.set(x,0,z);
    runner.root.rotation.y=Math.atan2(slope,-1);
    footShadow.position.set(x,.006,z);
    footShadow.rotation.z=runner.root.rotation.y;
    runner.update(clock,Math.hypot(vx,vz)>.01,{x:vx,z:vz},dt,true,{pose,reducedMotion:reduced});
    camera.aspect=innerWidth/innerHeight;
    runner.setInkViewport(innerWidth,innerHeight);
    const stop=T.MathUtils.smoothstep(walk,.82,1);
    const junction=stage.kind==='fork'?stop:branch?1-T.MathUtils.smoothstep(walk,0,.35):0;
    // Frame both exits on narrow phones, then ease back to the chase view.
    camera.zoom=T.MathUtils.lerp(1,T.MathUtils.clamp(camera.aspect*1.12,.46,1),junction);
    const side=stage.kind==='fork'?0:stop*Math.min(1.85,camera.aspect*1.85);
    const behind=drop?T.MathUtils.clamp(slope*5,-4,4)*(1-T.MathUtils.smoothstep(pickup,.65,1)):
      branch*(forkOffset(d)-forkOffset(d-4.5));
    const lift=junction*(1.6+Math.max(0,1-camera.aspect)*5);
    // Keep the chase camera out of trees and walls at the edges of the arena.
    const limit=ARENA_HALF_WIDTH-2;
    const cameraX=drop||trail?T.MathUtils.clamp(x-behind+side,-limit,limit):x-behind+side;
    camera.position.set(cameraX,5.15-(stage.kind==='fork'?0:stop*.9)+lift,z+6.5+lift*.55);
    let lookX=x+T.MathUtils.clamp(slope*1.4,-camera.aspect*2,camera.aspect*2)+side*.48;
    if(drop){
      const heroAngle=Math.atan2(x-cameraX,camera.position.z-z);
      const itemAngle=Math.atan2(drop.x-cameraX,camera.position.z-drop.z);
      const angle=(heroAngle+itemAngle)/2;
      const atItem=T.MathUtils.smoothstep(pickup,.78,1);
      lookX=T.MathUtils.lerp(cameraX+Math.tan(angle)*(camera.position.z-z+1.72),x+side*.48,atItem);
      const halfFov=Math.abs(itemAngle-heroAngle)/2+.16;
      camera.zoom=Math.min(1,camera.aspect*Math.tan(T.MathUtils.degToRad(camera.fov/2))/Math.tan(halfFov));
    }
    camera.updateProjectionMatrix();
    camera.lookAt(lookX,1.4+(stage.kind==='fork'?0:stop*.10)-junction*1.05,z-1.72-junction*1.55);
    actor?.update(clock,false,null,dt);
    const breeze=reduced?0:clock;
    for(let i=0;i<petals.count;i++){
      const x=Math.sin(i*5.89)*10+Math.cos(breeze+i)*.72;
      const y=8-((i*4.178+breeze*(stage.zone===3?.98:.38))%8);
      dummy.position.set(x,y,z+8-i*41/petals.count);
      dummy.rotation.set(i+breeze,2*i+breeze*.7,i+.4*breeze);
      dummy.scale.set(.048,.019,.014);dummy.updateMatrix();petals.setMatrixAt(i,dummy.matrix);
    }
    petals.instanceMatrix.needsUpdate=true;
  }
  function setBattle(value){
    runner.root.visible=footShadow.visible=!value;
    event.visible=!value&&!(stage.kind==='fight'&&stageCleared());
  }
  return {scene,camera,spawn,loot,setup,update,setBattle,dress,seal,runner};

}
