import {foxVolley} from './guardian-instincts.js';
import {dive,ocean} from './guardian-weather-skills.js';
import {skillTools,arsenalResources} from './guardian-arsenal-patterns.js';
import {chargeSuns} from './guardian-reactions.js';
export function updateStormSkill(a,c,dt){
 const s=(a.skillTools??=skillTools(a,c)),{at,target,src,predict,direction,later,mark,hurt,fire,fan,swipe,rush,patch,image,ring,aimPoints,channel}=s,t=target();if(!t)return false;
 const resources=()=>arsenalResources(c);
 if(c.id==='fire')foxVolley(a,c);
 switch(a.type){
 case 'fox-tail':
  swipe(0,a.windup,5,Math.PI, a.damage);swipe(1,a.windup+.45,7,Math.PI*.3,a.damage*1.2);if(c.distance(c.body,t.pos)<5)swipe(2,a.windup+.95,5,Math.PI*.8,a.damage);break;
 case 'fox-step':
  for(let i=0;i<3;i++){const d=rush(i,a.windup+i*.65);if(d?.done&&!d.burn){d.burn=true;const e=patch('fire',d.to,1.3,4,{dps:3});(a.steps??=[]).push(e);}}
  at('finish',a.duration-.12,()=>{for(const e of a.steps||[])if(!e.dead)mark(e.p,e.r,.55,()=>{if(!e.dead){hurt(e.p,e.r,a.damage);c.destroy(e);}},'flame');});break;
 case 'fox-orbit':
  at('orbit-tell',0,()=>mark(t.pos,2.6,a.windup,()=>{},'none'));
  at('orbit',a.windup,()=>{for(let i=0;i<a.count;i++){const e=c.entity('orbit-fire',[...t.pos],{r:.23,life:4.5,angle:i*Math.PI*2/a.count,triggered:false});c.mesh('orb',[0,0,0],[.23,.23,.23],c.designColor,.8,e.root);e.update=step=>{const victim=c.target(t.id);if(!victim){c.destroy(e);return;}e.angle+=step*2;e.p=c.add(victim.pos,[Math.sin(e.angle)*2.2,.3,Math.cos(e.angle)*2.2]);e.root.position.fromArray(e.p);const fast=Math.hypot(...(victim.velocity||[]))>5.5;if(fast&&!e.triggered){e.triggered=true;c.telegraphLine(e.p,predict(victim,.2),.12,.45);later(.45,()=>{if(!e.dead){fire(e.p,c.sub(predict(victim,.15),e.p),{style:'fireball',homing:0,speed:15});c.destroy(e);}});}};}});break;
 case 'fox-firewalls':
  at('walls',a.windup,()=>{const center=predict(t,.3);for(const side of [-1,1]){const points=Array.from({length:5},(_,i)=>c.fit(c.add(center,[side*(2.9+Math.sin(i*.6)),0,(i-2)*1.1])));for(let i=1;i<points.length;i++){const e=c.trail('fire',points[i-1],points[i],.3,5,{dps:9,src});e.firewall=true;}}});break;
 case 'fox-doubles':
  at('doubles',a.windup,()=>{for(const side of [-1,1]){const e=image(c.add(c.body,[side*2,0,0]),true,5);e.fireClone=true;e.onBroken=()=>patch('fire',e.p,1,3,{dps:5});if(side>0)e.origin=c.fit(c.add(predict(t,.6),[0,0,2]));}});break;
 case 'fox-spiral':
  for(let i=0;i<a.count;i++)at(i,a.windup+i*a.interval,()=>{const theta=i*.52;for(const offset of [0,Math.PI]){const d=[Math.sin(theta+offset),0,Math.cos(theta+offset)];const e=fire([c.body[0],1.4,c.body[2]],d,{style:'fireball',speed:10,homing:0});e.recallable=true;}});break;
 case 'fox-absorb':
  at('absorb',0,()=>{channel('tails');a.sources=resources().fire.filter(e=>!e.firewall);for(const e of a.sources){const link=c.beam(e.p,c.add(c.body,[0,1,0]),.05,2);link.update=()=>{if(e.dead)c.destroy(link);};}for(const e of c.all('projectile').filter(e=>e.recallable)){e.v=c.unit(c.sub([c.body[0],1.5,c.body[2]],e.p));e.life=Math.min(e.life,e.age+1);e.piercing=true;}a.end=predict(t,.65);c.telegraphLine(c.body,a.end,1.6,a.windup);});
  at('breath',a.windup,()=>{if(c.memory.channel?.broken)return;const fuel=a.sources.filter(e=>!e.dead);a.consumed=fuel.length;for(const e of fuel)c.destroy(e);const end=c.add(c.body,c.mul(direction(c.body,a.end),28));c.beam([c.body[0],1.5,c.body[2]],[end[0],1.5,end[2]],.6+Math.min(4,a.consumed)*.12,.6);c.attackLine(c.body,end,.7,a.damage*(1+Math.min(5,a.consumed)*.15),{},src);});break;
 case 'fox-tail-rage':
  at('channel',0,()=>channel('tails'));for(let i=0;i<4;i++){const time=a.windup+i*(i%2?.8:.55);swipe(i,time,a.range,i%2?Math.PI*.35:Math.PI,a.damage);at('marks'+i,Math.max(0,time-.55),()=>{if(c.memory.channel?.broken||c.distance(c.body,t.pos)>a.range)return;const p=predict(t,.2);for(const side of [-1,1])mark(c.add(p,[side*1.2,0,0]),1,.55,()=>hurt(c.add(p,[side*1.2,0,0]),1,a.damage),'flame');});}break;
 case 'fox-suns':
  at('fuel',0,()=>{for(let i=0;i<3;i++)patch('fire',c.fit(c.add(c.body,[Math.sin(i*2.094)*4,0,Math.cos(i*2.094)*4])),1.2,4,{dps:4});});
  at('feed',2,()=>chargeSuns(c,a,t));
  at('suns',0,()=>{channel('tails',.12);a.suns=[];for(let i=0;i<9;i++){const p=c.fit(c.add(c.body,[Math.sin(i*.7)*3,0,Math.cos(i*.7)*3])),e=c.object('sun',p,18,.5,7,{src});e.update=()=>{e.root.position.y=4*Math.min(1,e.age/.7)**2;};e.root.name='guardian-sun';e.sun=true;a.suns.push(e);const goal=i<2?predict(t,.8):c.randomPoint({radius:1.3});later(.95+i*.8,()=>{if(e.dead)return;c.telegraphLine(e.p,goal,.13,.55);
   // Animate the sun along its announced path without moving its gameplay position early.
   const from=e.root.position.toArray(),start=e.age;e.update=()=>{const q=Math.min(1,(e.age-start)/.55);e.root.position.set(from[0]+(goal[0]-from[0])*q,from[1]*(1-q)+Math.sin(q*Math.PI)*2,from[2]+(goal[2]-from[2])*q);};
   later(.55,()=>{if(e.dead)return;e.update=null;e.p=[...goal];e.root.position.fromArray(e.p);mark(e.p,1.6,.65,()=>{if(e.dead)return;hurt(e.p,1.6,a.damage*.7);patch('fire',e.p,1.3,3,{dps:5});c.destroy(e);},'flame');});});}});
  at('last-breath',a.duration-1.15,()=>{const left=(a.suns||[]).filter(e=>!e.dead);a.power=1+left.length*.12;
   for(const e of left){
    const from=e.root.position.toArray();c.destroy(e);
    const remnant=c.entity('sun-recall',from,{life:.75});
    c.mesh('orb',[0,0,0],[.49,.49,.49],'#ffb638',1,remnant.root);
    remnant.update=()=>{remnant.root.position.fromArray(c.add(from,c.mul(c.sub(c.add(c.body,[0,1,0]),from),remnant.age/.75)));};
   }a.end=predict(t,.45);c.telegraphLine(c.body,a.end,2.2,.8);});
  at('final',a.duration-.35,()=>{if(c.memory.channel?.broken)return;const end=c.add(c.body,c.mul(direction(c.body,a.end),32));c.beam([c.body[0],1.5,c.body[2]],[end[0],1.5,end[2]],1,.5);c.attackLine(c.body,end,1.1,a.damage,{},c.source(a));});break;
 case 'dragon-wave':
  at('wave',a.windup,()=>c.prepareWave({...a,speed:9,waveWidth:18,gapWidth:0,radius:.5},t,0));break;
 case 'dragon-roaming-vortex':
  a.circling=true;
  const arc=a.age/a.duration*Math.PI*2;
  c.setBody(c.add(a.origin,[Math.sin(arc)*2.7,0,(1-Math.cos(arc))*2.7]));
  at('vortex-tell',0,()=>{const p=c.flat(t.pos);mark(p,1.5,Math.max(1.1,a.windup),()=>{const e=c.entity('vortex',p,{r:1.5,life:1.5,activeTime:1.5,centers:new Map(),tick:0,damage:3,pullSpeed:1.2,centerTime:.7,controlDuration:.35,growth:1,absorbRange:0,src});e.fixedWarningPoint=[...p];},'none');});break;
 case 'dragon-prison':
  at('tell',c.bridge ? .24 : 0,()=>{a.prisonFrom=[...c.mouthPosition];a.prisonAim=[...t.pos];a.prisonDirection=c.unit(c.sub(a.prisonAim,a.prisonFrom));const end=c.add(a.prisonFrom,c.mul(a.prisonDirection,a.range));c.telegraphLine([a.prisonFrom[0],.1,a.prisonFrom[2]],[end[0],.1,end[2]],a.radius*2,a.windup);c.setDirection(direction(c.body,a.prisonAim));});
  at('launch',a.windup,()=>{if(c.launchWaterPrison(a.prisonFrom,a.prisonDirection,a))return;fire(a.prisonFrom,a.prisonDirection,{style:'waterball',homing:0,speed:a.speed,r:a.radius,life:a.range/a.speed,range:a.range,onHit:(victim,result)=>{if(!(result.damage>0))return;c.control(victim,'root',a.controlDuration);c.control(victim,'water',a.controlDuration);const e=c.object('prison',victim.pos,0,1.1,a.controlDuration,{victim:victim.id,breakable:false,src});c.memory.prison=e;e.updateArsenal=()=>{const held=c.target(e.victim);if(held){e.p=c.flat(held.pos);e.root.position.fromArray(e.p);}};}});});break;
 case 'dragon-submerge':dive(a,c,t);break;
 case 'dragon-absorb':
  at('collect',0,()=>{channel('pressure',.1);a.pressure=resources().water.length;c.memory.pressure=a.pressure;for(const e of resources().water)c.destroy(e);a.end=predict(t,.7);c.telegraphLine(c.body,a.end,1.6,a.windup);});
  at('pressure',a.windup,()=>{if(c.memory.channel?.broken)return;const d=direction(c.body,a.end),end=c.add(c.body,c.mul(d,36)),mouth=c.mouthPosition,visualEnd=c.add(mouth,c.mul(c.unit(c.sub(a.end,mouth)),Math.min(36,c.distance(mouth,a.end)+2)));visualEnd[1]=Math.max(.4,visualEnd[1]);c.beam(mouth,visualEnd,.7,1);c.attackLine(c.body,end,.8,a.damage*(1+Math.min(5,a.pressure)*.15),{blockable:true},src);});break;
 case 'dragon-sky-ocean':ocean(a,c,t);break;
 case 'wolf-bite':
  {const d=rush('bite',a.windup,a.damage);if(d?.done&&!d.image){d.image=true;image(d.from,false,7);}}break;
 case 'wolf-flash':
  {const d=rush('flash',a.windup,0);if(d?.done&&!d.image){d.image=true;image(d.from,false,5);image(d.to,false,5);}}break;
 case 'wolf-claws':
  for(let i=0;i<3;i++)swipe(i,a.windup+i*.35,5,i===2?Math.PI:Math.PI*.55);break;
 case 'wolf-swap':
  at('swap-warning',0,()=>{a.image=resources().images.sort((x,y)=>c.distance(x.p,t.pos)-c.distance(y.p,t.pos))[0];if(a.image)c.telegraphLine(a.image.p,predict(t,.3),.2,a.windup);});
  at('swap',a.windup,()=>{if(!a.image||a.image.dead)return;const old=[...c.body];c.teleport(a.image.p);a.image.p=old;a.image.root.position.fromArray(old);hurt(c.body,2,a.damage);});break;
 case 'wolf-plunge':
  rush('plunge',a.windup,a.damage);at('ring',a.windup+.32,()=>ring(a.dashes?.plunge?.to||c.body,a.damage*.7,11));break;
 case 'wolf-counter':
  at('tell',0,()=>mark(c.body,2,a.windup,()=>{},'none'));at('stance',a.windup,()=>{c.memory.counter={kind:'wolf',until:c.clock+a.duration-a.windup,hp:18,used:false};c.pose.lean=.15;});break;
 case 'wolf-hunt':
  for(let i=0;i<3;i++){const marked=c.aimTargets.filter(o=>c.status(o.id).markTime>0);if(marked.length)a.targetId=marked[i%marked.length].id;const d=rush(i,a.windup+i*.7,a.damage*.7);if(d?.done&&!d.image){d.image=true;image(d.from,false,5);image(d.to,false,5);}}break;
 case 'wolf-net':
  at('net',a.windup,()=>{
   const imgs=resources().images;
   for(let i=1;i<imgs.length;i++){
    const left=imgs[i-1],right=imgs[i],from=[...left.p],to=[...right.p];
    c.telegraphLine(from,to,.7,.65);
    later(.65,()=>{
     if(left.dead||right.dead||c.wallContact(from,to,.35))return;
     const field=c.trail('electric',from,to,.35,2,{dps:10,src,left,right});
     left.links??=[];right.links??=[];left.links.push(field);right.links.push(field);
    });
   }
  });break;
 case 'wolf-zigzag':
  for(let i=0;i<3;i++){const d=rush(i,a.windup+i*.7);if(d?.done&&!d.image){d.image=true;image(d.to,false,7);}}break;
 case 'wolf-incarnate':
  at('images',0,()=>{
   const nodes=resources().images.slice(-5);
   for(const e of nodes)e.life=e.age+a.duration;
   const center=predict(t,.45);
   for(let i=nodes.length;i<5;i++){
    const angle=i*2.51;
    nodes.push(image(c.add(center,[Math.sin(angle)*5,0,Math.cos(angle)*5]),false,a.duration+.2));
   }
   a.nodes=nodes;mark(c.body,1.4,.76,()=>{},'bolt');
  });
  for(let i=0;i<5;i++){
   const node=a.nodes[i],time=a.windup+i*.85;
   if(node.dead||c.wallContact(c.body,node.p,.35))continue;
   const d=c.dash(a,i,node.p,time,.26,1.1,a.damage*.7);
   if(d&&!d.lit){d.lit=true;c.beam(c.add(d.from,[0,1,0]),c.add(d.to,[0,1,0]),.16,.32);}
   if(d)c.pose.y=.15;
  }
  at('net-warning',a.duration-(a.signature?1.26:1),()=>{
   if(a.signature){
    const nodes=a.nodes.filter(e=>!e.dead);
    for(const e of nodes)e.life+=3.5;
    const warning=c.entity('violet-wires',[0,0,0],{life:1});
    for(const node of nodes.length?nodes:[null]){
     const from=c.add(node?.p||c.body,[0,1,0]);
     c.line(from,c.bridge.playerPos(),.12,'#ab78ff',warning.root);
    }
    return;
   }
   a.center=predict(t,.4);
   mark(a.center,1.45,.75,()=>hurt(a.center,1.45,a.damage*.45),'bolt');
   for(const e of a.nodes)if(!e.dead)c.telegraphLine(e.p,a.center,.9,.75);
  });
  at('net-final',a.duration-.25,()=>{
   if(a.signature)return;
   for(const e of a.nodes){
    if(e.dead)continue;
    if(!c.wallContact(e.p,a.center,.45)){
     c.beam(c.add(e.p,[0,1,0]),c.add(a.center,[0,1,0]),.11,.32);
     c.attackLine(e.p,a.center,.45,a.damage*.32,{},src);
    }
    c.destroy(e);
   }
   c.memory.exposedUntil=c.clock+2.25;
  });break;
 default:return false;
 }
 return true;
}
