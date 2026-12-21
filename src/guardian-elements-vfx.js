import * as T from 'three';

// Small tapered strips, crystals and feather barbs share one instance buffer.
// A reaction's visual lasts only as long as its owner in the combat simulation.
const tau=Math.PI*2,clamp=q=>Math.max(0,Math.min(1,q)),mix=(a,b,k)=>a+(b-a)*k;
export function transfer(c,from,to,kind,duration=.4){
 const e=c.entity('element-transfer',from,{life:duration,flavor:kind,end:[...to]});
 return e;
}
export function createElementVfx(root){
 const geo=new T.OctahedronGeometry(1),mat=new T.MeshBasicMaterial({transparent:true,opacity:.9,depthWrite:false});
 mat.userData.guardianShared=true;
 const mesh=new T.InstancedMesh(geo,mat,480),dummy=new T.Object3D(),axis=new T.Vector3(),up=new T.Vector3(0,1,0),color=new T.Color();
 mesh.frustumCulled=false;mesh.count=0;mesh.name='guardian-element-streams';
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);
 let limit,time,low,still;
 function stroke(x,y,z,u,v,w,r,col,flat=1){
  if(mesh.count>=limit)return;
  axis.set(u-x,v-y,w-z);const length=axis.length();if(length<.0001)return;
  dummy.position.set((x+u)/2,(y+v)/2,(z+w)/2);
  dummy.quaternion.setFromUnitVectors(up,axis.multiplyScalar(1/length));
  dummy.scale.set(r,length*.58,r*flat);dummy.updateMatrix();
  mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,color.setHex(col));
 }
 function bolt(p,end,h,phase){
  const n=low?6:10;
  let x=p[0],y=p[1]+h,z=p[2];
  for(let i=1;i<=n;i++){
   const q=i/n,s=i===n?0:.16*Math.sin(i*36+phase+Math.floor(time*14)*13);
   const u=mix(p[0],end[0],q)+s,v=mix(p[1],end[1],q)+h+Math.abs(s)*1.7,w=mix(p[2],end[2],q)-s;
   stroke(x,y,z,u,v,w,.066,0x9851ff);stroke(x,y+.04,z,u,v+.04,w,.031,0xeafaff);
   if(i===4)stroke(x,y,z,u+s*3,v+.52,w-s*2,.029,0xb7adff);
   x=u;y=v;z=w;
  }
 }
 function roots(p,r,age,infected){
  const n=low?4:6;
  for(let j=0;j<n;j++){
   const a=j*tau/n+p[0],dx=Math.sin(a),dz=Math.cos(a);
   let x=p[0],y=.03,z=p[2];
   for(let k=1;k<=4;k++){
    const f=clamp(age*4-(k-1)*.34),d=r*k*.27*f;
    if(!f)break;
    const u=p[0]+dx*d+dz*Math.sin(k*2)*.14,v=.05+Math.sin(k*.76)*.24,w=p[2]+dz*d-dx*Math.sin(k*2)*.14;
    stroke(x,y,z,u,v,w,.16-k*.022,infected?0x693890:0x76502e);
    if(k===3)stroke(u,v,w,u+dx*.35,v+.39,w+dz*.35,.135,infected?0xd685ff:0x9bdd46,.38);
    x=u;y=v;z=w;
   }
  }
 }
 function frost(e){
  const r=e.r*clamp((e.age-(e.bornAt||0))*2.7),[x,,z]=e.p;
  const n=low?6:10;
  for(let i=0;i<n;i++){
   const a=i*tau/n,dx=Math.sin(a),dz=Math.cos(a),u=x+r*dx,w=z+r*dz;
   stroke(x,.09,z,u,.11,w,.055,0xe0ffff);
   const k=i%2?1:-1;
   stroke(mix(x,u,.48),.09,mix(z,w,.48),mix(x,u,.77)+dz*.28*k,.12,mix(z,w,.77)-dx*.28*k,.038,0x97e7ff);
   stroke(u,.03,w,u+dx*.15,.15+r*(.12+.08*Math.cos(i*13)),w+dz*.15,.135,i%2?0x68c9fc:0xeaffff);
  }
 }
 function feather(p,d,muted=false){
  const [x,y,z]=p,[dx,dy,dz]=d,co=muted?0x98765c:0xffba35;
  const sx=Math.abs(dy)>.75?1:dz,sz=Math.abs(dy)>.75?0:-dx;
  stroke(x,y,z,x+dx*1.07,y+dy*1.07,z+dz*1.07,.038,muted?co:0xffffec);
  for(let j=0;j<3;j++)for(const sign of [-1,1]){
   const k=.14+j*.17,h=(.2-.037*j)*sign;
   stroke(x+k*dx,y+k*dy,z+k*dz,x+(k+.41)*dx+h*sx,y+(k+.41)*dy,z+(k+.41)*dz+h*sz,.082,j===2&&!muted?0xfffaab:co,.6);
  }
 }
 function pulse(e){
  const [x,y,z]=e.p,[u,v,w]=e.end,q=e.age/e.life;
  const kind=e.flavor,shade=kind==='stolen'?0x9b60f9:kind==='frost'?0x95edff:kind==='ember'?0xff7b14:kind==='sap'?0xb6ff6d:0xffe470;
  const n=low?6:12;
  for(let i=0;i<n;i++){
   const f=clamp(q*1.65-i*.043),a=i*2.4+time*8,b=Math.sin(f*Math.PI);
   const px=mix(x,u,f)+.44*Math.sin(a)*b,py=.15+mix(y,v,f)+b*(kind==='stolen'?.32:1.3),pz=mix(z,w,f)+.44*Math.cos(a)*b;
   stroke(px,py,pz,px+(x-u)*.064,py+.19,pz+(z-w)*.064,(kind==='stolen'?.22:.107)*b,i%2?shade:kind==='stolen'?0x25103d:0xffffef);
  }
 }
 function gust(p,dir,progress,length,returned){
  const [dx,,dz]=dir;
  for(let j=-3;j<=3;j++){
   const side=j*.81;
   for(let k=0;k<3;k++){
    const f=(progress+.31*k+.073*(j+3))%1,d=f*length,h=1.1+.36*Math.sin(j*3+time*8+f*6);
    const x=p[0]+dx*d+dz*side,z=p[2]+dz*d-dx*side;
    stroke(x,h,z,x+dx*1.5,h+.1,z+dz*1.5,.053,returned?0xf5fff4:0x89ffe7);
    if(k===0)for(const s of [-1,1])stroke(x,h,z,x-dx*.49+s*dz*.2,h,z-dz*.49-s*dx*.2,.07,returned?0x85ff64:0xf3ffff);
   }
  }
 }
 function update(id,c,list){
  mesh.count=0;low=c.low;still=c.reduced;limit=low?192:480;time=still?0:c.clock;
  const a=c.action,b=c.body;
  if(id==='fire'&&a?.banks&&c.bridge?.tailTip){
   for(const bank of a.banks)for(let i=bank*3;i<bank*3+3;i++){
    if(c.memory.disabledGroups?.[bank]>c.clock)continue;
    const tip=c.bridge.tailTip(i);if(!tip)continue;
    const {x,y,z}=tip;
    const q=clamp(a.age/a.windup),h=.48+.27*Math.sin(11*time+i)+.24*q;
    stroke(x,y-.23,z,x+.16*Math.sin(i+time*6),y+h,z,.24,0xff5710);
    stroke(x,y-.12,z,x,y+h*.72,z+.07,.12,0xffef88);
    const sun=a.suns?.[i];
    const end=sun&&!sun.dead?sun.root.position:null;
    if(end||a.age<a.windup){
     const phase=(time*2+i*.16)%1;
     const tx=end?.x??b[0],ty=end?.y??2,tz=end?.z??b[2];
     const px=mix(x,tx,phase),py=mix(y,ty,phase)+Math.sin(phase*Math.PI)*.63,pz=mix(z,tz,phase);
     stroke(px,py,pz,px+(tx-x)*.16,py+.1,pz+(tz-z)*.16,.1,0xffb733);
    }
   }
  }
  if(id==='lightning'&&a){
   for(const side of [-1,1]){
    const yaw=c.pose.yaw||0,dx=Math.sin(yaw),dz=Math.cos(yaw);
    bolt([b[0]-dx*1.25,1.5,b[2]-dz*1.25],[b[0]+dx*1.45+side*.68*dz,1.1,b[2]+dz*1.45-side*.68*dx],0,side);
   }
  }
  if(id==='wind'&&a?.type==='eagle-fan'&&a.axis&&!a.reversed&&a.age>=a.windup&&a.age<a.windup+.48)gust(a.origin,a.axis,(a.age-a.windup)/.48,31,false);
  if(id==='wood'&&a?.type==='stag-transfer'&&a.age<a.windup){
   for(const plant of a.plants||[])if(!plant.dead&&!plant.severed){
    const q=(time*2)%1,k=a.draining?q:1-q;
    const x=mix(plant.p[0],b[0],k),z=mix(plant.p[2],b[2],k);
    stroke(x,.1,z,x,.82,z,.16,0xc2ff79);
   }
  }
  if(id==='light'&&a?.type==='gold-fan'&&a.age<a.windup){
   for(let j=-5;j<=5;j++){
    const yaw=c.pose.yaw||0,x=b[0]+Math.cos(yaw)*j*.51,z=b[2]-Math.sin(yaw)*j*.51;
    const f=clamp(a.age/a.windup);
    feather([mix(x,b[0],f*f),mix(2.3+Math.abs(j)*.21,1.5,f),mix(z,b[2],f*f)],[Math.sin(yaw+j*.15),.12,Math.cos(yaw+j*.15)]);
   }
  }
  for(const e of list){
   if(mesh.count>=limit)break;
   if(e.dead||e.activationDelay||!e.root.visible||!e.p)continue;
   const [x,y,z]=e.p;
   if(e.kind==='element-transfer')pulse(e);
   else if(e.kind==='return-gust')gust(e.root.position.toArray(),e.back,e.age/.42,1.6,true);
   else if(e.kind==='rock'&&e.formingArmor){
    const t=(time*1.5+e.id*.22)%1,u=mix(x,b[0],t),v=mix(z,b[2],t);
    stroke(u,1.22+t,v,u+.11,1.45+t,v,.19,0xffc47b);
   }
   else if(e.tag==='electric'&&e.a)bolt(e.a,e.b,.32,e.id);
   else if(e.kind==='guided-bolt')bolt([x,.2,z],[x,1.7,z],0,e.id);
   else if(e.kind==='feather')feather(e.p,[.24,.97,.12],e.dull>c.clock);
   else if(e.style==='feather')feather(e.p,e.v);
   else if(e.kind==='ice-sheet')frost(e);
   else if(e.kind==='ice-spike'&&!e.mirror){
    for(let j=0;j<5;j++)stroke(x,.03,z,x+.54*Math.cos(j*2.4),1.2+.48*Math.sin(j),z+.54*Math.sin(j*2.4),.19,0x91dfff);
   }else if(e.plant)roots(e.p,e.r,e.age,e.infected);
   else if(e.kind==='chasing-vine')roots(e.p,.66,e.age,false);
   else if(e.kind==='clone'&&id==='dark'){
    const age=e.age-(e.bornAt||0),rise=clamp(age/.34);
    e.root.position.y=-1.6*(1-rise);
    for(let j=0;j<8;j++){
     const phi=j*tau/8+time,h=(1-rise)*1.5+.13;
     stroke(x+Math.sin(phi)*.85,.04,z+Math.cos(phi)*.85,x+Math.sin(phi+.6)*.4,h,z+Math.cos(phi+.6)*.4,.16,j%2?0x481568:0x1d0d32);
    }
   }else if(e.tag==='fire'&&!e.a){
    for(let j=0;j<7;j++){
     const u=x+Math.sin(j*2.4)*e.r*.74,v=z+Math.cos(j*2.4)*e.r*.74;
     stroke(u,.07,v,u+.14,.55+.3*Math.sin(time*9+j),v,.16,j%2?0xff771a:0xffcd51);
    }
   }
  }
  mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 }
 return {update,attach(){root.add(mesh);},clear(){mesh.count=0;},dispose(){mesh.dispose();mat.dispose();geo.dispose();}};
}
