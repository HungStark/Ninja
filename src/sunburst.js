import * as T from 'three';

// The model carries hand-painted linear vertex colors. Use a narrow shadow
// transition so the silhouette and color blocks survive the various village lights.
export function sunburstMaterial(name){
  const m=new T.MeshStandardMaterial({name,vertexColors:true,side:T.DoubleSide,roughness:.85,toneMapped:false});
  m.userData.dye={value:new T.Color()};m.userData.equipped={value:0};
  m.onBeforeCompile=shader=>{
    shader.uniforms.uDye=m.userData.dye;shader.uniforms.uKit=m.userData.equipped;
    shader.fragmentShader='uniform vec3 uDye;uniform float uKit;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      // Only the orange fabric on the base suit takes the equipped armor's color.
      if(uKit>.5 && diffuseColor.r>.55 && diffuseColor.g<diffuseColor.r*.36 && diffuseColor.b<.095)
        diffuseColor.rgb=uDye*(.55+.45*diffuseColor.r);
      vec3 nWorld=inverseTransformDirection(normal,viewMatrix);
      float incidence=dot(nWorld,normalize(vec3(-.42,.83,.54)));
      float sun=smoothstep(-.11,.02,incidence);
      float key=smoothstep(.68,.81,incidence);
      vec3 palette=diffuseColor.rgb*mix(vec3(.60,.49,.53),vec3(.99,.965,.97),sun);
      outgoingLight=palette*(1.+key*.085)+min(outgoingLight,vec3(1.))*.045;
      #include <opaque_fragment>
    `);
  };
  return m;
}
const library=new Map(),forged=sunburstMaterial('Forge');
export function installForge(scene){
  scene.traverse(o=>{if(o.isMesh)library.set(o.name,o.geometry);});
}
const family=item=>item.mythic?'mythic':item.village;
export function forgePart(item,part,scale=1.585){
  const name=family(item)+(item.elite?'_elite_':'_guard_')+part;
  const template=library.get(name);
  if(!template)return null;
  // Geometry is owned by each display, so disposal during an equipment swap
  // cannot invalidate another hero, the shop mannequin or the player's hands.
  const mesh=new T.Mesh(template.clone().scale(scale,scale,scale),forged);
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}
export function equipForge(item,anchors){
  const torso=forgePart(item,'body');
  if(!torso)return null;
  let triangles=0,draws=0;
  function mount(parent,mesh){
    parent.add(mesh);parent.userData.parts=[mesh.name];
    triangles+=mesh.geometry.index.count/3;draws++;
  }
  mount(anchors.body,torso);
  for(const [i,side] of ['R','L'].entries()){
    mount(anchors.shoulders[i],forgePart(item,'shoulder'+side));
    mount(anchors.hips[i],forgePart(item,'hip'));
    mount(anchors.shins[i],forgePart(item,'shin'));
  }
  return {region:family(item),elite:!!item.elite,triangles,draws,blender:true};
}
