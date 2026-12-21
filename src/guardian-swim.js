import * as T from 'three';
import {COMBAT_RING} from './road-layout.js';
import {shape,spine} from './guardian-forms.js';

const N=spine.bones,step=8.25/N,clamp=x=>Math.max(0,Math.min(1,x));
const approach=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;

// Lag each link behind its parent in world space, with constant bone length.
// Head, body, projected wake and ripples all sample the same chain.
export function swimPath(c,dt,speed){
 const m=c.memory,{yaw,y,whip}=m.flightPose;
 const path=m.swimPath??=Array.from({length:N+1},()=>[0,0,0]);
 const turns=m.turns??=new Float32Array(N).fill(yaw);
 const lift=m.swimLift??=new Float32Array(N).fill(y+3);
 const fast=clamp(speed/7),surface=clamp((y+4.6)/3.5);
 m.undulation=(m.undulation||0)+dt*(2.35+fast*2.8);
 const head=path[0];
 head[0]=c.body[0]+.79*Math.sin(yaw);head[1]=y+3;head[2]=c.body[2]+.79*Math.cos(yaw);
 const lag=1-Math.exp(-dt*(22+fast*12));
 for(let i=N-1;i>=0;i--){
  turns[i]=approach(turns[i],i?turns[i-1]:yaw,lag);
  lift[i]+=((i?lift[i-1]:head[1])-lift[i])*lag;
 }
 const rim=c.bounds().key==='ring';
 const radial=Math.atan2(head[0],head[2]-COMBAT_RING.center[2]);
 const turnSide=Math.sin(yaw-radial);
 if(!m.rimSide||Math.abs(turnSide)>.4)m.rimSide=turnSide<0?-1:1;
 let prior=yaw;
 for(let i=0;i<N;i++){
  const u=i/N,a=path[i],b=path[i+1];
  const sweep=Math.sin(m.undulation-u*7.8)*(.54+.28*fast)*(.38+.62*Math.sin(u*2));
  // Keep the swimming spine extended on abrupt turns. A tail strike can
  // deliberately coil much farther than passive swimming.
  const difference=Math.atan2(Math.sin(turns[i]-yaw),Math.cos(turns[i]-yaw));
  let angle=yaw+Math.min(.85,Math.max(-.85,difference))*(1-whip)+sweep*(c.reduced?.32:1)+surface*(1-whip)*u*2.25-whip*1.7*u;
  if(rim){
   // Bend along the rim rather than extending the wake through the bank.
   const dx=a[0],dz=a[2]-COMBAT_RING.center[2],r=Math.hypot(dx,dz);
   if(r>12){
    const theta=Math.atan2(dx,dz);
    angle=approach(angle,theta+m.rimSide*1.21,clamp((r-12)/3));
   }
  }
  if(i){
   const turn=Math.atan2(Math.sin(angle-prior),Math.cos(angle-prior));
   angle=prior+Math.max(-.21,Math.min(.21,turn));
  }
  prior=angle;
  const entry=clamp((lift[i]+1.8)/3.5);
  const slope=entry*(.94*Math.exp(-u*u*7)-.22*u)+.11*Math.cos(m.undulation-u*6);
  const pitch=Math.max(-1.24,Math.min(1.24,slope+(a[1]-lift[i]+entry*Math.min(u*6,2.45))*.33));
  const span=step*Math.cos(pitch);
  b[0]=a[0]-Math.sin(angle)*span;b[1]=a[1]-Math.sin(pitch)*step;b[2]=a[2]-Math.cos(angle)*span;
 }
 m.summary.swimPath=path;
}

export function swimmingBody(rig){
 const g=shape('TideSpine'),position=g.attributes.position,rest=position.array.slice();
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.47,side:T.DoubleSide});
 const tube=new T.Mesh(g,mat);tube.name='TideSpine';tube.userData.guardianPart='serpent-skin';
 tube.frustumCulled=false;tube.visible=false;
 // Attach after the normal model's bounding box has been measured.
 const frames=Array.from({length:N+1},()=>new T.Vector3()),axis=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3(),vertical=new T.Vector3(0,1,0);
 const base=rig.head.position.clone();
 const links=new Uint8Array(position.count),mix=new Float32Array(position.count);
 for(let i=0;i<position.count;i++){
  const q=Math.min(N,Math.max(0,-rest[3*i+2]*N/spine.length));
  links[i]=Math.min(N-1,Math.floor(q));mix[i]=q-links[i];
 }
 position.setUsage(T.DynamicDrawUsage);
 return (state,scale)=>{
  const path=state.mechanics?.swimPath;
  if(!path&&!tube.parent)return false;
  if(!tube.parent)rig.groups.spine.add(tube);
  tube.visible=!!path;
  for(const m of rig.flowMeshes)m.visible=!path;
  if(!path)return false;
  const yaw=state.offset.yaw,co=Math.cos(yaw),sn=Math.sin(yaw);
  for(let i=0;i<=N;i++){
   const x=path[i][0]-path[0][0],z=path[i][2]-path[0][2];
   frames[i].set((x*co-z*sn)/scale.x,(path[i][1]-path[0][1])/scale.y,(x*sn+z*co)/scale.z).add(base);
  }
  let previous=-1;
  for(let i=0;i<position.count;i++){
   const j=links[i],a=frames[j],b=frames[j+1],k=i*3;
   if(previous!==j){
    axis.subVectors(a,b).normalize();side.crossVectors(vertical,axis).normalize();up.crossVectors(axis,side);previous=j;
   }
   const x=rest[k],y=rest[k+1],q=mix[i];
   position.setXYZ(i,a.x+(b.x-a.x)*q+side.x*x+up.x*y,a.y+(b.y-a.y)*q+up.y*y,a.z+(b.z-a.z)*q+side.z*x+up.z*y);
  }
  position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
  return true;
 };
}

export function waterTrail(group){
 const g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array((N+1)*15),3),colors=[],index=[];
 for(let i=0;i<=N;i++)for(let j=0;j<5;j++){
  const k=i*5+j;
  colors.push(...(j===2?[.01,.11,.16]:j===0||j===4?[.66,.99,1]:[.025,.31,.35]));
  if(i&&j)index.push(k-6,k-5,k,k-6,k,k-1);
 }
 g.setIndex(index);g.setAttribute('position',p);g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.74,depthWrite:false}));
 m.frustumCulled=false;m.renderOrder=2;group.add(m);
 const bubbles=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:'#cfffff',transparent:true,opacity:.68,depthWrite:false}),28);
 bubbles.frustumCulled=false;bubbles.renderOrder=3;group.add(bubbles);
 const d=new T.Object3D();
 return (path,t,low,reduced)=>{
  bubbles.visible=m.visible=!!path&&path[0][1]<1.6;
  if(!m.visible)return;
  m.material.opacity=.78*clamp((1.6-path[0][1])/2.6);
  bubbles.count=0;
  for(let i=0;i<=N;i++){
   const a=path[i],b=path[i===N?i-1:i+1],dx=b[0]-a[0],dz=b[2]-a[2],u=i/N;
   const width=(i===N?-1:1)*(.54+.29*Math.sin(u*3.5)+.045*Math.sin(13*t-i))*(1-.87*u)/Math.max(.01,Math.hypot(dx,dz));
   for(let j=0;j<5;j++){
    const w=width*(j===0?-1:j===1?-.84:j===2?0:j===3?.84:1);
    p.setXYZ(i*5+j,a[0]+dz*w,.032,a[2]-dx*w);
   }
   if(!reduced&&i%2===0&&i<28&&(!low||i%4===0))for(const s of [-1,1]){
    const age=(t*1.58+i*.18+s*.19+1)%1,r=.053*(1-age)+.014;
    d.position.set(a[0]+dz*width*s*(1+age),.05+.23*Math.sin(age*Math.PI),a[2]-dx*width*s*(1+age));
    d.scale.setScalar(r);d.updateMatrix();bubbles.setMatrixAt(bubbles.count++,d.matrix);
   }
  }
  p.needsUpdate=true;bubbles.instanceMatrix.needsUpdate=true;
 };
}
