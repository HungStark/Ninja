import * as T from 'three';
import {createQuestItem} from './quest-items.js';
import {disposeSceneResources} from './scene-disposal.js';

export function createFieldLootDisplay(scene,hero){
  const drops=[];
  function disposeObject(model){model.removeFromParent();disposeSceneResources(model);}
  function clear(){for(const {model} of drops)disposeObject(model);drops.length=0;}
  function show(item,position){
    const model=createQuestItem({model:item.kind==='book'?'scroll':'satchel',name:item.name});
    const color=item.kind==='book'?0x83e2d0:0xe9ba6c;
    const halo=new T.Mesh(new T.TorusGeometry(.43,.025,6,30),new T.MeshBasicMaterial({color,transparent:true,opacity:.85}));
    halo.rotation.x=Math.PI/2;halo.position.y=.04;model.add(halo);model.scale.setScalar(1.35);
    model.position.fromArray(position);scene.add(model);drops.push({model,start:model.position.clone(),age:0});
  }
  function update(dt){
    for(let i=drops.length-1;i>=0;i--){
      const drop=drops[i],t=drop.age+=dt,p=drop.model.position;
      if(t>=2.1){disposeObject(drop.model);drops.splice(i,1);continue;}
      p.copy(drop.start);p.y+=.15+Math.abs(Math.sin(Math.min(1,t/.65)*Math.PI))*.9;
      if(t>1.2){const f=Math.min(1,(t-1.2)/.9);p.lerp(hero.position,f*f);p.y+=Math.sin(f*Math.PI)*1.8+f*1.5;drop.model.scale.setScalar(1.35*(1-f*.9));}
      drop.model.rotation.y=t*2;
    }
  }
  return {show,update,clear};
}
