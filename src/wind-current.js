// Wind Spirit follows its caster. Guard range is the radius of a vertical
// cylinder, from the caster's feet to guardHeight above the floor.
export const activeWind=s=>s.life>0&&s.age+1e-6>=s.formation;

function slab(start,delta,lo,hi){
  if(Math.abs(delta)<1e-9)return start>=lo&&start<=hi?[0,1]:null;
  const a=(lo-start)/delta,b=(hi-start)/delta;
  return [Math.min(a,b),Math.max(a,b)];
}

// Interval of a swept attack inside the field, including grazing the rim.
// A moving wave is a broad rectangle, so check its span, not just its centre.
export function windInterval(s,from,to,radius=0,wave=null){
  const [x,y,z]=s.position,dx=to[0]-from[0],dz=to[2]-from[2],a=from[0]-x,b=from[2]-z;
  const vertical=slab(from[1]-y+1.72,to[1]-from[1],-(wave?.height??radius),s.height+radius);
  if(!vertical)return null;
  let start=Math.max(0,vertical[0]),end=Math.min(1,vertical[1]);
  if(wave){
    const [nx,,nz]=wave.normal,side=Math.max(0,Math.abs(a*nz-b*nx)-wave.width/2);
    if(side>s.range)return null;
    const span=Math.sqrt(s.range*s.range-side*side)+(wave.depth??2.4)/2;
    const hit=slab(a*nx+b*nz,dx*nx+dz*nz,-span,span);
    if(!hit)return null;
    start=Math.max(start,hit[0]);end=Math.min(end,hit[1]);
  }else{
    const speed2=dx*dx+dz*dz,c=a*a+b*b-(s.range+radius)**2;
    if(speed2<1e-12){if(c>0)return null;}
    else {
      const dot=a*dx+b*dz,disc=dot*dot-speed2*c;
      if(disc<0)return null;
      const half=Math.sqrt(disc);
      start=Math.max(start,(-dot-half)/speed2);end=Math.min(end,(-dot+half)/speed2);
    }
  }
  return start<=end?[start,end]:null;
}

// A spell can cross the entire field in a single update. Only the first
// hostile spirit is consumed, even when fields overlap.
export function firstWindContact(spirits,owner,from,to,radius=0,shot=null){
  let first=null;
  for(const s of spirits){
    if(!activeWind(s)||s.owner===owner||s.turned?.has(shot))continue;
    const interval=windInterval(s,from,to,radius,shot?.style==='tsunami'?shot:null);
    if(!interval||first&&interval[0]>=first.t)continue;
    const t=interval[0];
    first={s,t,point:from.map((x,i)=>x+t*(to[i]-x))};
  }
  return first;
}

export function cancelWind(spirit,spirits){
  const index=spirits.indexOf(spirit);
  if(index<0)return;
  spirit.life=0;
  spirit.root.removeFromParent();
  spirits.splice(index,1);
}

// Drift the whole cloud, including its collision centre, out of the wind.
// A newly formed cloud can start directly underneath its protected target.
export function disperseCloud(spirits,c,radius,dt){
  c.wind=null;
  for(const s of spirits){
    if(s.owner===c.owner||!activeWind(s)||!windInterval(s,c.center,c.center,radius))continue;
    const dx=c.center[0]-s.position[0],dz=c.center[2]-s.position[2],d=Math.hypot(dx,dz);
    const x=d>.001?dx/d:s.normal[0],z=d>.001?dz/d:s.normal[2];
    const push=Math.min(s.range+radius-d,dt*9);
    c.center[0]+=x*push;c.center[2]+=z*push;
    c.root.position.fromArray(c.center);
    c.wind=s;
    break;
  }
}
