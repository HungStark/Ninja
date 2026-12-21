// A signature is scheduled once per beast phase. No timers are tied to wall time.
export const counters={
 water:{id:'water-reflect',type:'dragon-sky-ocean',fraction:.20,tip:'Dựng khiên khi hồ rút nước'},
 lightning:{id:'lightning-lance',type:'wolf-incarnate',fraction:.25,tip:'Phóng thương khi dây chuyển trắng'},
 earth:{id:'earth-barrier',type:'turtle-labyrinth',fraction:.25,tip:'Dựng tường rồi đứng trên nền đã neo'},
 dark:{id:'dark-reflect',type:'shadow-night',fraction:.30,tip:'Lặn bóng khi hàm sói khép'}
};
function shelter(c,q){
 const p=c.bridge.playerPos();
 if(c.id==='earth'){
  q.anchor=c.flat(p);
  c.circle([0,0,0],2.5,'#78ffcd',true,q.mark.root);
  c.circle([0,0,0],2.5,'#78ffcd',false,q.mark.root);
 }else{
  q.bubble=true;
  c.mesh('orb',[0,1,0],[1.4,1.5,1.4],'#6defff',.35,q.mark.root);
 }
}
function finish(c,q){
 q.active=false;q.done=true;c.destroy(q.mark);
 if(c.id!=='water')c.stun(1.5);
}
export function counterCast(c,spell){
 const q=c?.memory.challenge;
 if(!q?.active||q.time<=0||q.spell.id!==spell.id)return false;
 if(c.id==='lightning'){
  for(const wire of q.wires)if(wire.node&&!wire.node.dead)c.beam(c.bridge.playerPos(),wire.node.p,.15,.4);
  c.beam(c.bridge.playerPos(),c.bridge.enemyPos(),.24,.45);finish(c,q);
  c.bridge.hit('lightning',48,{style:'thunder'});return true;
 }
 if(c.id==='water'||c.id==='earth'){shelter(c,q);return true;}
 return false;
}
function danger(c,q){
 const p=c.bridge.playerPos(),root=q.mark.root;
 root.position.fromArray(q.anchor||c.flat(p));
 q.ring.scale.setScalar(.6+q.time);
 if(c.id==='lightning'){
  for(const wire of q.wires){
   const d=c.sub(wire.node?.dead?c.body:wire.node?.p||c.body,p),mid=c.mul(d,.5);
   wire.mesh.position.fromArray(c.add(mid,[0,1,0]));
   wire.mesh.scale.z=Math.max(.1,c.distance(p,c.add(p,d)));
   wire.mesh.rotation.y=Math.atan2(d[0],d[2]);
  }
 }
 if(c.id==='dark')q.jaws.forEach((tooth,i)=>{tooth.position.z=(i%2?-1:1)*(.12+q.time*.55);});
}
export function challengeTick(c,dt){
 const cfg=counters[c.id],m=c.memory,b=c.bridge;
 if(!b||!cfg||m.challenge?.done)return;
 if(!m.challenge&&c.fighter.hp<=.55*c.maxHp){
  const spell=b.spell(cfg.id);
  m.challenge={spell,tip:cfg.tip,ready:c.clock+spell.cooldown,type:cfg.type};
 }
 const q=m.challenge;
 if(!q)return;
 const a=c.action;
 if(!q.active){
  q.pending=c.clock>=q.ready&&c.fighter.hp<=.4*c.maxHp&&!b.player.controlTime;
  if(!a?.signature)return;
  const point=c.id==='water'?0:c.id==='lightning'?a.duration-.26:a.duration-.1;
  if(a.age<point)return;
  if(b.player.controlTime>0){a.age=point;return;}
  q.pending=false;q.active=true;q.time=3;
  q.mark=c.entity('signature',c.flat(b.playerPos()),{life:4});
  const root=q.mark.root;
  q.ring=c.circle([0,0,0],3,'#ff9153',false,root);
  if(c.id==='water'||c.id==='earth'){
   const old=b.walls.find(w=>w.owner==='player'&&w.element===c.id&&w.life>0&&w.hp>0&&c.distance(w.p,b.playerPos())<=(c.id==='water'?2.2:2));
   if(old){old.hp=0;shelter(c,q);}
  }else if(c.id==='dark'){
   q.jaws=Array.from({length:14},(_,i)=>c.mesh('box',[Math.floor(i/2)*.38-1.14,.25,0],[.18,.5,.18],'#d3adff',.84,root));
  }else{
   const nodes=a.nodes?.filter(e=>!e.dead)||[];
   q.wires=(nodes.length?nodes:[null]).map(node=>({node,mesh:c.line([0,1,0],[0,1,1],.14,'#ffffff',root)}));
  }
 }
 if(q.time>0){
  q.time=Math.max(0,q.time-dt);danger(c,q);
  if(q.time>0)return;
  if(q.bubble||q.anchor&&c.distance(q.anchor,b.playerPos())<=2.5||c.id==='dark'&&b.darkDomain.dives.some(d=>d.owner==='player'&&d.life>0)){
   c.flash(b.playerPos(),1);finish(c,q);return;
  }
 }
 if(b.player.invulnerableTime>0||b.player.lightningBird||b.player.birdPosition)return;
 finish(c,q);b.hurt(c.id,cfg.fraction);
 if(c.id==='earth')c.control(c.target('player'),'air',.8);
 if(c.id==='lightning'){const s=c.status('player');s.stacks=Math.min(3,s.stacks+1);s.stackTime=6;}
}
