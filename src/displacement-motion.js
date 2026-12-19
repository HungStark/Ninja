import * as T from 'three';

// Freeze one palette in actor-local space. Each echo borrows the original
// vertex buffers and the same palette, without cloning controllers or textures.
function echoes(model,actor,count){
  const palettes=new Map(),groups=Array.from({length:count},()=>{
    const root=new T.Group(),material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,fog:false});
    return {root,material};
  });
  model.traverseVisible(m=>{
    if(!m.isSkinnedMesh||m.material.side===T.BackSide||m.material.transparent&&m.material.opacity<.8)return;
    if(!palettes.has(m.skeleton)){
      const bones=m.skeleton.bones.map(()=>({matrixWorld:new T.Matrix4()}));
      palettes.set(m.skeleton,new T.Skeleton(bones,m.skeleton.boneInverses));
    }
    for(const item of groups){
      const mesh=new T.SkinnedMesh(m.geometry,item.material);
      mesh.bindMode=T.DetachedBindMode;mesh.bind(palettes.get(m.skeleton),m.bindMatrix);
      mesh.matrixAutoUpdate=false;mesh.matrix.copy(m.bindMatrix);mesh.frustumCulled=false;
      item.root.add(mesh);
    }
  });
  const local=new T.Matrix4();
  return {groups,model,snapshot(){
    actor.updateWorldMatrix(true,true);
    local.copy(actor.matrixWorld).invert();
    for(const [src,dest] of palettes)src.bones.forEach((b,i)=>dest.bones[i].matrixWorld.multiplyMatrices(local,b.matrixWorld));
  },dispose(){
    for(const {root,material} of groups){root.removeFromParent();material.dispose();}
    for(const s of palettes.values())s.dispose();
  }};
}

export function createDisplacementMotion(scene,actor){
  const root=new T.Group(),from=new T.Vector3(),last=new T.Vector3(),delta=new T.Vector3();
  scene.add(root);root.visible=false;root.name='movement-traces';
  const lines=new T.BufferGeometry(),dust=new T.BufferGeometry();
  const points=new T.BufferAttribute(new Float32Array(18*6),3),grains=new T.BufferAttribute(new Float32Array(24*3),3);
  lines.setAttribute('position',points);dust.setAttribute('position',grains);
  const strokes=new T.LineSegments(lines,new T.LineBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  const cloud=new T.Points(dust,new T.PointsMaterial({size:.105,transparent:true,depthWrite:false}));
  strokes.frustumCulled=cloud.frustumCulled=false;root.add(strokes,cloud);
  let initialized=false,age=1,duration=0,pool=null,stretched=null,base=0,travel=0,kind=null;
  function restore(){
    if(!stretched)return;
    stretched.scale.setScalar(base);stretched.matrixAutoUpdate=true;stretched.updateMatrix();stretched=null;
  }
  function reset(){restore();initialized=false;age=1;root.visible=false;kind=null;}
  const axis=new T.Matrix4(),stretch=new T.Matrix4();
  function update(dt,dashing,low,first,source){
    restore();
    const at=actor.position;
    if(!initialized){last.copy(at);initialized=true;}
    const step=Math.hypot(at.x-last.x,at.z-last.z),jump=step>Math.max(1.1,dt*32)&&!dashing;
    const starting=(dashing&&kind!=='dash'&&step>.01)||jump;
    if(starting){
      kind=jump?source:'dash';age=0;duration=jump?.34:.35;from.copy(last);
      const tint={dash:0x9eeaff,wind:0x65ffac,ice:0xbbeaff,dark:0xbd8cff}[kind];
      strokes.material.color.setHex(tint);cloud.material.color.setHex(jump?tint:0xffdead);
      const model=actor.getObjectByName('hero-ninja-glb')||actor.getObjectByName('village-ninja-glb');
      const count=first?0:low?2:3;
      if(pool&&(pool.model!==model||pool.groups.length!==count)){pool.dispose();pool=null;}
      if(model&&count){
        if(!pool){pool=echoes(model,actor,count);for(const e of pool.groups)root.add(e.root);}
        pool.snapshot();
        for(const e of pool.groups){e.material.color.setHex(tint);e.root.rotation.y=actor.rotation.y;}
      }
      root.visible=true;
    }
    last.copy(at);
    if(!root.visible)return;
    age+=dt;
    const p=Math.min(1,age/duration);
    if(p>=1){kind=null;root.visible=false;return;}
    if(dashing||starting||kind==='dash'&&age<.16&&step>.1){
      delta.subVectors(at,from);travel=Math.hypot(delta.x,delta.z);
    }
    const fade=(1-p)**1.4,reach=kind==='dash'?Math.min(1,p*2.7):1;
    if(pool&&!first){
      const theta=Math.atan2(delta.x,delta.z)-actor.rotation.y;
      const amount=.145*Math.sin(reach*Math.PI)-.05*Math.sin(Math.max(0,p-.4)/.6*Math.PI);
      stretched=pool.model;base=stretched.scale.x;
      stretched.updateMatrix();stretched.matrixAutoUpdate=false;
      stretch.makeRotationY(theta).multiply(axis.makeScale(1-amount*.24,1-amount*.43,1+amount)).multiply(axis.makeRotationY(-theta));
      stretched.matrix.premultiply(stretch);
    }
    pool?.groups.forEach(({root,material},i)=>{
      const ratio=i/pool.groups.length;
      root.visible=!first&&travel*(1-ratio)>.64;
      root.position.copy(from).addScaledVector(delta,ratio);
      material.opacity=(.15+.23*ratio)*fade;
    });
    strokes.material.opacity=.76*fade;cloud.material.opacity=fade*.95;
    for(let i=0;i<18;i++){
      const start=(i*.618%1)*.66,x=from.x+Math.sin(i*3.7)*.53,y=from.y+.2+i*.144,z=from.z+Math.cos(i*3.7)*.53;
      for(let j=0;j<2;j++){
        const t=(start+.3*j)*(.8+.2*p);
        points.setXYZ(i*2+j,x+delta.x*t,y+delta.y*t,z+delta.z*t);
      }
    }
    for(let i=0;i<24;i++){
      const t=i%2?0:1,r=(.28+i%7*.12)*Math.sqrt(p);
      grains.setXYZ(i,from.x+t*delta.x+r*Math.cos(i*2.4),from.y+t*delta.y+.04+p*(.23+i%6*.12),from.z+t*delta.z+r*Math.sin(i*2.4));
    }
    points.needsUpdate=grains.needsUpdate=true;
  }
  return {update,reset,restore,state:()=>({kind,age,visible:root.visible,echoes:root.visible?pool?.groups.filter(g=>g.root.visible).length||0:0})};
}
