import * as T from 'three';
import {createEncounterCreature} from './encounter-appearance.js';
import {createGuardianPhases} from './guardian-phases.js';
import {CHARACTER_MOVE_SPEED,ENEMY_MOVE_SPEED} from './game-pace.js';

export function createNamelessGuardianAlly(scene){
 const root=new T.Group();root.name='nameless-guardian-ally';root.visible=false;scene.add(root);
 const arts=createGuardianPhases(scene),fighter={hp:1,maxHp:1},home=new T.Vector3(-3.7,0,-2);
 let model=null,standalone=null,releaseModel=null,field=null,active=false,clock=0,damage=0,targetId=null;
 return {
  reset(enabled=false,participant=null){
   releaseModel?.();releaseModel=null;field=participant;
   active=!!enabled;root.visible=active;clock=damage=0;targetId=null;home.set(-3.7,0,-2);
   root.rotation.set(0,Math.PI,0);model=null;
   if(active&&field){
    model=field.model;model.root.getWorldPosition(home);root.rotation.y=model.post.rotation.y;
    releaseModel=model.borrow(root);
   }else if(active){
    if(!standalone){standalone=createEncounterCreature('nameless');root.add(standalone.root);}model=standalone;
   }
   if(standalone)standalone.root.visible=model===standalone;
   model?.setArtPose();root.position.copy(home);
   const village=field?.model.id||'nameless';
   arts.reset(active?{village,element:village==='nameless'?'wind':village,hp:100,basicOnly:true,facing:-1}:null,fighter);
  },
  update(dt,time,actors,player,playerPosition,onHit,enabled=true,reducedMotion=false){
   if(!active)return;if(!enabled){model?.update(time,false,true);return;}
   clock+=dt;const living=actors.filter(a=>a.fighter.hp>0);if(!living.length){arts.reset();return;}
   const current=arts.state();
   let speed=0;
   if(!current.action){
    targetId=living.reduce((a,b)=>a.fighter.hp<b.fighter.hp?a:b).id;
    if(field){
     const focus=field.hostile?living[0].pos:playerPosition;
     const dx=focus[0]-home.x,dz=focus[2]-home.z,distance=Math.hypot(dx,dz);
     if(distance>9){
      const step=Math.min(distance-9,dt*(field.hostile?ENEMY_MOVE_SPEED:CHARACTER_MOVE_SPEED)),from=[home.x,home.y+1.5,home.z];
      const next=field.move(from,[home.x+dx/distance*step,from[1],home.z+dz/distance*step]);
      speed=dt>0?Math.hypot(next[0]-home.x,next[2]-home.z)/dt:0;
      home.set(next[0],field.ground(next[0],next[2],home.y),next[2]);
     }
    }else home.x=T.MathUtils.damp(home.x,T.MathUtils.clamp(playerPosition[0]-3.7,-4.3,4.3),2,dt);
   }
   const target=living.find(a=>a.id===targetId),position=target?.pos||[100,1.72,-13];
   if(field&&target&&(!current.action||current.action.stage==='charge')){
    const yaw=Math.atan2(position[0]-root.position.x,position[2]-root.position.z),delta=yaw-root.rotation.y;
    root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*12));
   }
   arts.update(dt,fighter,position,[home.x,home.y+model.height*.55,home.z],(shot,impactPosition)=>{
    if(shot.style==='guardian-slam'){
     // All actors inside the snapshotted landing area take the same impact.
     for(const actor of living)if(Math.hypot(actor.pos[0]-impactPosition[0],actor.pos[2]-impactPosition[2])<3.5)damage+=onHit(actor,12,'guardian-slam',shot,impactPosition)||0;
    }else if(target)damage+=onHit(target,shot.damage,'guardian-light',shot,impactPosition)||0;
   },{mouthPosition:p=>model.mouthPosition(p).toArray()});
   const state=arts.state(),offset=arts.offset,x=home.x+offset.x,z=home.z+offset.z;
   root.position.set(x,(field?field.ground(x,z,home.y):home.y)+offset.y,z);root.rotation.x=offset.lean;
   model.setCombatState(state);
   model.update(time,speed>.05||state.action?.type==='slam',reducedMotion,speed);
   model.setArtPose(offset);
  },
  state(){const s=arts.state();return {active,visible:root.visible,hostile:!!field?.hostile,village:field?.model.id||'nameless',actorId:model?.root.uuid||null,clock,attacks:s.attacks,damage,barriers:0,projectiles:s.action?.stage==='firing'?1:0,action:s.signature||(field?.hostile?'Đang quan sát…':'Đang bảo vệ bạn'),cast:s.action,armor:0,shieldVisible:false,cracks:s.cracks,position:root.position.toArray(),history:s.history,name:model?.form.name||'Vô Danh Thú'};},
  dispose(){releaseModel?.();arts.dispose();standalone?.dispose();root.removeFromParent();}
 };
}
