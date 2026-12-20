// Indices match the tail joints in the reference rig, in banks of three.
const banks={'fox-tail':1,'fox-step':2,'fox-orbit':0,'fox-firewalls':2,'fox-doubles':2,
 'fox-spiral':0,'fox-absorb':0,'fox-tail-rage':1,'fox-suns':0};
export function availableArt(type,m,clock){
 return !(m.disabledGroups?.[banks[type]]>clock);
}
export function foxVolley(a,c){
 const {at,predict,target,mark,hurt,swipe,src}=a.skillTools;
 const m=c.memory;
 if(!a.banks){
  const first=banks[a.type];
  a.banks=[first,(first+1)%3,(first+2)%3].filter(i=>!(m.disabledGroups?.[i]>c.clock)).slice(0,a.type==='fox-suns'?3:c.stage);
  m.tailHits=[0,0,0];
 }
 if(a.type==='fox-suns')return;
 for(const i of a.banks){
  if(i===1&&a.type!=='fox-tail'&&a.type!=='fox-tail-rage')swipe('barbs',.73,6,2.2,11);
  if(i===0)at('rain',.22,()=>{
   const t=target();if(!t)return;
   const center=predict(t,.35);
   for(let j=-1;j<=1;j++){
    const p=c.fit(c.add(center,[j*2.2,0,j*j])),delay=.8+Math.abs(j)*.25;
    const ball=c.entity('ember',p,{life:delay,src});
    c.mesh('orb',[0,0,0],[.38,.38,.38],'#ffae39',1,ball.root);
    ball.update=()=>{ball.root.position.y=7*(1-(ball.age/delay)**2);};
    mark(p,1.1,delay,()=>hurt(p,1.1,12),'flame');
   }
  });
  if(i===2&&i!==banks[a.type])at('ember-wall',.36,()=>{
   const t=target();if(!t)return;
   const q=predict(t,.3);
   for(const x of [-2.7,2.7])c.trail('fire',c.add(q,[x,0,-2]),c.add(q,[x,0,2]),.32,3,{dps:6,src});
  });
 }
}

export function legPart(part){return part.match(/(?:^|leg-)((?:front|back)-(?:left|right))/)?.[1];}
export function hitLimb(c,amount,shot){
 const m=c.memory,part=shot?.guardianPart||'',a=c.action;
 if(c.id==='fire'&&a?.banks){
  const index=Number(part.match(/tail-(\d+)/)?.[1]),bank=Math.floor(index/3);
  if(!a.banks.includes(bank))return;
  m.tailHits[bank]+=amount;
  if(m.tailHits[bank]<c.maxHp*.055)return;
  (m.disabledGroups??=[])[bank]=c.clock+5;
  for(const sun of a.suns||[])c.destroy(sun);
  m.channel=null;c.interrupt(1.2);
 }
 if(c.id!=='earth'||m.toppledUntil>c.clock)return;
 const leg=legPart(part);if(!leg)return;
 const parts=m.parts??={};
 parts[leg]=(parts[leg]||0)+amount*(shot.element==='lightning'?1.6:1);
 m.broken=Object.keys(parts).filter(k=>parts[k]>=c.maxHp*.09);
 m.brokenLegs=m.broken.length;
 if(m.broken.filter(k=>k.endsWith(leg.split('-')[1])).length>=2){
  m.toppledUntil=c.clock+4;m.channel=null;c.interrupt(4);
 }
}

// Only move the reticle, never the centre used for physics, bounds or AI.
export function focusPart(c){
 const a=c.action,m=c.memory;
 if(c.id==='earth'){
  if(m.toppledUntil>c.clock)return null;
  if(['turtle-spin','turtle-fortify','turtle-rockfall'].includes(a?.type))return 'head';
  const side=m.broken?.[0]?.split('-')[1]||'left';
  return (m.broken?.includes('front-'+side)?'back-':'front-')+side+'-knee';
 }
 if(a?.banks?.length)return 'tail-'+(a.banks[0]*3+1);
 if(c.id==='wind'&&a&&a.age<a.windup&&m.altitude>.45)return 'wing-left';
 if(a?.type==='dragon-absorb'&&a.age<a.windup)return 'spine';
 if(c.id==='dark'&&m.trueTellUntil>c.clock)return 'head';
 return null;
}
export function updateInstincts(c){
 const m=c.memory,a=c.action;
 if(m.toppledUntil&&m.toppledUntil<=c.clock){
  m.toppledUntil=0;m.broken=[];m.brokenLegs=0;m.parts={};
 }
 if(c.id==='wood'&&c.parasitized&&!m.parasite){
  const node=c.object('parasite',c.body,c.maxHp*.23,.85,1e6,{height:5});
  c.mesh('crystal',[0,2.35,0],[.65,.93,.65],'#992255',1,node.root);
  c.mesh('orb',[0,2.45,.37],[.36,.36,.36],'#ff908d',1,node.root);
  node.healthBar.position.y=node.barBack.position.y=3.6;
  node.onBroken=()=>{c.fighter.hp=Math.min(c.fighter.hp,c.maxHp*.48);c.interrupt(2);};
  m.parasite=node;
 }
 if(m.parasite&&!m.parasite.dead){
  const e=m.parasite,yaw=c.pose.yaw||0;
  e.p=c.fit(c.add(c.body,[Math.sin(yaw)*1.8,0,Math.cos(yaw)*1.8]));
  e.p[1]=c.controlLift;
  e.root.position.fromArray(e.p);e.root.rotation.y=yaw;
 }
 const roots=a?.roots?.filter(e=>!e.dead)||[];
 const anchors=a?.type==='wolf-incarnate'?a.nodes?.filter(e=>!e.dead&&!e.activationDelay):null;
 const focus=roots.find(e=>!e.activationDelay)||(m.parasite&&!m.parasite.dead?m.parasite:null)
  ||anchors?.find(e=>c.distance(e.p,c.body)>2);
 m.summary.focus=focus?[focus.p[0],focus.mainRoot?1.2:focus.anchor?.78:2.35+focus.p[1],focus.p[2]]:null;
 m.summary.weakPart=focusPart(c);
 m.summary.roots=roots.length;
 m.summary.parasite=m.parasite?.hp||0;
 m.summary.banks=a?.banks||[];
 m.summary.brokenLegs=m.brokenLegs||0;
 m.summary.night=m.nightUntil>c.clock;
 m.summary.feathersOnWing=remainingFeathers(c);
}
export function remainingFeathers(c){
 if(c.id!=='light')return 0;
 if(c.action?.type==='gold-greatsword')return 0;
 return Math.max(0,24-c.all('feather').length-c.all('projectile').filter(e=>e.style==='feather').length);
}
export function elementContact(c,shot,p,r,old=null){
 const el=shot.element;
 if(c.id==='dark'&&el==='light'&&(old?c.along(c.body,old,p):c.distance(c.body,p))<r+3){
  c.memory.hiddenUntil=0;c.memory.trueTellUntil=c.clock+2;c.reveal(2);
 }
 const tag=c.id==='fire'&&el==='water'?'fire':c.id==='lightning'&&el==='earth'?'electric':null;
 if(!tag)return;
 for(const e of c.all(tag)){
  if(!c.overlaps(e,p,r)&&!(old&&c.overlaps(e,old,r)))continue;
  c.destroy(e);c.flash(p,1,'#d1f6ff');
  if(tag==='fire'){
   const steam=c.entity('steam',c.flat(p),{life:.75});
   for(let i=-1;i<=1;i++)c.mesh('orb',[i*.42,.34,0],[.53,.68,.5],'#dcedff',.3,steam.root);
   steam.update=()=>{steam.root.position.y=steam.age*2;for(const m of steam.root.children)m.material.opacity=.3*(1-steam.age/.75);};
  }
 }
}
export function objectDamage(e,shot){
 if(shot.element==='fire'&&(e.plant||e.tag==='ice'||e.kind==='ice-spike'))return 2.5;
 if(shot.element==='earth'&&e.anchor)return 2;
 return 1;
}
