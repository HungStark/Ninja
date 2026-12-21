import {updateInstincts,hitLimb,legPart,remainingFeathers} from './guardian-instincts.js';
import {createGuardianBossCombat} from './guardian-moba-combat.js';
import {GUARDIAN_ARSENAL_DESIGNS} from './guardian-arsenal-data.js';
import {createGuardianCombatDirector} from './guardian-combat-director.js';
import {updateStormSkill} from './guardian-arsenal-storm.js';
import {updateSkySkill} from './guardian-arsenal-sky.js';
import {updateLifeSkill} from './guardian-arsenal-life.js';
import {arsenalResources} from './guardian-arsenal-patterns.js';

function updateSkill(a,c,dt){
 if(!c.target(a.targetId)&&!c.choose(true))return;
 if(!updateStormSkill(a,c,dt)&&!updateSkySkill(a,c,dt)&&!updateLifeSkill(a,c,dt))throw Error('Missing guardian skill: '+a.type);
}
function tick(c,dt){
 const m=c.memory,r=arsenalResources(c);m.replays=(m.replays||[]).filter(e=>c.clock-e.at<7).slice(-6);
 for(const e of [...c.all('vortex'),...c.all('prison')])if(e.updateArsenal&&!e.dead)e.updateArsenal(dt);
 if(m.prison?.dead)m.prison=null;
 for(const e of r.plants){const maturity=e.age>2?1:0;if(maturity&&!e.growth){e.growth=1;e.damage=(e.damage||0)*1.2;}}
 if(c.id==='wind')m.momentum=Math.min(5,(m.momentum||0)+dt*(c.action?.role==='pursuit'?1:.15));
 if(c.id==='ice'){
  const onIce=r.ice.some(e=>c.distance(e.p,c.body)<e.r);if(onIce)m.iceSpeed=1.4;else m.iceSpeed=1;
  m.drift??={};for(const t of c.targets){const icy=r.ice.some(e=>c.distance(e.p,t.pos)<e.r),old=m.drift[t.id]||[0,0,0],v=t.velocity||[0,0,0];let drift=old.map((x,i)=>(x*Math.exp(-dt*5)+(v[i]-x)*dt*2)*(icy?1:0));const speed=Math.hypot(...drift);if(speed>1.3)drift=drift.map(x=>x/speed*1.3);m.drift[t.id]=drift;if(icy)c.moveTarget(t,c.add(t.pos,c.mul(drift,dt)));}
 }
 m.summary={realm:c.id==='water'?(/absorb|sky-ocean/.test(c.action?.type)?'abyss':c.action?.type==='dragon-submerge'?'dragon':'water'):null,stage:c.stage,pressure:m.pressure||0,momentum:Math.round((m.momentum||0)*10)/10,tailGroupsDisabled:(m.disabledGroups||[]).filter(until=>until>c.clock).length,afterimages:r.images.length,feathers:r.feathers.length,plants:r.plants.length,ice:r.ice.length,brokenLegs:m.brokenLegs||0,toppled:(m.toppledUntil||0)>c.clock,trueTell:(m.trueTellUntil||0)>c.clock,counter:m.counter&&m.counter.until>c.clock?m.counter.kind:null};
 updateInstincts(c);
 challengeTick(c,dt);
 if(c.bridge&&c.id==='earth')terrain(c);
 if(c.bridge&&c.id==='wood')garden(c);
 if(c.bridge&&c.id==='ice')collectIce(c);
 const ready=c.bridge?.ready;
 if(ready)showContact(c,ready);
 const q=m.challenge;
 if(q)m.summary.challenge={id:q.spell.id,active:!!q.active,time:q.time,done:!!q.done};
}
// Mark a live candidate once on completing a seal, never allocate one per frame.
function showContact(c,spell){
 const m=c.memory;
 if(spell.element!==c.id||m.previewUntil>c.clock&&m.previewId===spell.id)return;
 m.previewUntil=c.clock+.5;m.previewId=spell.id;
 const id=spell.id,a=c.action,p=c.bridge.playerPos();
 let targets=[];
 if(['fire-volley','fire-lance','fire-meteor'].includes(id)){
  const meteor=id==='fire-meteor';
  targets=c.all('fire').filter(e=>!e.firewall&&(meteor?c.distance(e.p,c.body)<=5.5:c.along(e.p,p,c.body)<=(id==='fire-lance'?1.5:e.r)));
 }else if(id==='ice-lance'&&m.pair?.a===a)targets=[m.pair.entry];
 else if(id==='ice-orb')targets=c.all('ice');
 else if(id==='wood-orb')targets=c.all('flower').filter(e=>!e.infected&&e.age<e.delay);
 else if(id==='wood-lance'&&a?.draining)targets=a.plants||[];
 else if(id==='earth-orb')targets=c.all('crack');
 else if(id==='earth-reflect'||id==='earth-barrier')targets=c.all('rock').filter(e=>e.solid||e.formingArmor);
 else if(id==='lightning-lance'||id==='lightning-thunder')targets=c.all('electric');
 else if(id==='water-lance'||id==='water-barrier'||id==='dark-domain')targets=[{p:c.body}];
 else if(id==='wind-volley'&&/^eagle-(wing|grab|eight|triple)$/.test(a?.type))targets=[{p:c.body}];
 for(const e of targets.slice(0,3))if(!e.dead){
  const mark=c.entity('spell-contact',c.flat(e.p),{life:.48});
  c.circle([0,0,0],.86,'#a1ffe1',false,mark.root);
  mark.update=()=>{
   if(e.dead||c.bridge?.ready?.id!==id){c.destroy(mark);return;}
   mark.root.position.fromArray(c.flat(e.tip||e.p));mark.root.scale.setScalar(.8+mark.age);
  };
 }
}
function defense(c,shot){
 if(!shot)return null;
 if(c.id==='water'&&c.memory.altitude<-2.8&&!['waterbubbles','prison','tsunami','meteor','thunder','earthgravity','earthquake','jacob'].includes(shot.style))return {multiplier:0,reflect:0};
 const m=c.memory,part=shot?.guardianPart||'',counter=m.counter,dir=shot?.v||[0,0,0],yaw=c.pose.yaw||0,front=dir[0]*Math.sin(yaw)+dir[2]*Math.cos(yaw)<-.2;
 if(c.id==='water'&&c.action?.type==='dragon-absorb'&&c.action.age<c.action.windup&&/torso|serpent|spine|neck|belly|chest/.test(part))return {multiplier:1.5,reflect:0};
 if(c.id==='earth'){
  // Ground strikes reach the underside even while the head is tucked.
  if(part==='belly'||['earthspikes','earthcraterspikes','earthquake'].includes(shot.style))return {multiplier:1,reflect:0};
  if(c.action?.type==='turtle-spin'||/shell|scute/.test(part))return {multiplier:.15,reflect:0};
  // The rig uses the same torso mesh for the back and the upturned belly.
  if(/torso/.test(part))return {multiplier:m.toppledUntil>c.clock?1:.15,reflect:0};
  if(/head|beak/.test(part)||legPart(part)||m.exposedUntil>c.clock)return {multiplier:1,reflect:0};
 }
 if((m.exposedUntil||0)>c.clock)return {multiplier:1.5,reflect:0};
 if(counter&&counter.until>c.clock&&!counter.used){
  if(!front){counter.used=true;c.interrupt(.7);return {multiplier:1.25,reflect:0};}
  if(counter.kind==='gold')return {multiplier:.3,reflect:.45};
  counter.used=true;const type=counter.kind==='wolf'?'wolf-bite':'shadow-stalk';c.forceSkill(type,c.targets[0]?.id);return {multiplier:.15,reflect:0};
 }
 if(c.id==='light')return {multiplier:1.35-.7*remainingFeathers(c)/24,reflect:0};
 return null;
}
function onDamage(c,amount,shot){
 if(!(amount>0))return;const m=c.memory,part=shot?.guardianPart||'';
 hitLimb(c,amount,shot);
 const validChannel=m.channel?.kind==='pressure'?/underbelly|belly-scale|chest|torso|spine|serpent|neck/.test(part):m.channel?.kind==='head'?/head|skull|muzzle|beak|nose/.test(part):true;if(c.id!=='fire'&&m.channel&&validChannel&&m.channel.until>c.clock&&!m.channel.broken){m.channel.hp-=amount;if(m.channel.hp<=0){m.channel.broken=true;c.interrupt(1.2);}}
 if(c.id==='wind'&&/wing|feather/.test(part)&&m.altitude>.45&&!(m.groundedUntil>c.clock)){
  m.wingDamage=(m.wingDamage||0)+amount;
  if(m.wingDamage>=c.maxHp*.07){
   m.wingDamage=0;m.momentum=0;m.groundedUntil=c.clock+2.6;
   c.interrupt(2.6);
  }
 }
}
import {garden,collectIce} from './guardian-links.js';
import {terrain} from './guardian-terrain.js';
import {challengeTick} from './guardian-challenge.js';
import {contactReaction} from './guardian-reactions.js';
function intercept(c,shot){
 if(contactReaction(c,shot))return true;
 for(const e of c.all('vortex'))if(e.movingVortex&&e.stored.length<8&&c.along(e.p,shot.old,shot.p)<e.r+(shot.size||.1)){e.stored.push({damage:shot.damage});c.flash(e.p,.4);return true;}
 return false;
}
export function createGuardianArsenalCombat(scene){return createGuardianBossCombat(scene,{requireTelegraphs:true,designs:GUARDIAN_ARSENAL_DESIGNS,createDirector:createGuardianCombatDirector,updateSkill,tick,defense,onDamage,intercept,hidden:c=>(c.memory.hiddenUntil||0)>c.clock,breakPrison:()=>false});}
