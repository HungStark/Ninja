import {STEP_DISTANCE} from './dash-boost.js';
import {ENEMY_MOVE_SPEED} from './game-pace.js';
const STEP_DURATION=STEP_DISTANCE/ENEMY_MOVE_SPEED;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function turnToward(yaw,position,target,dt){
  const dx=target[0]-position[0],dz=target[2]-position[2];
  if(Math.hypot(dx,dz)<.05)return yaw;
  const angle=Math.atan2(dx,dz)-yaw;
  return yaw+Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*12));
}

export const ENEMY_DIRECTION_INTERVAL=2,ENEMY_MOVEMENT_LIMIT=5.3;
export function defensivePosition(position,walls=[],optics=[],attacker=[0,1.72,7],bounds){
  const candidates=[...walls.filter(w=>w.owner==='enemy'&&w.hp>0&&w.life>0).map(w=>({p:w.p,normal:w.normal,gap:3})),...optics.filter(o=>o.owner==='enemy'&&o.life>0&&(o.kind==='sphere'||o.kind==='mirror'&&o.hp>0)).map(o=>({p:o.center,normal:o.normal,gap:o.kind==='sphere'?o.radius+1.2:2.5}))];
  let best=null;
  for(const cover of candidates){
    const dx=attacker[0]-cover.p[0],dz=attacker[2]-cover.p[2],len=Math.hypot(dx,dz)||1,n=cover.normal||[dx/len,0,dz/len];
    // Frontal walls/mirrors only work on their outward side.
    if(dx*n[0]+dz*n[2]<=0)continue;
    const goal=[cover.p[0]-n[0]*cover.gap,position[1],cover.p[2]-n[2]*cover.gap];
    if((bounds?goal[0]<bounds.minX||goal[0]>bounds.maxX||goal[2]<bounds.minZ||goal[2]>bounds.maxZ:Math.abs(goal[0])>ENEMY_MOVEMENT_LIMIT)||Math.hypot(goal[0]-position[0],goal[2]-position[2])>9)continue;
    const distance=Math.hypot(goal[0]-position[0],goal[2]-position[2]);if(!best||distance<best.distance)best={goal,distance};
  }
  return best?.goal||null;
}
export function unblockableThreat(shots,position){
  return shots.find(s=>s.owner==='player'&&s.life>0&&['meteor','thunder','jacob','earthspikes','earthquake'].includes(s.style)&&Math.hypot((s.target||s.p)[0]-position[0],(s.target||s.p)[2]-position[2])<(s.blastRadius||s.radius||3.5)+.8);
}
export function createEnemyMovement(random=Math.random){
  const choose=()=>random()<.5?-1:1;
  let direction=choose(),directionTime=ENEMY_DIRECTION_INTERVAL,velocity=0,mode='circling',target=direction*ENEMY_MOVEMENT_LIMIT;
  let targetPoint=null,region=null,velocity2d=[0,0],stride=[0,0];
  function freeMove(dt,{position,bounds,moveSpeed,heavy,slow,constrain,cover,danger,frontGuard,smooth,attacker,approach}){
    const limit=p=>bounds.limit?bounds.limit(p):[clamp(p[0],bounds.minX,bounds.maxX),position[1],clamp(p[2],bounds.minZ,bounds.maxZ)],distance=p=>Math.hypot(p[0]-position[0],p[2]-position[2]);
    const key=bounds.key??[bounds.minX,bounds.maxX,bounds.minZ,bounds.maxZ].join(':');
    if(region!==key){region=key;targetPoint=null;stride=[0,0];}
    if(frontGuard&&!danger){mode='sheltering';targetPoint=null;target=position[0];stride=[0,0];return position;}
    if(cover&&!danger){mode='sheltering';targetPoint=limit(cover);}
    else if(danger){
      mode='evading';const center=danger.target||danger.p,radius=(danger.blastRadius||danger.radius||3.5)+1;
      const candidates=Array.from({length:8},(_,i)=>limit([center[0]+Math.cos(i*Math.PI/4)*radius,position[1],center[2]+Math.sin(i*Math.PI/4)*radius]));
      candidates.sort((a,b)=>{const da=Math.hypot(a[0]-center[0],a[2]-center[2]),db=Math.hypot(b[0]-center[0],b[2]-center[2]),safeA=da>=radius-1e-6,safeB=db>=radius-1e-6;return safeA!==safeB?safeA?-1:1:safeA?distance(a)-distance(b):db-da;});targetPoint=candidates[0];
    }else if(approach!=null&&attacker){
      const gap=distance(attacker),step=Math.max(0,gap-approach)/(gap||1);
      mode='approaching';targetPoint=limit([position[0]+(attacker[0]-position[0])*step,position[1],position[2]+(attacker[2]-position[2])*step]);
    }else{
      if(mode!=='patrolling')targetPoint=null;
      mode='patrolling';
      if(!targetPoint||directionTime<=1e-8||distance(targetPoint)<(smooth?.55:.1)){
        if(smooth&&attacker){
          const bearing=Math.atan2(position[0]-attacker[0],position[2]-attacker[2]);
          const angle=bearing+choose()*(.55+random()*.8),radius=6.5+random()*5;
          targetPoint=limit([attacker[0]+Math.sin(angle)*radius,position[1],attacker[2]+Math.cos(angle)*radius]);
        }else targetPoint=limit([bounds.minX+random()*(bounds.maxX-bounds.minX),position[1],bounds.minZ+random()*(bounds.maxZ-bounds.minZ)]);
        if(distance(targetPoint)<.5)targetPoint=limit([position[0]<(bounds.minX+bounds.maxX)/2?bounds.maxX:bounds.minX,position[1],position[2]<(bounds.minZ+bounds.maxZ)/2?bounds.maxZ:bounds.minZ]);
        directionTime=ENEMY_DIRECTION_INTERVAL;
      }
      directionTime=Math.max(0,directionTime-dt);
    }
    target=targetPoint[0];const length=distance(targetPoint),speed=moveSpeed*(heavy?.8:1)*clamp(slow,0,1);
    let next=position;
    if(dt>0&&length>1e-8&&speed>0){
      const desired=Math.min(speed,smooth?Math.sqrt(2*22*length):length/dt),blend=smooth?1-Math.exp(-dt*(danger?15:8)):1;
      stride[0]+=((targetPoint[0]-position[0])*desired/length-stride[0])*blend;
      stride[1]+=((targetPoint[2]-position[2])*desired/length-stride[1])*blend;
      const limitSpeed=Math.min(1,speed/(Math.hypot(...stride)||1));
      next=limit(constrain([position[0]+stride[0]*dt*limitSpeed,position[1],position[2]+stride[1]*dt*limitSpeed]));
    }
    velocity2d=dt>0?[(next[0]-position[0])/dt,(next[2]-position[2])/dt]:[0,0];velocity=velocity2d[0];direction=Math.sign(velocity)||direction;
    stride=[...velocity2d];
    if(dt>0&&speed>0&&Math.hypot(...velocity2d)<1e-6)targetPoint=null;
    return next;
  }
  return {
    reset(){direction=choose();directionTime=ENEMY_DIRECTION_INTERVAL;velocity=0;velocity2d=[0,0];stride=[0,0];targetPoint=null;region=null;mode='circling';target=direction*ENEMY_MOVEMENT_LIMIT;},
    followRoute(position,next,dt,bounds){
      mode='pursuing';region=bounds.key;targetPoint=null;target=next[0];
      velocity2d=dt>0?[(next[0]-position[0])/dt,(next[2]-position[2])/dt]:[0,0];
      velocity=velocity2d[0];stride=[...velocity2d];
    },
    update(dt,{position,heavy=false,blocked=false,slow=1,constrain=p=>p,shots=[],walls=[],optics=[],attacker,frontGuard=false,bounds=null,moveSpeed=ENEMY_MOVE_SPEED,smooth=false,approach=null}){
      dt=Math.max(0,dt);
      velocity=0;velocity2d=[0,0];
      if(blocked){mode='idle';target=position[0];stride=[0,0];return position;}
      const cover=defensivePosition(position,walls,optics,attacker,bounds),danger=unblockableThreat(shots,position);
      if(bounds)return freeMove(dt,{position,bounds,moveSpeed,heavy,slow,constrain,cover,danger,frontGuard,smooth,attacker,approach});
      if(frontGuard&&!danger){mode='sheltering';target=position[0];return position;}
      if(cover&&!danger){
        mode='sheltering';target=cover[0];const distance=Math.hypot(cover[0]-position[0],cover[2]-position[2]),step=Math.min(distance,dt*moveSpeed*clamp(slow,0,1));
        const next=distance>.04?constrain([position[0]+(cover[0]-position[0])*step/distance,position[1],position[2]+(cover[2]-position[2])*step/distance]):position;
        velocity=dt>0?(next[0]-position[0])/dt:0;return next;
      }
      if(danger){
        mode='evading';const center=(danger.target||danger.p)[0],radius=(danger.blastRadius||danger.radius||3.5)+1;
        const left=center-radius,right=center+radius;target=left>=-ENEMY_MOVEMENT_LIMIT&&(right>ENEMY_MOVEMENT_LIMIT||Math.abs(position[0]-left)<Math.abs(position[0]-right))?left:clamp(right,-ENEMY_MOVEMENT_LIMIT,ENEMY_MOVEMENT_LIMIT);
        const step=dt*moveSpeed*clamp(slow,0,1);
        const next=constrain([position[0]+clamp(target-position[0],-step,step),position[1],position[2]]);velocity=dt>0?(next[0]-position[0])/dt:0;return next;
      }
      mode='circling';
      const speed=moveSpeed*(heavy?.8:1)*clamp(slow,0,1);
      let remaining=dt,x=clamp(position[0],-ENEMY_MOVEMENT_LIMIT,ENEMY_MOVEMENT_LIMIT);
      while(remaining>1e-8){
        if(directionTime<=1e-8){direction=choose();directionTime=ENEMY_DIRECTION_INTERVAL;}
        if(x>=ENEMY_MOVEMENT_LIMIT-1e-8&&direction>0||x<=-ENEMY_MOVEMENT_LIMIT+1e-8&&direction<0)direction*=-1;
        const edge=direction*ENEMY_MOVEMENT_LIMIT,edgeTime=speed>0?Math.abs(edge-x)/speed:Infinity,step=Math.min(remaining,directionTime,edgeTime);
        const next=constrain([x+direction*speed*step,position[1],position[2]]);
        x=clamp(next[0],-ENEMY_MOVEMENT_LIMIT,ENEMY_MOVEMENT_LIMIT);remaining-=step;directionTime=Math.max(0,directionTime-step);
        if(Math.abs(x)>=ENEMY_MOVEMENT_LIMIT-1e-8&&Math.sign(x)===direction)direction*=-1;
        if(directionTime<=1e-8){direction=choose();directionTime=ENEMY_DIRECTION_INTERVAL;}
        if(Math.abs(x)>=ENEMY_MOVEMENT_LIMIT-1e-8&&Math.sign(x)===direction)direction*=-1;
      }
      target=direction*ENEMY_MOVEMENT_LIMIT;velocity=dt>0?(x-position[0])/dt:0;
      return [x,position[1],position[2]];
    },
    state:()=>({mode,target,targetPoint:targetPoint&&[...targetPoint],velocity2d:[...velocity2d],direction,directionTime,velocity,dodges:0,reaction:0,cooldown:0,stepDistance:STEP_DISTANCE,stepDuration:STEP_DURATION,dashBoost:{ready:0,cooldown:0,dashing:0,uses:0}})
  };
}
