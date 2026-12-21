import {transfer} from './guardian-elements-vfx.js';
// Connections are sampled in the floor plane, independently of model height.
function crossing(c,a,b,u,v){
 const d=c.sub(b,a),h=c.sub(v,u),k=c.sub(u,a),cross=(x,y)=>x[0]*y[2]-x[2]*y[0],den=cross(d,h);
 if(Math.abs(den)<1e-7)return null;
 const t=cross(k,h)/den,q=cross(k,d)/den;
 return t>=0&&t<=1&&q>=0&&q<=1?c.add(a,c.mul(d,t)):null;
}
const wires=c=>c.all('electric').filter(e=>e.left&&!e.left.dead&&!e.right.dead);
export function guide(c,s){
 if(s.guided)return false;
 const links=wires(c);
 let best;
 function visit(node,path,length){
  const last=path.at(-1);
  if(c.along(c.body,last.from,node.p)<1.5){
   const total=length+c.distance(last.from,c.body);
   if(!best||total<best.total)best={path:[...path.slice(0,-1),{...last,to:[...c.body]}],total};
   return;
  }
  if(path.length>=3)return;
  for(const link of links){
   if(path.some(x=>x.link===link))continue;
   const other=link.left===node?link.right:link.right===node?link.left:null;
   if(other)visit(other,[...path,{link,from:node.p,to:other.p}],length+c.distance(last.from,node.p));
  }
 }
 for(const link of links){
  const from=crossing(c,s.old,s.p,link.a,link.b)||(c.along(s.p,link.a,link.b)<.55?s.p:null);
  if(from)for(const node of [link.left,link.right])visit(node,[{from,to:node.p,link}],0);
 }
 if(!best)return false;
 const bolt=c.entity('guided-bolt',c.flat(best.path[0].from),{life:3});
 c.mesh('orb',[0,1,0],[.28,.28,.28],'#e1edff',1,bolt.root);
 let i=0;
 bolt.update=dt=>{
  const leg=best.path[i],axis=c.unit(c.flat(c.sub(leg.to,leg.from))),p=c.add(bolt.p,[0,1,0]);
  if(leg.link.dead){
   c.bridge.shots.push({...s,old:p,p,v:c.mul(axis,38),guided:true,damage:24,life:2});c.destroy(bolt);return;
  }
  const dist=c.distance(bolt.p,leg.to);
  bolt.p=c.add(bolt.p,c.mul(axis,Math.min(38*dt,dist)));bolt.root.position.fromArray(bolt.p);
  if(dist>38*dt)return;
  c.beam(leg.from,leg.to,.13,.2);
  if(++i===best.path.length){if(c.distance(c.body,bolt.p)<1.8)c.bridge.hit('lightning',24,{style:'lance'});c.destroy(bolt);}
 };
 return true;
}
export function arc(c,p,alreadyHit){
 if(c?.id!=='lightning')return;
 const paths=wires(c).flatMap(e=>[[e.a,e.b],[e.b,e.a]]).filter(([a])=>c.distance(p,a)<=4.5);
 paths.sort(([a,b],[u,v])=>c.distance(a,p)-c.distance(u,p)||c.distance(a,b)-c.distance(u,v));
 if(!paths.length)return;
 const [a,b]=paths[0];c.beam(a,b,.16,.32);
 if(!alreadyHit&&c.along(c.body,a,b)<=.5)c.bridge.hit('lightning',25,{style:'thunder'});
}
export function garden(c){
 const wood=c.bridge.natureArts.wood,a=c.action;
 for(const cloud of wood.clouds){
  if(cloud.owner!=='player'||cloud.age<.35||!cloud.seed||cloud.seed.used)continue;
  const bud=c.all('flower').find(e=>!e.infected&&e.age<e.delay&&c.distance(e.p,cloud.center)<=wood.cloudRadius(cloud));
  if(!bud)continue;
  transfer(c,cloud.center,bud.p,'stolen',.38);
  cloud.seed.used=true;bud.infected=cloud.seed.spell;
  c.mesh('orb',[0,1,0],[.7,.7,.7],'#ad54f9',.85,bud.root);
 }
 if(a?.type!=='stag-transfer'||a.age>=a.windup||!a.draining)return;
 for(const vine of wood.attacks){
  if(vine.owner!=='player'||vine.kind!=='vinebind'||vine.linked||vine.hit[0])continue;
  const options=[];
  for(const plant of vine.plants)for(const node of a.plants||[]){
   if(node.dead||node.severed)continue;
   const point=crossing(c,plant.p,vine.target,node.p,c.body);
   if(point)options.push({point,node,at:.85*c.distance(plant.p,point)/Math.max(.01,c.distance(plant.p,vine.target))});
  }
  const first=options.sort((x,y)=>x.at-y.at)[0];
  if(!first||vine.age<first.at)continue;
  vine.linked=true;
  const {node,point}=first;
  transfer(c,point,c.body,'sap',.3);c.beam(point,c.body,.14,.3);
  vine.linkEnd=vine.age+.3;
  const link=c.entity('sap',point,{life:.4});
  link.update=()=>{
   if(link.age<.3)return;
   c.destroy(link);vine.linkEnd=0;
   if(node.dead||c.action!==a||a.age>=a.windup||c.memory.channel?.broken)return;
   node.severed=true;vine.hit[0]=true;
   // Binding cancels the cast. Preserve the other plants' scheduled heals.
   const rest=c.entity('sap-return',point,{life:a.windup-a.age+.1});
   const due=a.windup-a.age;
   rest.update=()=>{
    if(rest.age<due)return;
    for(const plant of a.plants)if(!plant.dead&&!plant.severed){
     c.fighter.hp=Math.min(c.maxHp,c.fighter.hp+c.maxHp*.025);c.destroy(plant);
    }
    c.destroy(rest);
   };
   c.bridge.hit('wood',18,{style:'vinehit',controlDuration:2});
  };
 }
}
export function mirrorStep(c,a,i,time){
 const {at}=a.skillTools;
 at('shine'+i,Math.max(0,time-.65),()=>{
  const mirrors=c.all('ice-spike').filter(e=>e.mirror);
  if(mirrors.length<2)return;
  const entry=mirrors[i%mirrors.length],exit=mirrors[(i+1)%mirrors.length];
  c.memory.pair={entry,exit,a};c.flash(entry.p,1);c.flash(exit.p,1);c.beam(entry.p,exit.p,.09,.5);
 });
 at('mirror-'+i,Math.max(0,time-.08),()=>{
  const pair=c.memory.pair;c.memory.pair=null;
  if(!pair||pair.a!==a||pair.entry.dead||pair.exit.dead)return;
  c.teleport(pair.exit.p);
  if(pair.until>=c.clock){
   c.destroy(pair.entry);c.destroy(pair.exit);
   c.bridge.hit('ice',pair.damage,{style:'icebind',controlDuration:2});c.interrupt();
  }
 });
}
export function mirrorBind(c,s){
 const pair=c.memory.pair;
 if(!pair||pair.a!==c.action||pair.entry.dead||pair.exit.dead||c.along(pair.entry.p,s.old,s.p)>1)return false;
 pair.until=c.clock+1;pair.damage=s.damage;c.flash(pair.exit.p,1.6);return true;
}
export function shell(c,ball,armor){
 ball.initialRadius??=ball.spell.radius;
 ball.armor=Math.max(0,armor);
 const radius=ball.initialRadius+.4*Math.ceil(ball.armor/15);
 ball.spell={...ball.spell,radius};ball.root.scale.setScalar(radius/ball.initialRadius);
 c.flash(ball.p,radius);
}
export function collectIce(c){
 for(const ball of c.bridge.natureArts.balls){
  if(ball.owner!=='player'||ball.phase!=='rolling')continue;
  ball.layers??=0;
  for(const e of c.all('ice'))if(ball.layers<2&&c.distance(ball.p,e.p)<=e.r){
   transfer(c,e.p,ball.p,'frost',.32);c.destroy(e);ball.layers++;shell(c,ball,(ball.armor||0)+15);
  }
 }
}
export function blockShot(c,e,s){
 if(!c.bridge)return false;
 if(c.id==='ice'){
  for(const b of c.bridge.natureArts.balls)if(b.armor&&c.along(b.p,s.old,s.p)<=b.spell.radius+s.size){
   const used=Math.min(s.damage,b.armor);shell(c,b,b.armor-used);s.damage-=used;return s.damage<=0;
  }
 }
 if(c.id!=='light'||e.src.type!=='gold-recall'||e.style!=='feather')return false;
 const optics=c.bridge.lightArts;
 for(const o of optics.optics){
  if(o.kind!=='mirror'||o.owner!=='player'||o.life<=0)continue;
  const h=optics.mirrorHit(s.old,c.unit(s.v),o,c.length(c.sub(s.p,s.old)),s.size);
  if(!h)continue;
  o.held??=0;
  if(o.held>=2){
   if(optics.redirect(s,[],c.bridge.walls)&&s.owner==='player'){
    c.bridge.shots.push({...s,life:3,v:c.mul(s.v,e.speed),age:0,trail:0,color:'#fff0a2',style:'lightray'});return true;
   }
   return !!s.consumedByDefense;
  }
  o.held++;
  const sub=c.entity('submirror',h.point,{life:4});
  transfer(c,e.p,h.point,'prism',.3);c.mesh('box',[0,0,0],[.76,1,.14],'#ffe98d',.8,sub.root);c.flash(h.point,.8);return true;
 }
 return false;
}
export function bounce(c,spell,p){
 if(c?.id!=='light'||!['lightray','rainbowray'].includes(spell.style))return false;
 const target=c.bridge.enemyPos(),range=spell.range||55;
 const clear=(a,b)=>!c.wallContact(a,b,.06);
 const mirrors=c.all('submirror').filter(o=>clear(o.p,target)&&c.distance(o.p,target)<=range);
 for(const o of mirrors){
  c.beam(o.p,target,.12,.35);c.bridge.hit('light',spell.damage*.3);c.destroy(o);
 }
 const guard=c.memory.counter;
 if(mirrors.length||spell.style!=='lightray'||guard?.kind!=='gold'||guard.used||guard.until<=c.clock)return false;
 const cost=e=>c.distance(p,e.p)+c.distance(e.p,target);
 const f=c.all('feather').filter(e=>!(e.dull>c.clock)&&cost(e)<=range&&clear(p,e.p)&&clear(e.p,target)&&
  Math.cos(c.angle(target,e.p)-(c.pose.yaw||0))<-.25).sort((a,b)=>cost(a)-cost(b))[0];
 if(!f)return false;
 transfer(c,f.p,target,'prism',.32);f.dull=c.clock+2;guard.used=true;c.flash(f.p,.9);c.beam(p,f.p,.14,.25);c.beam(f.p,target,.14,.25);
 c.bridge.hit('light',25);c.interrupt(.7);return true;
}
