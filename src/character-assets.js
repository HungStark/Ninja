import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// NPC and combat actors share the source mesh, each gets an independent rig.
const sources=new Map();
export function characterSource(asset){
  if(!sources.has(asset)){
    const url=new URL('assets/'+asset,document.baseURI);
    sources.set(asset,new GLTFLoader().loadAsync(url.href).then(g=>prepareCharacterSource(g.scene)));
  }
  return sources.get(asset);
}

// Source textures are shared across scene instances and survive map changes.
export function prepareCharacterSource(source){
  source.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material])for(const value of Object.values(m))if(value?.isTexture)value.userData.sharedCharacterTexture=true;});
  source.updateMatrixWorld(true);new T.Box3().setFromObject(source);return source;
}

export function trackCharacterLoad(root,asset,ready){
  const status={state:'loading',asset};root.userData.characterLoad=status;
  return Promise.resolve(ready).then(loaded=>{status.state=loaded===false?'error':'ready';return loaded;},error=>{status.state='error';status.error=String(error?.message||error);return false;});
}
