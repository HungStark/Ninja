import * as T from 'three';
import {SWORD_SWINGS} from './sword-combo.js';

const keys=[
  [
    [[-.67,2.13,.22],[-.93,.29,.06]],
    [[-.16,1.98,.83],[.55,.2,.8]],
    [[.47,1.72,.53],[.91,.0,.36]],
  ],
  [
    [[.44,1.46,.54],[.86,-.43,.12]],
    [[-.22,1.83,.86],[-.46,.55,.70]],
    [[-.72,2.31,.38],[-.83,.54,.14]],
  ],
  [
    [[-.30,2.67,.18],[-.12,.62,-.78]],
    [[-.22,2.03,.88],[0,-.35,1]],
    [[-.27,1.28,.55],[-.08,-.77,.63]],
  ],
];

export function swordPose(index,age){
  const swing=SWORD_SWINGS[index],frames=keys[index];
  const first=age<swing.contact,pair=first?0:1;
  const t=T.MathUtils.clamp(first?age/swing.contact:(age-swing.contact)/(swing.duration-swing.contact),0,1);
  return frames[pair].map((a,i)=>a.map((v,j)=>T.MathUtils.lerp(v,frames[pair+1][i][j],t)));
}

export function createSwordVisual(){
  const root=new T.Group();root.name='hero-drawn-sword';root.visible=false;
  const steel=new T.MeshStandardMaterial({color:'#c8dbe5',metalness:.7,roughness:.26,emissive:'#26394b',emissiveIntensity:.3});
  const bronze=new T.MeshStandardMaterial({color:'#aa8654',metalness:.48,roughness:.36});
  const grip=new T.MeshStandardMaterial({color:'#38292e',roughness:.86});
  const outline=new T.Shape().moveTo(-.065,.13).lineTo(.065,.13).lineTo(.072,1.05).lineTo(.018,1.34).lineTo(-.038,1.22).closePath();
  const blade=new T.Mesh(new T.ExtrudeGeometry(outline,{depth:.022,bevelThickness:.007,bevelSize:.008,bevelSegments:1,steps:1}),steel);
  blade.position.z=-.011;root.add(blade);
  const guard=new T.Mesh(new T.BoxGeometry(.24,.045,.105),bronze);guard.position.y=.115;root.add(guard);
  const handle=new T.Mesh(new T.CylinderGeometry(.037,.04,.235,8),grip);handle.position.y=-.02;root.add(handle);
  const pommel=new T.Mesh(new T.CylinderGeometry(.048,.047,.042,8),bronze);pommel.position.y=-.139;root.add(pommel);
  for(const object of root.children)object.castShadow=true;
  return root;
}
