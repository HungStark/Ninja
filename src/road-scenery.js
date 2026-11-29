import * as T from 'three';

// These small roadside landmarks are instanced together so adding encounters does
// not add a draw call for each pennant, broken wheel or animal track.
export function buildRoadScenery(sites,floor,tint){
  const root=new T.Group();root.name='frontier-road-signs';root.userData.noCollision=true;
  const pieces=new Map(),dummy=new T.Object3D();
  const pole=new T.CylinderGeometry(.09,.13,1,6),cloth=new T.BoxGeometry(1,1,.045);
  const stone=new T.DodecahedronGeometry(1,0),rim=new T.TorusGeometry(.6,.1,5,12);
  function mark(geo,color,x,y,z,w,h,d,yaw=0,tilt=0){
    const key=geo.uuid+color;
    if(!pieces.has(key))pieces.set(key,{geo,color,matrices:[]});
    dummy.position.set(x,y,z);dummy.rotation.set(0,yaw,tilt);dummy.scale.set(w,h,d);dummy.updateMatrix();
    pieces.get(key).matrices.push(dummy.matrix.clone());
  }
  for(const site of sites){
    const {x,z,heading:a}=site,dx=Math.sin(a),dz=Math.cos(a);
    const px=x+dz*2.2,pz=z-dx*2.2,base=floor(px,pz);
    if(site.monsterType){
      for(let i=0;i<6;i++){
        const sx=x+(i-2)*dx*.92+dz*(i%2?.32:-.32),sz=z+(i-2)*dz*.92-dx*(i%2?.32:-.32);
        mark(stone,'#5c564a',sx,floor(sx,sz)+.025,sz,.21,.035,.32,a);
      }
      for(let i=0;i<3;i++)mark(stone,tint,px+i*.38,base+.21,pz-i*.3,.23,.48+i*.16,.24,a,.34);
    }else{
      mark(pole,'#675545',px,base+1.6,pz,1,3.2,1,a,.07);
      mark(cloth,'#763b42',px+dz*.46,base+2.32,pz-dx*.46,.96,1.04,1,a,-.09);
      mark(cloth,'#dcc6a0',px+dz*.46+dx*.035,base+2.48,pz-dx*.46+dz*.035,.82,.13,1,a,-.09);
      mark(rim,'#5b5149',px-dz*.85,base+.41,pz+dx*.85,1,1,1,a,.57);
    }
  }
  for(const {geo,color,matrices} of pieces.values()){
    const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color,roughness:.93}),matrices.length);
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();mesh.receiveShadow=true;root.add(mesh);
  }
  for(const geo of [pole,cloth,stone,rim])if(![...pieces.values()].some(p=>p.geo===geo))geo.dispose();
  return root;
}
