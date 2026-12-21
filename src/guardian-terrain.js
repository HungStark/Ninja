import {groundContact,SHELL_RADIUS} from './guardian-shell.js';
const dot=(a,b)=>a[0]*b[0]+a[2]*b[2];
const standing=e=>!e.dead&&e.solid&&!e.root.rotation.x;
const nearest=(c,list,p)=>list.sort((a,b)=>c.distance(p,a.p)-c.distance(p,b.p));

// Player pillars use the same solid obstacle, health and cover rules as the boss's rocks.
export function raisePillar(c,p){
 const column=c.object('rock',p,35,.8,5,{solid:true,height:3,src:{type:'earth-orb'},playerPillar:true});
 const stone=column.root.children[1];
 stone.scale.y=3;stone.position.y=1.5;
 column.root.position.y=-3;
 column.update=()=>{column.root.position.y=-3*Math.max(0,1-column.age/.16)**2;};
 c.flash(p,1);
 return column;
}

function flyingStone(c,e,destination){
 const from=[e.p[0],(e.height||2.6)*.55,e.p[2]];
 const fx=c.entity('loose-rock',from,{life:.47});
 const rock=c.mesh('ridge',[0,0,0],[.5,.85,.5],'#ffffff',1,fx.root);
 rock.material.vertexColors=true;
 fx.update=()=>{
  const t=Math.min(1,fx.age/fx.life),p=c.add(from,c.mul(c.sub(destination,from),t*t));
  p[1]+=Math.sin(Math.PI*t)*1.3;fx.root.position.fromArray(p);rock.rotation.set(t*4,t*2,0);
 };
}
export function fracture(c,a,src){
 const r=c.distance(a.from,a.to),axis=c.unit(c.flat(c.sub(a.to,a.from)));
 const e=c.entity('crack',a.from,{axis,tip:a.from,life:r/10+5});
 const line=c.mesh('box',[0,.08,0],[.7,.1,.1],'#e5a464',.9,e.root);
 e.root.rotation.y=c.angle(a.from,a.to);
 e.update=()=>{
  if(e.closed)return;
  const span=Math.min(r,e.age*10),last=e.tip;
  line.position.z=span/2;line.scale.z=span;
  e.tip=c.add(a.from,c.mul(axis,span));e.closed=span>=r;
  for(const t of c.targets)if(!e.hit.has(t.id)&&c.along(t.pos,last,e.tip)<=1.35){
   e.hit.add(t.id);c.emit(a.damage,t,{ground:true},src);
  }
 };
}
function conduct(c,spike){
 const p=spike.headPosition;
 for(const e of c.all('crack')){
  if(c.along(p,e.p,e.tip)>.8)continue;
  const facing=dot(e.axis,spike.axis);
  if(!e.closed&&facing<=-Math.SQRT1_2&&c.distance(p,e.tip)<=1.25){
   e.closed=true;e.life=e.age+5;
   raisePillar(c,p);spike.life=0;return;
  }
  if(!e.closed&&facing<Math.SQRT1_2)continue;
  const end=e.closed?e.p:e.tip;
  const branches=nearest(c,c.all('crack').filter(x=>x!==e&&c.distance(x.p,end)<1),end).slice(0,2);
  const paths=[[p,end],...branches.map(x=>[end,x.tip])];
  for(const [from,to] of paths){c.beam(from,to,.35,.45);c.flash(to,1);}
  for(const [from,to] of paths){
   const dir=c.unit(c.flat(c.sub(to,from)));
   const d=groundContact(from,dir,c.distance(from,to),c.body,SHELL_RADIUS);
   if(d===null||c.controlLift>.5)continue;
   raisePillar(c,c.add(from,c.mul(dir,d)));
   c.bridge.hit('earth',spike.spell.damage,{guardianPart:'belly'});
   break;
  }
  spike.life=0;return;
 }
}
export function terrain(c){
 const rocks=c.all('rock'),a=c.action;
 for(const art of c.bridge.earthArts.effects){
  if(art.owner!=='player'||art.life<=0)continue;
  if(art.kind==='spikes'&&art.eruptedAt===undefined)conduct(c,art);
  if(art.kind==='wall'&&!art.checked){
   art.checked=true;
   const near=nearest(c,rocks.filter(e=>standing(e)&&art.wallRefs.some(w=>c.distance(w.p,e.p)<=1+e.r)),art.center)[0];
   if(near){
    art.reinforced=true;flyingStone(c,near,c.add(art.center,[0,1,0]));c.destroy(near.fallWarning);c.destroy(near);
    for(let i=0;i<art.nodes.length;i++){
     const node=art.nodes[i],w=art.wallRefs[i];
     const p=c.add(art.center,c.mul(c.sub(node.p,art.center),1.4));
     node.p=w.p=p;w.width*=1.4;node.part.position.fromArray(p);node.part.scale.x*=1.4;
    }
   }
  }
  if(art.kind==='gravity'){
   const targets=(r,filter)=>nearest(c,rocks.filter(e=>!e.dead&&filter(e)&&c.distance(e.p,art.center)<=r),art.center);
   if(art.age>=art.throwEnd&&art.boulders===undefined){
    const chosen=[...targets(5.5,e=>e.formingArmor),...targets(5.5,standing)].slice(0,2);
    art.boulders=chosen.length;
    for(const e of chosen){flyingStone(c,e,art.orb);c.beam(e.p,art.orb,.34,.55);c.destroy(e.fallWarning);c.destroy(e);}
   }
   if(art.boulders&&art.age>=art.landTime&&!art.burstRock){
    art.burstRock=true;
    for(const e of targets(6,x=>x.formingArmor).slice(0,art.boulders)){c.beam(art.center,e.p,.25,.35);c.destroy(e,true);}
   }
  }
  if(art.kind!=='quake'||!art.ticks||art.checkedTick===art.ticks||art.cancelled)continue;
  art.checkedTick=art.ticks;
  if(a?.type==='turtle-stomp'&&a.age<a.windup&&a.age>=a.windup-.5&&c.distance(art.center,c.body)<6.8){
   art.cancelled=true;c.interrupt(1.5);c.flash(c.body,2);continue;
  }
  const ring=c.all('arsenal-ring').find(e=>e.age>=.6&&Math.abs(c.distance(art.center,e.p)-e.r)<=5.8);
  if(ring){
   art.cancelled=true;(ring.gaps??=[]).push(art.center);c.flash(art.center,5.8);
   const counter=c.entity('counter-quake',art.center,{life:.48});
   const wave=c.circle([0,0,0],1,'#96ffe1',false,counter.root);
   counter.update=()=>{wave.scale.setScalar(5.8*Math.min(1,counter.age/.36));wave.material.opacity=.9*(1-counter.age/counter.life);};
  }
 }
}
export function shelterRing(c,e){
 if(!c.bridge||c.id!=='earth')return;
 e.cover??=[];
 const touch=(p,r)=>Math.abs(c.distance(p,e.p)-e.r)<=r;
 const cover=(p,r)=>{
  const axis=c.unit(c.flat(c.sub(p,e.p)));
  e.cover.push({p,r,axis,at:e.age});
  for(const sign of [-1,1])c.beam(p,c.add(p,c.mul(c.add(axis,c.mul([axis[2],0,-axis[0]],sign*r/Math.max(1,c.distance(e.p,p)))),8)),.06,.7);
 };
 for(const rock of c.all('rock'))if(standing(rock)&&touch(rock.p,rock.r)){cover(rock.p,rock.r);c.destroy(rock,true);}
 for(const w of c.bridge.earthArts.effects){
  if(w.kind!=='wall'||w.owner!=='player'||w.hp<=0||w.lastRing===e.id||!w.wallRefs.some(x=>touch(x.p,.75)))continue;
  cover(w.center,w.reinforced?5:3.5);w.lastRing=e.id;
  if(w.reinforced)w.reinforced=false;else w.hp=0;
 }
}
// The rendered front tests hundreds of points per frame. Use the same
// projection as collision detection without allocating a vector per point.
export function sheltered(c,e,p){
 if(e.gaps?.some(center=>c.distance(center,p)<=5.8))return true;
 if(!e.cover?.length)return false;
 const x=p[0]-e.p[0],z=p[2]-e.p[2],length2=x*x+z*z;
 for(const h of e.cover){
  if((p[0]-h.p[0])*h.axis[0]+(p[2]-h.p[2])*h.axis[2]<0)continue;
  const dx=h.p[0]-e.p[0],dz=h.p[2]-e.p[2];
  const q=Math.max(0,Math.min(1,(dx*x+dz*z)/(length2||1)));
  if((dx-q*x)**2+(dz-q*z)**2<=h.r*h.r)return true;
 }
 return false;
}
