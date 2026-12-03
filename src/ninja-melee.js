import {SWORD_SWINGS} from './sword-combo.js';

export const NINJA_MELEE={startRange:1.85,reach:2.1,damage:8,rest:.85,windup:.30,height:1.2};
export const NINJA_MELEE_SPACING=1.48;

export function createNinjaMelee(){
  let action=null,cooldown=0,next=0;
  return {
    reset(){action=null;cooldown=0;next=0;},
    update(dt,{position,target,yaw,blocked=false,ready,clear,hit}){
      cooldown=Math.max(0,cooldown-dt);
      if(blocked){action=null;return false;}
      const spec=NINJA_MELEE,dx=target[0]-position[0],dz=target[2]-position[2],distance=Math.hypot(dx,dz);
      const inFront=distance<.1||(dx*Math.sin(yaw)+dz*Math.cos(yaw))/distance>=.6;
      const inHeight=Math.abs(target[1]-position[1])<=spec.height;
      if(action){
        const swing=SWORD_SWINGS[action.index],was=action.age;
        action.age+=dt;
        if(was<spec.windup&&action.age>=spec.windup&&distance<=spec.reach&&inFront&&inHeight&&clear())hit(spec.damage,action.index);
        if(action.age>=spec.windup+swing.duration-swing.contact){action=null;cooldown=spec.rest;}
        return true;
      }
      if(!ready||!inHeight||distance>spec.startRange||!clear())return false;
      if(inFront&&!cooldown){action={index:next,age:0};next=(next+1)%SWORD_SWINGS.length;}
      return true;
    },
    pose(){
      if(!action)return null;
      const swing=SWORD_SWINGS[action.index],age=action.age,spec=NINJA_MELEE;
      return {index:action.index,age:age<=spec.windup?age/spec.windup*swing.contact:swing.contact+age-spec.windup};
    }
  };
}
