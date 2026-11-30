export const FIELD_PATIENCE_SECONDS = 6;

export function createFieldPursuit(home,range){
  return {home:[home.x,home.z],range,limit:range+8,left:FIELD_PATIENCE_SECONDS,active:false,returning:false};
}

export function engagePursuit(pursuit){
  if(pursuit.returning)return false;
  pursuit.active=true;
  return true;
}

export function updatePursuit(pursuit,dt,enemy,hero,sees){
  if(!pursuit.active)return !pursuit.returning;
  const distance=Math.hypot(enemy.x-hero.x,enemy.z-hero.z);
  const inside=distance<=pursuit.range&&Math.abs(enemy.y-hero.y)<3.5&&
    Math.hypot(hero.x-pursuit.home[0],hero.z-pursuit.home[1])<=pursuit.limit&&sees;
  pursuit.left=Math.max(0,Math.min(FIELD_PATIENCE_SECONDS,pursuit.left+(inside?1.8:-1)*dt));
  if(pursuit.left>0)return true;
  pursuit.active=false;pursuit.returning=true;
  return false;
}

export function resetPursuit(pursuit){
  pursuit.left=FIELD_PATIENCE_SECONDS;pursuit.active=false;pursuit.returning=false;
}

// Reuse a route until the destination moves or terrain blocks the next step.
export function createFieldPath(){
  let points=[],timer=0,targetX=Infinity,targetZ=Infinity;
  function clear(){points=[];timer=0;targetX=targetZ=Infinity;}
  return {clear,retry(){points=[];timer=.3;},next(dt,from,target,findPath,blocked,speed){
    timer-=dt;
    if(timer<=0&&(!points.length||Math.hypot(target[0]-targetX,target[1]-targetZ)>1)){
      targetX=target[0];targetZ=target[1];timer=.55;
      points=blocked(...target)?[]:findPath(from,target,blocked,{smooth:true});
    }
    while(points.length&&Math.hypot(points[0][0]-from[0],points[0][1]-from[1])<.065)points.shift();
    if(!points.length)return null;
    const [x,z]=points[0],dx=x-from[0],dz=z-from[1],length=Math.hypot(dx,dz);
    const step=Math.min(length,speed*dt,.24)/length;
    return [from[0]+dx*step,from[1]+dz*step];
  }};
}
