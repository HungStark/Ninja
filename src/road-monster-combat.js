import {ENEMY_MOVE_SPEED} from './game-pace.js';

export function createRoadMonsterCombat(){
  let rest=.55,windup=0,charge=0,heading=[0,1],hit=false;
  function reset(){rest=.55;windup=charge=0;hit=false;}
  function update(dt,spec,{type,position,player,controlled,slow,move,impact,clear,pose}){
    if(controlled){windup=charge=0;pose(0);return false;}
    const boar=type==='boar',dx=player[0]-position[0],dz=player[2]-position[2],distance=Math.hypot(dx,dz);
    const facing=distance>.001?[dx/distance,dz/distance]:heading;
    const canHit=()=>distance<=spec.reach+.55&&Math.abs(player[1]-position[1])<3&&clear();
    if(charge>0){
      charge=Math.max(0,charge-dt);
      const step=dt*11*slow,moving=move(heading[0]*step,heading[1]*step);
      pose(-.9);
      if(!hit&&canHit()){impact(spec.damage);hit=true;}
      if(!moving||charge===0){charge=0;rest=spec.rest;}
      return moving;
    }
    if(windup>0){
      windup=Math.max(0,windup-dt);pose(windup/(boar ? .66 : .42));
      if(!windup){
        if(boar){charge=.64;hit=false;}
        else{if(canHit())impact(spec.damage);rest=spec.rest;}
      }
      return false;
    }
    rest=Math.max(0,rest-dt);pose(-Math.max(0,1-(spec.rest-rest)*5));
    if(!rest&&distance<=(boar?8:spec.reach)&&clear()){
      heading=facing;windup=boar ? .66 : .42;return false;
    }
    if(distance<=spec.reach*.85)return false;
    const step=Math.min(distance,dt*ENEMY_MOVE_SPEED*slow);
    return move(facing[0]*step,facing[1]*step);
  }
  return {reset,update,get charging(){return charge>0||windup>0;}};
}
