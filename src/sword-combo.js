import {segmentDistanceSquared} from './snowball-sweep.js';
import {Ray,Triangle,Vector3} from 'three';

export const SWORD_REACH=2.25;
export const SWORD_SWINGS=[
  {damage:3,duration:.40,contact:.150,active:[.139,.209],link:.305,buffer:.40,cancel:.275,move:[.06,.22],distance:.43,hitstop:.045,shake:.66,trail:.69,knockback:.14,reactionTime:.18},
  {damage:3,duration:.46,contact:.175,active:[.162,.231],link:.352,buffer:.46,cancel:.320,move:[.055,.24],distance:.58,hitstop:.065,shake:1,trail:.86,knockback:.26,reactionTime:.26},
  {damage:3,duration:.63,contact:.252,active:[.238,.305],link:.54,buffer:.57,cancel:.455,move:[.13,.32],distance:.76,hitstop:.100,shake:1.55,trail:1,knockback:.78,reactionTime:.55,ground:[.275,.425]},
].map(Object.freeze);

const clamp=t=>Math.max(0,Math.min(1,t));
export const smooth=t=>{const u=clamp(t);return u*u*(3-2*u);};
export function swordStep(swing,age){
  const [start,end]=swing.move;
  return swing.distance*smooth((age-start)/(end-start));
}

const triangle=new Triangle(),axisStart=new Vector3(),axisEnd=new Vector3(),nearest=new Vector3(),ray=new Ray();
function triangleTouches(points,bottom,top,radiusSquared,length){
  triangle.a.fromArray(points[0]);triangle.b.fromArray(points[1]);triangle.c.fromArray(points[2]);
  if(length&&ray.intersectTriangle(triangle.a,triangle.b,triangle.c,false,nearest)&&nearest.distanceToSquared(axisStart)<=length**2)return true;
  if(triangle.closestPointToPoint(axisStart,nearest).distanceToSquared(axisStart)<=radiusSquared||
    triangle.closestPointToPoint(axisEnd,nearest).distanceToSquared(axisEnd)<=radiusSquared)return true;
  return points.some((p,i)=>segmentDistanceSquared(p,points[(i+1)%3],bottom,top)<=radiusSquared);
}

// The two blade poses bound a swept quadrilateral. Test both triangles against the capsule.
export function bladeTouches(a,b,bottom,top,radius){
  axisStart.fromArray(bottom);axisEnd.fromArray(top);
  const length=axisStart.distanceTo(axisEnd);
  ray.origin.copy(axisStart);ray.direction.subVectors(axisEnd,axisStart).normalize();
  return triangleTouches([a.base,a.tip,b.tip],bottom,top,radius*radius,length)||
    triangleTouches([a.base,b.tip,b.base],bottom,top,radius*radius,length);
}

export function createSwordCombo(){
  let pending=null,action=null,previous=null,grace=0,serial=0;
  function start(callbacks){
    if(!pending)return;
    const actor=callbacks.target(pending.id);
    if(!actor){pending=null;return;}
    if(!callbacks.reachable(actor)){
      if(!callbacks.approach(actor))pending=null;
      return;
    }
    const index=previous&&grace>0?(previous.index+1)%SWORD_SWINGS.length:0;
    const entry=index>0&&previous.age<previous.swing.duration?previous.pose:null;
    action={id:pending.id,index,serial:++serial,age:0,swing:SWORD_SWINGS[index],entry,hitIds:new Set()};
    pending=null;callbacks.start(action,actor);
  }
  return {
    request(id){pending={id,life:action?.swing.buffer??Infinity};},
    retarget(from,to){
      if(pending?.id===from)pending.id=to;
      if(action?.id===from)action.id=to;
    },
    canCancel:()=>!action||action.age>=action.swing.cancel,
    reset(){pending=action=previous=null;grace=0;},
    update(dt,callbacks){
      if(pending){pending.life-=dt;if(pending.life<0)pending=null;}
      if(!action){
        grace=Math.max(0,grace-dt);
        if(callbacks)start(callbacks);
        return;
      }
      const {swing}=action;
      const end=Math.min(swing.duration,action.age+dt);
      while(action.age<end-1e-8){
        const from=action.age;
        action.age=Math.min(end,from+1/120);
        if(callbacks.sample(action,from,action.age)===false)return;
      }
      action.age=end;
      if(action.age>=swing.duration||pending&&action.age>=swing.link){
        previous=action;grace=.40;
        if(action.age>=swing.duration)action=null;
        if(pending)start(callbacks);
      }
    },
    motion:()=>action,
    state:()=>({active:action&&{id:action.id,index:action.index,age:action.age,serial:action.serial},pending:pending?.id??null}),
  };
}
