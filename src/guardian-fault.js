import * as T from 'three';
import {sheltered} from './guardian-terrain.js';
import {COMBAT_RING} from './road-layout.js';

// Instanced rock and crack segments are kept in a bounded pool per arena.
const tau=Math.PI*2,rand=i=>{const n=Math.sin(i*77.13)*14321;return n-Math.floor(n);};
const ink=new T.Color('#44201c'),hot=new T.Color('#ffb641'),warn=new T.Color('#ff6453'),dust=new T.Color('#ffc58d');
function batch(g,count,stone){
 const material=new T.MeshBasicMaterial({vertexColors:stone,side:T.DoubleSide});
 material.userData.guardianShared=true;
 const m=new T.InstancedMesh(g,material,count);m.frustumCulled=false;m.count=0;
 m.instanceMatrix.setUsage(T.DynamicDrawUsage);
 return m;
}
export function createFaultPool(geo){
 const pool=[],dummy=new T.Object3D();
 function take(){
  let set=pool.find(s=>!s.used);
  if(!set){
   set={lines:batch(geo.box,1200,false),rocks:batch(geo.ridge,150,true),chips:batch(geo.shard,140,true)};
   set.meshes=[set.lines,set.rocks,set.chips];pool.push(set);
  }
  set.used=true;return set;
 }
 function start(e,c,low,reduced){
  const set=take(),{lines,rocks,chips}=set;
  lines.name='ground-fissures';rocks.name='moving-scree';chips.name='chipped-stone';
  e.root.add(...set.meshes);
  e.releaseVisual=()=>{set.used=false;e.root.remove(...set.meshes);};
  const sectors=low?96:160,branches=low?26:45;
  const center=COMBAT_RING.center,ring=c.bounds().key==='ring',pos=[0,0,0];
  function open(x,z){
   pos[0]=x+e.p[0];pos[2]=z+e.p[2];
   if(ring&&pos[0]**2+(pos[2]-center[2])**2>COMBAT_RING.radius**2)return false;
   return !sheltered(c,e,pos);
  }
  function stamp(m,x,y,z,w,h,d,yaw,tilt,color){
   if(m.count>=m.instanceMatrix.count)return;
   dummy.position.set(x,y,z);dummy.rotation.set(tilt,yaw,0,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix();
   if(color)m.setColorAt(m.count,color);
   m.setMatrixAt(m.count++,dummy.matrix);
  }
  function line(x,z,u,v,w,color,y){
   if(!open((x+u)/2,(z+v)/2))return;
   stamp(lines,(x+u)/2,y,(z+v)/2,w,.016,Math.hypot(u-x,v-z)+.022,Math.atan2(u-x,v-z),0,color);
  }
  function front(r,color,width){
   if(r<=0)return;
   const count=Math.min(sectors,Math.max(28,Math.ceil(r*15)));
   let x=0,z=r;
   for(let j=1;j<=count;j++){
    const a=tau*j/count,d=r+(j===count?0:(rand(j)-.5)*Math.min(.35,r*.14)),u=Math.sin(a)*d,v=Math.cos(a)*d;
    line(x,z,u,v,width,color,.052);x=u;z=v;
   }
  }
  return (r,warning)=>{
   for(const m of set.meshes)m.count=0;
   front(warning,warn,.065);
   if(r>0){
    if(r<3){
     const u=r/3;
     for(let i=0;i<(low?9:18);i++){
      const phi=2.4*i,s=Math.sin(phi),co=Math.cos(phi);
      stamp(rocks,s*1.8,-.16,co*1.8,.58,.34+.25*u,.8,phi,-.23*u);
      if(!reduced)stamp(chips,s*(.6+r),1.5*Math.sin(u*Math.PI),co*(.6+r),.12,.24,.15,phi,u*5);
     }
    }
    front(r,hot,.145);
    // Each branch advances across fixed points. Old fissures remain embedded
    // in the ground as the next ring of loose slabs heaves and falls.
    for(let i=0;i<branches;i++){
     const a=tau*i/branches,dx=Math.sin(a),dz=Math.cos(a);
     let last=Math.max(0,Math.floor(r)-7);
     const jitter=k=>k?(.5-rand(i*31+k))*Math.min(.68,k*.17):0;
     let x=last*dx+jitter(last)*dz,z=last*dz-jitter(last)*dx;
     for(let k=last+1;k<=Math.ceil(r);k++){
      const d=Math.min(k,r),off=jitter(k-1)+(jitter(k)-jitter(k-1))*(d-k+1);
      const u=d*dx+off*dz,v=d*dz-off*dx,age=r-d;
      const width=.12*(1-age/8);
      line(x,z,u,v,width,ink,.033);
      if(age<2)line(x,z,u,v,width*.38,hot,.046);
      if(k%2===i%2&&k<=r){
       const side=(i+k)%4===0?1:-1;
       line(x,z,u+dz*side*.72,v-dx*side*.72,width*.56,ink,.034);
      }
      x=u;z=v;
     }
    }
    for(const cover of e.cover||[]){
     const t=(e.age-cover.at)/.42;
     if(t<0||t>=1||reduced)continue;
     const x=cover.p[0]-e.p[0],z=cover.p[2]-e.p[2];
     for(let j=0;j<9;j++){
      const a=j*2.4;
      stamp(chips,x+Math.sin(a)*t*1.3,(1-t)*1.5+Math.sin(t*Math.PI),z+Math.cos(a)*t*1.3,.18,.39,.23,a,t*6);
     }
    }
    const n=low?50:90;
    for(let i=0;i<n;i++){
     const a=tau*i/n,s=Math.sin(a),co=Math.cos(a),power=rand(i+17),age=(r*.49+power)%1,d=r-2.04*age;
     if(d<=.1||!open(d*s,d*co))continue;
     const h=Math.sin(age*Math.PI)*(.24+.51*power)*(reduced?.42:1);
     stamp(rocks,d*s,-.09,d*co,Math.min(.68,d*3/n),h+.1,.34+power*.14,a,-.22);
     if(!reduced&&i%2===0)stamp(chips,d*s,h*2.2,d*co,.12,.22,.15,a,age*5);
     if(!reduced&&power>.38)stamp(lines,d*s,h*1.7,d*co,.08,.08,.08,a,age*4,dust);
    }
   }
   for(const m of set.meshes){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
  };
 }
 return {start,dispose(){for(const {meshes} of pool)for(const m of meshes){m.dispose();m.material.dispose();}pool.length=0;}};
}
