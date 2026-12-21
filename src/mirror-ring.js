import * as T from 'three';
import {COMBAT_RING} from './road-layout.js';
import {actorHitRadius} from './combat-size.js';

const COUNT=24, HEIGHT=6, WIDTH=2*COMBAT_RING.radius*Math.tan(Math.PI/COUNT);
// Pick twelve consecutive panels. Rounding once avoids ties at opposite seams.
export function splitMirrors([x,z]){
  const first=Math.round(Math.atan2(x,z)*COUNT/(2*Math.PI)-5.5);
  return Array.from({length:COUNT},(_,i)=>(i-first+COUNT)%COUNT<COUNT/2?'player':'enemy');
}
const panels=Array.from({length:COUNT},(_,i)=>{
  const angle=i*Math.PI*2/COUNT;
  return {x:Math.sin(angle),z:Math.cos(angle),angle,delay:i/(COUNT-1)*.52,fallTime:.48};
});


// The seams and the collision planes use the same circumscribed polygon.
export function ringHit(o,start,dir,range){
  const x=start[0]-o.center[0],z=start[2]-o.center[2];
  let t=Infinity,panel=-1;
  for(let i=0;i<COUNT;i++){
    const n=panels[i],d=dir[0]*n.x+dir[2]*n.z;
    if(d<=1e-7)continue;
    const distance=(o.radius-x*n.x-z*n.z)/d;
    if(distance<t){t=distance;panel=i;}
  }
  if(panel<0||t<-.001||t>range)return null;
  t=Math.max(0,t);
  const point=start.map((v,i)=>v+dir[i]*t);
  if(point[1]<0||point[1]>HEIGHT)return null;
  return {o,t,point,panel};
}

// All panes share a single draw call, with a local ripple per impact.
export function createMirrorRing(root,tube,white,soft){
  // Batch opaque streaks and their glow separately, including split FPS trails.
  const batches=[];
  function begin(){
    for(const batch of batches)batch.count=0;
  }
  function stroke(material,a,b,r){
    const base=material===soft?soft:white;
    let batch=batches.find(m=>m.material===base&&m.count<m.instanceMatrix.count);
    if(!batch){
      batch=new T.InstancedMesh(tube,base,128);
      batch.frustumCulled=false;batch.count=0;batch.name='MirrorTrails';
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
      batches.push(batch);root.add(batch);
    }
    axis.fromArray(b).sub(origin.fromArray(a));
    const distance=axis.length();if(distance<.001)return;
    pose.position.copy(origin).addScaledVector(axis,.5).sub(root.position);
    pose.scale.set(r,distance,r);pose.quaternion.setFromUnitVectors(up,axis.normalize());
    pose.updateMatrix();
    batch.setMatrixAt(batch.count,pose.matrix);
    if(base===white)batch.setColorAt(batch.count,material.color);
    batch.count++;
  }
  function finish(){
    for(const batch of batches){
      batch.instanceMatrix.needsUpdate=true;
      if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
    }
  }
  const up=new T.Vector3(0,1,0),axis=new T.Vector3(),origin=new T.Vector3();
  const geo=new T.PlaneGeometry(WIDTH,HEIGHT);
  const team=new T.InstancedBufferAttribute(new Float32Array(COUNT),1);
  geo.setAttribute('team',team);
  const pulse=new T.InstancedBufferAttribute(new Float32Array(COUNT*3).fill(-10),3);
  geo.setAttribute('pulse',pulse);
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.FrontSide,
    uniforms:{age:{value:0},remaining:{value:6}},
    vertexShader:`attribute vec3 pulse;attribute float team;varying float sideColor;
      varying vec2 st;
      varying vec3 wave;
      void main(){
        st=uv;wave=pulse;sideColor=team;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`uniform float age;
      uniform float remaining;varying float sideColor;
      varying vec2 st;
      varying vec3 wave;
      void main(){
        vec2 p=abs(st-.5)*2.;
        float seam=smoothstep(.976,.996,max(p.x,p.y));
        float trim=1.-smoothstep(.003,.014,abs(max(p.x,p.y)-.94));
        float diamond=1.-smoothstep(.01,.025,abs(p.x+abs(p.y-.84)*1.4-.115));
        float glint=pow(max(0.,sin(st.x*3.2+st.y*5.-age*.8)),16.);
        float t=age-wave.z;
        float ripple=(1.-smoothstep(.0,.46,t))*(.23+.72*(1.-smoothstep(.0,.11,abs(length((st-wave.xy)*vec2(1.,1.4))-t*1.5))));
        float gold=max(max(seam,trim*.55),max(diamond,ripple));
        vec2 cell=st*vec2(9.,13.);
        float facet=fract(sin(dot(floor(cell),vec2(17.2,71.3))+step(1.,fract(cell.x)+fract(cell.y)))*437.3);
        float fade=smoothstep(.0,.09,remaining-.24*facet);
        vec3 edge=sideColor==0.?vec3(1.,.88,.52):sideColor>0.?vec3(.1,1.,.93):vec3(1.,.21,.13);
        vec3 tint=mix(mix(vec3(.26,.68,.88),edge,abs(sideColor)*.6),edge,gold);
        gold+=abs(sideColor)*.09;
        gl_FragColor=vec4(tint+vec3(.45)*step(.01,fade)*(1.-fade),(.17+.2*glint+.8*gold)*fade);
      }`
  });
  const mesh=new T.InstancedMesh(geo,mat,COUNT),pose=new T.Object3D();
  mesh.frustumCulled=false;mesh.name='MirrorRing';root.add(mesh);
  let last=-1,previous;
  function update(age,remaining,owners){
    if(previous!==owners){
      previous=owners;
      for(let i=0;i<COUNT;i++)team.setX(i,owners?(owners[i]==='player'?1:-1):0);
      team.needsUpdate=true;
    }
    mat.uniforms.remaining.value=remaining;
    mat.uniforms.age.value=age;
    if(last>=1)return;
    last=age;
    panels.forEach(({x,z,angle,delay,fallTime},i)=>{
      const u=T.MathUtils.clamp((age-delay)/fallTime,0,1),h=HEIGHT*u*u*(3-2*u);
      pose.position.set(x*COMBAT_RING.radius,h/2,z*COMBAT_RING.radius);
      pose.rotation.y=angle+Math.PI;pose.scale.y=h/HEIGHT;
      pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;
  }
  update(0,6);
  return {panels,update,begin,stroke,finish,dispose(){for(const batch of batches)batch.dispose();mesh.dispose();geo.dispose();mat.dispose();},
    flash({panel:i,point,o}){
      const n=panels[i];
      pulse.setXYZ(i,.5+((point[2]-o.center[2])*n.x-(point[0]-o.center[0])*n.z)/WIDTH,point[1]/HEIGHT,o.age);
      pulse.needsUpdate=true;
    }};
}

function rebound(ray,hit,random){
  const {o,point}=hit;
  const yaw=Math.atan2(o.center[0]-point[0],o.center[2]-point[2])+(random()-.5)*Math.PI*2/3;
  ray.dir=[Math.sin(yaw),0,Math.cos(yaw)];
  ray.pos=[...point];
  ray.levelAt=null;
  ray.owner=o.owners?.[hit.panel]??o.owner;
  ray.distance=0;ray.leg++;o.reflections++;
  o.assembly.flash(hit);
}

export function bindRay(o,shot,origin,hit,random){
  const speed=Math.hypot(...shot.v);
  if(!Number.isFinite(speed)||speed<.001)return;
  const ray={owner:shot.owner,pos:[...origin],dir:shot.v.map(v=>v/speed),speed,shot,
    age:0,distance:0,leg:0,hits:new Map(),spectrum:shot.spectrum||0,path:[]};
  if(hit)rebound(ray,hit,random);
  o.rays.push(ray);
  return ray;
}

export function advanceRays(o,dt,actors,damage,random){
  // Set the pitch once per rebound. The horizontal azimuth stays random,
  // even against a hovering boss. Level off before reaching the next pane.
  for(const r of o.rays){
    let remaining=dt*r.speed;
    while(remaining>1e-7){
      if(r.levelAt===null){
        const opponent=actors.find(a=>a.owner!==r.owner&&!a.untargetable&&a.fighter.hp>0);
        const level=T.MathUtils.clamp(opponent?.pos[1]??1.72,1.25,3.35);
        const rise=level-r.pos[1],run=6;
        r.levelAt=Math.hypot(run,rise);
        r.dir=[r.dir[0]*run/r.levelAt,rise/r.levelAt,r.dir[2]*run/r.levelAt];
      }
      const step=r.levelAt?Math.min(remaining,r.levelAt-r.distance):remaining;
      const start=r.pos,d=r.dir,hit=ringHit(o,start,d,step),length=hit?hit.t:step;
      for(const actor of actors){
        if(actor.owner===r.owner||actor.untargetable||actor.fighter.hp<=0)continue;
        const key=actor.id??actor.owner,prev=r.hits.get(key);
        if(prev?.leg===r.leg)continue;
        const x=actor.pos[0]-start[0],y=actor.pos[1]-start[1],z=actor.pos[2]-start[2];
        const t=Math.min(length,Math.max(0,x*d[0]+y*d[1]+z*d[2])),time=r.age+t/r.speed;
        if(prev&&time-prev.time<.5-1e-6)continue;
        const radius=actorHitRadius(actor)+(r.shot.size||.13);
        if((x-t*d[0])**2+(y-t*d[1])**2+(z-t*d[2])**2>radius**2)continue;
        r.hits.set(key,{leg:r.leg,time});
        damage({...r.shot,owner:r.owner,victimId:actor.id,element:'light',reflected:true,unreflectable:true,
          v:d.map(v=>v*r.speed),old:start,p:start.map((v,i)=>v+t*d[i])},actor.pos);
      }
      r.age+=length/r.speed;remaining-=length;
      if(hit)rebound(r,hit,random);
      else{
        r.pos=start.map((v,i)=>v+d[i]*length);r.distance+=length;
        if(r.levelAt&&r.distance>=r.levelAt-1e-7){
          const horizontal=Math.hypot(d[0],d[2]);
          r.dir=[d[0]/horizontal,0,d[2]/horizontal];r.levelAt=0;
        }
      }
    }
    const trail=Math.min(r.distance,r.spectrum?3.8:2.4);
    r.path[0]={owner:r.owner,start:r.pos.map((v,i)=>v-r.dir[i]*trail),end:r.pos,dir:r.dir,
      multiplier:1,feather:r.shot.feather,size:r.shot.size,spectrum:r.spectrum,event:'bounce'};
  }
}
