import {rushLanding} from './guardian-rush.js';
import {ease} from './guardian-habits.js';

const tau=2*Math.PI;
function center(c){
 const b=c.bounds();
 return [(b.minX+b.maxX)/2,0,(b.minZ+b.maxZ)/2];
}
function travel(c,a,point,radius,turns,progress){
 const angle=a.azimuth+progress*turns*tau;
 const arc=c.add(point,[Math.sin(angle)*radius,0,Math.cos(angle)*radius]);
 c.setBody(c.add(a.origin,c.mul(c.sub(arc,a.origin),ease(progress*4))));
 a.circling=true;
}
function spiral(c,t,point,speed,dt){
 if(t.fighter?.invulnerableTime>0)return;
 const [x,,z]=c.sub(point,t.pos),d=Math.hypot(x,z);
 if(d<.25)return;
 c.moveTarget(t,c.add(t.pos,c.mul([x+.44*z,0,z-.44*x],Math.min(d,speed*dt)/d)));
}

// Each crest has a real opening. The two bright tips and the hit test
// use the same angle, so the safe side remains legible from either camera.
import {tide,passTide} from './guardian-tides.js';
function crest(c,a,p,angle,damage){
 const src=c.source(a),speed=8,lead=.65,halfGap=.46;
 const e=c.entity('tidal-crest',p,{r:0,life:lead+4.2,src});
 const foam=c.mesh('tide',[0,.53,0],[1,1,1],'#6ad7ef',.78,e.root);
 const lip=c.mesh('tide',[0,1.03,0],[1,.16,1],'#ebffff',.95,e.root);
 const tell=c.mesh('tide',[0,.08,0],[1,.12,1],'#ff8063',.84,e.root);
 e.root.rotation.y=angle;
 const tips=[-halfGap,halfGap].map(()=>c.mesh('orb',[0,0,0],[.19,.35,.19],'#adffbf',.92,e.root));
 e.update=()=>{
  const old=e.r;
  e.r=Math.max(.2,(e.age-lead)*speed);
  const radius=e.age*speed;
  tell.scale.set(radius,.12,radius);
  foam.visible=lip.visible=e.age>=lead;
  foam.scale.set(e.r,1,e.r);lip.scale.set(e.r,.16,e.r);
  tips.forEach((m,i)=>m.position.set(Math.sin(i?halfGap:-halfGap)*radius,.27,Math.cos(halfGap)*radius));
  if(c.hasWarningTrace)c.traceWarning({kind:'ring',at:c.clock,position:p,radius,lead});
  if(e.age<lead)return;
  tide(c,e,angle);
  for(const t of c.targets){
   const d=c.distance(t.pos,p);
   if(e.hit.has(t.id)||d<old-.5||d>e.r+.5)continue;
   e.hit.add(t.id);
   if(Math.cos(c.angle(p,t.pos)-angle)>Math.cos(halfGap)||t.pos[1]>3.5||passTide(c,e,t))continue;
   c.emit(damage,t,{ground:true},src);
  }
 };
}

export function dive(a,c,t){
 const {at,predict,direction,mark,patch,swipe,src}=a.skillTools;
 const wide=a.tail.type==='dragon-tail',radius=wide?3:2.35;
 at('sink',0,()=>{
  // Stop short of the predicted position so the tail can actually reach
  // across it. The landing stays fixed even if the target dashes away.
  const goal=predict(t,.45),axis=direction(a.origin,goal);
  // Leave room for the snout and raised neck in first person.
  const reach=Math.min(3.55,a.tail.range-.45,c.distance(a.origin,goal));
  a.to=c.fitBody(c.sub(goal,c.mul(axis,reach)),'land');
  c.telegraphLine(a.origin,a.to,.46,a.windup);
  mark(a.to,radius,a.windup,()=>{
   if(c.action!==a)return;
   c.flash(a.to,radius);
   patch('puddle',a.to,radius,wide?8:7);
  },'none');
 });
 const q=ease((a.age-.13)/(a.windup-.23));
 c.setBody(c.add(a.origin,c.mul(c.sub(a.to,a.origin),q)));
 if(a.age<a.windup)return;
 if(a.age<a.windup+.86)c.memory.exposedUntil=c.clock+.05;
 at('surface',a.windup,()=>{
  a.close=!t.untargetable&&t.id===a.targetId&&c.distance(c.body,t.pos)<=a.tail.range;
 });
 if(!a.close||t.id!==a.targetId)return;
 swipe('tail',a.windup+a.tail.windup,a.tail.range,wide?Math.PI*1.4:Math.PI,a.tail.damage,{air:.55},{...src,type:'dragon-tail'});
}

export function ocean(a,c,t){
 const {at,channel,mark,hurt}=a.skillTools;
 at('ocean',0,()=>{
  channel('pressure',.12);
  a.to=center(c);a.azimuth=c.angle(a.to,t.pos);
 });
 travel(c,a,a.to,4.2,1,Math.min(1,a.age/2.8));
 if(a.age>=2.8){
  a.circling=false;
  c.setBody(c.add(a.to,c.mul([Math.sin(a.azimuth),0,Math.cos(a.azimuth)],4.2*(1-ease((a.age-2.8)/.82)))));
 }
 if(!a.signature)at('impact-tell',2.3,()=>mark(a.to,4,1.32,()=>{
  if(c.action!==a)return;
  hurt(a.to,4,a.damage,{air:.48});
  c.memory.exposedUntil=c.clock+1.1;
 },'none'));
 for(let i=0;i<3;i++)at('tide'+i,(a.signature ? .85 : 3.62)+1.13*i,()=>crest(c,a,a.to,a.azimuth+[.55,-.18,.49][i],a.damage*.56));
}

export function cyclone(a,c,t,dt,ultimate){
 const {at,mark,hurt,ring,src}=a.skillTools;
 const radius=ultimate?10:5,fall=a.duration-1.03;
 at('orbit',0,()=>{
  a.to=ultimate?center(c):c.flat(t.pos);a.azimuth=c.angle(a.to,c.body);
  if(ultimate){
   const b=c.attackBounds();
   for(const x of [b.minX+1,b.maxX-1])c.trail('wind',[x,0,b.minZ],[x,0,b.maxZ],.8,a.duration,{dps:6,src});
  }
  mark(a.to,radius,.85,()=>{
   if(c.action!==a)return;
   const e=c.entity('storm-eye',a.to,{r:radius,life:fall-.85,src,tick:0});
   c.circle([0,0,0],radius,c.designColor,false,e.root);
   c.circle([0,0,0],1.6,'#8cf4bd',false,e.root);
   e.update=step=>{
    if(c.action!==a){c.destroy(e);return;}
    e.tick+=step;
    const hit=e.tick>=.65;
    if(hit)e.tick-=.65;
    for(const victim of c.targets){
     const d=c.distance(victim.pos,e.p);
     if(d<1.6||d>radius)continue;
     spiral(c,victim,e.p,ultimate?2.2:1.45,step);
     if(hit)c.emit(a.damage*(ultimate?.12:.36),victim,{slow:.12,slowTime:.4},src);
    }
   };
  },'none');
 });
 if(a.age<fall||!ultimate){
  travel(c,a,a.to,radius,ultimate?1.55:1,a.age/(ultimate?fall:a.duration));
 }else{
  at('dive',fall,()=>{
   a.circling=false;a.from=c.body;a.landing=rushLanding(c.id,a.from,a.to);
   c.telegraphLine(a.from,a.to,2,.61);
   mark(a.to,3.35,.61,()=>{
    if(c.action!==a)return;
    hurt(a.to,3.35,a.damage,{air:.6});ring(a.to,a.damage*.45,10);
   },'none');
  });
  c.setBody(c.add(a.from,c.mul(c.sub(a.landing,a.from),ease((a.age-fall)/.61))));
 }
}

// Reposition between passes, then stop steering before the next lane is drawn.
export function bankBetweenPasses(a,c,count){
 for(let i=0;i<count-1;i++){
  const flight=a.dashes?.[i],elapsed=a.age-a.windup-i*.95-.3;
  if(!flight?.done||elapsed<0||elapsed>.24)continue;
  const yaw=c.angle(flight.from,flight.to)+(i%2?-1:1)*1.12;
  const q=ease(elapsed/.24);
  c.setBody(c.add(flight.landing,[Math.sin(yaw)*q*4,0,Math.cos(yaw)*q*4]));
 }
}

import {reverseGust,brace} from './guardian-reactions.js';

export function wingGust(a,c,t,dt){
 const {at,direction,src}=a.skillTools;
 at('aim',0,()=>{
  a.axis=direction(c.body,t.pos);
  c.telegraphLine(a.origin,c.add(a.origin,c.mul(a.axis,31)),7,a.windup);
 });
 if(a.age<a.windup||a.age>a.windup+.48)return;
 if(reverseGust(c,a,a.origin,c.add(a.origin,c.mul(a.axis,31)),3.5,a.damage))return;
 for(const v of c.targets){
  const rel=c.sub(v.pos,a.origin),d=rel[0]*a.axis[0]+rel[2]*a.axis[2];
  if(d<0||d>31||Math.abs(rel[0]*a.axis[2]-rel[2]*a.axis[0])>3.5)continue;
  at('gust'+v.id,a.windup,()=>c.emit(a.damage,v,{ground:true},src));
  if(!brace(c,a,v)&&!(v.fighter?.invulnerableTime>0))c.moveTarget(v,c.add(v.pos,c.mul(a.axis,8*dt)));
 }
}
