// Horizontal distances along a unit ray. The spike and the spinning shell
// share a footprint, even if the auto-aim point is currently on a knee.
export const SHELL_RADIUS=1.85;
const dot=(a,b)=>a[0]*b[0]+a[2]*b[2];
export function groundContact(from,dir,limit,p,r){
 const x=p[0]-from[0],z=p[2]-from[2],near=x*x+z*z-r*r;
 if(near<=0)return 0;
 const along=x*dir[0]+z*dir[2],disc=along*along-near;
 if(along<0||disc<0)return null;
 const d=along-Math.sqrt(disc);
 return d<=limit?d:null;
}

function border(c,dir,limit){
 const b=c.bounds(),p=c.body;
 if(b.key==='ring'){
  // Bounds already include the beast's clearance from the arena edge.
  const center=[(b.minX+b.maxX)/2,0,(b.minZ+b.maxZ)/2],r=(b.maxX-b.minX)/2;
  const v=c.sub(p,center),k=dot(v,dir);
  const d=Math.max(0,Math.sqrt(Math.max(0,k*k+r*r-dot(v,v)))-k);
  if(d<=limit)return {d,n:c.unit(c.add(v,c.mul(dir,d)))};
 }else{
  let hit;
  for(const i of [0,2]){
   if(Math.abs(dir[i])<1e-6)continue;
   const edge=i===0?(dir[i]>0?b.maxX-1.1:b.minX+1.1):(dir[i]>0?b.maxZ-1.1:b.minZ+1.1);
   const d=Math.max(0,(edge-p[i])/dir[i]);
   if(d<=limit&&(!hit||d<hit.d))hit={d,n:i===0?[1,0,0]:[0,0,1]};
  }
  return hit;
 }
}

function nextContact(c,a,limit){
 const from=c.body,dir=a.dir;
 let hit=border(c,dir,limit);
 function test(p,r,obstacle){
  const d=groundContact(from,dir,hit?.d??limit,p,a.radius+r);
  if(d===null)return;
  const offset=c.flat(c.sub(c.add(from,c.mul(dir,d)),p));
  // A pillar can rise under an already moving shell. Let it leave the far side.
  if(d===0&&dot(offset,dir)>0)return;
  const n=c.length(offset)>.001?c.unit(offset):c.mul(dir,-1);
  hit={d,n,obstacle};
 }
 for(const rock of c.all('rock'))if(rock.solid&&rock.hp>0)test(rock.p,rock.r,rock);
 for(const wall of c.bridge?.walls||[])if(wall.earthEffect&&wall.hp>0&&wall.life>0)test(wall.p,wall.width/2,wall);
 return hit;
}

// Keep the last part of the eruption visible even when a spinning shell
// breaks a new pillar on its first frame. The debris has no collision.
function shatter(c,rock){
 const fx=c.entity('broken-pillar',rock.p,{life:.48});
 const height=rock.height||2.6;
 fx.root.add(rock.root.children[1]);
 const stone=fx.root.children[0],rise=rock.root.position.y;
 for(let i=0;i<7;i++)c.mesh('shard',[0,0,0],[.26,.4,.3],i%2?'#a4683c':'#e8b56e',1,fx.root);
 fx.update=()=>{
  const t=Math.max(0,(fx.age-.12)/.36);
  stone.position.y=height/2+rise*Math.max(0,1-fx.age/.09)-height*Math.min(1,3*t);
  for(let i=1;i<fx.root.children.length;i++){
   const chip=fx.root.children[i],angle=i*2.4;
   chip.visible=t>0;
   chip.position.set(Math.sin(angle)*t*1.9,height*(.35+.25*(i%3))*(1-t)+4*t*(1-t)-.42*t,Math.cos(angle)*t*1.9);
   chip.rotation.set(i+4*t,angle,5*t);
  }
 };
}

function warnPass(c,a,distance,lead){
 const length=nextContact(c,a,distance)?.d??distance;
 if(length>1e-4)c.telegraphLine(c.body,c.add(c.body,c.mul(a.dir,length)),a.radius*2,lead);
}

export function rollShell(a,c,dt,t){
 const {at,src,direction}=a.skillTools;
 at('roll',0,()=>{
  // Lock the first lane at the tell. Only physical contacts steer later passes.
  a.dir=direction(c.body,t.pos);
  if(!c.length(a.dir))a.dir=[0,0,1];
  a.struck=new Map();a.bounces=0;
  a.spinYaw=Math.atan2(a.dir[0],a.dir[2]);
  warnPass(c,a,a.speed*(a.duration-a.windup),a.windup);
 });
 c.pose.y=0;c.pose.yaw=a.spinYaw;
 let remaining=a.speed*Math.max(0,Math.min(a.duration,a.age)-Math.max(a.windup,a.age-dt));
 // Resolve the first contact and spend the remaining distance on the reflected path.
 for(let i=0;i<6&&remaining>1e-6;i++){
  const from=c.body,hit=nextContact(c,a,remaining),step=hit?.d??remaining;
  c.setBody(c.add(from,c.mul(a.dir,step)),'roll');
  for(const victim of c.targets){
   const last=a.struck.get(victim.id);
   if(last?.pass===a.bounces||victim.untargetable||victim.pos[1]>3.5)continue;
   const reach=a.radius+.45*(victim.hitboxScale||1);
   const contact=groundContact(from,a.dir,step,victim.pos,reach);
   if(contact===null)continue;
   // A bounce at somebody's feet must not double-hit the same contact.
   const time=Math.min(a.age,a.duration)-(remaining-contact)/a.speed;
   if(last&&(time-last.time<.5||contact===0))continue;
   a.struck.set(victim.id,{pass:a.bounces,time});
   c.emit(a.damage,victim,{ground:true},src);
  }
  if(!hit)break;
  const {n,obstacle}=hit;
  if(obstacle?.earthEffect)obstacle.hp=0;
  else if(obstacle){
   shatter(c,obstacle);
   c.destroy(obstacle.fallWarning);
   c.explodeObject(obstacle,12,5,{src});
  }
  const incidence=dot(a.dir,n);
  a.dir=c.unit(c.sub(a.dir,c.mul(n,2*incidence)));
  if(!obstacle&&c.bounds().key==='ring'&&Math.abs(incidence)<.12)a.dir=c.unit(c.sub(a.dir,c.mul(n,.18)));
  a.bounces++;
  c.flash(obstacle?.p||c.body,1.4);
  remaining-=step;
  const left=remaining+a.speed*Math.max(0,a.duration-a.age);
  if(left>0)warnPass(c,a,left,Math.min(.45,left/a.speed));
 }
}
