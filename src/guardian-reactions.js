// Arena reactions use the live spell objects. Cosmetic trails never count as attacks.
import {transfer} from './guardian-elements-vfx.js';
import {guide,mirrorBind} from './guardian-links.js';
const dot=(a,b)=>a[0]*b[0]+a[2]*b[2];
const bearing=(c,a,b)=>c.unit(c.flat(c.sub(b,a)));
export function reverseGust(c,attack,start,end,width,damage){
 if(attack.reversed)return true;
 const wind=c.bridge?.windArts;
 const contact=wind?.contact('enemy',c.add(start,[0,1,0]),c.add(end,[0,1,0]),width);
 if(!contact)return false;
 attack.reversed=true;
 wind.deflect(contact);
 const to=c.add(start,[0,1,0]);
 // When the bird is already inside the field, show the returning front at the caster.
 const from=c.distance(contact.point,to)<.5?contact.s.position:contact.point,delta=c.sub(to,from);
 const echo=c.entity('return-gust',from,{life:.42,back:bearing(c,from,to)});
 for(let i=0;i<3;i++)c.circle([0,.1+i*.24,0],1+i*.27,'#8cfff0',false,echo.root);
 c.beam(from,to,.18,.32);
 echo.update=()=>{
  const q=Math.min(1,echo.age/.35);
  echo.root.position.fromArray(c.add(from,c.mul(delta,q)));
  if(q>=1){
   if(c.distance(c.body,to)<=width+1.5)c.bridge.hit('wind',damage);
   c.flash(to,2);c.destroy(echo);
  }
 };
 return true;
}
export function brace(c,attack,v){
 if(v.id!=='player')return false;
 if(attack.braced)return true;
 const ward=c.bridge?.revisedArts.active.find(e=>e.owner==='player'&&e.spell.id==='wind-barrier'&&!e.braced);
 if(!ward)return false;
 ward.braced=attack.braced=true;
 const d=bearing(c,c.body,v.pos);
 for(const side of [-3,3])c.beam(v.pos,c.add(v.pos,[side*d[2],.4,-side*d[0]]),.14,.32);
 return true;
}
export function contactReaction(c,s){
 if(!c.bridge||s.owner!=='player'||s.element!==c.id||s.reaction)return false;
 if(c.id==='lightning'&&s.style==='lance')return guide(c,s);
 if(c.id==='ice'&&s.style==='icebind')return mirrorBind(c,s);
 if(c.id==='fire'&&(s.orbitOrb||s.style==='dragon'))feedFire(c,s);
 const a=c.action;
 if(c.id==='wind'&&s.style==='tornado'&&a&&!a.caught&&/^eagle-(wing|grab|eight|triple)$/.test(a.type)){
  const dash=Object.values(a.dashes||{}).find(d=>d.from&&!d.done&&!d.hit.size);
  if(!dash)return false;
  const axis=bearing(c,dash.from,dash.to),front=c.add(c.body,c.mul(axis,1.35));
  if(dot(axis,c.unit(c.flat(s.v)))<=-Math.SQRT1_2&&c.along(front,s.old,s.p)<1.4+s.size){
   c.interrupt();c.flash(front,2);
   c.bridge.hit('wind',60,{style:'tornado',controlDuration:2});return true;
  }
 }
 return false;
}

const embers=c=>c.all('fire').filter(e=>!e.firewall&&!e.a);
function delay(c,p,time,run){
 const e=c.entity('delayed-hit',p,{life:time+.1});
 e.update=()=>{if(e.age>=time){c.destroy(e);run();}};
 return e;
}
function feedFire(c,s){
 const dragon=s.style==='dragon',max=dragon?2:1;
 s.fed??=0;if(s.fed>=max)return;
 const list=embers(c).filter(e=>c.along(e.p,s.old,s.p)<=(dragon?1.5:e.r)).sort((a,b)=>c.distance(a.p,s.old)-c.distance(b.p,s.old));
 for(const e of list.slice(0,max-s.fed)){
  transfer(c,e.p,s.p,'ember',.24);c.destroy(e);c.flash(e.p,1);
  const p=[...s.p],v=[...s.v],bank=c.action?.banks?.[s.fed];
  s.fed++;
  if(dragon){
   c.beam(p,c.bridge.enemyPos(),.24,.32);
   delay(c,p,c.distance(p,c.body)/30,()=>c.bridge.hit('fire',16,{guardianPart:bank==null?'torso':'tail-'+(bank*3+1)}));
  }else delay(c,p,.15,()=>c.bridge.shots.push({owner:'player',element:'fire',style:'volley',reaction:true,
   p,old:[...p],v,target:c.add(p,v),fieldRange:18,damage:6,size:.3,color:s.color,life:2,age:0,flightAge:0,phase:'flying',trail:0}));
 }
}
export function meteorFire(c,s,p){
 if(c?.id!=='fire'||s.owner!=='player')return;
 const list=embers(c).filter(e=>c.distance(p,e.p)<=5.5).sort((a,b)=>c.distance(p,a.p)-c.distance(p,b.p));
 list.slice(0,3).forEach((e,i)=>{
  transfer(c,e.p,c.body,'ember',.3+i*.14);c.destroy(e);
  const mid=c.mul(c.add(e.p,c.body),.5);
  const warning=delay(c,mid,.2*(i+1),()=>{
   c.beam(mid,c.add(mid,[0,4,0]),1,.38);c.flash(mid,2);
   if(c.distance(c.body,mid)<=2)c.bridge.hit('fire',12);
  });
  c.circle([0,0,0],2,'#ffb86b',false,warning.root);
 });
}
export function chargeSuns(c,a,t){
 const suns=a.suns.filter(e=>!e.dead);
 for(const e of embers(c).slice(0,3)){
  if(!suns.length)break;
  suns.sort((x,y)=>c.distance(e.p,x.p)-c.distance(e.p,y.p));
  const sun=suns.shift(),p=[...sun.p],yaw=c.angle(p,t.pos);
  transfer(c,e.p,c.add(p,[0,4,0]),'ember',.5);c.destroy(e);c.beam(e.p,c.add(p,[0,4,0]),.1,.5);
  const sweep=c.entity('solar-ray',p,{life:1.8});
  for(const side of [-1,1]){
   const ang=yaw+side*Math.PI/6;
   c.telegraphLine(p,c.add(p,[Math.sin(ang)*20,0,Math.cos(ang)*20]),.1,.8);
  }
  const beam=c.mesh('box',[0,.9,10],[.45,1,20],'#ffb864',.8,sweep.root);beam.visible=false;
  sweep.update=()=>{
   if(sweep.age<.8)return;
   const ang=sweep.root.rotation.y=yaw+(sweep.age-1.3)*Math.PI/3;
   beam.visible=true;
   for(const v of c.targets)if(!sweep.hit.has(v.id)&&c.along(v.pos,p,c.add(p,[Math.sin(ang)*20,0,Math.cos(ang)*20]))<.76){
    sweep.hit.add(v.id);c.emit(a.damage*.28,v,{},sun.src);
   }
  };
 }
}
