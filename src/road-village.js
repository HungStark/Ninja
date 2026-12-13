import * as T from 'three';
import villageBytes from '../assets/road-village.glb';

// The .blend file lays the models out for inspection. Reuse their local
// geometry in game so the workshop offsets never affect road placement.
export async function loadRoadVillage(loader){
  const {scene}=await loader.parseAsync(villageBytes.buffer,'');
  const models=new Map();
  for(const name of ['HillCherry','RiverWillow','HillHouse','HarborInn','Maple','GreatOak','FrostPine','EmberKeep','StormKeep','CanopyHall','WinterLodge','MoonKeep','SunHall','HillMill','MillSails']){
    const source=scene.getObjectByName(name);
    if(!source?.isMesh||!source.geometry.hasAttribute('color'))throw new Error('Missing painted road model '+name);
    source.material.flatShading=true;
    source.geometry.computeBoundingSphere();
    models.set(name,source);
  }
  // Keep individual bounds for culling as the camera runs past each building.
  function place(land,name,x,y,z,yaw,scale){
    const source=models.get(name);
    const mesh=new T.Mesh(source.geometry,source.material);
    mesh.name=name;
    mesh.position.set(x,y,z);
    mesh.rotation.y=yaw;
    mesh.scale.setScalar(scale);
    land.add(mesh);return mesh;
  }
  return {
    place,
    tree(land,x,z,height,wet,seed,base=0){
      place(land,wet?'RiverWillow':'HillCherry',x,base,z,seed*2.4,height/(wet?7.1:6.6));
    },
    house(land,x,z,port,variation){
      // The Blender storefront faces +Z after glTF axis conversion.
      const yaw=-Math.sign(x)*Math.PI/2;
      const scale=port?.84+variation*.075:.94+variation*.11;
      place(land,port?'HarborInn':'HillHouse',x,0,z,yaw,scale);
    }
  };
}
