import * as T from 'three';
import {createNinja} from './ninja.js';
import {HA_LY} from './village-events.js';
import {COMPANION_BASE_HP} from './companion-health.js';

import {projectIntoSpellZone} from './field-spell-zones.js';

const THROW_INTERVAL=2,SHIELD_INTERVAL=30,SHIELD_FRACTION=.10,SHIELD_DURATION=4;

export function createCampaignAlly(scene){
  const root=new T.Group();root.name='ha-ly-combat-ally';root.visible=false;scene.add(root);
  let model=null,active=false,fighter=null,onHealth=()=>{},lastHp=0,sacrificed=false,phoenixAge=4;
  const velocity={x:0,z:0};
  let side=1,throwIn=THROW_INTERVAL,shieldIn=SHIELD_INTERVAL,throws=0,shields=0;

  function follow(position,forward,ring){
    const [x,y,z]=position,length=Math.hypot(forward[0],forward[2]);
    const dx=length>.001?forward[0]/length:0,dz=length>.001?forward[2]/length:-1;
    // Stay outside the sight line, slightly behind the player's shoulder.
    const flank=s=>projectIntoSpellZone(ring,[x-dz*s*2.2-dx*.55,y-1.72,z+dx*s*2.2-dz*.55],.55);
    let point=flank(side);
    if(Math.hypot(point[0]-x,point[2]-z)<1.6){
      side=-side;
      point=flank(side);
    }
    root.position.fromArray(point);
  }
  function protect(player){
    if(!player.shieldTime){
      player.defenseElement=null;
      player.color='#ccb5ff';
    }
    player.shield=Math.max(player.shield||0,player.maxHp*SHIELD_FRACTION);
    player.shieldTime=Math.max(player.shieldTime||0,SHIELD_DURATION);
    shields++;
  }
  const phoenix=new T.Group();phoenix.name='ha-ly-phoenix-sacrifice';phoenix.visible=false;scene.add(phoenix);
  const emberGeometry=new T.OctahedronGeometry(.1),emberMaterial=new T.MeshBasicMaterial({color:'#ffc86a',transparent:true,depthWrite:false});
  for(let i=0;i<48;i++){const m=new T.Mesh(emberGeometry,emberMaterial);m.userData.index=i;phoenix.add(m);}
  const notify=()=>{if(fighter&&fighter.hp!==lastHp){lastHp=fighter.hp;onHealth(fighter.hp);}};
  const actor=()=>active&&fighter?.hp>0?{id:'ha-ly',owner:'player',untargetable:true,pos:[root.position.x,root.position.y+1.72,root.position.z],height:model?.height||3,hitboxScale:1,fighter}:null;
  return {
    reset(enabled=false,health={},changed=()=>{},position=[0,1.72,7]){sacrificed=!!health.sacrificed;phoenixAge=4;phoenix.visible=false;root.scale.setScalar(1);active=!!enabled&&!sacrificed;root.visible=active;
      side=1;throwIn=THROW_INTERVAL;shieldIn=SHIELD_INTERVAL;throws=shields=0;
      onHealth=changed;fighter=new globalThis.SealGameCore.Fighter(health.maxHp||COMPANION_BASE_HP);fighter.autoRestore=false;fighter.hp=Math.max(0,Math.min(fighter.maxHp,health.hp??fighter.maxHp));lastHp=fighter.hp;follow(position,[0,0,-1]);root.rotation.set(0,0,0);if(active&&!model){model=createNinja(HA_LY);root.add(model.root);model.setCombatMode(true);}model?.setStoryPose(fighter.hp>0?'standing':'unconscious');if(active&&fighter.hp===0){root.rotation.z=-Math.PI/2;root.position.y+=.35;}},
    update(dt,time,actors,player,position,throwAt,enabled=true,{forward,ring,focusId}={}){
      if(phoenixAge<3){phoenixAge+=dt;phoenix.visible=phoenixAge<3;emberMaterial.opacity=Math.max(0,1-phoenixAge/3);for(const m of phoenix.children){const i=m.userData.index,side=i%2?1:-1,t=i/48;m.position.set(side*(.4+t*3+phoenixAge*.5),.5+Math.sin(t*Math.PI)*2.5+phoenixAge*1.5,Math.sin(i*2.4+phoenixAge)*.6);}root.scale.setScalar(Math.max(0,1-phoenixAge*1.8));root.visible=phoenixAge<.55;}
      if(!active||!model)return;root.visible=true;fighter.tick(dt);notify();if(fighter.hp<=0){root.rotation.z=T.MathUtils.damp(root.rotation.z,-Math.PI/2,8,dt);root.position.y=T.MathUtils.damp(root.position.y,position[1]-1.72+.35,8,dt);model.setStoryPose('unconscious');model.update(time,false,null,dt);return;}

      const living=actors.filter(a=>a.fighter.hp>0);
      const distance=a=>Math.hypot(a.pos[0]-position[0],a.pos[2]-position[2]);
      const target=living.find(a=>focusId!=null&&a.id===focusId)||living.sort((a,b)=>distance(a)-distance(b))[0];
      const oldX=root.position.x,oldZ=root.position.z;
      follow(position,forward||(target?[target.pos[0]-position[0],0,target.pos[2]-position[2]]:[0,0,-1]),ring);
      if(target)root.rotation.y=Math.atan2(target.pos[0]-root.position.x,target.pos[2]-root.position.z);
      const canAct=enabled&&player.hp>0&&fighter.controlTime<=0;
      if(enabled&&player.hp>0){
        throwIn=Math.max(0,throwIn-dt);
        shieldIn=Math.max(0,shieldIn-dt);
      }
      if(canAct&&shieldIn<1e-7){
        protect(player);
        shieldIn=SHIELD_INTERVAL;
      }
      if(canAct&&target&&throwAt&&throwIn<1e-7){
        throwAt(target,actor().pos);
        throws++;
        throwIn=THROW_INTERVAL;
      }
      const release=THROW_INTERVAL-throwIn;
      const attack=canAct&&target?Math.max(0,1-throwIn/.16,throws?1-release/.24:0):0;
      const guard=shields?Math.max(0,1-(SHIELD_INTERVAL-shieldIn)/.6):0;
      const cos=Math.cos(root.rotation.y),sin=Math.sin(root.rotation.y);
      const vx=dt?(root.position.x-oldX)/dt:0,vz=dt?(root.position.z-oldZ)/dt:0;
      velocity.x=cos*vx-sin*vz;velocity.z=sin*vx+cos*vz;
      model.update(time,Math.hypot(vx,vz)>.025,velocity,dt,{sprinting:false});
      model.combatPose(attack,guard,canAct&&target&&throwIn<.16?Math.sin(Math.PI*throwIn/.16):0,true);
    },
    sacrifice(){active=false;sacrificed=true;fighter.hp=0;phoenixAge=0;phoenix.position.copy(root.position);phoenix.visible=true;model?.setStoryPose('standing');root.rotation.z=0;},
    get needsUpdate(){return active||phoenix.visible;},
    root,actor,record:notify,
    state:()=>({active,visible:root.visible,throws,shields,throwIn,shieldIn,sacrificed,phoenixVisible:phoenix.visible,hp:fighter?.hp??0,maxHp:fighter?.maxHp??COMPANION_BASE_HP,unconscious:active&&fighter?.hp===0,position:root.position.toArray()}),
    dispose(){model?.dispose();root.removeFromParent();phoenix.removeFromParent();emberGeometry.dispose();emberMaterial.dispose();}
  };
}
