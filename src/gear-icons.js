import * as T from 'three';
import {armorById,armguardById} from './equipment.js';
import {createArmorWardrobe} from './hero-armor.js';
import {createArmguardModel} from './armguard-model.js';
import {createQuestItem} from './quest-items.js';

const cache=new Map();let renderer,scene,camera;
function picture(kind,item){
  const key=kind+':'+item.id;if(cache.has(key))return cache.get(key);
  if(!renderer){
    renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setSize(160,160);renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
    scene=new T.Scene();scene.add(new T.HemisphereLight('#ecf4ed','#43454b',2.6));const light=new T.DirectionalLight('#ffe4bf',4);light.position.set(-3,5,5);scene.add(light);
    camera=new T.OrthographicCamera(-.75,.75,.75,-.75,.1,15);
  }
  const root=new T.Group();scene.add(root);
  if(kind==='armor'){
    const group=(x=0,y=0)=>{const g=new T.Group();g.position.set(x,y,0);root.add(g);return g;};
    const anchors={body:group(),shoulders:[group(-.36,2.04),group(.36,2.04)],bracers:[group(-.38,1.58),group(.38,1.58)],hips:[group(-.175,1.21),group(.175,1.21)],shins:[group(-.175,.71),group(.175,.71)]};
    if(item.id==='traveler'){
      const cloth=new T.MeshStandardMaterial({color:'#353442',roughness:.85});
      const orange=new T.MeshStandardMaterial({color:'#ff792c'});
      for(const [r,h,y,material] of [[.30,.52,1.62,orange],[.32,.26,2.01,cloth],[.16,.15,2.20,cloth],[.28,.08,1.34,cloth]]){
        const panel=new T.Mesh(new T.CylinderGeometry(r,r,h,16),material);panel.position.y=y;panel.scale.z=.76;root.add(panel);
      }
      const zip=new T.Mesh(new T.BoxGeometry(.05,.83,.04),cloth);zip.position.set(0,1.73,.23);root.add(zip);
    }else createArmorWardrobe(anchors).build(item);
    anchors.bracers.forEach(g=>g.visible=false);anchors.shins.forEach(g=>g.visible=false);
    root.rotation.y=-.3;camera.position.set(0,1.76,5);camera.lookAt(0,1.76,0);camera.zoom=1.06;
  }else if(kind==='armguard'){
    for(const side of [-1,1]){const model=createArmguardModel(item);model.position.set(side*.19,0,0);model.rotation.z=-side*.18;model.rotation.y=-side*.28;root.add(model);}
    camera.position.set(0,-.22,4);camera.lookAt(0,-.22,0);camera.zoom=2.3;
  }else{
    root.add(createQuestItem({model:item.id}));
    const bounds=new T.Box3().setFromObject(root),center=bounds.getCenter(new T.Vector3()),radius=bounds.getBoundingSphere(new T.Sphere()).radius;
    camera.position.copy(center).add(new T.Vector3(2,1.8,3));camera.lookAt(center);camera.zoom=.66/Math.max(radius,.1);
  }
  camera.updateProjectionMatrix();renderer.render(scene,camera);const url=renderer.domElement.toDataURL('image/png');cache.set(key,url);
  const ownedMaterials=new Set();root.traverse(o=>{o.geometry?.dispose();if(kind!=='armguard'&&o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>ownedMaterials.add(m));});ownedMaterials.forEach(m=>m.dispose());scene.remove(root);
  return url;
}
export function fillGearIcons(container){
  for(const img of container.querySelectorAll('img[data-gear-icon]')){
    const kind=img.dataset.kind,item=(kind==='armor'?armorById:armguardById)(img.dataset.gearIcon);if(item)img.src=picture(kind,item);
  }
  for(const img of container.querySelectorAll('img[data-item-model]'))img.src=picture('quest',{id:img.dataset.itemModel});
}
