import * as T from 'three';
import {insidePlot} from './village-zoning.js';
import {ENEMY_MOVE_SPEED} from './game-pace.js';
import {beginPursuitReturn,createFieldPath,createFieldPursuit,engagePursuit,healRetreatingEnemy,resetPursuit,updatePursuit} from './field-pursuit.js';

export const GUARD_ALERT_RADIUS=10,GUARD_RUN_SPEED=ENEMY_MOVE_SPEED;
export function createGuardAmbush({entry,char,land,physics,heightAt,blocked,findPath,smoke,hasSight=()=>true,constrainMovement=(_from,to)=>to,movementSpeed=()=>1}){
  const standing=entry.occupation&&!entry.disguise||['guardian','gate','jailer','patrol'].includes(entry.guardRole),home={x:entry.x,y:entry.y,z:entry.z},disguise=new T.Group();disguise.name='guard-disguise-'+entry.disguise;disguise.position.set(home.x,home.y,home.z);land.add(disguise);entry.revealed=standing;char.root.visible=standing;disguise.visible=!standing;
  const mesh=(geometry,color,x,y,z)=>{const object=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:1,flatShading:true}));object.position.set(x,y,z);object.castShadow=true;object.receiveShadow=true;disguise.add(object);return object;};
  if(standing){/* Gate and guardian sentries stand openly at their posts. */}
  else if(entry.disguise==='stump'){
    const trunk=mesh(new T.CylinderGeometry(.46,.66,1.05,7),'#62503c',0,.52,0);trunk.rotation.z=.08;mesh(new T.CylinderGeometry(.4,.4,.055,7),'#a18b60',.04,1.075,0);for(let i=0;i<4;i++){const a=i*Math.PI/2,root=mesh(new T.ConeGeometry(.22,.8,5),'#62503c',Math.sin(a)*.47,.18,Math.cos(a)*.47);root.rotation.z=Math.sin(a)*.9;root.rotation.x=Math.cos(a)*.9;}
  }else if(entry.disguise==='bush'){
    for(let i=0;i<5;i++){const a=i*2.4,m=mesh(new T.IcosahedronGeometry(.53+i%2*.14,0),'#586a46',Math.sin(a)*.42,.42+i%3*.15,Math.cos(a)*.38);m.scale.y=.86;}
  }else{const rock=mesh(new T.DodecahedronGeometry(.78,0),'#777768',0,.55,0);rock.scale.set(1.05,.78,.9);rock.rotation.set(.12,.7,.08);}
  disguise.userData.noCollision=true;
  // Deactivate this collider on reveal; keep the spatial index intact.
  const solid=standing?null:physics.addBox({name:'guard-disguise',x:home.x,z:home.z,w:1.05,d:1.05,bottom:home.y,top:home.y+1.05,stepable:false});
  const storyPost=entry.guardRole==='guardian'||entry.guardRole==='jailer'&&entry.village==='fire';
  const pursuit=storyPost?null:createFieldPursuit(home,GUARD_ALERT_RADIUS);
  const route=createFieldPath();
  let phase=standing?'guarding':'hidden',age=0,moving=false,velocity={x:0,z:0};
  function reset(){
    phase=standing?'guarding':'hidden';age=0;route.clear();moving=false;velocity={x:0,z:0};
    if(pursuit)resetPursuit(pursuit);
    Object.assign(entry,home,{revealed:standing});char.root.position.set(home.x,home.y,home.z);
    char.root.rotation.y=Math.atan2(-home.x,-home.z);char.root.visible=standing;disguise.visible=!standing;
    if(solid){solid.bottom=home.y;solid.top=home.y+1.05;}
  }
  function reveal(){if(phase!=='hidden')return false;phase='revealing';age=0;entry.revealed=true;smoke.burst([home.x,home.y,home.z]);return true;}
  function go(dt,target,speed){
    const p=char.root.position,from=p.toArray();
    const next=route.next(dt,[p.x,p.z],target,findPath,blocked,speed*movementSpeed(from));
    if(!next)return;
    const [x,,z]=constrainMovement(from,[next[0],p.y,next[1]]),y=heightAt(x,z);
    if(blocked(x,z)||Math.abs(y-p.y)>.8){route.retry();return;}
    const dx=x-p.x,dz=z-p.z;
    moving=Math.hypot(dx,dz)>.001;
    if(moving){velocity={x:dx/dt,z:dz/dt};char.root.rotation.y=Math.atan2(dx,dz);p.set(x,y,z);Object.assign(entry,{x,y,z});}
  }
  function returnHome(position,fighter){
    if(!pursuit)return;
    if(position&&!blocked(position.x,position.z)){
      char.root.position.copy(position);
      char.root.position.y=heightAt(position.x,position.z);
      Object.assign(entry,{x:char.root.position.x,y:char.root.position.y,z:char.root.position.z});
    }
    beginPursuitReturn(pursuit,fighter);
    phase='returning';route.clear();
  }
  function update(dt,{hero,enabled=true,riding=false,surface=null}){
    moving=false;velocity={x:0,z:0};if(!pursuit||riding||surface||phase==='withdrawn')return false;
    healRetreatingEnemy(pursuit,dt);
    const p=char.root.position,d=Math.hypot(p.x-hero.x,p.z-hero.z,p.y-hero.y);let revealed=false;
    if(pursuit.returning){
      if(Math.hypot(p.x-home.x,p.z-home.z)<.4)reset();
      else go(dt,pursuit.home,GUARD_RUN_SPEED*.65);
      return false;
    }
    if(!enabled)return false;
    if(phase!=='revealing')age+=dt;
    const insideCourt=!entry.courtBounds||insidePlot(entry.courtBounds,hero.x,hero.z,-1);
    const sees=insideCourt&&(pursuit.active||d<=GUARD_ALERT_RADIUS)&&hasSight(p,hero),sight=d<=GUARD_ALERT_RADIUS&&sees;
    if(sight&&!pursuit.active&&(phase==='guarding'||phase==='hidden')){
      engagePursuit(pursuit);
      if(phase==='hidden')revealed=reveal();
      else{phase='chasing';route.clear();}
    }
    if(phase==='revealing'){age+=dt;if(age>=.14){disguise.visible=false;char.root.visible=true;solid.top=-1000;solid.bottom=-1001;}if(age<.6)return revealed;phase='chasing';}
    if(pursuit.active){
      if(!updatePursuit(pursuit,dt,p,hero,sees)){returnHome();return revealed;}
      if(d<4.5&&sight){phase='caught';return revealed;}
      phase='chasing';go(dt,[hero.x,hero.z],GUARD_RUN_SPEED);
    }else if(entry.guardRole==='patrol'&&d<29){
      go(dt,[home.x+Math.sin(age*.32)*2.8,home.z+Math.cos(age*.32)*2.8],1.7);
    }
    return revealed;
  }
  return {entry,char,disguise,update,reveal,reset,pursuit,returnHome,dispose(){if(solid)physics.removeBox(solid);},dismiss(){phase='withdrawn';route.clear();moving=false;},caught:()=>phase==='caught',animate(time,dt,animate=true){if(animate&&char.root.visible)char.update(time,moving,velocity,dt);},state:()=>({...entry,phase,home:{...home},patience:pursuit&&{...pursuit},ninjaVisible:char.root.visible,disguiseVisible:disguise.visible,moving,alertRadius:GUARD_ALERT_RADIUS,runSpeed:GUARD_RUN_SPEED})};
}
