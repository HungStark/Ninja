import {createEffectPool} from './technique-meshes.js';
const clamp=x=>Math.max(0,Math.min(1,x));

// Keep the simulation's telegraphs and safe corridors authoritative. Only
// released strikes get artwork on the target. Charging stays on the beast.
export function createGuardianEffects(parent){
  const pool=createEffectPool(parent,50),{draw,line}=pool;
  function strike(e){
    const t=e.age/e.life,alpha=.94*(1-t*t),r=e.radius;
    let [x,y,z]=e.position;
    if(e.kind==='sector'){
      const [dx,,dz]=e.direction;
      const reach=r*(.44+.27*t*pool.motion);
      const width=Math.min(2.55,r*.542);
      draw(e.source,[x+dx*reach,1.08,z+dz*reach],[width,1.11,width*.43],alpha,e.direction);
    }else if(e.kind==='lane'){
      const k=pool.motion?clamp(t*1.9):.5;
      const p=e.from.map((v,i)=>v+(e.to[i]-v)*k);
      p[1]=.68;
      draw(e.source,p,Math.min(1.69,r),alpha,e.to.map((v,i)=>v-e.from[i]));
    }else{
      const size=Math.min(3.3,r)*(.74+.26*clamp(t*3));
      draw(e.source,[x,e.kind==='contact'?y:.13,z],[size,Math.min(size,2),size],alpha);
    }
  }
  function wave(e){
    const half=e.width/2,left=Math.max(-half,e.gapOffset-e.gap/2),right=Math.min(half,e.gapOffset+e.gap/2);
    const [dx,,dz]=e.v;
    for(const [a,b] of e.gap>0?[[-half,left],[right,half]]:[[-half,half]]){
      if(b-a<.12)continue;
      const center=(a+b)/2;
      // Split the foam as well as the water. Never draw across the escape gap.
      draw('dragon-wave',[e.p[0]+dz*center,1.147,e.p[2]-dx*center],[(b-a)*.416,1.081,e.r*.92],.86,e.v);
    }
  }
  function renderEntity(e){
    if(e.dead||e.activationDelay||!e.root.visible||e.age<(e.delay||0))return;
    const id=e.src?.type||e.art;
    const r=Math.max(.218,e.r||.56),p=e.p;
    if(e.kind==='wave')wave(e);
    else if(e.kind==='projectile'){
      const size=Math.min(1.97,r*1.56);
      draw(id,p,size,.93,e.v);
    }else if(e.kind==='vortex'||e.kind==='tornado'){
      draw(id,p,[r,1.76,r],.87);
    }else if(e.kind==='zone'&&!e.a){
      draw(id,p,[r,.544,r],.64*clamp(e.age*6));
    }else if(e.kind==='hazard'&&e.fired&&e.shape!=='none'){
      draw(id,p,[r,1.78,r],.82);
    }else if(['tree','treant','ice-spike','mirror','prison','feather','storm-eye'].includes(e.kind)){
      draw(id,[p[0],p[1]+.45,p[2]],Math.min(r,1.73),.73);
    }
  }
  function update(clock,entities,body,a,options,strikes){
    pool.begin(clock,options?.reducedMotion,options?.quality===2);
    if(a){
      const windup=a.windup||a.warning||.6,progress=clamp(a.age/windup);
      const charge=a.age<windup;
      const persistent=['defense','resource','ultimate'].includes(a.role);
      const alpha=charge?.47+.44*progress:persistent?.615:.92*clamp(1-(a.age-windup)/.33);
      if(alpha>0){
        const [x,y,z]=a.prisonFrom||body;
        const facing=a.target?[a.target[0]-x,0,a.target[2]-z]:null;
        const scale=(a.role==='ultimate'?1.96:1.28)*(.42+.58*progress);
        const p=[x,a.prisonFrom?y:1.84+(body[1]||0),z];
        const m=draw(a.type,p,scale,alpha,facing);
        if(m&&persistent&&m.material.uniforms.motion.value)m.rotateY(a.age*1.62);
      }
    }
    strikes.forEachActive(strike);
    for(const e of entities)renderEntity(e);
    pool.end();
  }
  return {update,clear:pool.clear,dispose:pool.dispose};
}
