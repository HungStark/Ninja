// Resolve only an active wave front, never a warning or a patch of foam.
const dot=(x,y)=>x[0]*y[0]+x[2]*y[2];
export function tide(c,e,angle=null){
 if(!c.bridge)return;
 const b=c.bridge,radial=angle!==null;
 const axis=p=>radial?c.unit(c.flat(c.sub(p,e.p))):e.v;
 const front=p=>{
  const v=axis(p),d=c.sub(p,e.p),side=d[0]*v[2]-d[2]*v[0];
  if(radial)return Math.abs(c.distance(p,e.p)-e.r)<.85&&Math.cos(c.angle(e.p,p)-angle)<=Math.cos(.46);
  return Math.abs(dot(d,v))<e.r+.65&&Math.abs(side)<e.width/2&&(!e.gap||Math.abs(side-e.gapOffset)>e.gap/2);
 };
 const open=(p,r)=>{
  const v=axis(p);
  (e.openings??=[]).push({p:[...p],v,r,start:e.age});
  const marker=c.entity('foam-gap',c.flat(p),{life:e.life-e.age});
  c.circle([0,0,0],r,'#81ffcf',true,marker.root);
  marker.update=()=>marker.root.position.fromArray(c.add(c.flat(p),c.mul(v,marker.age*(radial?8:e.speed))));
 };
 for(const w of b.walls)if(w.owner==='player'&&w.element==='water'&&w.hp>0&&w.life>0&&front(w.p)&&dot(w.normal,axis(w.p))<0){
  w.life=w.hp=0;open(w.p,2);c.flash(w.p,2);
 }
 for(const s of b.shots){
  if(s.owner!=='player'||s.style!=='tsunami'||s.phase!=='flying'||s.joined)continue;
  const n=s.normal,side=[n[2],0,-n[0]];
  for(let x=0;x<=s.width;x++){
   const p=c.add(s.p,c.mul(side,(x%2?-1:1)*Math.ceil(x/2)));
   if(!front(p))continue;
   const d=dot(axis(p),n);
   if(Math.abs(d)<Math.SQRT1_2)break;
   s.joined=true;open(p,s.width/2);
   if(d>0){s.width=16;s.damage=95;s.clearVortex=true;}
   else{
    s.phase='sinking';s.sinkAge=0;
    if(!s.hitActors?.has('primary'))for(const sign of [-1,1]){
     const wing=c.entity('tidal-wing',p,{life:2.6});
     c.mesh('orb',[0,.7,0],[1.6,1.2,.85],'#81e7ff',.67,wing.root);
     const flank=c.add(c.body,c.mul(side,4*sign));
     wing.update=dt=>{
      if(c.distance(wing.p,flank)<.8)wing.inward=true;
      const dest=wing.inward?c.body:flank;
      wing.p=c.add(wing.p,c.mul(c.unit(c.flat(c.sub(dest,wing.p))),Math.min(18*dt,c.distance(wing.p,dest))));
      wing.root.position.fromArray(c.flat(wing.p));
      if(c.distance(wing.p,c.body)<1.6){b.hit('water',45,{style:'tsunami'});c.destroy(wing);}
     };
    }
   }
   break;
  }
 }
}
export function passTide(c,e,t){
 if(e.openings?.some(({p,v,r})=>Math.abs((t.pos[0]-p[0])*v[2]-(t.pos[2]-p[2])*v[0])<=r&&dot(c.sub(t.pos,p),v)>=-1.5))return true;
 if(t.id!=='player'||!c.bridge)return false;
 const boat=c.bridge.revisedArts.active.find(x=>x.owner==='player'&&x.spell.id==='water-volley');
 if(!boat||boat.crest)return false;
 boat.crest=boat.age+1.2;c.flash(t.pos,1.8);return true;
}
