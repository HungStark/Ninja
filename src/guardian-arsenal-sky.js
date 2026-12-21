import {rollShell} from './guardian-shell.js';
import {fracture} from './guardian-terrain.js';
import {remainingFeathers} from './guardian-instincts.js';
import {cyclone,wingGust,bankBetweenPasses} from './guardian-weather-skills.js';
import {skillTools,arsenalResources} from './guardian-arsenal-patterns.js';
export function updateSkySkill(a,c,dt){
 const s=(a.skillTools??=skillTools(a,c)),{target,at,src,predict,direction,later,mark,hurt,fire,fan,swipe,rush,ring,aimPoints,channel}=s,t=target();if(!t)return false;
 const resources=()=>arsenalResources(c);
 switch(a.type){
 case 'eagle-wing':
  {const d=rush('wing',a.windup,a.damage);if(d?.done&&!d.cut){d.cut=true;c.trail('wind',d.from,d.to,.55,2,{dps:6,src});}}break;
 case 'eagle-grab':{
  const d=rush('grab',a.windup,a.damage);
  if(d?.done){
   if(!a.caught||!c.target(a.caught)){a.commitment=2.1;break;}
   c.memory.carry={castId:a.castId,start:c.clock,origin:[...c.body],dir:direction(d.from,d.to),height:0};
  }
  break;
 }
 case 'eagle-fan':
  wingGust(a,c,t,dt);break;
 case 'eagle-turn':
  {const goal=c.fitBody(c.add(c.home,[Math.sin(c.clock)*4,0,0]),'walk'),d=c.dash(a,'turn',goal,a.windup,.3,.5,0);if(d?.done&&!d.wind){d.wind=true;ring(c.body,12,9);c.memory.momentum=Math.max(0,(c.memory.momentum||0)-1);}}break;
 case 'eagle-eye':cyclone(a,c,t,dt,false);break;
 case 'eagle-eight':
  bankBetweenPasses(a,c,2);
  for(let i=0;i<2;i++){const d=rush(i,a.windup+i*.95,a.damage);if(d?.done&&!d.slash){d.slash=true;fan(3,1.3,null,{style:'windblade',speed:13});}}break;
 case 'eagle-triple':
  bankBetweenPasses(a,c,3);
  for(let i=0;i<3;i++)rush(i,a.windup+i*.95,a.damage*(1+Math.min(3,c.memory.momentum||0)*.1));
  at('spent',a.duration-.1,()=>{c.memory.momentum=0;c.memory.exposedUntil=c.clock+.8;});break;
 case 'eagle-tempest':cyclone(a,c,t,dt,true);break;
 case 'turtle-stomp':
  at('tell',0,()=>mark(c.body,2,a.windup,()=>{},'none'));at('stomp',a.windup,()=>{if(!t.untargetable&&c.distance(c.body,t.pos)<=a.range)ring(c.body,a.damage,10);});break;
 case 'turtle-headbutt':
  {const d=rush('headbutt',a.windup,a.damage);if(d?.done&&!d.rocks){d.rocks=true;for(let i=1;i<=3;i++){const p=c.add(d.from,c.mul(c.sub(d.to,d.from),i/3));mark(p,1,.5,()=>c.object('rock',p,35,.8,5,{solid:true,src}));}}}break;
 case 'turtle-spin':
  rollShell(a,c,dt,t);break;
 case 'turtle-rockfall':
  at('tell',0,()=>channel('head',.08));
  for(let wave=0;wave<2;wave++)at('stones'+wave,wave*a.interval,()=>{
   if(c.memory.channel?.broken)return;
   const sharedHits=new Set();
   for(const p of aimPoints(a.count/2))mark(p,1.2,a.windup+.35,()=>{
    if(c.memory.channel?.broken)return;
    hurt(p,1.2,a.damage,{sharedHits});c.object('rock',p,20,.7,4,{solid:true,src});
   });
  });break;
 case 'turtle-fissure':
  at('tell',0,()=>{a.from=[...c.body];a.to=predict(t,.35);c.telegraphLine(a.from,a.to,1.8,a.windup);});
  at('crack',a.windup,()=>fracture(c,a,src));break;
 case 'turtle-fortify':
  at('rocks',0,()=>{channel('shell',.12);a.rocks=[];for(const side of [-1,1])for(const z of [-1,1])a.rocks.push(c.object('rock',c.add(c.body,[side*2,0,z*2]),24,.6,3,{src,formingArmor:true}));});
  for(const e of a.rocks||[]){
   e.from??=e.p;const u=Math.min(1,a.age/a.duration)**3;
   e.p=c.add(e.from,c.mul(c.sub(c.body,e.from),u));e.root.position.fromArray(e.p);e.root.position.y=u*1.3;
  }
  at('armor',a.duration-.1,()=>{const count=(a.rocks||[]).filter(e=>!e.dead).length;c.gainArmor(c.maxHp*.025*count);for(const e of a.rocks||[])c.destroy(e);});break;
 case 'turtle-collapse':
  at('rise',0,()=>{c.pose.lean=-.25;const p=predict(t,.35);mark(p,2.5,a.windup+.3,()=>hurt(p,2.5,a.damage));});
  at('collapse',a.windup+.3,()=>{ring(c.body,a.damage*.8,11);});break;
 case 'turtle-labyrinth':
  at('pillars',0,()=>{
   a.pillars=[];const b=c.attackBounds(),mid=(b.minZ+b.maxZ)/2;
   for(let j=0;j<12;j++){
    const angle=j*2.4,dist=4+j%3*3.1;
    const p=c.fitBody([Math.sin(angle)*dist,0,mid+Math.cos(angle)*dist],'land');
    mark(p,.94,.9+j*.12,()=>{
     const pillar=c.object('rock',p,40,.76,7,{solid:true,src,height:5});
     const stone=pillar.root.children[1];
     stone.scale.y=5;stone.position.y=2.5;
     pillar.update=()=>{pillar.root.position.y=-5*Math.max(0,1-pillar.age/.34);};
     a.pillars.push(pillar);
    });
   }
  });
  at('fall-warning',a.duration-1.85,()=>{
   for(const e of a.pillars||[]){
    if(e.dead)continue;
    const end=c.add(e.p,c.mul(direction(e.p,predict(t,.3)),5));
    e.fallWarning=c.telegraphLine(e.p,end,1.52,1.25);
    const start=e.age;
    e.root.rotation.order='YXZ';e.root.rotation.y=c.angle(e.p,end);
    e.update=()=>{e.root.rotation.x=Math.PI*.5*c.clamp((e.age-start-.7)/.55,0,1)**2;};
    later(1.25,()=>{if(!e.dead){c.attackLine(e.p,end,.76,a.damage,{},src);c.destroy(e);}});
   }
  });break;
 case 'gold-double':
  swipe(0,a.windup,5,Math.PI*.8);swipe(1,a.windup+.45,5,Math.PI*.9);at('edge',a.windup+.45,()=>{if(a.swipes?.[1]?.released)fan(1,.1,null,{style:'goldarc',piercing:true});});break;
 case 'gold-fan':
  at('fan',a.windup,()=>fan(Math.min(11,remainingFeathers(c)),1.5,null,{style:'feather',armorPiercing:true,featherLife:8}));break;
 case 'gold-hunt':
  at('homing',a.windup,()=>{for(let i=0,n=Math.min(4,remainingFeathers(c));i<n;i++)fire([c.body[0]+(i-1.5)*.3,1.5,c.body[2]],c.sub(predict(t,.25),c.body),{style:'feather',homing:2.3,homingTime:.9,targetId:t.id,featherLife:8});});break;
 case 'gold-reflect':
  at('tell',0,()=>mark(c.body,2,a.windup,()=>{},'none'));at('shield',a.windup,()=>{c.memory.counter={kind:'gold',until:c.clock+a.duration-a.windup,used:false};const e=c.entity('guard-stance',[...c.body],{life:a.duration-a.windup});e.root.position.y=1.4;const m=c.circle([0,0,0],2,c.designColor,false,e.root);m.rotation.x=0;});break;
 case 'gold-recall':
  at('recall-warning',0,()=>{a.feathers=[...resources().feathers];for(const e of a.feathers)c.telegraphLine(e.p,c.body,.12,a.windup);});
  at('recall',a.windup,()=>{for(const e of a.feathers||[]){if(e.dead)continue;fire([e.p[0],1.5,e.p[2]],c.flat(c.sub(c.body,e.p)),{style:'feather',damage:a.damage,homing:0,piercing:true,life:c.distance(e.p,c.body)/14+.1,featherLife:0});c.destroy(e);}});break;
 case 'gold-spin':
  for(let i=0;i<3;i++)swipe(i,a.windup+i*.35,6,Math.PI*1.7,a.damage*.7);break;
 case 'gold-array':
  at('array',a.windup,()=>{
   const b=c.attackBounds(),cx=(b.minX+b.maxX)*.5,cz=(b.minZ+b.maxZ)*.5;
   const anchors=resources().feathers.slice(0,8);
   for(let i=0,n=Math.min(8-anchors.length,remainingFeathers(c));i<n;i++){
    const angle=i*Math.PI*2/n;
    anchors.push(c.feather([cx+Math.sin(angle)*10,0,cz+Math.cos(angle)*10],8));
   }
   for(let i=0;i<anchors.length;i++){
    const from=anchors[i].p,to=anchors[(i+3)%anchors.length].p,delay=.8+.22*(i%3);
    c.telegraphLine(from,to,.65,delay);
    later(delay,()=>{
     if(anchors[i].dead||anchors[(i+3)%anchors.length].dead||c.wallContact(from,to,.32))return;
     const optics=c.bridge?.lightArts;
     if(optics?.activeRing?.()||optics?.optics.some(o=>o.kind==='mirror'&&o.life>0)){
      // A beam can pass its second anchor and reach the surrounding mirrors.
      const dir=direction(from,to);
      if(c.length(dir)>.01)optics.fire('enemy',{style:'guardian-gold-array',damage:a.damage*.7*(src.power??1),
        range:optics.activeRing()?40:c.distance(from,to),chargeTime:0},[from[0],1.5,from[2]],dir);
      return;
     }
     c.beam(c.add(from,[0,.65,0]),c.add(to,[0,.65,0]),.09,.3);
     c.attackLine(from,to,.32,a.damage*.7,{},src);
    });
   }
  });break;
 case 'gold-pierce':
  rush('pierce',a.windup,a.damage,{armorPiercing:true,armorReduction:.25});break;
 case 'gold-greatsword':
  at('gather',0,()=>{a.countFeathers=resources().feathers.length;
   for(const e of [...resources().feathers,...c.all('projectile').filter(e=>e.style==='feather')])c.destroy(e);
   for(let i=0;i<24;i++){
    const angle=i*Math.PI/12;
    const e=c.entity('sword-shard',c.body,{life:1,src});
    c.mesh('cone',[0,0,0],[.09,1.35,.16],'#ffdf75',1,e.root);
    e.update=()=>{const r=6*(1-e.age);e.root.position.set(c.body[0]+Math.sin(angle+e.age)*r,1+4*e.age,c.body[2]+Math.cos(angle+e.age)*r);};
   }
   a.sword=c.entity('greatsword',[c.body[0],5,c.body[2]],{life:a.duration});a.sword.root.name='guardian-greatsword';a.sword.blade=c.mesh('cone',[0,0,0],[.45,8,.5],c.designColor,.9,a.sword.root);c.mesh('box',[0,-3.25,0],[2.6,.26,.35],'#ffbe45',1,a.sword.root);a.sword.root.rotation.order='YXZ';a.sword.update=()=>{const cut=a.sword.cut;if(!cut){a.sword.root.scale.setScalar(Math.min(1,a.sword.age));return;}const q=Math.min(1,(a.sword.age-cut.start)/.65),s=q*q*(3-2*q);a.sword.root.position.set((cut.from[0]+cut.to[0])/2,.6+(1-s)*4.4,(cut.from[2]+cut.to[2])/2);a.sword.root.rotation.set(-s*Math.PI/2,c.angle(cut.from,cut.to),0);a.sword.root.visible=a.sword.age-cut.start<1;};});
  for(let i=0;i<3;i++)at('cut'+i,a.windup+i*1.1,()=>{const from=[...c.body],to=predict(t,.3);c.telegraphLine(from,to,2,.65);a.sword.cut={from,to,start:a.sword.age};a.sword.blade.scale.y=Math.max(.1,c.distance(from,to));later(.65,()=>c.attackLine(from,to,1,a.damage,{},src));});
  at('rain',a.duration-1.15,()=>{for(const p of aimPoints(Math.min(12,6+Math.floor((a.countFeathers||0)/3)))){
    const blade=c.entity('sword-rain',p,{life:.76});
    c.mesh('cone',[0,0,0],[.17,2.8,.25],'#ffe391',1,blade.root).rotation.z=Math.PI;
    blade.update=()=>{blade.root.position.y=9-8*(blade.age/.76)**2;};
    mark(p,.9,.75,()=>{if(!c.wallContact(c.body,p,.45))hurt(p,.9,a.damage*.45);},'none');
   }});break;
 default:return false;
 }
 return true;
}
