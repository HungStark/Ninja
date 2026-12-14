import {CHARACTER_MOVE_SPEED,MOVEMENT_SPEED_MULTIPLIER} from './game-pace.js';
export const STEP_DISTANCE=.2,STEP_DURATION=STEP_DISTANCE/CHARACTER_MOVE_SPEED,DASH_DISTANCE=5,DASH_DURATION=.2/MOVEMENT_SPEED_MULTIPLIER,BOOST_DURATION=3,DASH_COOLDOWN=.5,DASH_MANA_COST=5;
export const SIDE_CHARGE_TIME=.1;
export function createDashBoost(){
  let ready=0,cooldown=0,dashing=0,uses=0,side=0;
  return {
    arm(blocked=false){if(blocked||ready>0||cooldown>0||dashing>0)return false;ready=BOOST_DURATION;return true;},
    chargeSide(direction){
      if(!direction||ready>0||cooldown>0||dashing>0)return false;
      side=Math.sign(direction);ready=SIDE_CHARGE_TIME;return true;
    },
    advanceSide(dt,width){
      const direction=side;
      if(!direction)return {launched:false,dx:0};
      // A frame crossing the release time spends only its remainder moving.
      let launched=false;
      if(ready>0){
        if(dt+1e-8<ready){ready-=dt;return {launched:false,dx:0};}
        dt=Math.max(0,dt-ready);
        launched=this.consume();
      }
      const dx=direction*width/4*Math.min(dt,dashing)/DASH_DURATION;
      this.tick(dt);
      if(!dashing)side=0;
      return {launched,dx};
    },
    consume(){if(ready<=0||cooldown>0||dashing>0)return false;ready=0;cooldown=DASH_COOLDOWN;dashing=DASH_DURATION;uses++;return true;},
    tick(dt){const left=t=>t-dt>1e-8?t-dt:0;ready=left(ready);cooldown=left(cooldown);dashing=left(dashing);},
    cancelDash(){if(side)ready=0;side=dashing=0;},
    reset(){side=ready=cooldown=dashing=uses=0;},
    state:()=>({ready,cooldown,dashing,uses,side})
  };
}
