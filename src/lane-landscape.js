import * as T from 'three';
import {withWind} from './materials.js';

const palettes={
  nameless:['#708651','#456957','#a99a70'],water:['#628e68','#306d67','#a8a57d'],
  fire:['#98804b','#6f5547','#bc9676'],lightning:['#818453','#536763','#b2a488'],
  wind:['#91a951','#436f60','#b7ae80'],earth:['#939051','#596947','#ba9370'],
  wood:['#679652','#295c54','#9f9c70'],ice:['#a2bdab','#547c83','#a7b8bf'],
  light:['#a8ad65','#56846c','#c6b895'],dark:['#777b84','#45435d','#8b8395']
};
export function lanePalette(id){return palettes[id]||palettes.wood;}

function bladeFan(){
  const pos=[],col=[];
  for(let k=0;k<8;k++){
    const a=k*2.4,dx=Math.cos(a),dz=Math.sin(a),r=.12+(k%3)*.13,h=.9+(k%4)*.12;
    const x=dx*r,z=dz*r,w=.15,mx=x+dx*.10,mz=z+dz*.10;
    const base=[x-dz*w,0,z+dx*w],other=[x+dz*w,0,z-dx*w],mid=[mx-dz*w*.7,h*.58,mz+dx*w*.7],edge=[mx+dz*w*.7,h*.58,mz-dx*w*.7],tip=[x+dx*.49,h,z+dz*.49];
    for(const vertex of [base,other,mid,other,edge,mid,mid,edge,tip]){
      pos.push(...vertex);const t=vertex[1]/h;col.push(.28+t*.62,.40+t*.59,.30+t*.39);
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();return geo;
}

export function buildLaneLandscape({id,routes,floor,blocked,protectedAt,dry,rand}){
  const root=new T.Group(),brushes=[],ridges=[];
  root.name='lane-landscape';root.userData.noCollision=true;
  const [leaf,deep,stone]=lanePalette(id),dummy=new T.Object3D();
  const parts=new Map();
  function batch(name,geo,material){
    const part={geo,material,instances:[]};parts.set(name,part);return part;
  }
  function stamp(part,x,y,z,sx,sy,sz,yaw,tint){
    dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,yaw,0);dummy.updateMatrix();
    part.instances.push([dummy.matrix.clone(),new T.Color(tint)]);
  }
  const rock=batch('lane-stones',new T.CylinderGeometry(.88,1,1,7),new T.MeshStandardMaterial({flatShading:true,roughness:.94}));
  const grass=batch('lane-tall-brush',bladeFan(),withWind(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9}),{upwardLighting:true}));
  const paving=[],stoneColors=[],paved=new Set();
  function flagstones(route){
    const span=Math.hypot(route.x,route.z),dx=route.x/span,dz=route.z/span;
    for(let step=7;step<span-3;step+=2.3){
      for(const side of [-1,1]){
        const across=side*(1.45+.28*Math.sin(step*.42)),along=step+side*.44;
        const x=dx*along-dz*across,z=dz*along+dx*across,key=Math.round(x)+','+Math.round(z);
        if(paved.has(key)||!dry(x,z,.8)||blocked(x,z))continue;
        paved.add(key);
        const tone=new T.Color(stone).lerp(new T.Color('#d7bd91'),.29+.19*Math.sin(step)),ring=[];
        for(let i=0;i<6;i++){
          const angle=i*Math.PI/3+.19,u=Math.cos(angle)*(.52+.12*Math.cos(step)),v=Math.sin(angle)*.31;
          const px=x+dx*u-dz*v,pz=z+dz*u+dx*v;ring.push([px,floor(px,pz)+.075,pz]);
        }
        for(let i=1;i<5;i++)for(const vertex of [ring[0],ring[i+1],ring[i]]){paving.push(...vertex);stoneColors.push(tone.r,tone.g,tone.b);}
      }
    }
  }
  function candidate(route,t,side,offset){
    const span=Math.hypot(route.x,route.z),cos=route.x/span,sin=route.z/span;
    return {x:route.x*t-sin*side*offset,z:route.z*t+cos*side*offset,cos,sin};
  }
  function brush(p){
    if(blocked(p.x,p.z)||!dry(p.x,p.z,2)||brushes.some(b=>Math.hypot(p.x-b.x,p.z-b.z)<8))return false;
    const length=3.4+rand()*.9,width=1.75+rand()*.45,y=floor(p.x,p.z);
    for(const [u,v] of [[length,0],[-length,0],[0,width],[0,-width]]){
      const x=p.x+p.cos*u-p.sin*v,z=p.z+p.sin*u+p.cos*v;
      if(blocked(x,z)||Math.abs(floor(x,z)-y)>.9)return false;
    }
    const b={...p,y,length,width};brushes.push(b);
    for(let k=0;k<72;k++){
      const a=k*2.39996,r=Math.sqrt((k+.45)/72),u=Math.cos(a)*length*r,v=Math.sin(a)*width*r;
      const x=b.x+b.cos*u-b.sin*v,z=b.z+b.sin*u+b.cos*v;
      stamp(grass,x,floor(x,z)-.035,z,.94,.73+(1-r)*1.30+rand()*.32,.94,rand()*6.28,rand()<.3?leaf:new T.Color(leaf).lerp(new T.Color('#d0d480'),.29));
    }
    return true;
  }
  function ridge(p){
    if(protectedAt(p.x,p.z,4.2)||blocked(p.x,p.z)||!dry(p.x,p.z,4)||ridges.some(r=>Math.hypot(p.x-r.x,p.z-r.z)<10)||brushes.some(b=>Math.hypot(p.x-b.x,p.z-b.z)<8))return false;
    ridges.push(p);
    for(let i=0;i<4;i++){
      const angle=rand()*Math.PI*2,distance=i?rand()*1.6+.5:0;
      const x=p.x+Math.cos(angle)*distance,z=p.z+Math.sin(angle)*distance,s=.46+rand()*.67;
      stamp(rock,x,floor(x,z)+.1,z,s,.2+rand()*.18,s*.7,angle,i%2?stone:deep);
    }
    return true;
  }
  for(const [i,route] of routes.entries()){
    if(Math.hypot(route.x,route.z)<15)continue;
    flagstones(route);
    for(const [n,t] of [.29,.52,.76].entries()){
      const side=(n+i)%2?1:-1;
      for(const offset of [5.4,-5.4,8,-8,11])if(brush(candidate(route,t,side,offset)))break;
      for(const offset of [10,14,-12,18,-18,23])if(ridge(candidate(route,t,side,offset)))break;
    }
  }
  if(paving.length){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(paving,3));geo.setAttribute('color',new T.Float32BufferAttribute(stoneColors,3));geo.computeVertexNormals();
    const stones=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.96,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
    stones.name='lane-flagstones';stones.receiveShadow=true;root.add(stones);
  }
  for(const [name,{geo,material,instances}] of parts){
    if(!instances.length){geo.dispose();material.dispose();continue;}
    if(name==='lane-tall-brush')material.userData.vegetationCutaway=true;
    const mesh=new T.InstancedMesh(geo,material,instances.length);mesh.name=name;
    instances.forEach(([matrix,tint],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint);});
    mesh.computeBoundingSphere();mesh.castShadow=name!=='lane-tall-brush';mesh.receiveShadow=true;root.add(mesh);
  }
  return root;
}
