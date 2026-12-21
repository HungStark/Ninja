// Horizontal travel is constrained by the arena. Altitude is in world metres,
// separate from the floor point used by fields, warnings and ground attacks.
const clamp=x=>Math.max(0,Math.min(1,x));
export function ease(x){x=clamp(x);return x*x*(3-2*x);}
const mix=(a,b,t)=>a+(b-a)*t;
export function orbit(c,t,dt){
 const m=c.memory,wind=c.id==='wind',p=c.body;
 const [x,,z]=c.sub(p,t.pos),d=Math.hypot(x,z)||1;
 const radius=wind?9:10,radial=Math.max(-.86,Math.min(.86,(radius-d)*.17));
 const sign=m.turn||1,side=sign*Math.sqrt(1-radial*radial);
 const speed=(wind?4.45:3.45)*(1+.12*(c.stage-1));
 const delta=c.mul([x*radial-z*side,0,z*radial+x*side],speed*dt/d);
 c.setBody(c.add(p,delta));
 if(c.distance(c.body,p)<speed*dt*.45&&c.clock>(m.turnAt||0)){
  m.turn=-sign;m.turnAt=c.clock+1.3;
 }
}

// The rider hangs below the talons. If the attack is interrupted, only the
// rider's fall continues, starting at the actual height of the interruption.
function carryPlayer(c,flight,rest){
 const grab=c.memory.carry,player=c.target('player');
 if(!player){c.memory.carry=null;return;}
 const elapsed=c.clock-grab.start,release=1.09;
 const peak=10,clearance=2.3,halfGravity=9.81/2;
 const flying=c.action?.castId===grab.castId;
 if(flying){
  const rise=ease(elapsed/.95),glide=ease((elapsed-release)/1.25);
  flight.y=mix(mix(.16,peak,rise),rest,glide);
  flight.lean=-.32*Math.sin(Math.PI*rise)+.29*Math.sin(Math.PI*glide);
  flight.fold=0;
  c.setBody(c.add(grab.origin,c.mul(grab.dir,2*rise-6*glide)));
 }
 if(flying&&elapsed<release){
  grab.height=Math.max(0,flight.y-clearance);
  c.moveTarget(player,c.add(c.body,c.mul(grab.dir,.9)));
 }else{
  grab.dropAt??=c.clock;
  flight.carryHeight=Math.max(0,grab.height-halfGravity*(c.clock-grab.dropAt)**2);
  if(!flight.carryHeight){c.control(player,'carry',0);c.memory.carry=null;return;}
 }
 if(grab.dropAt==null)flight.carryHeight=grab.height;
 const remaining=grab.dropAt==null?release-elapsed+Math.sqrt((peak-clearance)/halfGravity)
  :Math.sqrt(grab.height/halfGravity)-(c.clock-grab.dropAt);
 c.control(player,'carry',remaining);
}

import {swimPath} from './guardian-swim.js';
export function habitatPose(c,dt,previous,returning){
 const wind=c.id==='wind',a=c.action,m=c.memory;
 const [dx,,dz]=c.sub(c.body,previous),speed=Math.hypot(dx,dz)/dt;
 const yaw=c.pose.yaw??0;
 const bank=Math.max(-1,Math.min(1,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/(dt*4)));
 const rest=wind?1.20+.15*Math.sin(c.clock*3.5):-.87+.12*Math.sin(c.clock*2.6);
 let height=rest,pitch=0,roll=-bank*(wind?.36:.11),fold=0,spin=0,whip=0;
 const grounded=Math.max(0,(m.groundedUntil||0)-c.clock);
 if(wind){
  if(grounded>0){height=0;roll=.19;pitch=.16;fold=.83;}
  else if(a){
   const dive={'eagle-wing':1,'eagle-grab':1,'eagle-eight':2,'eagle-triple':3}[a.type];
   if(dive){
    const elapsed=a.age-a.windup,k=Math.min(dive-1,Math.max(0,Math.floor((elapsed+.56)/.95)));
    const t=elapsed-k*.95,peak=2;
    const rise=ease(1+Math.min(0,t)/(k?.32:a.windup));
    const down=ease(t/.3),up=ease((t-.3)/.34);
    height=mix(mix(mix(rest,peak,rise),.16,down),rest,up);
    pitch=.38*Math.sin(down*Math.PI)-.22*Math.sin(up*Math.PI);
    fold=.9*rise*(1-ease((t-.2)/.15));
   }else if(a.type==='eagle-tempest'){
    const fall=ease((a.age-(a.duration-1.03))/.61);
    height=mix(mix(rest,5,ease(a.age/2)),.12,fall);
    roll=-.45*(1-fall);pitch=.5*Math.sin(fall*Math.PI);fold=fall;
   }else if(a.type==='eagle-eye')height=mix(rest,2,Math.sin(Math.PI*clamp(a.age/a.duration)));
  }
 }else if(a){
  const phase=a.age/a.duration;
  if(a.type==='dragon-submerge'){
   height=rest-4.8*ease(a.age/.32)+6.2*ease((a.age-a.windup+.22)/.34)-1.4*ease((a.age-a.windup-.25)/.7);
   const sweep=a.swipes?.tail;
   if(sweep){
    const u=a.age-a.windup-a.tail.windup;
    // A short counter-turn unwinds harmlessly when the target dodges.
    spin=-.54*ease((u+.42)/.3)*(1-ease(u/.19));
    if(sweep.released){
     spin+=Math.PI*2*ease(u/.32);
     whip=ease(u/.14)*(1-ease((u-.17)/.27));
     height+=.78*whip;
     roll=.29*Math.sin(spin);
    }
   }
  }else if(a.type==='dragon-absorb'){
   height+=1.15*ease(a.age/.5)*(1-ease((a.age-a.windup)/.8));
   pitch=-.14*Math.sin(Math.PI*phase);
  }else if(a.type==='dragon-sky-ocean'){
   const rise=ease((a.age-.4)/2.1),fall=ease((a.age-2.8)/.82);
   height+=8.6*(rise-fall);pitch=.42*(Math.sin(fall*Math.PI)-Math.sin(rise*Math.PI));
  }
 }
 // Face along the tangent in a bank, retain lock on the victim when aiming.
 if(!wind){
  const held=c.fighter?.controlTime>0||m.trappedUntil>c.clock;
  if(held)height=rest;
  else if(!a)height=-5.65;
  else if(a.type==='dragon-submerge'&&a.age<a.windup-.22)height=-5.65;
 }
 const travel=speed>.2&&(returning||!a||a.circling||a.type==='dragon-submerge');
 const locked=a?.swipes?.tail?.d;
 const heading=travel?Math.atan2(dx,dz):locked?Math.atan2(locked[0],locked[2]):yaw;
 const turn=heading-(m.heading??heading);
 m.heading=(m.heading??heading)+Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*(travel?9:17)));
 m.altitude=!wind&&!a&&height<-5?Math.max(height,(m.altitude??height)-dt*10):mix(m.altitude??height,height,1-Math.exp(-dt*(grounded?9:24)));
 m.bank=mix(m.bank||0,roll,1-Math.exp(-dt*9));
 m.flightPose={y:m.altitude,lean:pitch,roll:m.bank,yaw:m.heading+spin,fold,whip};
 if(!wind)swimPath(c,dt,speed);
 if(wind){
  if(m.carry)carryPlayer(c,m.flightPose,rest);
  const limit=m.carry&&m.carry.castId===a?.castId?10:a?.type==='eagle-tempest'?5:2;
  m.altitude=m.flightPose.y=Math.min(limit,m.flightPose.y);
 }
 Object.assign(m.summary,{grounded,submerged:!wind&&m.altitude < -2.8,altitude:m.altitude});
}
